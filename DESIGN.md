# Design

udhaarbook replaces a paper khata (credit notebook). The screen should feel like a ruled
ledger page: plain, dense enough to scan, and calm. It is used at a shop counter, on a
cheap phone, often one-handed, often in poor light.

## Principles

1. Numbers first. The balance is the largest thing on every row and is never decorated.
2. One accent colour, used for one thing: money still owed. Paid-up customers show in
   plain ink, so red ink on the page always means "someone owes you".
3. Ruled lines, not cards. Rows are separated by hairlines like a notebook. No card grids,
   shadows, gradients, glows, emoji or illustrations.
4. Hindi and English sit side by side. Labels are English with Hindi beneath where the
   shopkeeper needs it (voice, reminder). Both scripts must render in the same two fonts
   or a system fallback that is installed on every Android phone.
5. Works with no network. All fonts and code are served from the app itself.

## Tokens

| Role | Light | Dark | Use |
|---|---|---|---|
| paper | `#FAF7F0` | `#17150F` | page background |
| paper-2 | `#F0ECE1` | `#211E16` | inputs, pressed rows |
| ink | `#1E1B16` | `#EDE8DB` | text, strokes |
| muted | `#675F52` | `#A39B8A` | secondary text |
| rule | `#D8D1BF` | `#3A352A` | hairlines |
| accent | `#B3261E` | `#E8776F` | amounts owed, primary button, focus ring |

Contrast: ink on paper and accent on paper both meet WCAG AA for body text (checked by
`npm run contrast`, see docs/TESTING.md).

## Type

Two families, both OFL, self-hosted as WOFF2 (Latin subset):

- **Fraunces** (serif): titles, customer names, balances. Optical size gives a ledger feel.
- **IBM Plex Mono**: amounts in tables, dates, UPI IDs, buttons' small labels.

Not used: Inter, Roboto, Space Grotesk. Devanagari falls back to the system font
(Noto Sans Devanagari on Android).

Scale (px): 12 / 14 / 16 / 20 / 28 / 40. Line height 1.4 for text, 1.1 for balances.

## Spacing

4-point grid, steps: 4 / 8 / 16 / 24 / 32 / 48. Touch targets are at least 48 px high.
Layout is a single column up to 640 px, centred on wider screens. Radius: 0 for rows,
4 px for inputs and buttons.

## Motion

None except the 120 ms colour change on press and the microphone state. Respect
`prefers-reduced-motion`.

## Screens

1. Customers: search, total owed, rows with name, last activity, balance.
2. Customer: balance, entries (gave goods / received payment), add by typing or voice,
   Remind button.
3. Remind: Hindi/English message, UPI link, QR, copy and share.
4. Settings: shop name, UPI ID, language, CSV export and import, backup, delete all.
