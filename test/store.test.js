import test from "node:test";
import assert from "node:assert/strict";
import { loadBook, saveBook, clearBook } from "../src/store.js";
import { emptyBook, addCustomer } from "../src/ledger.js";

function fake() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m };
}

test("save then load round trip", () => {
  const s = fake();
  const b = emptyBook();
  addCustomer(b, { name: "Ramesh" });
  saveBook(b, s);
  assert.equal(loadBook(s).customers[0].name, "Ramesh");
});

test("empty storage gives empty book; clear removes", () => {
  const s = fake();
  assert.equal(loadBook(s).customers.length, 0);
  saveBook(emptyBook(), s);
  clearBook(s);
  assert.equal(s.getItem("udhaarbook.v1"), null);
});

test("corrupt data is preserved under a side key, app starts empty", () => {
  const s = fake();
  s.setItem("udhaarbook.v1", "{not json");
  assert.equal(loadBook(s).customers.length, 0);
  assert.ok([...s.m.keys()].some((k) => k.startsWith("udhaarbook.v1.corrupt.")));
});
