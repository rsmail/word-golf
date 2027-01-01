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
- Sequential holes, exact-match scoring, automatic caps, confirmed pickup at the maximum, and optional progressive Caddie Hints for one stroke each after par.
- Responsive SVG fairway with a radius tied mathematically to the displayed scoring distance. Decorative rough and hazards have no arbitrary penalties.
- No-login browser localStorage per course/date/scoring version, guard against malformed saved state, and stable UTC course date. An in-progress old date can continue past midnight and switch to today manually.
- Three-hole overview, cumulative score after all three holes end, spoiler-free sharing via native share/clipboard fallback.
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

No production package registry was available in the coding environment, so the first vertical slice uses the **Node standard library + native HTML/CSS/SVG + browser ES modules** instead of Next.js. The API and data seams are deliberately simple and can migrate to Next.js later. This avoids a half-installed or non-runnable scaffold. The server serves an allowlist of frontend assets. Rank arrays, target words and data files remain server-only and should be private when published. A determined person can enumerate `/api/guess` or call `/api/reveal`; scores are casual, **not anti-cheat verified**.

Yards for vocabulary rank `r`: `0` for the exact target, otherwise `1 + 349 * ln(r) / ln(V−1)` for `V>2`. Sorted ranks are cosine similarities from offline normalized vectors. The white ball's SVG position always maps **the same yardage to the same spot** on a fixed vertical ray; it never misleadingly suggests semantic categories on a 2D map.

## Product decisions under discussion

The fixture uses provisional pars of 4, 3 and 5, caps of 9, 8 and 10, and two paid hints per hole. Each hole can supply its own `maxScore` and ordered `extraHints`. The default `reserve-shot` policy keeps a stroke available for a guess. The alternative `end-hole` policy lets the player spend their last stroke on a clue and ends the hole at the cap. The hint count, cap interaction and score limits await playtesting. Bump `rulesVersion` if golf rules change on a course.

Each round includes Holed and Capped results at their numerical scores. Pickup preserves the actual guesses and hint penalties. The latest guess controls the ball position and the best guess remains visible in the shot history. A handicap-like index awaits calibration.

Progress uses `word-links:progress:v2`. Compatible v1 shots and solves are replayed under the new rules. Legacy DNF results and histories that conflict with the new cap stay in v1 and start fresh in v2. Hint retries return the same clue, and the client charges each index once. Browser-held progress is editable by the player and suitable for casual play.

## Daily scheduling and release

The fixture runs in practice mode. See [the daily release guide](docs/DAILY_RELEASE.md) for the private reviewed-bank format, UTC availability, verification and rollback.

## Remaining release gates

- Generate real GloVe rankings from a verified, pinned data release, record its SHA-256 and complete license review.
- Improve the guess vocabulary to avoid rejecting common words; review biases, duplicate senses, and human intuitiveness.
- Curate and separately schedule at least 7 genuinely distinct daily 3-hole courses; current example is a single 3-hole repeat.
- Add actual Playwright mobile browser coverage, browser bundle privacy inspection, rate limiting, production hosting and measured performance.
- Playtest with humans and tune par/yards based on real feedback. **Do not deploy publicly without approval.**
