import { loadBook, saveBook, clearBook } from "./src/store.js";
import {
  addCustomer, addEntry, removeEntry, removeCustomer, balanceOf, statement, summary, listCustomers,
  emptyBook, validateBook, CREDIT, PAYMENT,
} from "./src/ledger.js";
import { formatINR, toPaise } from "./src/money.js";
import { parseEntry } from "./src/voice.js";
import { buildUpiLink, reminderMessage, whatsappUrl, isValidUpiId } from "./src/upi.js";
import { exportCsv, importCsv } from "./src/csv.js";
import { qrcode } from "./vendor/qrcode.mjs";

let book = loadBook();
const app = document.getElementById("app");
const dlg = document.getElementById("dlg");
let voiceLang = localStorage.getItem("udhaarbook.voiceLang") || "hi-IN";
let remindLang = "en";

// ---------- helpers ----------
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) if (k != null) el.append(k);
  return el;
}
const save = () => saveBook(book);
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove("on"), 2600);
}
const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const fmtDate = (t) => dateFmt.format(new Date(t));

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h("a", { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- voice ----------
const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
function quickBar({ customerId, onDone }) {
  const input = h("input", { type: "text", id: "quick", placeholder: customerId ? "200 sugar  /  paid 500" : "Ramesh took 200 sugar", autocomplete: "off", "aria-label": "Type an entry" });
  const submit = () => {
    const text = input.value.trim();
    if (!text) return;
    const draft = parseEntry(text, book.customers);
    if (!draft) return;
    if (customerId) draft.customer = book.customers.find((c) => c.id === customerId);
    openDraft(draft, onDone);
  };
  input.addEventListener("keydown", (e) => e.key === "Enter" && submit());
  let rec = null;
  const mic = h("button", {
    class: "btn mic", type: "button", "aria-pressed": "false", "aria-label": "Speak an entry",
    onclick: () => {
      if (!SR) return toast("Voice needs Chrome or Edge. You can type instead.");
      if (rec) return rec.stop();
      rec = new SR();
      rec.lang = voiceLang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      mic.setAttribute("aria-pressed", "true");
      rec.onresult = (ev) => { input.value = ev.results[0][0].transcript; submit(); };
      rec.onerror = (ev) => toast(ev.error === "not-allowed" ? "Microphone permission is blocked." : ev.error === "network" ? "Voice needs internet. Type instead." : "Could not hear that. Try again.");
      rec.onend = () => { rec = null; mic.setAttribute("aria-pressed", "false"); };
      rec.start();
    },
  }, "Mic");
  const lang = h("select", { "aria-label": "Voice language", style: "width:96px;flex:none;padding:0 8px", onchange: (e) => { voiceLang = e.target.value; localStorage.setItem("udhaarbook.voiceLang", voiceLang); } },
    h("option", { value: "hi-IN", selected: voiceLang === "hi-IN" }, "हिन्दी"),
    h("option", { value: "en-IN", selected: voiceLang === "en-IN" }, "English"));
  return h("div", {},
    h("div", { class: "quick" }, input, lang, mic, h("button", { class: "btn", type: "button", onclick: submit }, "Add")),
    h("p", { class: "muted hint" }, SR ? "Say: “Ramesh ne 200 rupaye udhaar liye” or “Ramesh took 200 sugar”." : "Voice is not available in this browser. Typing works the same way."));
}

// Confirmation dialog: the app never saves a guessed entry without showing it first.
function openDraft(draft, onDone) {
  const sel = h("select", { id: "d-cust" },
    h("option", { value: "" }, draft.customer ? "Choose customer" : `New customer: ${draft.spokenName || "(name)"}`),
    ...book.customers.map((c) => h("option", { value: c.id, selected: draft.customer?.id === c.id }, c.name)));
  const nameIn = h("input", { id: "d-name", value: draft.spokenName || "", placeholder: "New customer name" });
  const amt = h("input", { id: "d-amt", inputmode: "decimal", value: draft.amountPaise ? String(draft.amountPaise / 100) : "", placeholder: "Amount in rupees" });
  const note = h("input", { id: "d-note", value: draft.note || "", placeholder: "Item, optional" });
  let type = draft.type;
  const seg = h("div", { class: "seg", role: "group", "aria-label": "Entry type" });
  const paint = () => {
    seg.replaceChildren(
      h("button", { type: "button", "aria-pressed": String(type === CREDIT), onclick: () => { type = CREDIT; paint(); } }, "Gave on credit"),
      h("button", { type: "button", "aria-pressed": String(type === PAYMENT), onclick: () => { type = PAYMENT; paint(); } }, "Got payment"));
  };
  paint();
  const err = h("p", { class: "owed", role: "alert" });
  const save1 = () => {
    try {
      let id = sel.value;
      if (!id) id = addCustomer(book, { name: nameIn.value }).id;
      const paise = toPaise(amt.value);
      addEntry(book, { customerId: id, type, amountPaise: paise, note: note.value });
      save();
      dlg.close();
      toast("Saved");
      if (onDone) onDone(id); else location.hash = `#/c/${id}`;
      render();
    } catch (e) { err.textContent = e.message; }
  };
  dlg.replaceChildren(
    h("h2", {}, "Check this entry"),
    draft.heard ? h("div", { class: "draft" }, `Heard: “${draft.heard}”`) : "",
    h("label", { for: "d-cust" }, "Customer"), sel,
    h("label", { for: "d-name" }, "Or new customer"), nameIn,
    seg,
    h("label", { for: "d-amt" }, "Amount (₹)"), amt,
    h("label", { for: "d-note" }, "Note"), note,
    err,
    h("div", { class: "row-actions" },
      h("button", { class: "btn", type: "button", onclick: () => dlg.close() }, "Cancel"),
      h("button", { class: "btn primary", type: "button", onclick: save1 }, "Save entry")));
  dlg.showModal();
  (draft.amountPaise ? note : amt).focus();
}

function openAddCustomer() {
  const name = h("input", { id: "n-name", placeholder: "Name" });
  const phone = h("input", { id: "n-phone", inputmode: "tel", placeholder: "Phone, optional" });
  const err = h("p", { class: "owed", role: "alert" });
  dlg.replaceChildren(
    h("h2", {}, "New customer"),
    h("label", { for: "n-name" }, "Name"), name,
    h("label", { for: "n-phone" }, "Phone"), phone, err,
    h("div", { class: "row-actions" },
      h("button", { class: "btn", type: "button", onclick: () => dlg.close() }, "Cancel"),
      h("button", { class: "btn primary", type: "button", onclick: () => {
        try { const c = addCustomer(book, { name: name.value, phone: phone.value }); save(); dlg.close(); location.hash = `#/c/${c.id}`; }
        catch (e) { err.textContent = e.message; }
      } }, "Add customer")));
  dlg.showModal();
  name.focus();
}

// ---------- views ----------
function viewHome() {
  const s = summary(book);
  const q = h("input", { type: "search", placeholder: "Search name or phone", "aria-label": "Search customers" });
  const list = h("ul", { class: "ledger" });
  const paint = () => {
    const rows = listCustomers(book, q.value);
    list.replaceChildren(...rows.map((c) =>
      h("li", {}, h("a", { class: "line", href: `#/c/${c.id}` },
        h("span", { class: "name" }, c.name, h("span", { class: "sub" }, c.last ? `Last entry ${fmtDate(c.last)}` : "No entries yet")),
        h("span", { class: "amt" + (c.balancePaise > 0 ? " owed" : "") }, c.balancePaise === 0 ? "Settled" : c.balancePaise < 0 ? `Advance ${formatINR(-c.balancePaise)}` : formatINR(c.balancePaise))))));
    if (!rows.length) list.append(h("li", { class: "empty" }, book.customers.length ? "No match." : "No customers yet. Type an entry above, for example “Ramesh took 200 sugar”, or add a customer."));
  };
  q.addEventListener("input", paint);
  paint();
  return h("div", {},
    h("header", { class: "bar" }, h("h1", {}, book.shop.name || "udhaarbook"), h("a", { href: "#/settings", class: "back" }, "Settings")),
    h("div", { class: "total" },
      h("div", { class: "muted mono" }, "TOTAL OWED TO YOU"),
      h("div", { class: "big num" + (s.owedPaise ? " owed" : "") }, formatINR(s.owedPaise)),
      h("div", { class: "muted" }, `${s.owingCount} of ${s.customerCount} customers owe money`)),
    quickBar({}),
    h("div", { class: "row-actions" }, h("button", { class: "btn", type: "button", onclick: openAddCustomer }, "Add customer")),
    q, list);
}

function viewCustomer(id) {
  const c = book.customers.find((x) => x.id === id);
  if (!c) return viewHome();
  const bal = balanceOf(book, id);
  const rows = statement(book, id).reverse();
  return h("div", {},
    h("header", { class: "bar" }, h("a", { href: "#/", class: "back" }, "< All customers"), h("a", { href: "#/settings", class: "back" }, "Settings")),
    h("div", { class: "hero" },
      h("h1", {}, c.name),
      c.phone ? h("div", { class: "muted mono" }, c.phone) : null,
      h("div", { class: "big num" + (bal > 0 ? " owed" : "") }, bal === 0 ? "Settled" : bal < 0 ? `Advance ${formatINR(-bal)}` : formatINR(bal)),
      h("div", { class: "muted" }, bal > 0 ? "owes you" : "")),
    quickBar({ customerId: id, onDone: () => render() }),
    h("div", { class: "row-actions" },
      h("button", { class: "btn primary", type: "button", disabled: bal <= 0, onclick: () => (location.hash = `#/remind/${id}`) }, "Send reminder"),
      h("button", { class: "btn danger", type: "button", onclick: () => {
        if (confirm(`Delete ${c.name} and all ${rows.length} entries? This cannot be undone.`)) { removeCustomer(book, id); save(); location.hash = "#/"; }
      } }, "Delete customer")),
    h("h2", {}, "Statement"),
    h("ul", { class: "ledger" }, rows.length ? rows.map((e) =>
      h("li", { class: "entry" }, h("div", { class: "line" },
        h("span", { class: "name" }, e.type === CREDIT ? "Gave on credit" : "Got payment",
          h("span", { class: "sub" }, `${fmtDate(e.at)}${e.note ? " · " + e.note : ""} · balance ${formatINR(e.balancePaise)}`)),
        h("span", { class: "amt " + (e.type === CREDIT ? "cr" : "pay") }, formatINR(e.amountPaise)),
        h("button", { class: "btn", type: "button", "aria-label": "Delete entry", onclick: () => { if (confirm("Delete this entry?")) { removeEntry(book, e.id); save(); render(); } } }, "x")))) : h("li", { class: "empty" }, "No entries yet.")));
}

function viewRemind(id) {
  const c = book.customers.find((x) => x.id === id);
  if (!c) return viewHome();
  const bal = balanceOf(book, id);
  const out = h("div", {});
  const paint = () => {
    const ok = isValidUpiId(book.shop.upi);
    let link = "";
    if (ok) link = buildUpiLink({ upi: book.shop.upi, name: book.shop.name, amountPaise: bal, note: `${book.shop.name || "Shop"} udhaar` });
    const text = reminderMessage({ lang: remindLang, shopName: book.shop.name, customerName: c.name, balancePaise: bal, upi: ok ? book.shop.upi : "", link });
    const ta = h("textarea", { id: "msg", "aria-label": "Reminder text" });
    ta.value = text;
    let qr = null;
    if (ok) { const q = qrcode(0, "M"); q.addData(link); q.make(); qr = h("div", { class: "qr", role: "img", "aria-label": `UPI QR code for ${formatINR(bal)}` }); qr.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
    out.replaceChildren(...[
      h("div", { class: "seg", role: "group", "aria-label": "Language" },
        h("button", { type: "button", "aria-pressed": String(remindLang === "en"), onclick: () => { remindLang = "en"; paint(); } }, "English"),
        h("button", { type: "button", "aria-pressed": String(remindLang === "hi"), onclick: () => { remindLang = "hi"; paint(); } }, "हिन्दी")),
      ok ? null : h("p", { class: "owed" }, "Add your UPI ID in Settings to include a payment link and QR.", " ", h("a", { href: "#/settings", class: "link" }, "Open settings")),
      h("label", { for: "msg" }, "Message (edit before sending)"), ta,
      h("div", { class: "row-actions" },
        h("button", { class: "btn", type: "button", onclick: async () => { try { await navigator.clipboard.writeText(ta.value); toast("Copied"); } catch { ta.select(); toast("Select and copy"); } } }, "Copy"),
        navigator.share ? h("button", { class: "btn", type: "button", onclick: () => navigator.share({ text: ta.value }).catch(() => {}) }, "Share") : null,
        h("a", { class: "btn", style: "display:inline-flex;align-items:center;justify-content:center;text-decoration:none;color:inherit", href: whatsappUrl(c.phone, ta.value), target: "_blank", rel: "noopener" }, "Open WhatsApp")),
      qr ? h("div", {}, h("label", {}, "Customer scans this to pay"), qr, h("p", { class: "muted mono", style: "overflow-wrap:anywhere" }, link)) : null,
    ].filter(Boolean));
  };
  paint();
  return h("div", {},
    h("header", { class: "bar" }, h("a", { href: `#/c/${id}`, class: "back" }, `< ${c.name}`)),
    h("div", { class: "hero" }, h("h1", {}, "Reminder"), h("div", { class: "big num owed" }, formatINR(bal))),
    out);
}

function viewSettings() {
  const name = h("input", { id: "s-name", value: book.shop.name, placeholder: "Shop name" });
  const upi = h("input", { id: "s-upi", value: book.shop.upi, placeholder: "shopname@bank", autocapitalize: "none", spellcheck: "false" });
  const err = h("p", { class: "owed", role: "alert" });
  const file = h("input", { type: "file", accept: ".csv,.json,text/csv,application/json", hidden: true, onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const text = await f.text();
      if (f.name.endsWith(".json")) { book = validateBook(JSON.parse(text)); save(); toast("Backup restored"); }
      else { const n = importCsv(book, text); save(); toast(`Imported ${n} entries`); }
      render();
    } catch (x) { err.textContent = x.message; }
  } });
  return h("div", {},
    h("header", { class: "bar" }, h("a", { href: "#/", class: "back" }, "< Back"), h("h1", {}, "Settings")),
    h("label", { for: "s-name" }, "Shop name"), name,
    h("label", { for: "s-upi" }, "Your UPI ID"), upi, err,
    h("div", { class: "row-actions" }, h("button", { class: "btn primary", type: "button", onclick: () => {
      if (upi.value.trim() && !isValidUpiId(upi.value)) { err.textContent = "That does not look like a UPI ID. Example: shop@okbank"; return; }
      book.shop = { name: name.value.trim(), upi: upi.value.trim() }; save(); err.textContent = ""; toast("Saved");
    } }, "Save")),
    h("h2", { style: "margin-top:24px" }, "Your data"),
    h("p", { class: "muted" }, "Everything is stored in this browser on this device. Nothing is uploaded. Export a backup before you clear browser data or change phone."),
    h("div", { class: "row-actions" },
      h("button", { class: "btn", type: "button", onclick: () => download(`udhaarbook-${new Date().toISOString().slice(0, 10)}.csv`, "\uFEFF" + exportCsv(book), "text/csv") }, "Export CSV"),
      h("button", { class: "btn", type: "button", onclick: () => download(`udhaarbook-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(book), "application/json") }, "Backup JSON"),
      h("button", { class: "btn", type: "button", onclick: () => file.click() }, "Import CSV or JSON"), file),
    h("div", { class: "row-actions" },
      h("button", { class: "btn danger", type: "button", onclick: () => {
        if (confirm("Delete ALL customers and entries from this device?")) { clearBook(); book = emptyBook(); toast("Everything deleted"); location.hash = "#/"; render(); }
      } }, "Delete all data")),
    h("p", { class: "muted" }, "Voice entry uses your browser's speech service. In Chrome the audio is processed by Google. Typing never leaves the device."),
  );
}

function render() {
  const [, route, id] = location.hash.split("/");
  const view = route === "c" ? viewCustomer(id) : route === "remind" ? viewRemind(id) : route === "settings" ? viewSettings() : viewHome();
  app.replaceChildren(view);
  document.title = route === "c" ? "udhaarbook" : "udhaarbook: credit ledger for small shops";
}
addEventListener("hashchange", () => { dlg.open && dlg.close(); render(); window.scrollTo(0, 0); });
render();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
