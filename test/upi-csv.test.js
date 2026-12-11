import test from "node:test";
import assert from "node:assert/strict";
import { buildUpiLink, isValidUpiId, reminderMessage, whatsappUrl } from "../src/upi.js";
import { exportCsv, importCsv, parseCsv } from "../src/csv.js";
import { emptyBook, addCustomer, addEntry, balanceOf } from "../src/ledger.js";

test("UPI id validation", () => {
  assert.ok(isValidUpiId("ramshop@okhdfcbank"));
  assert.ok(isValidUpiId("9876543210@paytm"));
  assert.ok(!isValidUpiId("no-at-sign"));
  assert.ok(!isValidUpiId("a@b"));
  assert.ok(!isValidUpiId("x y@upi"));
});

test("UPI link carries amount with two decimals and encodes spaces", () => {
  const l = buildUpiLink({ upi: "ram@upi", name: "Ram General Store", amountPaise: 123450, note: "Udhaar balance" });
  assert.equal(l, "upi://pay?pa=ram%40upi&pn=Ram%20General%20Store&am=1234.50&cu=INR&tn=Udhaar%20balance");
  assert.throws(() => buildUpiLink({ upi: "bad", amountPaise: 100 }));
});

test("reminder in English and Hindi includes amount, UPI id and link", () => {
  const base = { shopName: "Ram Store", customerName: "Sita", balancePaise: 123400, upi: "ram@upi", link: "upi://pay?x" };
  const en = reminderMessage({ ...base, lang: "en" });
  assert.match(en, /₹1,234 is pending/);
  assert.match(en, /ram@upi/);
  const hi = reminderMessage({ ...base, lang: "hi" });
  assert.match(hi, /₹1,234 बाकी/);
  assert.match(hi, /upi:\/\/pay/);
});

test("whatsapp url adds India code to 10-digit numbers", () => {
  assert.match(whatsappUrl("98765 43210", "hi there"), /^https:\/\/wa\.me\/919876543210\?text=hi%20there$/);
});

function book() {
  const b = emptyBook();
  const c = addCustomer(b, { name: 'Ram, "Kirana"', phone: "9999999999" });
  addEntry(b, { customerId: c.id, type: "credit", amountPaise: 25050, note: "=SUM(A1)", at: 1700000000000 });
  addEntry(b, { customerId: c.id, type: "payment", amountPaise: 5000, note: "line\nbreak", at: 1700000100000 });
  return { b, c };
}

test("CSV export escapes quotes, commas, newlines and formula cells", () => {
  const { b } = book();
  const csv = exportCsv(b);
  assert.match(csv, /"Ram, ""Kirana"""/);
  assert.match(csv, /'=SUM\(A1\)/);
  assert.match(csv, /"line\nbreak"/);
  assert.equal(parseCsv(csv).length, 3);
});

test("CSV round trip preserves balance and notes", () => {
  const { b, c } = book();
  const csv = exportCsv(b);
  const b2 = emptyBook();
  assert.equal(importCsv(b2, csv), 2);
  assert.equal(balanceOf(b2, b2.customers[0].id), balanceOf(b, c.id));
  assert.equal(b2.entries[0].note, "=SUM(A1)");
  assert.equal(b2.entries[1].note, "line\nbreak");
});

test("import rejects foreign files", () => {
  assert.throws(() => importCsv(emptyBook(), "a,b,c\n1,2,3\n"));
});
