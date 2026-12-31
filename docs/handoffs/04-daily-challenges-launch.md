# Thread 4 — Daily challenges and launch readiness

**Mission:** Make Word Golf feel like a repeatable daily mobile puzzle while protecting answer secrecy, stable scoring and player progress. **Do not deploy publicly without explicit approval.**

## Prerequisites

- Reliability thread provides stable repeated guesses and browser tests.
- NLP thread supplies genuine, versioned and **reviewed** target-specific cosine rank artifacts.
- Rules thread supplies sequential navigation, numeric cap/early pickup, optional paid hints and full scorecard accounting.
- 3D visual thread will own presentation. Coordinate, don't duplicate its scene development.
- Some infrastructure can be prepared ahead of those prerequisites, but never silently mark the product launch-ready.

## Product decisions already agreed

- A standard UTC daily course has three ordered holes and the same scoring version/puzzles for everyone on that date.
- Start word and first clue are free; real target stays hidden until exact solve or explicit pickup/cap.
- Calibrated par/max-stroke policy, number of additional hints and any handicap formula are **still open**.
- A capped/picked-up hole contributes its numeric maximum so the day can have a complete numerical score.
- Scores and share copy must not include the answers or guessed words.
- No account, payment or native app is required for MVP. Public deployment is owner-approved only.

## Known gaps in the current repository

- The synthetic fixture is a repeated set of three holes, not a real daily bank.
- `data/puzzle-bank/curation.example.json` lists seven dates but only three candidate holes: not 21 distinct reviewed holes.
- `scripts/build_puzzles.py --approved` intentionally refuses to publish because date partitioning/review isn't implemented.
- Progress is localStorage v1; midnight handling and in-progress resume need strong tests.
- `/api/reveal` is intentionally available after user confirmation, so no competitive anti-cheat claims or verified leaderboards.
- Browser tests are optional; measure, don't guess, real phone layout/performance.
- The repo is currently public; **don't commit genuine answers, target-specific production rank arrays or unreleased future puzzle bank metadata**.

## Work plan

1. Specify a versioned puzzle schedule format with UTC date, daily course ID, scoring version, three stable ordered hole IDs and per-hole public metadata. Keep actual targets, additional hints and ranks server-only.
2. Build authoring validation that **fails closed** if the real puzzle bank lacks enough reviewed content, repeats answers unexpectedly, contains missing vocab/targets, or tries to serve unpublished dates. Separate explicitly labeled practice/fallback content.
3. Prepare at least **7 × 3 distinct, manually approved** holes before any release. Use real scoring QA from the NLP thread; don't fabricate a reviewed bank.
4. Implement stable midnight rollover: preserve an active previous day until the player finishes or explicitly switches; offer a discoverable new-day action. Test restoring solved and capped state after refresh, date/scoring-version changes and invalid storage.
5. Produce accessible, spoiler-free three-hole results and mobile share text/clipboard fallback. Ensure capped markers and total arithmetic are correct; do not include target/guess words.
6. Run mobile smoke/performance/accessibility checks (320, 375, 390, 768px), build reproducibility, licenses/provenance, security audit of HTML/bundles/API/assets, host-specific abuse limits and privacy review. Record actual measurements if any.
7. Prepare deployment documentation, cost expectations and rollback. **Do not deploy or purchase hosting without approval.** No personal analytics collection until privacy/provider plan approved.

## Deliverables / definition of done

A finite, reviewed schedule backed by real NLP rankings; verified version-safe UTC course selection; correct spoiler-free scorecards; reproducible builds/tests; documented privacy/licenses/security and pending owner decisions. A release candidate is not automatically a deployed product.

## Kickoff message for its own ChatGPT thread

> Own the Word Golf daily challenge, sharing and release-readiness workstream. Read `docs/handoffs/04-daily-challenges-launch.md`, `docs/WORKSTREAMS.md`, `WORD_LINKS_HANDOFF.md` and the ADRs. Prepare versioned three-hole UTC scheduling, secure separation of public/private puzzle data, a reviewed-seven-day bank workflow, progress rollover and spoiler-free scores. Integrate only verified NLP/rules results from other threads. Never mark sample/repeated puzzles as approved; do not publish or incur costs. Implement what is safe now and list clearly what depends on the other threads.