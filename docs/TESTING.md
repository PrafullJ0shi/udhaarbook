# Testing

```
npm test            # 33 unit tests, Node's built-in runner, no dependencies
npm run contrast    # WCAG contrast of every colour pair in DESIGN.md
node e2e/smoke.mjs  # real Chrome: typed and Hindi entries, QR reminder, offline reload
```

The smoke test needs `npm i --no-save puppeteer-core`, the app served (`npm run serve`), and
Chrome. It checks the balance after a credit and a payment, that a Hindi sentence is parsed,
that data persists across reload, that the reminder link carries the exact amount, that the app
loads with the network switched off, and that the console has no errors. It also writes the
screenshots in `docs/assets/`.

What the unit tests cover: balances and integer money, validation, statement running balance,
Indian digit grouping, number words in English and Hindi, English, Hindi and Hinglish sentences,
typo matching, UPI link encoding, reminder text, WhatsApp URL, CSV escaping and round trip,
formula-injection guard, corrupt-storage handling.

Not covered: the microphone itself (needs a human and Chrome's speech service), and iOS Safari.
