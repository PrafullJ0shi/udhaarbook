<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.png">
    <img alt="udhaarbook: a credit ledger for small shops" src="docs/assets/banner-light.png" width="100%">
  </picture>
</p>

<p align="center">
  <a href="https://prafullj0shi.github.io/udhaarbook/"><img alt="Live demo" src="https://img.shields.io/badge/live-GitHub%20Pages-B3261E"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-1E1B16"></a>
  <img alt="Tests: 33 passing" src="https://img.shields.io/badge/tests-33%20passing-1E1B16">
  <img alt="Runtime dependencies: 0" src="https://img.shields.io/badge/runtime%20deps-0%20(1%20vendored)-1E1B16">
  <img alt="Works offline" src="https://img.shields.io/badge/offline-PWA-1E1B16">
</p>

**udhaarbook** is a free *udhaar khata* for small shops: who owes how much, kept on the
shopkeeper's own phone. Add an entry by typing or by speaking in Hindi or English, see a
running balance per customer, and send a reminder with a UPI payment link and QR code. It needs
no account, no server and, after the first visit, no internet.

**Live:** https://prafullj0shi.github.io/udhaarbook/ (open it on a phone and use "Add to Home screen")

Built for the Rack It Up 2026 hackathon, theme Local Business & Commerce.

## Why

Kirana shops, chemists and tailors still write customer credit in paper notebooks. The
notebook gets lost, amounts get disputed, and asking for money face to face is awkward. Existing
ledger apps want an account, a server and often a subscription. udhaarbook is one static page
that keeps data on the device.

## What it does

| | |
|---|---|
| Customers and entries | Gave on credit, got payment, note per entry, delete a wrong entry |
| Running balance | Per customer and total owed; a statement shows the balance after every line |
| Voice or typing | "Ramesh ne 200 rupaye udhaar liye", "रमेश ने 500 रुपये जमा किए", "Mohan paid 500" |
| Confirm step | The parsed entry is shown for correction before it is saved |
| Reminder | English or Hindi text, `upi://pay` link with the exact amount, QR code, Copy, Share, WhatsApp |
| Your data | CSV export and import, JSON backup, delete all; all data stays in the browser |
| Offline | Service worker caches every file; tested with the network switched off |

<p align="center">
  <img alt="Customer list with total owed" src="docs/assets/screen-home.png" width="30%">
  <img alt="Customer statement" src="docs/assets/screen-customer.png" width="30%">
  <img alt="Reminder with UPI QR" src="docs/assets/screen-remind.png" width="30%">
</p>

## Run it

Windows, macOS or Linux. You need [Node.js](https://nodejs.org) 20 or newer for the tests and
the local server; the app itself is static files.

```powershell
git clone https://github.com/PrafullJ0shi/udhaarbook.git
cd udhaarbook
npm test
npm run serve
```

Open http://localhost:8080. There is nothing to install: no `npm install` step, no build.

## Measured

All figures from this repository on 11 Dec 2026.

- **33** unit tests pass in about 0.1 s (`npm test`).
- Application code: **47,538 bytes** unminified across `app.js`, `src/`, `styles.css`,
  `index.html`, `sw.js`; plus 51,907 bytes of vendored QR library and 65,616 bytes of fonts.
- Every colour pair in [DESIGN.md](DESIGN.md) passes WCAG AA (lowest ratio 5.33:1,
  `npm run contrast`).
- Lighthouse 13.8.0 on the live site (default mobile profile): Performance 100, Accessibility 100,
  Best Practices 100, SEO 100; first contentful paint 0.9 s, total blocking time 30 ms,
  layout shift 0, page weight 67 KiB. The same smoke test below also passes against the live URL.
- A real-Chrome smoke test ([e2e/smoke.mjs](e2e/smoke.mjs)) adds entries by typing and in Hindi,
  reloads, reads the reminder link, and reloads again with the network off: 8 checks, 0 errors.

## Limits, said plainly

- Voice recognition is the browser's. In Chrome the audio goes to Google's speech service, so
  voice needs internet; typing does not. Firefox has no `SpeechRecognition`.
- The parser handles single-sentence entries with one amount. See [docs/VOICE.md](docs/VOICE.md).
- Data lives in browser storage. Clearing site data deletes it; export backups from Settings.
- No sync between phones yet.
- The UPI link opens a UPI app on a phone; it is text, so WhatsApp may not make it tappable.
  That is why the message also carries the UPI ID and the QR can be scanned.

## Docs

[Architecture](docs/ARCHITECTURE.md) · [Voice and parsing](docs/VOICE.md) ·
[Testing](docs/TESTING.md) · [Privacy](docs/PRIVACY.md) · [Design](DESIGN.md) ·
[Changelog](CHANGELOG.md)

## Roadmap

- [ ] Transliteration table so `Ramesh` and `रमेश` match the same customer
- [ ] Multiple amounts and dates in one sentence ("kal", "parso")
- [ ] Encrypted backup file and a one-tap share to another phone
- [ ] Monthly statement as a printable page and PDF
- [ ] Interest-free due dates with a "who is overdue" list
- [ ] Tamil, Marathi and Gujarati number words

## Licence

MIT, see [LICENSE](LICENSE). Third-party files are listed in [NOTICE](NOTICE).
