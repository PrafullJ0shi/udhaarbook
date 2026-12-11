// Money is stored as integer paise so sums never drift.
export function toPaise(rupees) {
  return Math.round(Number(rupees) * 100);
}

export function formatINR(paise, { sign = false } = {}) {
  const neg = paise < 0;
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const frac = abs % 100;
  // Indian digit grouping: 12,34,567
  let s = String(rupees);
  if (s.length > 3) {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    s = rest + "," + last3;
  }
  if (frac) s += "." + String(frac).padStart(2, "0");
  const prefix = neg ? "-" : sign && paise > 0 ? "+" : "";
  return `${prefix}\u20B9${s}`;
}
