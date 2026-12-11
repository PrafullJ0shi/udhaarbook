// UPI payment link and reminder text. Nothing here sends anything: the shopkeeper
// copies or shares the text from their own phone.

export function isValidUpiId(id) {
  // handle@bank: 2-256 chars before @, letters digits . _ -
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/.test(String(id).trim());
}

export function buildUpiLink({ upi, name, amountPaise, note }) {
  if (!isValidUpiId(upi)) throw new Error("Enter a valid UPI ID such as shop@upi");
  const p = new URLSearchParams();
  p.set("pa", upi.trim());
  if (name) p.set("pn", name.trim());
  if (amountPaise > 0) p.set("am", (amountPaise / 100).toFixed(2));
  p.set("cu", "INR");
  if (note) p.set("tn", note.trim().slice(0, 80));
  // URLSearchParams encodes spaces as +; UPI apps expect %20.
  return "upi://pay?" + p.toString().replace(/\+/g, "%20");
}

const rupees = (p) => `\u20B9${(p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export function reminderMessage({ lang, shopName, customerName, balancePaise, upi, link }) {
  const amt = rupees(balancePaise);
  const shop = shopName || "our shop";
  if (lang === "hi") {
    return [
      `नमस्ते ${customerName} जी,`,
      `${shop} में आपका ${amt} बाकी है। जब सुविधा हो, कृपया चुका दें।`,
      upi ? `UPI से भुगतान: ${upi}` : "",
      link ? link : "",
      "धन्यवाद।",
    ].filter(Boolean).join("\n");
  }
  return [
    `Hello ${customerName},`,
    `This is a reminder from ${shop}: ${amt} is pending on your account. Please pay when convenient.`,
    upi ? `Pay by UPI: ${upi}` : "",
    link ? link : "",
    "Thank you.",
  ].filter(Boolean).join("\n");
}

export function whatsappUrl(phone, text) {
  const digits = String(phone || "").replace(/\D/g, "");
  const full = digits.length === 10 ? "91" + digits : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}
