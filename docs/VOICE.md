# Voice and sentence parsing

## Capture

`SpeechRecognition` (`webkitSpeechRecognition` in Chrome and Edge), language `hi-IN` or
`en-IN`, one final result per press. Chrome sends audio to Google's speech service, so
voice needs internet; typing and everything else work offline. Where the API is missing
(Firefox, some iOS browsers) the Mic button explains this and typing still works.

## Parser (`src/voice.js`)

Input is one sentence. Output is a draft: `type`, `amountPaise`, matched `customer` (or a
proposed name), `note`.

1. Tokenise; fold Devanagari digits, nukta and chandrabindu so `हज़ार` equals `हजार`.
2. Find the first run of number tokens and evaluate it (`src/numbers.js`): digits, English
   words, Hindi words 1-99, `सौ`, `हज़ार`, `लाख`, `डेढ़ सौ`, `ढाई सौ`.
3. Type: strong payment words (`paid`, `जमा`, `चुकाए`, `वापस`, `jama`) win. Credit words
   (`took`, `उधार`, `लिया`, `liya`) come next. `दिए`/`दिया` alone mean the customer gave money,
   but `उधार दिए` is credit. Default is credit.
4. Customer: try 3-, 2-, then 1-word spans against existing names (exact, same first word,
   or one edit). Otherwise the leading non-keyword words become a new name.
5. Note: leftover words (the item).

## Known limits

- Names are matched by script. `Ramesh` and `रमेश` are different customers unless added twice;
  a transliteration table is on the roadmap.
- Only the first amount in a sentence is used.
- Latin-script Hindi (Hinglish) covers a small word list, not free spelling.
