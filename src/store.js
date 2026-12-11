// Persistence: one JSON document in localStorage. Data never leaves the device.
import { emptyBook, validateBook } from "./ledger.js";

const KEY = "udhaarbook.v1";

export function loadBook(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return emptyBook();
    return validateBook(JSON.parse(raw));
  } catch {
    // A corrupt document is kept aside so nothing is silently lost.
    try {
      const raw = storage.getItem(KEY);
      if (raw) storage.setItem(KEY + ".corrupt." + Date.now(), raw);
    } catch { /* storage full or blocked */ }
    return emptyBook();
  }
}

export function saveBook(book, storage = globalThis.localStorage) {
  storage.setItem(KEY, JSON.stringify(book));
}

export function clearBook(storage = globalThis.localStorage) {
  storage.removeItem(KEY);
}
