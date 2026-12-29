# Moju Sanchaya service

The games at moju.sanchaya.net: the pages in `docs/` (also on this repository's GitHub Pages, where answers stay in the browser) and a small Cloudflare Worker that keeps the answers in a D1 database, behind Cloudflare Turnstile's check against bots. All of it fits Cloudflare's free tier.

Answers go to the word lists like this: the page sends each round to `/api/round`; the service checks Turnstile and the round's two check words and stores it; every day the word check workflow in sanchaya/kannada-line-ocr (`.github/workflows/wordcheck.yml`) reads the rounds from `/api/answers` and `wordcheck.py tally` turns the agreed words into `docs/words/checked.txt`, `misreads.tsv` and `word-tags.tsv`.

## How it is set up

Live since 29 Dec 2026, on the Sanchaya Cloudflare account (free plan):

- Worker `moju`, with custom domains moju.sanchaya.net and the fun names aata, padaata, ogatu and chinnaata .sanchaya.net, which 301-redirect to moju.sanchaya.net. Its workers.dev address is off.
- The pages are passed through from GitHub Pages (`PAGES_URL`), so a push to `docs/` shows on moju.sanchaya.net within about five minutes; nothing needs deploying for a new game page.
- D1 database `moju` (schema in `schema.sql`) and the Turnstile widget "Moju Sanchaya" for moju.sanchaya.net, whose secret is the Worker's `TURNSTILE_SECRET`.
- `/api/answers` is open: rounds carry only a random browser id. Setting the Worker secret `EXPORT_TOKEN` (and the same value as the Actions secret `MOJU_TOKEN` in sanchaya/kannada-line-ocr) would close it.

To change the service: edit `src/index.js`, run `node test.mjs`, then `npx wrangler deploy` from this folder. A new game that sends answers needs its name in `GAMES`.
