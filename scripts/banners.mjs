// Renders docs/assets banners and social preview with headless Chrome. Needs Chrome only.
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const CHROME = process.env.CHROME || "/usr/bin/google-chrome";
const themes = {
  light: { paper: "#FAF7F0", ink: "#1E1B16", muted: "#675F52", rule: "#D8D1BF", accent: "#B3261E" },
  dark: { paper: "#17150F", ink: "#EDE8DB", muted: "#A39B8A", rule: "#3A352A", accent: "#E8776F" },
};
const font = (f) => `file://${root}/fonts/${f}`;

function page(t, w, h, big) {
  return `<!doctype html><meta charset=utf-8><style>
@font-face{font-family:F;font-weight:600;src:url(${font("fraunces-latin-600-normal.woff2")})}
@font-face{font-family:F;font-weight:400;src:url(${font("fraunces-latin-400-normal.woff2")})}
@font-face{font-family:M;font-weight:500;src:url(${font("ibm-plex-mono-latin-500-normal.woff2")})}
html,body{margin:0}
body{width:${w}px;height:${h}px;background:${t.paper};color:${t.ink};position:relative;overflow:hidden;
 background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 55px,${t.rule} 55px,${t.rule} 56px)}
.margin{position:absolute;left:96px;top:0;bottom:0;width:3px;background:${t.accent}}
.c{position:absolute;left:144px;top:${big ? 150 : 62}px}
h1{font:600 ${big ? 136 : 96}px/1 F;margin:0;letter-spacing:-.01em}
p{font:400 ${big ? 36 : 28}px/1.4 F;color:${t.muted};margin:${big ? 28 : 16}px 0 0;max-width:900px}
.row{font:500 ${big ? 26 : 20}px/1 M;margin-top:${big ? 56 : 28}px;display:flex;gap:40px;color:${t.ink}}
.row span:last-child{color:${t.accent}}
</style><body><div class=margin></div><div class=c><h1>udhaarbook</h1>
<p>A credit ledger for small shops. Works offline, takes Hindi and English voice, sends UPI reminders.</p>
<div class=row><span>Ramesh 200 sugar</span><span>owed 1,450</span></div></div></body>`;
}
mkdirSync(`${root}/docs/assets`, { recursive: true });
const jobs = [["banner-light", "light", 1280, 336, false], ["banner-dark", "dark", 1280, 336, false], ["social-preview", "light", 1280, 640, true]];
for (const [name, th, w, h, big] of jobs) {
  const html = `${root}/docs/assets/.${name}.html`;
  writeFileSync(html, page(themes[th], w, h, big));
  execFileSync(CHROME, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--window-size=${w},${h}`, `--screenshot=${root}/docs/assets/${name}.png`, `file://${html}`], { stdio: "ignore" });
}
console.log("banners written");
