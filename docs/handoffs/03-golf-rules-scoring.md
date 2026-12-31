# Thread 3 — Golf rules, scorekeeping and Caddie Hints

**Mission:** Implement the gameplay policies we already chose, while keeping unresolved calibration choices configurable rather than inventing final rules.

## Accepted decisions (read ADR 0002–0008)

1. **Exactly three sequential holes** each day. Hole 2 unlocks when Hole 1 ends; Hole 3 unlocks when Hole 2 ends.
2. **Par is provisional** until we have real embedding results and playtest data. Do not assume par 3/4/5 or par 8/12/15 is final.
3. Each hole has a **configurable maximum numerical score**. When a player reaches the cap without solving, mark **Capped** (not solved); reveal the answer and unlock the next hole.
4. **Early pickup is allowed** after confirmation. It charges the full maximum score even if the player typed fewer guesses. Track actual guess count separately from hole score.
5. Exact solve on the last allowed guess is still a **Holed** result, not Capped. Wrong guesses are counted only when valid and unique.
6. After reaching par, players may **request optional, increasingly useful Caddie Hints**; each hint adds **+1 to the score**, without acting as a word guess or moving the ball.
7. **Number of paid hints is undecided**, as is final handling of hint penalties at the cap. Build policy/config interfaces and demonstrate testable alternatives; do not quietly set permanent product policy.
8. A daily numerical total is the sum of all three completed hole scores. A future handicap-like index is an aspiration, **not** an official or calibrated handicap.
9. The ball reports latest accepted word, plus an independent persistent best guess. Backward movement is permitted for now; its potential frustration is deferred to real-data playtests.

## Current code reality

- `lib/game.js` currently defines a 100-stroke *safety guard* and statuses `playing/solved/dnf`; `public/game.js` duplicates it for the browser. These are not yet the desired scored cap rules.
- `public/app.js` lets players switch freely between holes and turns give-up into DNF.
- `lib/puzzles.js` currently exposes per-hole par and provisional sample metadata, but not final cap/hint policy.
- `server.js` has `/api/guess` and `/api/reveal`, without a purchased-hint endpoint.
- localStorage uses `word-links:progress:v1`; changing statuses without schema versioning could corrupt existing players' sessions.
- The visual and NLP threads may touch the interface, so preserve API interfaces and coordinate edits before touching `public/app.js`.

## Work plan

1. Write small deterministic pure state transitions: accept shot, buy hint, cap, voluntary pickup, unlock next hole, finish day, restart/recover.
2. Separate fields: valid guesses, purchased hints, numerical score, status (`playing|solved|capped`), terminal reason, current and best distances; migrate old `dnf` state explicitly or isolate old schema.
3. Add per-hole policy metadata for `par`, provisional `maxScore`, ordered extra hints, and scoring version. Keep unpurchased hints and targets server-only.
4. Implement sequential unlocks and next-hole interaction, a scorecard distinguishing **Holed** from **Capped**, and spoiler-free shares. Implement pickup confirmation and numerical max.
5. Provide a safe server route/guard for requesting a paid hint and make idempotent purchases against rapid taps/retries to the extent possible without accounts. State honestly that client-side progress is not anti-cheat secure.
6. Define and test provisional hint/cap behavior with explicit TODO for final calibration. Show the owner disputed options rather than locking them in.
7. Test exact solve at cap, pickup after any guesses, consecutive paid hints, resuming after reload, preventing duplicate charges, invalid guess not charging, finished-course total and protection of unrevealed hints.

## Scope boundaries

- Do not change embedding similarity rank values; real NLP belongs to thread 2.
- Do not rebuild graphics; 3D visuals have their own thread.
- No deployment or analytics.

## Done when

Sequential three-hole play, numeric capped/pickup scores, an accurate combined score, and configurable paid hints work in the synthetic dev course with passing state/API/UI tests. Unsettled final limits stay clearly marked provisional.

## Kickoff message for its own ChatGPT thread

> Implement Word Golf's agreed gameplay rules and scoring. Read `docs/handoffs/03-golf-rules-scoring.md`, ADR 0002–0008 and `WORD_LINKS_HANDOFF.md`. We want sequential holes, a provisional configurable numeric cap, early pickup for the cap, a numerical three-hole total, best-shot preservation, and optional post-par Caddie Hints for +1 each with progressively better clues. The number of hints and final caps/par are still undecided; keep them configurable. Run tests, commit on a scoped branch/PR and avoid altering NLP or 3D visuals.