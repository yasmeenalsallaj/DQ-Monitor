
// Sample data used by the prototype.
// Using a fixed seed keeps the generated data the same on each run.

function seeded(seed) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];

const FIRST = ["Omar", "Lina", "Ahmad", "Sara", "Yousef", "Rania", "Khaled", "Dana", "Ali", "Noor", "Hadi", "Maya"];
const LAST = ["Haddad", "Khoury", "Nasser", "Saleh", "Odeh", "Masri", "Jaber", "Hamdan", "Rahman", "Faris"];
const COUNTRIES = ["Jordan", "Saudi Arabia", "United Arab Emirates", "Egypt", "Qatar", "Kuwait"];
const PRODUCTS = [["Laptop", 820], ["Monitor", 190], ["Keyboard", 35], ["Mouse", 18], ["Headset", 60], ["Webcam", 45]];

function makeSales() {
  const rnd = seeded(2026);
  const columns = ["order_id", "customer_id", "customer_name", "email", "country", "product", "quantity", "unit_price", "order_date"];
  const rows = [];

  for (let i = 0; i < 12395; i++) {
    const f = pick(rnd, FIRST), l = pick(rnd, LAST), cid = 1000 + Math.floor(rnd() * 3000);
    const [p, price] = pick(rnd, PRODUCTS);
    const d = new Date(2026, Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 28));

    rows.push([
      String(50001 + i), "C" + cid, f + " " + l,
      (f + "." + l + cid).toLowerCase() + "@mail.com",
      pick(rnd, COUNTRIES), p, String(1 + Math.floor(rnd() * 5)), price.toFixed(2),
      d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"),
    ]);
  }

  // Missing email values.
  [18, 47, 103, 512, 1290, 2204, 3871, 5120, 6603, 8045, 9930, 11877].forEach(r => rows[r - 1][3] = "");

  // Different formats of country names.
  [[64, "jordan"], [311, "JORDAN"], [907, "KSA"], [1544, "Saudi arabia"], [2750, "UAE"], [4102, "U.A.E"], [7313, "egypt"], [10019, "Jordan "]]
    .forEach(([r, v]) => rows[r - 1][4] = v);

  // Duplicate records.
  [220, 1804, 4410, 7702, 9001].forEach(r => rows.push([...rows[r - 1]]));

  return { columns, rows };
}

function makeCustomers() {
  const rnd = seeded(77);
  const columns = ["customer_id", "full_name", "phone", "city", "segment", "created_at"];
  const cities = ["Amman", "Irbid", "Zarqa", "Aqaba", "Salt"];
  const rows = [];

  for (let i = 0; i < 2597; i++) {
    rows.push([
      "C" + (1000 + i),
      pick(rnd, FIRST) + " " + pick(rnd, LAST),
      "07" + (7 + Math.floor(rnd() * 3)) + String(Math.floor(rnd() * 1e7)).padStart(7, "0"),
      pick(rnd, cities),
      pick(rnd, ["Retail", "Corporate", "SME"]),
      "2025-0" + (1 + Math.floor(rnd() * 9)) + "-15"
    ]);
  }

  // Some customers have no phone number.
  [9, 33, 140, 288, 391, 502, 640, 713, 820, 999, 1100, 1201, 1333, 1460, 1589, 1702, 1850, 1977, 2105, 2230, 2401].forEach(r => rows[r][2] = "");

  // Inconsistent city names.
  [[5, "amman"], [77, "AMMAN"], [190, "Irbid "], [404, "irbid"], [818, "Zarqaa"], [1500, "amman"], [2300, "Aqaba "]].forEach(([r, v]) => rows[r][3] = v);

  // Add a few duplicate records.
  [12, 600, 1888].forEach(r => rows.push([...rows[r]]));

  return { columns, rows };
}

function makeOrders() {
  const rnd = seeded(31);
  const columns = ["order_id", "status", "quantity", "ship_city", "ship_date"];
  const rows = [];

  for (let i = 0; i < 3098; i++) {
    rows.push([
      String(9000 + i),
      pick(rnd, ["Shipped", "Delivered", "Pending", "Cancelled"]),
      String(1 + Math.floor(rnd() * 9)),
      pick(rnd, ["Amman", "Irbid", "Zarqa"]),
      "2026-1" + Math.floor(rnd() * 2) + "-0" + (1 + Math.floor(rnd() * 9))
    ]);
  }

  // Missing quantity values.
  [3, 150, 470, 900, 1230, 1777, 2020, 2500, 3011].forEach(r => rows[r][2] = "");

  // Missing shipping dates.
  [44, 1000, 2222, 3050].forEach(r => rows[r][4] = "");

  // Different formats of order statuses.
  [[10, "shipped"], [220, "SHIPPED"], [800, "Delivered "], [1400, "delivered"], [2100, "pending"], [2900, "Canceled"]].forEach(([r, v]) => rows[r][1] = v);

  // Duplicate records.
  [70, 1600].forEach(r => rows.push([...rows[r]]));

  return { columns, rows };
}

// Data sources shown on the Data Sources screen.
// Each source is loaded when the user starts a scan.
const SOURCES = [
  { id: "sales", name: "sales_2026.csv", kind: "file", meta: { rows: 12400 }, build: makeSales },
  { id: "customers", name: "customers_db", kind: "db", meta: { tables: 8 }, build: makeCustomers },
  { id: "orders", name: "orders.xlsx", kind: "file", meta: { rows: 3100 }, build: makeOrders },
];

// Read CSV content and handle quoted values and commas inside fields.
function parseCSV(text) {
  const out = [];
  let row = [], cell = "", q = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];

    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        q = false;
      } else {
        cell += c;
      }
    } else if (c === '"') {
      q = true;
    } else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;

      row.push(cell);
      out.push(row);
      row = [];
      cell = "";
    } else {
      cell += c;
    }
  }

  if (cell !== "" || row.length) {
    row.push(cell);
    out.push(row);
  }

  const clean = out.filter(r => r.some(v => v.trim() !== ""));

  if (clean.length < 2) return null;

  const columns = clean[0].map(c => c.trim());
  const rows = clean.slice(1).map(r => columns.map((_, i) => r[i] ?? ""));

  return { columns, rows };
}
