# Word Golf — workstream plan

Status: playable **synthetic-data prototype**, not a public or NLP-calibrated release. Discuss and implement each aspect in a separate ChatGPT thread in the same WordGolf Project. The GitHub repository is the source of truth. Use feature branches/PRs for parallel changes; read this file, `WORD_LINKS_HANDOFF.md`, and relevant ADRs at the start of a thread.

## 1 — Reliability and testing (first)

The first-shot keyboard bug came from setting `pending = false` without rendering again, leaving the input disabled. Fix is in `public/app.js`. Maintain browser coverage for repeated guesses, errors, solved states, reload and mobile keyboards; keep Node/Python tests passing.

**Done:** two or more consecutive guesses, invalid/duplicate guesses, error recovery, win/pickup and saved progress work on mobile and desktop.

## 2 — Visual direction: 3D golf diorama

The current flat SVG is **not** the intended visual quality. Aim for an original, high-quality, stylized **isometric 3D grass course**: lush terrain, carefully art-directed fairway/green/rough, soft sunlight, shadows, ball, flag, subtle motion and appealing proportions. Use the broad polish of a playful mobile strategy game as reference, but don't copy Clash of Clans assets or exact designs.

Prototype the scene in isolation before rebuilding the entire UI. A light Three.js scene is a candidate, not a final commitment; investigate runtime size, 320px phone usability, render performance, reduced-motion support and fallback. The ball's geometric distance from the flag must be an exact, monotonic function of semantic yardage, including backward shots. Keep text controls accessible outside the canvas.

**Done:** interactive scene at 320/375/390/768px and desktop, honest scoring geometry, usable input, measured performance, original assets.

## 3 — Real NLP scoring and puzzle quality

Produce versioned server-only target rankings from a permitted GloVe/other embedding model with a documented vocabulary, license, checksums, deterministic cosine ranking and QA tools. **Never hand-tune individual word scores** or call synthetic scores real. Curate targets, starting words, and clues against human expectations. Keep real answer/rank artifacts out of public Git history and client bundles.

**Done:** reproducible model bake, nearest-neighbor inspection, real scored sample puzzle, documented QA, server secrecy tests.

## 4 — Golf rules and scoring

See ADRs 0002–0008. Three holes **in sequence**; par and maximum cap calibrated later; capped hole and early pickup both give numerical scores; Caddie hints available after par, each costs +1, progressively more helpful (number deferred); separate actual guesses from scoring penalties; show current and best guesses. Test whether backwards motion feels frustrating before changing the mechanic.

**Done:** deterministic scored state transitions, cap/pickup/hint accounting, accessible UI, progress migrations, complete 3-hole scorecard.

## 5 — Daily challenge and launch readiness

Reviewed daily bank of three puzzles with UTC reset; spoiler-free sharing; mobile onboarding, analytics/privacy review, original brand polish and performance/accessibility audit. Handicap is a possible later feature, **not calibrated yet**. Public deployment requires explicit approval.

**Done:** reviewed seven-day genuine puzzle bank, reproducible production build and tests, licensing and secret-artifact audit, playtest findings.

## Coordination

- One task, one thread and preferably one GitHub feature branch at a time; avoid concurrent edits to `public/app.js` without coordination.
- Every implementation thread should end with changed files, test results, a real screenshot or performance measurement when relevant, outstanding decisions, and the commit or PR.
- Priority: reliability now; **visual design and NLP can proceed in parallel** after that; integrate rules before final daily/scorecard polish; launch last.
