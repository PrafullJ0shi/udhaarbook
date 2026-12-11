// End-to-end smoke test in real Chrome. Not part of `npm test` (needs a browser).
//   npm i --no-save puppeteer-core ; npm run serve ; node e2e/smoke.mjs
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const URL_ = process.env.URL || "http://localhost:8080/";
const CHROME = process.env.CHROME || "/usr/bin/google-chrome";
const SHOTS = process.env.SHOTS || "docs/assets";
mkdirSync(SHOTS, { recursive: true });
const ok = (c, m) => { if (!c) { console.error("FAIL", m); process.exitCode = 1; } else console.log("ok  ", m); };

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 780, deviceScaleFactor: 2, isMobile: true });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(URL_, { waitUntil: "networkidle0" });

const typeEntry = async (text) => {
  await page.type("#quick", text);
  await page.keyboard.press("Enter");
  await page.waitForSelector("#d-amt");
};
const save = async () => { await page.click("dialog .primary"); await new Promise((r) => setTimeout(r, 200)); };

// settings
await page.goto(URL_ + "#/settings");
await page.type("#s-name", "Sharma General Store");
await page.type("#s-upi", "sharmastore@okhdfcbank");
await page.click(".row-actions .primary");
await page.goto(URL_ + "#/");
await page.reload({ waitUntil: "networkidle0" });

await typeEntry("Ramesh took 200 rupees of sugar");
ok((await page.$eval("#d-amt", (e) => e.value)) === "200", "typed entry parsed amount 200");
await save();
ok((await page.$eval("h1", (e) => e.textContent)) === "Ramesh", "new customer created and opened");
await typeEntry("paid 50");
await save();
ok((await page.$eval(".hero .big", (e) => e.textContent)) === "\u20B9150", "balance after credit 200, payment 50 is 150");
await page.goto(URL_ + "#/");
await typeEntry("सीता ने 300 रुपये उधार लिए");
ok((await page.$eval("#d-amt", (e) => e.value)) === "300", "Hindi sentence parsed amount 300");
await save();
await page.goto(URL_ + "#/");
await page.reload({ waitUntil: "networkidle0" });
ok((await page.$eval(".total .big", (e) => e.textContent)) === "\u20B9450", "total owed 450 after reload (persisted)");
await page.screenshot({ path: `${SHOTS}/screen-home.png` });

// reminder with QR
await page.click("ul.ledger a.line");
await page.screenshot({ path: `${SHOTS}/screen-customer.png` });
await page.goto(URL_ + "#/");
const links = await page.$$eval("ul.ledger a.line", (a) => a.map((x) => x.getAttribute("href")));
await page.goto(URL_ + links.find((_, i) => i === 0).replace("/c/", "/remind/"));
await page.waitForSelector(".qr svg");
const msg = await page.$eval("#msg", (e) => e.value);
ok(/upi:\/\/pay\?pa=sharmastore%40okhdfcbank/.test(msg) && /am=300\.00/.test(msg), "reminder has UPI link with exact amount");
await page.screenshot({ path: `${SHOTS}/screen-remind.png` });

// offline
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await new Promise((r) => setTimeout(r, 800));
await page.goto(URL_ + "#/");
await page.setOfflineMode(true);
await page.reload({ waitUntil: "load" });
ok((await page.$eval(".total .big", (e) => e.textContent)) === "\u20B9450", "app loads offline from service worker with data intact");
await page.setOfflineMode(false);

// CSV via settings is covered by unit tests; check no console errors
ok(errors.length === 0, "no console or page errors" + (errors.length ? ": " + errors.join(" | ") : ""));
await browser.close();
