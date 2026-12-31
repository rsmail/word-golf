# Thread 1 — Gameplay reliability and testing

**Mission:** Make the existing synthetic fixture prototype robust and pleasant to use, before layering new game rules or 3D rendering on top.

## Starting point (verify against GitHub before making edits)

- Repository: https://github.com/rsmail/word-golf
- The app is a dependency-free Node 20+ HTTP server with browser HTML/CSS/SVG and ES modules. Its relevant files are `server.js`, `lib/game.js`, `lib/puzzles.js`, `public/app.js`, `public/game.js`, `public/index.html`, `tests/`.
- The previously reported bug was that the text field remained disabled after the first successful shot: `pending` was reset but no final render followed. The fix is in `public/app.js` on `main` (commit `a0e5b3b`). **Verify** the fix rather than assuming the user's local running copy includes it.
- There is an optional `tests/browser_smoke.py` that mocks APIs and checks 320/375/390/768px flows. Do not claim real browser tests passed until actually run.
- The scoring data is deliberately **synthetic**, not genuine NLP.

## Work to do

1. Inspect the current repository and Git status, run `npm run check` and `python -m unittest discover -s tests -p 'test_*.py'`; run browser smoke tests if Playwright is installed, or install it only if permitted and feasible. Record what actually ran.
2. Reproduce the first-shot input lifecycle in a real browser; verify at least three consecutive unique guesses, Enter key, button tap, input focus, fast double submission, API failure, unknown word, duplicate/tee rejection and no extra strokes.
3. Cover refresh/reopen, corrupt localStorage, leaving/returning to a hole, stale responses, completion, give-up, midnight rollover, 320px phones, desktop and reduced motion.
4. Add automated regressions for uncovered critical paths. Prefer true browser/end-to-end API coverage over mocked-only checks; make test setup reproducible on Windows PowerShell.
5. Fix real bugs, not just tests. Keep server-side answers isolated and do not expose target/rank tables to the browser.
6. Remove misleading README test claims if tests were not actually executed. Leave clear reproduction and test commands.

## Scope boundaries

- **Do not** replace the 2D visual system in this thread; the 3D art direction has its own thread.
- **Do not** alter similarity scores or pretend fixture ranks are real. Real NLP is another thread.
- **Do not** implement new stroke-cap/hint policies; golf rules own those features.
- Avoid wholesale frameworks/dependency rewrites without a measured reason; don't delete uncommitted changes.

## Done when

The player can submit repeated words on mobile and desktop without getting locked out; bad requests do not burn strokes; saved sessions resume safely; tests explicitly cover these behaviors and pass; source changes are committed to a feature branch or PR with file list and actual commands/results.

## Kickoff message for its own ChatGPT thread

> Work only on Word Golf gameplay reliability and automated testing. Read `docs/handoffs/01-reliability-testing.md`, `docs/WORKSTREAMS.md`, `WORD_LINKS_HANDOFF.md`, and current GitHub source. Inspect the fix for the one-shot-disabled-input bug, run tests, reproduce issues and implement fixes. Do not work on 3D visuals, NLP or new rules. Use a feature branch/PR where possible and report verified test results, files changed and remaining bugs.