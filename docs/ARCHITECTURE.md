# Architecture

No backend, no build step, no framework. The browser loads static files and runs ES modules.

```
index.html ── app.js (views, dialogs, voice capture)
                 ├─ src/ledger.js   pure model: customers, entries, balances, validation
                 ├─ src/money.js    integer paise, Indian digit grouping
                 ├─ src/voice.js    sentence -> draft entry (type, amount, customer, note)
                 │    └─ src/numbers.js   English and Hindi number words -> number
                 ├─ src/upi.js      upi:// link, reminder text, wa.me URL
                 ├─ src/csv.js      export/import with formula-injection guard
                 ├─ src/store.js    one JSON document in localStorage
                 └─ vendor/qrcode.mjs   QR as inline SVG
sw.js   cache-first service worker, versioned cache name
```

## Decisions

- **Integer paise.** Amounts are stored as integers, so `0.1 + 0.2` is exactly 30 paise.
- **Entries, not balances.** A balance is always computed from the entries, so deleting a
  wrong entry fixes the balance and the statement shows a running balance per line.
- **Confirm before save.** The voice parser proposes a draft in a dialog. Speech recognition
  is wrong often enough that an unconfirmed ledger would not be trusted.
- **Pure modules.** Everything except `app.js` and `sw.js` runs in Node, so the tests need no
  browser or dependency.
- **localStorage, not IndexedDB.** A shop ledger is small. One synchronous JSON document keeps
  the code short and the backup format obvious. The app asks the browser for persistent
  storage (`navigator.storage.persist()`) so it is not evicted under pressure.
- **Reminders are not sent by the app.** The shopkeeper copies, shares, or opens WhatsApp from
  their own phone. The app has no server and no credentials.

## Service worker

All files in `FILES` are cached at install. Requests are answered from the cache first. To
release a change, bump `VERSION` in `sw.js`; the old cache is deleted on activate.
