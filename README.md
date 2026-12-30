# Word Links ⛳

A mobile-first semantic golf word game: guess an unseen target word, watch your golf ball move closer or farther based on proximity, and sink it by guessing the **exact** target. A free tee word, clue, three holes, golf scoring and shareable spoiler-free scores make the game playable without accounts.

## Quick start (Windows PowerShell / macOS / Linux)

Requires Node **20+**. No `npm install`, database, cloud service, accounts or model download is required for the local fixture demo.

```sh
cd word-links
npm start
```

Open **http://localhost:3000** on a browser on your computer. Use `npm run dev` for auto-restarting server while editing. Change the port with `$env:PORT=4000; npm start` on PowerShell or `PORT=4000 npm start` on Unix. Stop the server with Ctrl+C.

**IMPORTANT:** By default this uses a deliberately **synthetic** fixture, prominently marked in the UI. It does not compute semantic similarity. Only the three curated example puzzles are included. Scores here do not represent real NLP quality, and the fixture must not be marketed as real semantic scoring. There is no public deployment.

## What works

- Three playable local-demo holes with free tee word, hint, par, unique valid guesses, deterministic yards, closer/farther movement, best guess, and shot history.
- Exact-match sink, hole-in-one/birdie/eagle/etc., DNF give-up confirmation and 100-stroke automatic DNF.
- Responsive SVG fairway with a radius tied mathematically to the displayed scoring distance. Decorative rough and hazards have no arbitrary penalties.
- No-login browser localStorage per course/date/scoring version, guard against malformed saved state, and stable UTC course date. An in-progress old date can continue past midnight and switch to today manually.
- Three-hole overview, cumulative score only if all holes solved, spoiler-free sharing via native share/clipboard fallback.
- Server-only answers and ranking arrays, no-store APIs, input limits, same-origin validation, reduced motion, live text feedback, and keyboard form entry.

## Tests

```sh
npm run check
python -m unittest discover -s tests -p 'test_*.py'
```

Node built-in tests include score mathematics, state transitions, persistence validation, API semantics, request validation, and private-data isolation. Python tests cover vector filtering, normalization, stable ranking ties and unknown targets. No browser automation framework is bundled due to environment dependency constraints; test manually at 320/375/390/768 px before deployment.

## Real semantic data: offline-only authoring

1. Obtain a permitted GloVe 100d text release from https://nlp.stanford.edu/projects/glove/ . A suggested option is `glove.6B.100d.txt` from the Stanford 6B archive. **Download and verify licensing/provenance yourself; the model is not bundled.**
2. Install NumPy in your own Python environment (`python -m pip install numpy`) and generate normalized embeddings:

```sh
python scripts/build_embeddings.py --glove /path/to/glove.6B.100d.txt --dimensions 100 --max-words 50000
python scripts/build_puzzles.py --curation data/puzzle-bank/curation.example.json
python scripts/inspect_puzzle.py --hole h1 --words lava ocean mountain
```

On PowerShell replace `/path/to/...` with the actual Windows file path. The pipeline validates vectors, builds a deterministic normalized `(V, D)` float32 matrix, ranks by cosine similarity with stable vocabulary-ID ties, forces exact target to rank 0, and saves server-only rank arrays. Run `python scripts/inspect_puzzle.py` to examine bizarre neighbors, intuitiveness and missing words. The sample curation is **unreviewed and repeats holes**. It must not be published as a real daily bank. Generated artifacts are gitignored.

For a **local review only**, launch ranked candidates using `WORD_LINKS_DATA=data/generated/puzzles.json npm start` (Unix) or `$env:WORD_LINKS_DATA='data/generated/puzzles.json'; npm start` (PowerShell). The interface will still indicate unreviewed status by its data mode; do not publish. A public ready bank requires individually approved, distinct daily three-hole selections for each date, with clear finite scheduling and actual GloVe checksums. This release intentionally does not claim public readiness.

## Design choices

No production package registry was available in the coding environment, so the first vertical slice uses the **Node standard library + native HTML/CSS/SVG + browser ES modules** instead of Next.js. The API and data seams are deliberately simple and can migrate to Next.js later. This avoids a half-installed or non-runnable scaffold. The server only serves four static assets (`index.html`, `styles.css`, `app.js`, `game.js`, `favicon.svg`). Rank arrays, target words and data files remain server-only and should be private when published. A determined person can enumerate `/api/guess` or call `/api/reveal`; scores are casual, **not anti-cheat verified**.

Yards for vocabulary rank `r`: `0` for the exact target, otherwise `1 + 349 * ln(r) / ln(V−1)` for `V>2`. Sorted ranks are cosine similarities from offline normalized vectors. The white ball's SVG position always maps **the same yardage to the same spot** on a fixed vertical ray; it never misleadingly suggests semantic categories on a 2D map.

## Product decisions under discussion

The owner has chosen sequential play for the three-hole daily course and a future calibratable per-hole stroke maximum (ADR 0004). **These are not yet implemented in this prototype**: current fixture mode permits switching holes freely, and ending a hole without the exact word is DNF. The owner has chosen a **numerical capped score** for unsolved holes at their maximum (ADR 0005), so three terminal holes can produce a numerical daily total. **This has not yet been implemented**; the maximum itself requires calibration, and voluntary early pickup has been accepted (ADR 0006). The owner also wants **optional progressive Caddie Hints after reaching par**, with **each additional, increasingly informative hint costing +1 score** (ADR 0007). The maximum number of hints, cap interaction, and exact eligibility wording remain open; none of this hint feature is implemented.

The owner has also confirmed that the **current ball tracks the latest accepted guess** while a clearly visible **best guess and distance** remain available to guide subsequent shots (ADR 0008). The prototype has basic best-guess tracking. The owner is concerned that backward ball movement may feel like losing all progress, and explicitly deferred any redesign until the game can be playtested with real semantic scores. Preserve the mechanic and best-guess display for now; assess the experience before changing it (ADR 0008).

## Remaining release gates

- Generate real GloVe rankings from a verified, pinned data release, record its SHA-256 and complete license review.
- Improve the guess vocabulary to avoid rejecting common words; review biases, duplicate senses, and human intuitiveness.
- Curate and separately schedule at least 7 genuinely distinct daily 3-hole courses; current example is a single 3-hole repeat.
- Add actual Playwright mobile browser coverage, browser bundle privacy inspection, rate limiting, production hosting and measured performance.
- Playtest with humans and tune par/yards based on real feedback. **Do not deploy publicly without approval.**
