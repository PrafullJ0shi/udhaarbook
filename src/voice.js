// Turn one spoken or typed sentence into a draft ledger entry.
// "Ramesh took 200 rupees of sugar"        -> credit, 20000 paise, name Ramesh, note sugar
// "रमेश ने 500 रुपये जमा किए"               -> payment, 50000 paise, name रमेश
import { normalizeToken, findAmount } from "./numbers.js";
import { CREDIT, PAYMENT } from "./ledger.js";

const PAYMENT_WORDS = [
  "diye", "diya", "paid", "pay", "payment", "returned", "return", "repaid", "received", "deposit", "deposited", "settled", "cleared",
  "jama", "jamaa", "chukaye", "chukaya", "wapas", "vapas", "bhugtan", "जमा", "चुकाए", "चुकाये", "चुका", "चुकाया", "वापस", "भुगतान", "पेमेंट", "लौटाए", "लौटाया", "दिए", "दिये", "दिया", "दे",
].map(normalizeToken);
// Strong payment words win over credit words. The weak ones (दिए, दिया) mean "gave" and
// are payment only when no credit word such as उधार is present.
const WEAK_PAYMENT = new Set(["diye", "diya", "दिए", "दिये", "दिया", "दे"].map(normalizeToken));
const CREDIT_WORDS = [
  "took", "take", "taken", "bought", "buy", "credit", "udhaar", "udhar", "borrowed", "owes", "on", "lene", "gaya",
  "liya", "liye", "khareeda", "kharida", "उधार", "उधारी", "लिया", "लिए", "लिये", "लेगए", "खरीदा", "बकाया",
].map(normalizeToken);

const STOP = new Set(
  [
    "rupees", "rupee", "rs", "inr", "₹", "of", "for", "the", "a", "an", "and", "to", "from", "his", "her", "on", "in", "add", "entry", "note",
    "ne", "ko", "ka", "ki", "ke", "se", "ne", "hai", "tha", "ho", "gaya", "kiya", "kar",
    "रुपये", "रुपए", "रुपया", "रु", "ने", "को", "का", "की", "के", "से", "है", "था", "थे", "ले", "गए", "गया", "किए", "किये", "किया", "कर", "में", "पर", "और", "का",
  ].map(normalizeToken),
);

export function tokenize(text) {
  return String(text)
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/\u20B9/g, " \u20B9 ")
    .split(/[\s,;:!?\u0964|]+/)
    .map((t) => normalizeToken(t).replace(/\.+$/, ""))
    .filter(Boolean);
}

function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

// Match a spoken name to an existing customer: exact, then first-word, then 1-edit typo.
export function matchCustomer(customers, spoken) {
  const s = normalizeToken(spoken).trim();
  if (!s) return null;
  const norm = customers.map((c) => ({ c, n: normalizeToken(c.name) }));
  const exact = norm.find((x) => x.n === s);
  if (exact) return exact.c;
  const first = norm.filter((x) => x.n.split(" ")[0] === s.split(" ")[0]);
  if (first.length === 1) return first[0].c;
  if (s.length >= 4) {
    const close = norm.filter((x) => editDistance(x.n, s) <= 1);
    if (close.length === 1) return close[0].c;
  }
  return null;
}

export function parseEntry(text, customers = []) {
  const tokens = tokenize(text);
  if (!tokens.length) return null;
  const amount = findAmount(tokens);

  const has = (list) => tokens.some((t) => list.includes(t));
  const strongPay = PAYMENT_WORDS.filter((w) => !WEAK_PAYMENT.has(w));
  const weakPay = [...WEAK_PAYMENT];
  const creditHit = has(CREDIT_WORDS.filter((w) => w !== "on"));
  let type = CREDIT;
  if (has(strongPay)) type = PAYMENT;
  else if (!creditHit && has(weakPay)) type = PAYMENT;

  // Name: try every customer first (spoken names may be 1-2 tokens), else leading words.
  const rest = tokens.filter((_, i) => !amount || i < amount.start || i >= amount.end);
  const keyword = new Set([...PAYMENT_WORDS, ...CREDIT_WORDS, ...STOP]);
  let customer = null;
  let nameTokens = [];
  for (const len of [3, 2, 1]) {
    for (let i = 0; i + len <= rest.length && !customer; i++) {
      const slice = rest.slice(i, i + len);
      if (slice.some((t) => keyword.has(t))) continue;
      const m = matchCustomer(customers, slice.join(" "));
      if (m) {
        customer = m;
        nameTokens = slice;
      }
    }
    if (customer) break;
  }
  let spokenName = customer ? customer.name : "";
  if (!customer) {
    // leading run of non-keyword words before the first keyword
    const lead = [];
    for (const t of rest) {
      if (keyword.has(t)) break;
      lead.push(t);
    }
    nameTokens = lead.slice(0, 2);
    spokenName = nameTokens.join(" ");
  }

  const used = new Set(nameTokens);
  const noteTokens = rest.filter((t) => !keyword.has(t) && !used.has(t));
  return {
    type,
    amountPaise: amount ? Math.round(amount.value * 100) : null,
    customer,
    spokenName: spokenName ? spokenName.replace(/(^|\s)\S/g, (m) => m.toUpperCase()) : "",
    note: noteTokens.join(" "),
    heard: String(text).trim(),
  };
}
