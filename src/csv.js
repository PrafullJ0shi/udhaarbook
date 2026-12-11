// CSV export and import. Cells that start with = + - @ are prefixed with a quote so a
// spreadsheet never runs them as a formula.
import { statement, addCustomer, addEntry, findCustomerByName, emptyBook } from "./ledger.js";

const HEADER = ["customer", "phone", "date", "type", "amount_inr", "note", "balance_after_inr"];

function safe(v) {
  const s = String(v ?? "");
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function cell(v) {
  const s = safe(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const inr = (p) => (p / 100).toFixed(2);

export function exportCsv(book) {
  const rows = [HEADER.join(",")];
  for (const c of book.customers) {
    for (const e of statement(book, c.id)) {
      rows.push(
        [c.name, c.phone, new Date(e.at).toISOString(), e.type, inr(e.amountPaise), e.note, inr(e.balancePaise)].map(cell).join(","),
      );
    }
  }
  return rows.join("\r\n") + "\r\n";
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); cur = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else cur += ch;
  }
  row.push(cur);
  if (row.some((x) => x !== "")) rows.push(row);
  return rows;
}

const unsafe = (s) => (s.startsWith("'") && /^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s);

// Import entries from a file produced by exportCsv (merges into the given book).
export function importCsv(book, text) {
  const rows = parseCsv(text.replace(/^\uFEFF/, ""));
  if (!rows.length || rows[0].join(",") !== HEADER.join(",")) throw new Error("Not a udhaarbook CSV file");
  let added = 0;
  for (const r of rows.slice(1)) {
    if (r.length < 6) throw new Error("Row has too few columns");
    const [name, phone, date, type, amount, note] = r.map(unsafe);
    let c = findCustomerByName(book, name) ?? addCustomer(book, { name, phone });
    const at = Date.parse(date);
    const paise = Math.round(parseFloat(amount) * 100);
    if (!Number.isFinite(at)) throw new Error("Bad date: " + date);
    addEntry(book, { customerId: c.id, type, amountPaise: paise, note, at });
    added += 1;
  }
  return added;
}

export { emptyBook };
