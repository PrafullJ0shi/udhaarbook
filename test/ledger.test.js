import test from "node:test";
import assert from "node:assert/strict";
import { emptyBook, addCustomer, addEntry, addEntryRupees, balanceOf, statement, summary, listCustomers, removeEntry, removeCustomer, validateBook, CREDIT, PAYMENT } from "../src/ledger.js";
import { formatINR, toPaise } from "../src/money.js";

function sample() {
  const b = emptyBook();
  const r = addCustomer(b, { name: "Ramesh", phone: "98765 43210" });
  const s = addCustomer(b, { name: "Sita" });
  return { b, r, s };
}

test("balance is credits minus payments", () => {
  const { b, r } = sample();
  addEntryRupees(b, { customerId: r.id, type: CREDIT, amount: 200.5 });
  addEntryRupees(b, { customerId: r.id, type: CREDIT, amount: 99.5 });
  addEntryRupees(b, { customerId: r.id, type: PAYMENT, amount: 100 });
  assert.equal(balanceOf(b, r.id), 20000);
});

test("integer paise: 0.1 + 0.2 does not drift", () => {
  const { b, r } = sample();
  addEntryRupees(b, { customerId: r.id, type: CREDIT, amount: 0.1 });
  addEntryRupees(b, { customerId: r.id, type: CREDIT, amount: 0.2 });
  assert.equal(balanceOf(b, r.id), 30);
});

test("rejects bad entries", () => {
  const { b, r } = sample();
  assert.throws(() => addEntry(b, { customerId: r.id, type: CREDIT, amountPaise: 0 }));
  assert.throws(() => addEntry(b, { customerId: r.id, type: CREDIT, amountPaise: 1.5 }));
  assert.throws(() => addEntry(b, { customerId: "nope", type: CREDIT, amountPaise: 100 }));
  assert.throws(() => addEntry(b, { customerId: r.id, type: "gift", amountPaise: 100 }));
});

test("duplicate and empty customer names are rejected", () => {
  const { b } = sample();
  assert.throws(() => addCustomer(b, { name: "  ramesh " }));
  assert.throws(() => addCustomer(b, { name: "   " }));
});

test("statement has running balance, oldest first", () => {
  const { b, r } = sample();
  addEntry(b, { customerId: r.id, type: CREDIT, amountPaise: 50000, at: 1 });
  addEntry(b, { customerId: r.id, type: PAYMENT, amountPaise: 20000, at: 2 });
  addEntry(b, { customerId: r.id, type: CREDIT, amountPaise: 5000, at: 3 });
  assert.deepEqual(statement(b, r.id).map((x) => x.balancePaise), [50000, 30000, 35000]);
});

test("summary and sort by amount owed; advance is tracked separately", () => {
  const { b, r, s } = sample();
  addEntry(b, { customerId: r.id, type: CREDIT, amountPaise: 10000 });
  addEntry(b, { customerId: s.id, type: PAYMENT, amountPaise: 2500 });
  assert.deepEqual(summary(b), { owedPaise: 10000, advancePaise: 2500, owingCount: 1, customerCount: 2 });
  assert.equal(listCustomers(b)[0].name, "Ramesh");
  assert.equal(listCustomers(b, "9876543210").length, 1);
  assert.equal(listCustomers(b, "sit")[0].name, "Sita");
});

test("remove entry and customer", () => {
  const { b, r } = sample();
  const e = addEntry(b, { customerId: r.id, type: CREDIT, amountPaise: 100 });
  assert.equal(removeEntry(b, e.id), true);
  assert.equal(removeEntry(b, e.id), false);
  addEntry(b, { customerId: r.id, type: CREDIT, amountPaise: 100 });
  removeCustomer(b, r.id);
  assert.equal(b.entries.length, 0);
  assert.equal(b.customers.length, 1);
});

test("validateBook accepts good data and rejects bad", () => {
  const { b, r } = sample();
  addEntry(b, { customerId: r.id, type: CREDIT, amountPaise: 100 });
  assert.ok(validateBook(JSON.parse(JSON.stringify(b))));
  assert.throws(() => validateBook({ version: 2 }));
  b.entries[0].customerId = "ghost";
  assert.throws(() => validateBook(b));
});

test("formatINR uses Indian grouping", () => {
  assert.equal(formatINR(0), "\u20B90");
  assert.equal(formatINR(99900), "\u20B9999");
  assert.equal(formatINR(123456700), "\u20B912,34,567");
  assert.equal(formatINR(50050), "\u20B9500.50");
  assert.equal(formatINR(-2500), "-\u20B925");
  assert.equal(toPaise("12.34"), 1234);
});
