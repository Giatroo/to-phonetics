# To Phonetics

A minimalist English-to-IPA transcriber for British (traditional RP notation)
and American (General American) pronunciation. Everything runs in the browser:
no server, no API keys, works offline once loaded.

Features: British/American switch, words with several pronunciations you can
pick from, computer guesses for words not in the dictionary (eSpeak NG, loaded
only when needed), read aloud with the browser's voices or Google's, copy the
English or the IPA, a link that opens your text in [Shadowing](https://github.com/Giatroo/shadowing)
to practise it aloud, six colour themes, English words above the IPA, and switchable connected speech (linking
and intrusive r, weak forms, linking marks, flapping). Settings are kept in the
browser.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies (Node 22 or later) |
| `npm run build:dict` | Build `public/dict/uk.json` and `us.json` from the sources (cached in `data/sources/`; add `-- --fresh` to download again) |
| `npm test` | Unit tests, plus checks on the built dictionaries |
| `npm run test:e2e` | Browser tests with Playwright, including an axe accessibility check (set `CHROME_PATH` to use an installed Chrome) |
| `npm run dev` | Start the dev server |
| `npm run build` | Type check and build the static site into `dist/` |

## Pronunciation data

| Accent | Source | Licence |
| --- | --- | --- |
| American | [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict), converted from ARPAbet | BSD-style |
| American | [Misaki](https://github.com/hexgrad/misaki) `us_gold`, `us_silver`, for words CMUdict lacks or gets wrong (`scripts/lib/cmudict-errors.ts`) | Apache-2.0 |
| British | [Britfone](https://github.com/JoseLlarena/Britfone) (preferred where it has the word) | MIT |
| British | [Misaki](https://github.com/hexgrad/misaki) `gb_gold`, then `gb_silver` | Apache-2.0 |
| British | [ipa-dict en_UK](https://github.com/open-dict-data/ipa-dict), only for words none of the others have: many entries are machine-generated and some are wrong | GPL-3.0 |

British output uses traditional (Gimson) symbols: /e/, /eə/, /r/, /əʊ/.
American output is broad General American without length marks: /ɛ/, /ɝ/, /ɚ/, /oʊ/.
Stress marks are placed at the start of the stressed syllable; one-syllable
words have none, and secondary stress is shown only before the primary.

## Unknown words

Words missing from every list are sent to [eSpeak NG](https://github.com/espeak-ng/espeak-ng)
(via the `espeak-ng` WebAssembly package, GPL-3.0) and shown as a dashed guess.
The engine is about 18 MB and is downloaded the first time it is needed.

## Google voices

Reading aloud uses the browser's voices unless you add your own Google API key
in Settings, under Voice. The app then offers two Chirp 3 HD voices, Erinome
(female) and Algenib (male), which say the IPA on screen. The key is kept in
that browser's local storage and sent only to Google. To make one:

1. In a Google Cloud project with billing, enable the Cloud Text-to-Speech API.
2. Under APIs & Services, Credentials, create an API key. Restrict it to the
   Cloud Text-to-Speech API, and to the website `https://giatroo.github.io/*`.

Sentences already read are kept until the page closes, so replaying them makes
no new request.

## Licence

GPL-3.0-or-later. See [LICENSE](LICENSE).
