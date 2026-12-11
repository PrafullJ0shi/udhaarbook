// WCAG contrast ratios for the colour pairs in DESIGN.md. Exits 1 if any text pair is below 4.5.
const pairs = [
  ["light ink on paper", "#1E1B16", "#FAF7F0"],
  ["light muted on paper", "#675F52", "#FAF7F0"],
  ["light accent on paper", "#B3261E", "#FAF7F0"],
  ["light paper on accent (primary button)", "#FAF7F0", "#B3261E"],
  ["dark ink on paper", "#EDE8DB", "#17150F"],
  ["dark muted on paper", "#A39B8A", "#17150F"],
  ["dark accent on paper", "#E8776F", "#17150F"],
  ["dark paper on accent (primary button)", "#17150F", "#E8776F"],
  ["light muted on paper-2", "#675F52", "#F0ECE1"],
  ["dark muted on paper-2", "#A39B8A", "#211E16"],
];
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
let bad = 0;
for (const [name, fg, bg] of pairs) {
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  const r = (a + 0.05) / (b + 0.05);
  if (r < 4.5) bad++;
  console.log(`${r.toFixed(2).padStart(5)}  ${r >= 7 ? "AAA" : r >= 4.5 ? "AA " : "FAIL"}  ${name}`);
}
process.exit(bad ? 1 : 0);
