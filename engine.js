
// Main functions used to check data quality and apply fixes.

const EMPTY = new Set(["", "na", "n/a", "null", "none", "-"]);

const isEmpty = v => EMPTY.has(String(v ?? "").trim().toLowerCase());

const SEVERITY_WEIGHT = {
  High: 12,
  Medium: 6,
  Low: 4
};

const ALIASES = {
  ksa: "saudi arabia",
  uae: "united arab emirates",
  usa: "united states",
  us: "united states",
  uk: "united kingdom"
};

function normKey(v) {
  const k = String(v).trim().toLowerCase().replace(/\./g, "").replace(/\s+/g, " ");
  return ALIASES[k] || k;
}

// Calculate the difference between two strings.
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);

  for (let j = 1; j <= b.length; j++) {
    d[0][j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }

  return d[a.length][b.length];
}

function findMissing(data) {
  const n = data.rows.length;
  const issues = [];

  data.columns.forEach((col, c) => {
    const rows = [];

    data.rows.forEach((r, i) => {
      if (isEmpty(r[c])) rows.push(i);
    });

    if (!rows.length) return;

    const important = /(^|_)(id|email|phone)$|email|phone/i.test(col);

    issues.push({
      id: "missing:" + col,
      type: "Missing",
      column: col,
      colIndex: c,
      rows,
      count: rows.length,
      severity: important || rows.length / n > 0.05 ? "High" : "Medium",
      rule: `NOT NULL(${col})`,
      fix: { mode: "fill", value: "unknown" },
    });
  });

  return issues;
}

function findDuplicates(data) {
  const seen = new Map();
  const rows = [];
  const firstOf = {};

  data.rows.forEach((r, i) => {
    const key = r.join("\u0001");

    if (seen.has(key)) {
      rows.push(i);
      firstOf[i] = seen.get(key);
    } else {
      seen.set(key, i);
    }
  });

  if (!rows.length) return [];

  const idCol = data.columns[0];

  return [{
    id: "duplicate",
    type: "Duplicate",
    column: idCol,
    colIndex: 0,
    rows,
    firstOf,
    count: rows.length,
    severity: rows.length / data.rows.length > 0.05 ? "High" : "Medium",
    rule: /id/i.test(idCol) ? `UNIQUE(${idCol})` : "UNIQUE(all columns)",
    fix: { keep: "first" },
  }];
}

function findInconsistent(data) {
  const issues = [];

  data.columns.forEach((col, c) => {
    const counts = new Map();

    for (const r of data.rows) {
      const v = r[c];

      if (isEmpty(v)) continue;

      counts.set(v, (counts.get(v) || 0) + 1);

      if (counts.size > 60) return;
    }

    if ([...counts.keys()].every(v => !isNaN(Number(v)))) return;

    const groups = new Map();

    counts.forEach((n, raw) => {
      const k = normKey(raw);

      if (!groups.has(k)) {
        groups.set(k, new Map());
      }

      groups.get(k).set(raw, n);
    });

    const total = k => [...groups.get(k).values()].reduce((a, b) => a + b, 0);

    const keys = [...groups.keys()].sort((a, b) => total(b) - total(a));

    for (const small of [...keys].reverse()) {
      const big = keys.find(k =>
        k !== small &&
        groups.has(k) &&
        total(k) > total(small) * 20 &&
        small.length >= 4 &&
        distance(k, small) <= 1
      );

      if (big) {
        groups.get(small).forEach((n, raw) => groups.get(big).set(raw, n));
        groups.delete(small);
      }
    }

    const mapping = {};

    groups.forEach(g => {
      if (g.size < 2) return;

      const canonical = [...g.entries()].sort((a, b) => b[1] - a[1])[0][0];

      g.forEach((_, raw) => {
        if (raw !== canonical) mapping[raw] = canonical;
      });
    });

    if (!Object.keys(mapping).length) return;

    const rows = [];

    data.rows.forEach((r, i) => {
      if (r[c] in mapping) rows.push(i);
    });

    const standard = [...new Set(Object.values(mapping))];

    issues.push({
      id: "inconsistent:" + col,
      type: "Inconsistent",
      column: col,
      colIndex: c,
      rows,
      count: rows.length,
      severity: rows.length / data.rows.length > 0.05 ? "Medium" : "Low",
      rule: `${col} IN (${standard.slice(0, 4).map(s => `'${s}'`).join(", ")}${standard.length > 4 ? ", …" : ""})`,
      fix: { mapping },
    });
  });

  return issues;
}

const SEV_ORDER = {
  High: 0,
  Medium: 1,
  Low: 2
};

function scan(data) {
  return [...findMissing(data), ...findDuplicates(data), ...findInconsistent(data)]
    .sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity])
    .map(i => ({ ...i, status: "open" }));
}

function qualityScore(issues) {
  const penalty = issues
    .filter(i => i.status !== "resolved")
    .reduce((s, i) => s + SEVERITY_WEIGHT[i.severity], 0);

  return Math.max(0, 100 - penalty);
}

// Apply the selected fix while keeping the original data unchanged.
function applyFix(data, issue, opt) {
  const affected = new Set(issue.rows);
  let rows = data.rows;

  if (issue.type === "Missing" && opt.mode === "drop") {
    rows = rows.filter((_, i) => !affected.has(i));

  } else if (issue.type === "Missing") {
    rows = rows.map((r, i) =>
      affected.has(i)
        ? r.map((v, c) => c === issue.colIndex ? opt.value : v)
        : r
    );

  } else if (issue.type === "Duplicate") {
    let drop = affected;

    if (opt.keep === "last") {
      const groups = {};

      issue.rows.forEach(i =>
        (groups[issue.firstOf[i]] ??= [+issue.firstOf[i]]).push(i)
      );

      drop = new Set(Object.values(groups).flatMap(g => g.slice(0, -1)));
    }

    rows = rows.filter((_, i) => !drop.has(i));

  } else if (issue.type === "Inconsistent") {
    rows = rows.map((r, i) =>
      affected.has(i)
        ? r.map((v, c) => c === issue.colIndex ? (opt.mapping[v] ?? v) : v)
        : r
    );
  }

  return {
    data: {
      columns: data.columns,
      rows
    },
    changed: issue.count
  };
}
