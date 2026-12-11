// Pure ledger model. No DOM, no storage: everything here is testable in Node.
import { toPaise } from "./money.js";

export const CREDIT = "credit"; // goods given on udhaar: customer owes more
export const PAYMENT = "payment"; // customer paid: customer owes less

export function emptyBook() {
  return { version: 1, shop: { name: "", upi: "" }, customers: [], entries: [] };
}

let counter = 0;
export function newId(prefix = "id") {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function addCustomer(book, { name, phone = "" }, now = Date.now()) {
  const clean = String(name ?? "").trim().replace(/\s+/g, " ");
  if (!clean) throw new Error("Customer name is required");
  if (findCustomerByName(book, clean)) throw new Error("A customer with this name already exists");
  const c = { id: newId("c"), name: clean, phone: String(phone).replace(/[^\d+]/g, ""), createdAt: now };
  book.customers.push(c);
  return c;
}

export function findCustomerByName(book, name) {
  const n = name.trim().toLowerCase();
  return book.customers.find((c) => c.name.toLowerCase() === n) ?? null;
}

export function addEntry(book, { customerId, type, amountPaise, note = "", at = Date.now() }) {
  if (!book.customers.some((c) => c.id === customerId)) throw new Error("Unknown customer");
  if (type !== CREDIT && type !== PAYMENT) throw new Error("Entry type must be credit or payment");
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) throw new Error("Amount must be greater than zero");
  if (amountPaise > 100_000_000_00) throw new Error("Amount is too large");
  const e = { id: newId("e"), customerId, type, amountPaise, note: String(note).trim(), at };
  book.entries.push(e);
  return e;
}

export function addEntryRupees(book, args) {
  return addEntry(book, { ...args, amountPaise: toPaise(args.amount) });
}

export function removeEntry(book, entryId) {
  const i = book.entries.findIndex((e) => e.id === entryId);
  if (i < 0) return false;
  book.entries.splice(i, 1);
  return true;
}

export function removeCustomer(book, customerId) {
  book.customers = book.customers.filter((c) => c.id !== customerId);
  book.entries = book.entries.filter((e) => e.customerId !== customerId);
}

// Positive: customer owes the shop. Negative: shop holds an advance.
export function balanceOf(book, customerId) {
  let b = 0;
  for (const e of book.entries) {
    if (e.customerId !== customerId) continue;
    b += e.type === CREDIT ? e.amountPaise : -e.amountPaise;
  }
  return b;
}

export function entriesFor(book, customerId) {
  return book.entries.filter((e) => e.customerId === customerId).sort((a, b) => b.at - a.at);
}

// Entries with a running balance after each one, oldest first.
export function statement(book, customerId) {
  let run = 0;
  return book.entries
    .filter((e) => e.customerId === customerId)
    .sort((a, b) => a.at - b.at)
    .map((e) => {
      run += e.type === CREDIT ? e.amountPaise : -e.amountPaise;
      return { ...e, balancePaise: run };
    });
}

export function summary(book) {
  let owed = 0;
  let advance = 0;
  let owing = 0;
  for (const c of book.customers) {
    const b = balanceOf(book, c.id);
    if (b > 0) {
      owed += b;
      owing += 1;
    } else if (b < 0) advance += -b;
  }
  return { owedPaise: owed, advancePaise: advance, owingCount: owing, customerCount: book.customers.length };
}

export function lastActivity(book, customerId) {
  let t = 0;
  for (const e of book.entries) if (e.customerId === customerId && e.at > t) t = e.at;
  return t || null;
}

// Customers sorted by what they owe, largest first; searchable by name or phone.
export function listCustomers(book, query = "") {
  const q = query.trim().toLowerCase();
  return book.customers
    .filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q))
    .map((c) => ({ ...c, balancePaise: balanceOf(book, c.id), last: lastActivity(book, c.id) }))
    .sort((a, b) => b.balancePaise - a.balancePaise || a.name.localeCompare(b.name));
}

export function validateBook(data) {
  if (!data || typeof data !== "object") throw new Error("Not a udhaarbook file");
  if (data.version !== 1) throw new Error("Unsupported version");
  if (!Array.isArray(data.customers) || !Array.isArray(data.entries)) throw new Error("Malformed book");
  const ids = new Set(data.customers.map((c) => c.id));
  for (const e of data.entries) {
    if (!ids.has(e.customerId)) throw new Error("Entry points to a missing customer");
    if (!Number.isInteger(e.amountPaise) || e.amountPaise <= 0) throw new Error("Bad amount in file");
    if (e.type !== CREDIT && e.type !== PAYMENT) throw new Error("Bad entry type in file");
  }
  return data;
}
