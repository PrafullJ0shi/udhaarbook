import test from "node:test";
import assert from "node:assert/strict";
import { parseEntry, tokenize, matchCustomer } from "../src/voice.js";
import { findAmount } from "../src/numbers.js";

const customers = [
  { id: "1", name: "Ramesh" },
  { id: "2", name: "Sita Devi" },
  { id: "3", name: "रमेश" },
  { id: "4", name: "Mohan" },
];
const amt = (s) => findAmount(tokenize(s))?.value;

test("amounts: digits, symbols, commas, decimals", () => {
  assert.equal(amt("200 rupees"), 200);
  assert.equal(amt("₹1,250"), 1250);
  assert.equal(amt("paid 99.50"), 99.5);
  assert.equal(amt("रुपये ४५०"), 450);
});

test("amounts: English number words", () => {
  assert.equal(amt("two hundred fifty rupees"), 250);
  assert.equal(amt("one hundred and fifty"), 150);
  assert.equal(amt("two thousand five hundred"), 2500);
  assert.equal(amt("one lakh"), 100000);
});

test("amounts: Hindi number words", () => {
  assert.equal(amt("दो सौ पचास रुपये"), 250);
  assert.equal(amt("पांच सौ"), 500);
  assert.equal(amt("पाँच सौ"), 500);
  assert.equal(amt("डेढ़ सौ"), 150);
  assert.equal(amt("ढाई सौ"), 250);
  assert.equal(amt("एक हज़ार दो सौ"), 1200);
  assert.equal(amt("निन्यानवे"), 99);
  assert.equal(amt("सौ रुपये"), 100);
});

test("no amount returns null amount", () => {
  assert.equal(parseEntry("Ramesh took sugar", customers).amountPaise, null);
});

test("English credit with known customer and note", () => {
  const r = parseEntry("Ramesh took 200 rupees of sugar", customers);
  assert.equal(r.type, "credit");
  assert.equal(r.amountPaise, 20000);
  assert.equal(r.customer.id, "1");
  assert.equal(r.note, "sugar");
});

test("English payment", () => {
  const r = parseEntry("Mohan paid 500", customers);
  assert.equal(r.type, "payment");
  assert.equal(r.amountPaise, 50000);
  assert.equal(r.customer.id, "4");
});

test("two-word customer name", () => {
  const r = parseEntry("sita devi bought milk for 60", customers);
  assert.equal(r.customer.id, "2");
  assert.equal(r.type, "credit");
  assert.equal(r.amountPaise, 6000);
  assert.equal(r.note, "milk");
});

test("Hindi credit", () => {
  const r = parseEntry("रमेश ने 200 रुपये उधार लिए", customers);
  assert.equal(r.type, "credit");
  assert.equal(r.amountPaise, 20000);
  assert.equal(r.customer.id, "3");
});

test("Hindi payment", () => {
  const r = parseEntry("रमेश ने 500 रुपये जमा किए", customers);
  assert.equal(r.type, "payment");
  assert.equal(r.amountPaise, 50000);
  const r2 = parseEntry("रमेश ने दो सौ रुपये दिए", customers);
  assert.equal(r2.type, "payment");
  assert.equal(r2.amountPaise, 20000);
});

test("Hindi: उधार दिए is credit (shop gave on credit)", () => {
  const r = parseEntry("रमेश को 300 रुपये उधार दिए", customers);
  assert.equal(r.type, "credit");
});

test("Hinglish payment", () => {
  const r = parseEntry("Ramesh ne 150 jama kiye", customers);
  assert.equal(r.type, "payment");
  assert.equal(r.amountPaise, 15000);
  assert.equal(parseEntry("Mohan ne 100 ka sabun liya", customers).type, "credit");
});

test("unknown customer: proposes a name", () => {
  const r = parseEntry("Kavita took 80 rupees tea", customers);
  assert.equal(r.customer, null);
  assert.equal(r.spokenName, "Kavita");
  assert.equal(r.note, "tea");
});

test("typo match within one edit, ambiguity refused", () => {
  assert.equal(matchCustomer(customers, "Ramsh")?.id, "1");
  assert.equal(matchCustomer(customers, "Zzzz"), null);
  assert.equal(matchCustomer(customers, "Sita")?.id, "2");
});

test("empty input", () => {
  assert.equal(parseEntry("   ", customers), null);
});
