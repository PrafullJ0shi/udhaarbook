# Changelog

## 0.1.0 - 2026-12-11

First release, built during Rack It Up 2026.

- Customers, credit and payment entries, running balance per customer, total owed.
- Entry by typing or by voice (Web Speech API, Hindi and English), with a confirmation step.
- Sentence parser for English, Hindi (Devanagari) and Hinglish, including spoken amounts
  such as "दो सौ पचास" and "one hundred and fifty".
- Reminder text in English and Hindi with a `upi://pay` link and a QR code.
- CSV export and import, JSON backup and restore.
- Offline-first PWA: service worker caches every file; data lives in localStorage only.
- Light and dark themes from DESIGN.md.
