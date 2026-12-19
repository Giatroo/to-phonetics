# To Phonetics

A minimalist English-to-IPA transcriber for British (traditional RP notation)
and American (General American) pronunciation. Everything runs in the browser:
no server, no API keys, works offline once loaded.

Status: dictionary pipeline done; transcriber UI in progress.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies (Node 22 or later) |
| `npm run build:dict` | Build `public/dict/uk.json` and `us.json` from the sources (cached in `data/sources/`; add `-- --fresh` to download again) |
| `npm test` | Unit tests, plus checks on the built dictionaries |
| `npm run dev` | Start the dev server |
| `npm run build` | Type check and build the static site into `dist/` |

## Pronunciation data

| Accent | Source | Licence |
| --- | --- | --- |
| American | [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict), converted from ARPAbet | BSD-style |
| British | [Britfone](https://github.com/JoseLlarena/Britfone) (preferred where it has the word) | MIT |
| British | [ipa-dict en_UK](https://github.com/open-dict-data/ipa-dict) | GPL-3.0 |

British output uses traditional (Gimson) symbols: /e/, /eə/, /r/, /əʊ/.
American output is broad General American without length marks: /ɛ/, /ɝ/, /ɚ/, /oʊ/.
Stress marks are placed at the start of the stressed syllable; one-syllable
words have none, and secondary stress is shown only before the primary.

## Licence

GPL-3.0-or-later. See [LICENSE](LICENSE).
