# ಮೋಜು ಸಂಚಯ Moju Sanchaya

Kannada word games at [moju.sanchaya.net](https://moju.sanchaya.net), also reached as aata, padaata, ogatu and chinnaata .sanchaya.net. Every answer helps grow open Kannada word lists and Sanchaya's Kannada OCR.

The games:

- ಪದ ಪತ್ತೆ (Find the word): is a word read from old Kannada books a real word, and what kind is it? A misread word can be given its right spelling.
- ಪದದ ಬಗೆ (Word kinds): pick the kind of each word, and spot the made-up one.
- ಪದ ಜೋಡಣೆ (Word scramble), ಒತ್ತಕ್ಷರ ಆಟ (Ottakshara puzzle) and ಪದ ಸರಪಳಿ (Word chain): play in the browser only.

## What is here

- `docs/`: the pages, one HTML and one script per game, with `moju.js` (points, the day streak, shared helpers) and `moju.css`. The home page plays each game in place. Every page fits one phone screen.
- `worker/`: the Cloudflare Worker behind moju.sanchaya.net. It passes the pages through from this repository's GitHub Pages and keeps the answers in a D1 database, behind Cloudflare Turnstile. See `worker/README.md`.

## Where the answers go

The word lists live in [sanchaya/kannada-line-ocr](https://github.com/sanchaya/kannada-line-ocr), next to the OCR that uses them. Its word check workflow reads the rounds from `moju.sanchaya.net/api/answers` every day, and `wordcheck.py tally` counts them into `docs/words/checked.txt`, `misreads.tsv`, `word-tags.tsv` and `fixes.tsv`. The words the games ask about come from `https://sanchaya.github.io/kannada-line-ocr/wordcheck/words.json`.

## Licence

The code is under the GNU Affero General Public License v3 (see `LICENSE`), copyright Sanchaya. The words and word kinds collected by the games are released under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) to build an open Kannada corpus, like Wikidata and Wiktionary.
