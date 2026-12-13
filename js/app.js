// app.js: DQ Monitor screens, navigation, and user actions.
// Screen flow: Data Sources (including the scan state) → Dashboard → Issue Details → Fix Review → Confirmation
{
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = n => n.toLocaleString("en-US");          // Use Latin digits in both language settings.
  // Inline SVG icons; no separate image files are required.
  const ICON = {
    file: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>`,
    db: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v14c0 1.7 3.1 3 7 3s7-1.3 7-3V5M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/></svg>`,
    up: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>`,
  };
  const STEPS = ["sources", "dashboard", "details", "fix"];
  const SEV_ICON = { High: "▲", Medium: "◆", Low: "●" };
  const ST_ICON = { open: "○", resolved: "✔", rejected: "✖" };

  // Application state
  const state = {
    view: "analyst", sourceId: "sales", filter: "All", screen: "sources",
    data: null, issues: [], issueId: null, scanning: false, progress: 0,
    editOpen: false, opt: null, last: null, uploaded: null,
  };

  // Restore the user's view, filter, source, and language from the previous visit.
  try {
    const saved = JSON.parse(localStorage.getItem("dqm.ctx") || "{}");
    Object.assign(state, { view: saved.view || state.view, filter: saved.filter || state.filter });
    if (SOURCES.some(s => s.id === saved.sourceId)) state.sourceId = saved.sourceId;
    if (saved.lang === "ar") LANG = "ar";
  } catch (e) { /* storage not available: use defaults */ }
  const remember = () => {
    try { localStorage.setItem("dqm.ctx", JSON.stringify({ view: state.view, filter: state.filter, sourceId: state.sourceId, lang: LANG })); } catch (e) {}
  };

  const allSources = () => state.uploaded ? [...SOURCES, state.uploaded] : SOURCES;
  const source = () => allSources().find(s => s.id === state.sourceId);
  const issue = () => state.issues.find(i => i.id === state.issueId);
  const colName = i => i.type === "Duplicate" ? "—" : i.column;

  // Shared UI components used across screens
  const title = i => i.type === "Missing" ? t("t_missing", { col: i.column })
    : i.type === "Duplicate" ? t("t_duplicate") : t("t_inconsistent", { col: i.column });
  const sevBadge = s => `<span class="badge sev-${s}">${SEV_ICON[s]} ${t(s)}</span>`;
  const stBadge = s => `<span class="badge st-${s}">${ST_ICON[s]} ${t(s)}</span>`;
  const issueHead = i => `
    <div class="card issue" style="cursor:default">
      <div class="t"><b>${esc(title(i))}</b><span>${t("type")}: ${t(i.type)}</span></div>
      <div class="badges">${sevBadge(i.severity)}${stBadge(i.status)}</div>
    </div>`;
  const pageHead = (h, sub, chip = true) => `
    <div class="page-head">
      <div><h1>${h}</h1><p class="sub">${sub}</p></div>
      ${chip && source() ? `<span class="chip">${ICON.file} ${esc(source().name)}</span>` : ""}
    </div>`;

  function explanation(i) {
    if (i.type === "Missing") return t("x_missing", { col: i.column, n: fmt(i.count) });
    if (i.type === "Duplicate") return t("x_duplicate", { n: fmt(i.count) });
    const ex = Object.keys(i.fix.mapping).slice(0, 3).map(v => `"${v}"`).join(", ");
    return t("x_inconsistent", { col: i.column, examples: ex });
  }
  function fixText(i, opt = i.fix) {
    if (i.type === "Missing") return t("f_missing", { col: i.column, n: fmt(i.count), v: opt.value });
    if (i.type === "Duplicate") return t("f_duplicate", { n: fmt(i.count) });
    return t("f_inconsistent", { n: fmt(i.count) });
  }

  // Screen rendering
  function viewSources() {
    const sel = source();
    const item = s => {
      const meta = s.kind === "db" ? `PostgreSQL · ${fmt(s.meta.tables)} ${t("tables")}` : `${t("file")} · ${fmt(s.meta.rows)} ${t("rows")}`;
      const on = s.id === state.sourceId;
      return `<button type="button" class="card source" role="radio" aria-checked="${on}" data-act="pick" data-id="${esc(s.id)}" ${state.scanning ? "disabled" : ""}>
        <span class="src-ico" aria-hidden="true">${s.kind === "db" ? ICON.db : ICON.file}</span>
        <span class="src-txt"><b>${esc(s.name)}</b><span>${meta}</span></span>
        <span class="radio" aria-hidden="true">${on ? "✓" : ""}</span></button>`;
    };
    return pageHead(t("sourcesTitle"), t("sourcesSub"), false) + `
      <div class="stack-gap" role="radiogroup" aria-label="${t("sourcesTitle")}">
        ${allSources().map(item).join("")}
        <label class="card source upload">
          <span class="src-ico" aria-hidden="true">${ICON.up}</span>
          <span class="src-txt"><b>${t("upload")}</b><span>${t("uploadSub")}</span></span>
          <input type="file" accept=".csv,text/csv" id="fileIn">
        </label>
      </div>
      <div class="row actions">
        <button type="button" class="btn btn-primary" data-act="scan" ${!sel || state.scanning ? "disabled" : ""}>${t("startScan")}</button>
        <span class="muted">${sel ? esc(t("selected", { name: sel.name })) : t("noneSelected")}</span>
      </div>
      ${state.scanning ? `
      <div class="card" style="margin-top:18px">
        <b>${esc(t("scanning", { name: sel.name }))}</b>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${state.progress}"><i id="bar" style="width:${state.progress}%"></i></div>
        <div class="row" style="justify-content:space-between"><span class="muted">${t("scanSub")}</span><span class="muted" id="pct">${state.progress}%</span></div>
      </div>` : ""}
      <p class="muted" style="margin-top:22px">${t("sampleNote")}</p>`;
  }

  function viewDashboard() {
    const open = state.issues.filter(i => i.status !== "resolved");
    const cells = type => fmt(open.filter(i => i.type === type).reduce((s, i) => s + i.count, 0));
    const shown = state.issues.filter(i => state.filter === "All" || i.type === state.filter);
    const score = qualityScore(state.issues);
    const card = i => `
      <div class="card issue" role="button" tabindex="0" data-act="open" data-id="${esc(i.id)}">
        <div class="t"><b>${esc(title(i))}</b><span>${t("type")}: ${t(i.type)} · ${fmt(i.count)}</span></div>
        <div class="badges">${sevBadge(i.severity)}${stBadge(i.status)}</div>
        ${state.view === "engineer" && i.status === "open" ? `
        <div class="quick"><span><b>${t("suggested")}:</b> ${esc(fixText(i))}</span>
          <button type="button" class="btn btn-accent btn-sm" data-act="quickAccept" data-id="${esc(i.id)}">${t("accept")}</button></div>` : ""}
      </div>`;
    return pageHead(t("dashTitle"), t("dashSub")) + `
      <div class="kpis">
        <div class="card kpi"><div class="lbl">${t("score")}</div><div class="val ${score >= 90 ? "good" : ""}">${fmt(score)}%</div></div>
        <div class="card kpi"><div class="lbl">${t("Missing")}</div><div class="val">${cells("Missing")}</div></div>
        <div class="card kpi"><div class="lbl">${t("Duplicate")}</div><div class="val">${cells("Duplicate")}</div></div>
        <div class="card kpi"><div class="lbl">${t("Inconsistent")}</div><div class="val">${cells("Inconsistent")}</div></div>
      </div>
      <div class="list-head">
        <h2 style="margin:0">${t("issuesToReview")}</h2>
        <div class="row">
          <label class="muted" for="filter">${t("filter")}</label>
          <select id="filter">${["All", "Missing", "Duplicate", "Inconsistent"].map(f => `<option value="${f}" ${f === state.filter ? "selected" : ""}>${f === "All" ? t("all") : t(f)}</option>`).join("")}</select>
          <button type="button" class="btn btn-outline btn-sm" data-act="rescan">${t("rescan")}</button>
        </div>
      </div>
      <div class="stack-gap">${shown.length ? shown.map(card).join("") : `<div class="card empty">${t("noIssues")}</div>`}</div>`;
  }

  function viewDetails() {
    const i = issue(), d = state.data;
    const sample = i.status === "resolved" ? [] : i.rows.slice(0, 5);   // Resolved rows no longer match the issue.
    let head, body;
    if (i.type === "Duplicate") {
      head = `<th>${t("row")}</th><th>${t("value")}</th><th>= ${t("row")}</th>`;
      body = sample.map(r => `<tr><td class="num">${fmt(r + 1)}</td><td>${esc(d.rows[r].slice(0, 3).join(" · "))}</td><td class="num">${fmt(i.firstOf[r] + 1)}</td></tr>`).join("");
    } else {
      head = `<th>${t("row")}</th><th>${t("column")}</th><th>${t("value")}</th>${i.type === "Inconsistent" ? "<th>→</th>" : ""}`;
      body = sample.map(r => {
        const v = d.rows[r][i.colIndex];
        const cell = isEmpty(v) ? `<span class="val-empty">${t("emptyCell")}</span>` : `"${esc(v)}"`;
        return `<tr><td class="num">${fmt(r + 1)}</td><td>${esc(i.column)}</td><td>${cell}</td>${i.type === "Inconsistent" ? `<td>${esc(i.fix.mapping[v])}</td>` : ""}</tr>`;
      }).join("");
    }
    return pageHead(t("detailsTitle"), t("detailsSub")) + issueHead(i) + `
      <div class="grid-2">
        <div class="card">
          <h2>${t("ruleExplain")}<span class="method-tag">Rule-based</span></h2>
          <p class="explain">${esc(explanation(i))}</p>
          <h3 style="margin-top:16px">${t("affected")}</h3>
          ${sample.length ? `<div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
          <p class="muted">${t("illustrative", { shown: fmt(sample.length), total: fmt(i.count) })}</p>` : `<p class="muted">${t("alreadyResolved")}</p>`}
        </div>
        <div class="stack-gap">
          ${state.view === "engineer" ? `<div class="card"><h3>${t("rules")} <span class="muted">${t("engOnly")}</span></h3><div class="rule">${esc(i.rule)}</div></div>` : ""}
          <button type="button" class="btn btn-primary" data-act="toFix" ${i.status === "resolved" ? "disabled" : ""}>${t("reviewFix")}</button>
          ${i.status === "resolved" ? `<span class="muted">${t("alreadyResolved")}</span>` : ""}
        </div>
      </div>`;
  }

  function editBox(i) {
    const o = state.opt;
    if (i.type === "Missing") return `
      <label><input type="radio" name="mode" value="fill" ${o.mode === "fill" ? "checked" : ""}> ${t("fillWith")}</label>
      <input type="text" id="fillVal" value="${esc(o.value)}" aria-label="${t("fillWith")}" ${o.mode === "drop" ? "disabled" : ""}>
      <label><input type="radio" name="mode" value="drop" ${o.mode === "drop" ? "checked" : ""}> ${t("dropRows")}</label>`;
    if (i.type === "Duplicate") return `
      <label><input type="radio" name="keep" value="first" ${o.keep === "first" ? "checked" : ""}> ${t("keepFirst")}</label>
      <label><input type="radio" name="keep" value="last" ${o.keep === "last" ? "checked" : ""}> ${t("keepLast")}</label>`;
    return Object.entries(o.mapping).map(([from, to], k) => `
      <div class="map-row"><span class="rule" style="margin:0">"${esc(from)}"</span><span>${t("mapTo")}</span>
      <input type="text" data-map="${k}" value="${esc(to)}" aria-label="${esc(from)}"></div>`).join("");
  }

  function viewFix() {
    const i = issue();
    return pageHead(t("fixTitle"), t("fixSub")) + issueHead(i) + `
      <div class="card" style="margin-top:14px">
        <h2>${t("suggested")}</h2>
        <p style="margin:0">${esc(fixText(i, state.opt))}</p>
        <div class="fix-meta">
          <div><span>${t("column")}</span><b>${esc(colName(i))}</b></div>
          <div><span>${t("affectedCells")}</span><b>${fmt(i.count)}</b></div>
        </div>
        ${state.editOpen ? `<div class="edit-box" id="editBox"><b>${t("editTitle")}</b>${editBox(i)}
          <div><button type="button" class="btn btn-accent btn-sm" data-act="applyEdit">${t("applyEdit")}</button></div></div>` : ""}
      </div>
      <div class="row actions">
        <button type="button" class="btn btn-accent" data-act="accept" ${state.editOpen ? "disabled" : ""}>${t("accept")}</button>
        <button type="button" class="btn btn-outline" data-act="edit" aria-expanded="${state.editOpen}">${t("edit")}</button>
        <button type="button" class="btn btn-danger" data-act="reject">${t("reject")}</button>
      </div>
      <p class="muted">${t("fixNote")}</p>`;
  }

  function viewDone() {
    const i = issue(), l = state.last;
    return pageHead(t("doneTitle"), t("doneSub")) + issueHead(i) + `
      <div class="card done" style="margin-top:14px">
        <div class="done-ico" aria-hidden="true">✓</div>
        <h2 style="font-size:20px">${t("doneMsg")}</h2>
        <p class="muted" style="margin:0">${esc(title(i))} · ${esc(source().name)}</p>
        <p class="score-change">${t("scoreChange", { a: fmt(l.scoreBefore), b: fmt(l.scoreAfter) })}</p>
        <div class="row">
          <button type="button" class="btn btn-outline" data-act="undo">${t("undo")}</button>
          <button type="button" class="btn btn-primary" data-act="back">${t("back")}</button>
        </div>
      </div>`;
  }

  // Main render functions
  function renderCrumbs() {
    const cur = state.screen === "done" ? 3 : STEPS.indexOf(state.screen);
    const label = ["crumbSources", "crumbDashboard", "crumbDetails", "crumbFix"];
    $("#crumbs").innerHTML = STEPS.map((s, k) => {
      const txt = t(label[k]);
      const el = k === cur ? `<span class="current" aria-current="page">${txt}</span>`
        : k < cur && !state.scanning ? `<button type="button" data-go="${s}">${txt}</button>` : `<span class="future">${txt}</span>`;
      return el + (k < 3 ? `<span class="sep" aria-hidden="true">›</span>` : "");
    }).join("");
  }

  function render(focus = false) {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
    $("#langBtn").textContent = t("switchLang");
    document.querySelectorAll("#viewSeg button").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === state.view));
    const views = { sources: viewSources, dashboard: viewDashboard, details: viewDetails, fix: viewFix, done: viewDone };
    $("#screen").innerHTML = views[state.screen]() + `<footer class="note">DQ Monitor · HCI Phase 4 prototype</footer>`;
    renderCrumbs();
    if (focus) { $("#screen").focus({ preventScroll: true }); window.scrollTo(0, 0); }
  }
  const go = screen => { state.screen = screen; state.editOpen = false; render(true); };

  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.classList.add("show");
    clearTimeout(toast.tm); toast.tm = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // User actions
  function startScan() {
    const s = source(); if (!s || state.scanning) return;
    state.scanning = true; state.progress = 0; render();
    if (!s.data) s.data = s.build();               // Build or parse the source data only once.
    const issues = scan(s.data);                    // The scan finishes quickly; the progress bar represents about 3 seconds in the GOMS model.
    const t0 = performance.now(), total = 2400;
    const tick = () => {
      state.progress = Math.min(100, Math.round((performance.now() - t0) / total * 100));
      const bar = $("#bar"), pct = $("#pct");
      if (bar) { bar.style.width = state.progress + "%"; bar.parentElement.setAttribute("aria-valuenow", state.progress); pct.textContent = state.progress + "%"; }
      if (state.progress < 100) return requestAnimationFrame(tick);
      state.scanning = false; state.data = s.data; state.issues = issues; state.last = null;
      go("dashboard");
    };
    requestAnimationFrame(tick);
  }

  function rescan() {               // Scan the current data again, including any applied fixes.
    source().data = state.data; state.screen = "sources"; startScan();
  }

  function openIssue(id) {
    state.issueId = id; go("details");
  }
  function toFix() {
    const i = issue(); if (i.status === "resolved") return;
    state.opt = JSON.parse(JSON.stringify(i.fix)); go("fix");
  }

  // Ask for confirmation before changing the data.
  let onConfirm = null, lastFocus = null;
  function confirmDialog(text, ok) {
    lastFocus = document.activeElement;
    $("#dlgText").textContent = text; onConfirm = ok;
    $("#overlay").hidden = false; $("#dlgOk").disabled = false;
    $("#dlgOk").textContent = t("confirm"); $("#dlgOk").focus();
  }
  function closeDialog() { $("#overlay").hidden = true; onConfirm = null; lastFocus && lastFocus.focus && lastFocus.focus(); }

  function requestApply(i, opt) {
    confirmDialog(t("confirmText", { n: fmt(i.count), name: source().name }), () => {
      const okBtn = $("#dlgOk");
      okBtn.disabled = true; okBtn.innerHTML = `<span class="spinner" aria-hidden="true"></span> ${t("applying")}`;
      setTimeout(() => { closeDialog(); applyAndConfirm(i, opt); }, 1000);   // Represents about 1 second in the GOMS model.
    });
  }

  function applyAndConfirm(i, opt) {
    const before = qualityScore(state.issues);
    const prev = { data: state.data, issues: state.issues };
    const { data } = applyFix(state.data, i, opt);
    // Scan the updated data and preserve the user's decisions on the other issues.
    const fresh = scan(data), keep = Object.fromEntries(state.issues.map(x => [x.id, x]));
    const next = state.issues.map(old => {
      if (old.id === i.id) return { ...old, status: "resolved" };
      const now = fresh.find(f => f.id === old.id);
      if (!now) return old.status === "open" ? { ...old, status: "resolved" } : old;
      return { ...now, status: old.status === "rejected" ? "rejected" : old.status };
    });
    fresh.forEach(f => { if (!keep[f.id]) next.push(f); });
    state.data = data; source().data = data; state.issues = next;
    state.last = { ...prev, scoreBefore: before, scoreAfter: qualityScore(next), issueId: i.id };
    state.issueId = i.id; go("done");
  }

  function undo() {
    if (!state.last) return;
    state.data = state.last.data; source().data = state.last.data; state.issues = state.last.issues;
    state.last = null; toast(t("undone")); go("dashboard");
  }

  function reject() {
    state.issues = state.issues.map(x => x.id === state.issueId ? { ...x, status: "rejected" } : x);
    toast(t("rejectedMsg")); go("dashboard");
  }

  function readEdit() {
    const i = issue(), o = state.opt, box = $("#editBox"); if (!box) return;
    if (i.type === "Missing") { o.mode = box.querySelector("input[name=mode]:checked").value; o.value = $("#fillVal").value.trim() || "unknown"; }
    if (i.type === "Duplicate") o.keep = box.querySelector("input[name=keep]:checked").value;
    if (i.type === "Inconsistent") {
      const keys = Object.keys(o.mapping);
      box.querySelectorAll("[data-map]").forEach(inp => { o.mapping[keys[+inp.dataset.map]] = inp.value; });
    }
  }

  function upload(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const data = parseCSV(String(reader.result));
      if (!data) return toast(t("badCsv"));
      state.uploaded = { id: "upload", name: file.name, kind: "file", meta: { rows: data.rows.length }, data, build: () => data };
      state.sourceId = "upload"; render();
    };
    reader.readAsText(file);
  }

  // Event handlers
  $("#screen").addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || el.disabled) return;
    const act = el.dataset.act;
    if (act === "pick") { state.sourceId = el.dataset.id; remember(); render(); }
    if (act === "scan") startScan();
    if (act === "rescan") rescan();
    if (act === "open") openIssue(el.dataset.id);
    if (act === "quickAccept") {           // GOMS Design 2: allow acceptance directly from the dashboard.
      e.stopPropagation(); state.issueId = el.dataset.id;
      const i = issue(); requestApply(i, JSON.parse(JSON.stringify(i.fix)));
    }
    if (act === "toFix") toFix();
    if (act === "accept") requestApply(issue(), state.opt);
    if (act === "edit") { if (state.editOpen) readEdit(); state.editOpen = !state.editOpen; render(); }
    if (act === "applyEdit") { readEdit(); requestApply(issue(), state.opt); }
    if (act === "reject") reject();
    if (act === "undo") undo();
    if (act === "back") go("dashboard");
  });
  $("#screen").addEventListener("keydown", e => {
    const card = e.target.closest("[data-act=open]");
    if (card && e.target === card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openIssue(card.dataset.id); }
  });
  $("#screen").addEventListener("change", e => {
    if (e.target.id === "filter") { state.filter = e.target.value; remember(); render(); }
    if (e.target.id === "fileIn" && e.target.files[0]) upload(e.target.files[0]);
    if (e.target.name === "mode") { readEdit(); render(); }
  });
  $("#crumbs").addEventListener("click", e => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    if (b.dataset.go === "fix") return toFix();
    go(b.dataset.go);
  });
  $("#viewSeg").addEventListener("click", e => {
    const b = e.target.closest("[data-view]"); if (!b) return;
    if (state.editOpen) readEdit();
    state.view = b.dataset.view; remember(); render();
  });
  $("#langBtn").addEventListener("click", () => {
    if (state.editOpen) readEdit();
    LANG = LANG === "en" ? "ar" : "en"; remember(); render();
  });
  $("#dlgCancel").addEventListener("click", closeDialog);
  $("#dlgOk").addEventListener("click", () => onConfirm && onConfirm());
  document.addEventListener("keydown", e => {        // Keyboard controls for the confirmation dialog; Enter represents K in GOMS Design 2.
    if ($("#overlay").hidden) return;
    if (e.key === "Escape" && !$("#dlgOk").disabled) { e.preventDefault(); closeDialog(); }
    if (e.key === "Enter" && !$("#dlgOk").disabled && document.activeElement !== $("#dlgCancel")) { e.preventDefault(); onConfirm && onConfirm(); }
    if (e.key === "Tab") {                               // Keep keyboard focus inside the dialog.
      const f = [$("#dlgCancel"), $("#dlgOk")], i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + 1) % 2].focus();
    }
  });

  render();
}
