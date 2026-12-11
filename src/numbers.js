// Spoken and written amounts in English and Hindi -> number.
// Speech engines return digits most of the time, but number words appear too.

const DEV_DIGITS = "\u0966\u0967\u0968\u0969\u096A\u096B\u096C\u096D\u096E\u096F";

export function normalizeToken(t) {
  return t
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\u0966-\u096F]/g, (d) => String(DEV_DIGITS.indexOf(d)))
    .replace(/\u093C/g, "") // nukta: हज़ार -> हजार
    .replace(/\u0901/g, "\u0902") // chandrabindu -> anusvara: पाँच -> पांच
    .replace(/\u0945|\u0949/g, (m) => (m === "\u0945" ? "\u0947" : "\u094B"));
}

const EN = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
};

const HI_LIST =
  "एक दो तीन चार पांच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस " +
  "इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस " +
  "इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस " +
  "इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास " +
  "इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ " +
  "इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर " +
  "इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी " +
  "इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे " +
  "इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे";

const HI = {};
HI_LIST.split(" ").forEach((w, i) => (HI[normalizeToken(w)] = i + 1));
// common alternate spellings
Object.assign(HI, {
  [normalizeToken("पाँच")]: 5, [normalizeToken("छः")]: 6, [normalizeToken("छे")]: 6, [normalizeToken("पंद्रह")]: 15,
  [normalizeToken("शून्य")]: 0, [normalizeToken("अट्ठारह")]: 18, [normalizeToken("पचीस")]: 25,
});

// multipliers
const MULT = {
  hundred: 100, thousand: 1000, lakh: 100000, lakhs: 100000, lac: 100000, k: 1000,
  [normalizeToken("सौ")]: 100, [normalizeToken("हजार")]: 1000, [normalizeToken("हज़ार")]: 1000,
  [normalizeToken("लाख")]: 100000,
};
// "half-multiples": डेढ़ सौ = 150, ढाई सौ = 250
const HALF = { [normalizeToken("डेढ़")]: 1.5, [normalizeToken("डेढ")]: 1.5, [normalizeToken("ढाई")]: 2.5, [normalizeToken("अढ़ाई")]: 2.5 };

const NUM_RE = /^\d+(\.\d+)?$/;

export function isNumberToken(t) {
  return NUM_RE.test(t) || t in EN || t in HI || t in MULT || t in HALF;
}

// Evaluate a run of number tokens. Returns a number (rupees, may have decimals).
export function evalRun(tokens) {
  let total = 0;
  let cur = 0;
  for (const t of tokens) {
    if (NUM_RE.test(t)) cur += parseFloat(t);
    else if (t in HALF) cur += HALF[t];
    else if (t in EN) cur += EN[t];
    else if (t in HI) cur += HI[t];
    else if (t in MULT) {
      const m = MULT[t];
      if (m === 100) cur = (cur || 1) * 100;
      else {
        total += (cur || 1) * m;
        cur = 0;
      }
    }
  }
  return total + cur;
}

// Find the first run of consecutive number tokens in a token list.
// Returns { value, start, end } (end exclusive) or null.
export function findAmount(tokens) {
  let i = 0;
  while (i < tokens.length) {
    if (isNumberToken(tokens[i]) && !(tokens[i] === "k" || tokens[i] === "a")) {
      let j = i;
      while (j < tokens.length && isNumberToken(tokens[j])) j += 1;
      // "and" inside English numbers: "one hundred and fifty"
      while (tokens[j] === "and" && j + 1 < tokens.length && isNumberToken(tokens[j + 1])) {
        j += 1;
        while (j < tokens.length && isNumberToken(tokens[j])) j += 1;
      }
      const run = tokens.slice(i, j).filter((t) => t !== "and");
      const value = evalRun(run);
      if (value > 0) return { value, start: i, end: j };
    }
    i += 1;
  }
  return null;
}
