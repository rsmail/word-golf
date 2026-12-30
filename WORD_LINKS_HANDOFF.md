# Word Links — Codex implementation handoff

**Owner:** Rory Smail  
**Date:** 23 December 2026  
**Status:** New project; no implementation supplied.  
**Working title:** Word Links (placeholder; check name availability before public launch).

## 0. Instructions for the coding agent

You are the implementation agent working in Rory's VS Code workspace. Build a playable, polished, mobile-first semantic word guessing game themed around golf. The project is intended to be an independently developed, publicly deployable portfolio product, not just an ML notebook.

- Inspect the current workspace, Git status, existing files and installed tooling first. If empty, scaffold the project. Do not overwrite unrelated files or discard user changes. If no project exists, use a `word-links` folder only if appropriate to the current workspace.
- Read this entire handoff before making architectural changes. Treat the game mechanic in section 1 as the product requirement; treat the technical stack, scoring curve and branding as proposed defaults that can be revised with evidence.
- Implement phase 1 end-to-end and run tests before adding features. Continue through the MVP phases as far as practical. Do not stop at a plan, mockup, or README.
- Use a local, explicitly labeled synthetic fixture to develop without a model download; replace it with real generated rankings for any public build. Never present fixture scores as real embedding results.
- Use current stable compatible dependencies, lock versions, record setup commands, and keep the repository reproducible on Windows/PowerShell as well as other platforms. Ask before purchases, paid cloud resources, account linking, public deployment, or destructive operations. No paid AI API is needed.
- At handoff back to Rory, report files changed, commands and test results, how to launch, limitations, and what remains. Do not claim users, deployed status, or metrics unless measured.

## 1. Product concept — non-negotiable core

A player is on a golf hole. At the tee, they see a starting word, a hint, and the flag representing a **hidden goal word**. They type a guess to take a shot. The ball moves closer to the flag if the guess is more semantically related to the goal than the previous word, and farther away if it is less related. Each valid unique guess counts as one stroke. Guessing the exact goal word sinks the ball. Aim to finish at or below par.

This is a semantic guessing game, not a spelling game, word ladder, synonym-only game, golf swing simulator, or a game where the player sees the target word. The ball's position is meaningful feedback, not decoration. A player does not have to guess a word related to their previous guess; all guesses are evaluated against the hidden target. They can recover from a bad shot.

**One-sentence pitch:** Guess the mystery word in as few strokes as possible. Every word is a golf shot.

### Example round (illustrative distances, NOT computed model results)

| Action | Word | Distance to flag | Feedback |
|---|---|---:|---|
| Tee (free) | mountain | 180 yd | Hint: a natural phenomenon |
| Stroke 1 | earthquake | 95 yd | Closer |
| Stroke 2 | lava | 25 yd | Closer |
| Stroke 3 | ocean | 230 yd | Farther / rough |
| Stroke 4 | eruption | 10 yd | Closer / green |
| Stroke 5 | volcano | 0 yd | Holed, +1 on par 4 |

The target `volcano` would not be displayed until the correct guess or a deliberate give-up. Actual rankings may differ from this example. Do not force real semantic scores to match it.

### Audience and goals

- Casual puzzle players, friends sharing scores, and daily word-game fans.
- A first-time visitor should understand the mechanic in seconds and play without an account, download or payment.
- Mobile web first; desktop should work equally well. Native app and monetization are not MVP goals.
- Portfolio goal: demonstrate product engineering, NLP, data preprocessing, API design, testing, deployment, accessibility and iteration using real feedback.
- Originality is unverified: Contexto, Semantle and Word Golf are adjacent concepts. Differentiate through the hidden target, physical golf feedback and shareable golf scoring; do not copy their branding, assets, UI or puzzle datasets.

## 2. Gameplay specification

### Round flow

1. Open the site directly into today's hole. Show the tee word, a concise hint, par, stroke count (0), ball, and flag. A short optional tutorial explains that related meanings move the ball closer.
2. Player types a single English word and presses Enter or **Take shot**.
3. Validate the guess. Empty, invalid, unknown and previously guessed words (including the starting word) do not count as strokes or move the ball. Show a friendly message. Use lowercase normalization, trim, and restrict to ASCII letters for the MVP; explicitly state that compounds with spaces, punctuation and hyphens are not accepted yet.
4. For a valid unique guess, increment stroke count and score against the target. Animate the ball to the new position. Update distance, closer/farther/no-change feedback and history. Preserve the best guess separately from the current one.
5. Exact target match always gives zero yards, sinks the ball, freezes the hole, and shows strokes relative to par. Similar words or inflections never silently count as the exact answer. If appropriate, curate a different target rather than introducing hidden aliases.
6. A player can give up after a confirmation, revealing the answer and marking the hole as DNF. DNF is not a completed numerical score. No forced failure at par; beginners should be able to continue. A generous operational limit (e.g. 100 valid guesses) prevents unbounded state, with an explicit DNF if reached.
7. Save guest progress locally so refreshes and reopened tabs restore the same hole. Use the puzzle date (UTC) and puzzle ID to scope progress. If a player crosses midnight during a session, keep their existing puzzle through completion; support today's new puzzle via an explicit action. No login in MVP.

### Golf terminology

| Relative score | Display |
|---|---|
| One stroke | Hole in one |
| −3 | Albatross |
| −2 | Eagle |
| −1 | Birdie |
| 0 | Par |
| +1 | Bogey |
| +2 | Double bogey |
| Other | Signed relative score |

Par is a manually curated difficulty estimate in MVP. Don't claim a par is calibrated until playtests support it. A stroke is a valid unique guess, not a penalty for a typo. Bunkers, water and rough are visual atmosphere initially; do not invent arbitrary penalties that make the semantic feedback harder to understand.

### Daily format

- Phase 1: one fully playable hole, with a real model-derived puzzle before public release.
- Phase 2: a single daily course of three curated holes, provisionally par 3, 4 and 5. Total score is sum(strokes) − sum(par) only if all holes are completed. Otherwise show DNF alongside completed-hole scores.
- Everyone gets the same puzzles for a given UTC date and scoring version. Make the reset time clear. No random change on page reload.
- Ship a small manually reviewed puzzle bank first (goal: at least 7 days of 3 holes). The offline authoring tool can generate candidates, but a human should check clues and distance intuition. Do not auto-publish unreviewed puzzles or silently reuse a completed answer when the bank is exhausted. Document the finite schedule and supply a labeled practice fallback if needed.

## 3. Semantic engine — real NLP, no live LLM required

### Model recommendation and provenance

Rory originally proposed Word2Vec. For the first implementation, use a **replaceable static embedding backend**, preferably Stanford GloVe 100d as the initial candidate. GloVe is not Word2Vec, but both provide dense word vectors suitable for cosine similarity. A Google News Word2Vec comparison can be added later if redistribution rights and quality justify it. No need to train a neural network from scratch.

Official source: https://nlp.stanford.edu/projects/glove/ — Stanford lists its pretrained vectors under the Public Domain Dedication and License (PDDL 1.0). Source code is separately Apache-2.0. Consider the 2024 Wikipedia/Gigaword 100d release or the older 6B 100d release; choose one, pin its version and checksum, and record exact provenance in `THIRD_PARTY_NOTICES.md`. The 2024 100d archive is listed as 560 MB, so keep downloads out of Git and make the download optional for routine development. Do not commit the full embedding model. Verify redistribution terms for every added vocabulary/word-frequency asset too.

### Offline generation algorithm

1. Extract a versioned English guess vocabulary, initially around 30k–60k common and reasonably recognizable single-word tokens supported by the chosen model. Choose frequency/filter resources with documented rights; keep filtering deterministic and log exclusions. Remove malformed tokens and curate clearly unsuitable terms for hints/targets. Keep accepted guess vocabulary broad enough for plausible guesses. Avoid surprising rejections of ordinary words.
2. Create a normalized embedding matrix `E` of shape `(V, D)` using NumPy float32. Drop missing/zero/non-finite vectors with diagnostics. Use stable vocabulary IDs.
3. For each manually chosen target `t`, compute `scores = E @ E[t]`, i.e., cosine similarity after L2 normalization.
4. Force target to rank 0. Sort other words by decreasing similarity; deterministic ties use vocabulary ID. Assign unique integer ranks `1 ... V-1`.
5. Save target-specific rank arrays (e.g. uint16 for V <= 65,536, otherwise uint32) keyed by vocabulary ID; use JSON for tiny development fixtures and binary arrays or compact JSON for production. Generate a manifest with vocabulary version, scoring version, model ID, checksums and puzzle IDs. Keep target metadata/ranks server-only. No need for a vector DB, k-NN service or live Python inference.
6. Provide a CLI to build the vocabulary/rank artifacts and another to inspect the nearest words, ranks of selected guesses, and the proposed starting word. Save a readable preview for manual puzzle QA.

### Rank-to-distance mapping (initial proposed tuning)

Raw cosine differences can be unintuitive across target words. Ranking gives a consistent relative notion of proximity across puzzles. Use a log-scaled rank-to-distance curve so the thousands of distant words do not consume most of the visual space.

```python
import math

def yards(rank: int, vocab_size: int, max_yards: float = 350.0) -> float:
    assert vocab_size >= 2 and 0 <= rank < vocab_size
    if rank == 0:
        return 0.0
    return 1.0 + (max_yards - 1.0) * math.log1p(rank - 1) / math.log1p(vocab_size - 2) if vocab_size > 2 else 1.0
```

Equivalent clearer production form: for V > 2, `1 + 349 * log(rank)/log(V-1)` for rank >= 1; for V=2 the only wrong word is 1 yard away. Rank 0 alone is the hole. Distance is monotonic. The first non-target neighbor is 1 yard away; the worst is 350. Use full internal precision for ordering and show rounded yards in UI (minimum display of 1 for an incorrect guess). Compare ranks rather than rounded display distances for closer/farther status. If rounded distance is unchanged but the rank improved, say `Closer (still X yd)` or show a small indicator.

This curve is a starting point, not a validated game balance. Inspect typical ranks and adjust the curve/thresholds if close guesses feel visually too far apart. If version changes, never change scoring mid-course. Unit-test endpoints, monotonicity, deterministic ties, invalid input and exact target handling.

### Start word and clues

- Start word is a free anchor (not a shot). It must be accepted, not the target, and be far enough from the target to make progress meaningful but not so remote that the clue feels useless. Start with a human-reviewed starting distance of roughly 120–260 yards; tune using actual model outputs.
- One free clue per hole, short and broadly interpretable. Avoid target substring, near-spelling giveaways, explicit answer, unsafe content, ambiguous targets with no sensible path, and clues that match a wholly different embedding sense. Select ordinary nouns/verbs/adjectives with coherent neighbors.
- Static embeddings conflate word senses and encode corpus biases. They are not ground truth. Build a small QA set of obvious related/unrelated examples, inspect weird rankings and reject problematic targets. A future model bake-off can compare Word2Vec, GloVe and other licensed embeddings via human-rated guess ordering and puzzle completion rates. Do not claim NLP quality based on the model name alone.

## 4. Visual and interaction design

Aim for a clean, playful mobile golf scorecard aesthetic. Original, lightweight SVG vector art, not a full 3D engine. Avoid template-like SaaS dashboard styling.

- Course at the center: overhead view, green fairway, deeper green rough, pale sand, optional blue water, a white ball and red/orange flag. Use curved fairway outlines, subtle textures and readable labels. Build with SVG viewBox and CSS; no paid game asset packs.
- Clear header: wordmark, daily date/hole number, par and strokes. Hint visible by default. Put a large word field and shot button below the course, easily reachable on a phone. Show remaining distance prominently. Keep previous guesses in a compact list below.
- Ball's geometry must honestly represent scoring. For MVP, choose a fixed flag coordinate and a fixed straight or radial playable corridor. Compute `radius = maxRadius * yards / maxYards`; place ball at that radius from flag on a consistent ray (or deterministic small angular offsets derived from word ID if the entire radius remains in bounds). Map tee and previous shot positions with the same function. Never use independent x/y embedding axes: a 2D PCA/t-SNE plot would not preserve the intended distance semantics. Do not make direction imply semantic categories without a defined mapping.
- Use the radial corridor with bounds and ball/flag padding; map landing zones by actual yards (e.g. green <= 35, fairway <= 200, rough otherwise; thresholds subject to testing). Design decorative bunkers/water to avoid contradicting the landing zone. For MVP, no hazard penalties or random hit locations. A bad guess literally travels farther away even if it feels like a backwards shot.
- A shot animation can use a short arc or easing (roughly 300–600 ms), with previous ball markers fading and a trail. Final resting position must match scored distance exactly. Support `prefers-reduced-motion`, keyboard submission, visible focus, readable contrast, screen-reader live feedback and non-color-only status. Use a text distance for people who cannot see the course.
- A very short how-to modal or inline explainer; a scorecard on completion, replay practice (optional), next hole, and share action. No sign-in wall, ad units, or extra setup before the first shot.

### Suggested screen layout (wireframe)

```text
 WORD LINKS                            [?]
 DAILY COURSE             HOLE 1/3 · PAR 4

 +-----------------------------------------+
 |               FLAG / ?                  |
 |              ( green )                  |
 |                 .                       |
 |              o  ball                    |
 |               .                         |
 |           [tee: MOUNTAIN]               |
 +-----------------------------------------+

  25 yd to hole                 2 strokes
  Hint: A natural phenomenon
  [ Enter a word...          ] [Take shot]
  LAVA          25 yd          Closer ↑
  EARTHQUAKE    95 yd          Closer ↑
  MOUNTAIN     180 yd          Tee
```

## 5. Recommended implementation architecture

Use a small full-stack TypeScript project, not multiple microservices. Suggested defaults:

| Layer | Choice |
|---|---|
| Web | Next.js App Router, React, TypeScript |
| Styling | Plain CSS / CSS modules, or Tailwind if already present |
| Game art | SVG + CSS animation; no game engine |
| Scoring | TypeScript server-only rank lookup and distance transform |
| Offline NLP | Python 3, NumPy; optional licensed vocabulary tools |
| Guest state | Browser localStorage, versioned schema |
| Tests | Vitest (logic); Playwright (browser flows); Python pytest |
| Deployment | Node-capable host (e.g. Vercel), or Docker-compatible hosting later |
| CI | GitHub Actions for lint, types, unit tests and build |

Keep deployment portable. No AWS, database, authentication, WebSocket or Redis requirement until the product needs it. Do not incur costs without permission. A Node runtime is needed for filesystem-loaded rank artifacts unless you deliberately adapt the loader for a different runtime. Ensure production packaging includes the required private artifacts; verify with the actual production build.

### Proposed structure (adapt to existing repo)

```text
word-links/
  app/
    page.tsx
    layout.tsx
    api/course/route.ts
    api/guess/route.ts
    api/reveal/route.ts
  components/
    GolfCourse.tsx
    GuessForm.tsx
    GuessHistory.tsx
    HoleScorecard.tsx
  lib/
    game-types.ts
    distance.ts
    game-state.ts
    server/
      puzzle-store.ts
      scoring.ts
      validation.ts
  data/
    fixtures/             # explicitly synthetic dev/test fixtures
    generated/            # private build artifacts; not public static files
    puzzle-bank/          # private curated target metadata, not client imports
  scripts/
    build_embeddings.py
    build_puzzles.py
    inspect_puzzle.py
  tests/
  e2e/
  .github/workflows/ci.yml
  .gitignore
  .env.example
  THIRD_PARTY_NOTICES.md
  README.md
```

Private does not mean secure if committed to a public repository. Keep live answer banks and target-specific ranks out of public Git history and `public/`, use a private repo initially or supply real artifacts securely to deployment at build/runtime. Synthetic example puzzles may be public. Use server-only module boundaries and ensure answers are not included in browser source, server-rendered HTML, hydration payloads, error messages, or source maps.

### Public API sketch

`GET /api/course?date=YYYY-MM-DD` returns the available course ID, puzzle date, scoring version, and each hole's public metadata. Only serve current or explicitly supported historical courses; never expose future answers. If date omitted, use UTC current day.

```json
{
  "courseId": "daily-2026-12-23",
  "date": "2026-12-23",
  "scoringVersion": "rank-v1",
  "holes": [{"id": "h1", "number": 1, "par": 4,
    "startWord": "mountain", "hint": "A natural phenomenon", "startYards": 180}]
}
```

`POST /api/guess` request: `{ "courseId": "...", "holeId": "h1", "word": "lava" }`.

Response: `{ "accepted": true, "word": "lava", "rank": 14, "yards": 88.2, "solved": false }` (illustrative values; only return actual generated results). Rank may be exposed as an opaque proximity value if needed to compare rounded distances. Prefer only showing yards to players. On exact match return `solved: true`, `rank: 0`, `yards: 0`; the word in that response is the player's own submitted answer. For invalid inputs return typed errors such as `UNKNOWN_WORD`, `INVALID_WORD`, `UNKNOWN_HOLE`, or `COURSE_UNAVAILABLE`. Use no-store responses for gameplay endpoints and never leak private arrays.

`POST /api/reveal` explicitly reveals a target after the client confirms give-up. This is not an anti-cheat endpoint; a determined player can intentionally reveal or enumerate answers. Client-side progress is acceptable for casual play. **Do not publish competitive leaderboards or trust submitted scores** until server-authoritative sessions, guess histories and verification exist. Add reasonable input length limits, request validation, rate limiting at the host/API for public deployment, same-origin requests and error handling. Don't claim cheat-proof gameplay.

### State and persistence

Per hole: `courseId`, `holeId`, `scoringVersion`, `status` (`playing|solved|dnf`), `guessHistory` including accepted words/ranks/distances, `currentDistance`, `bestGuess`, `strokes`, `startedAt` and `finishedAt`. Store local state under a versioned key. Derive strokes from valid accepted history; don't count tee. Use a pending state to prevent double submissions; reject duplicates after normalization before scoring; ignore late responses from an old hole. Reset only with explicit confirmation (prefer a separate practice mode). Handle malformed or stale localStorage without crashing; never silently mix scoring versions.

## 6. Sharing, retention and measurement

First distribution mechanism: share a spoiler-free scorecard as plain text with a link. Use Web Share API where available and clipboard fallback. Example (only example, not a real result):

```text
Word Links #001 ⛳
H1  🟢  Birdie (2/3)
H2  ⚪  Par (4/4)
H3  🦅  Eagle (3/5)
9 strokes · −3
[public URL]
```

No guessed words or target revealed in share text. Keep copy fallback working when native sharing is unavailable. Daily challenge and a local streak can encourage return play; do not add notifications or account systems first. Optional practice mode can be useful when the daily course is done.

Instrument only minimal, privacy-conscious events when deploying: `course_viewed`, `hole_started`, `guess_accepted`, `hole_solved`, `hole_dnf`, `course_completed`, `share_clicked`. Do not collect raw guesses, emails, IPs or personal details as application analytics by default; any provider may have separate handling, which must be reviewed. Use a disclosed pseudonymous identifier only if needed for repeat-play measurement; prefer aggregate counts otherwise. Obtain appropriate consent if required. No tracking integration until Rory approves provider and privacy setup. Dev logging alone does not measure actual users.

Useful metrics: unique players (state definition and limitations), completion rate, median strokes per hole, distribution of DNF, shares and next-day return rate (if measurable with consent). Prioritize whether users understand and enjoy the mechanic over maximizing play time. Use actual observations, not imagined résumé numbers.

## 7. Implementation phases and definition of done

### Phase 0 — workspace and foundations

- Inspect repo, create or adapt scaffold, set up TypeScript/Python environments, Git ignore, README, test scripts and synthetic fixture. Use npm (or existing package manager) consistently. Put secrets and large model files outside version control.
- Establish a reproducible quick-start with fixture mode that does not require internet or a large data download after dependencies are installed.

### Phase 1 — vertical slice (first playable hole)

- Implement input validation, rank lookup and deterministic rank-to-yards logic; fixture with known closer/farther/exact cases.
- Build `/api/course`, `/api/guess`, `/api/reveal`; keep the answer server-side. Implement state transitions, pending UI, duplicate handling and local persistence.
- Build responsive SVG golf hole, ball movement in both directions, guess history, par, hint, exact win and DNF. A visitor can play end-to-end without registration.
- Run unit/e2e tests and production build. Show Rory the runnable fixture prototype, clearly labeled.

### Phase 2 — real embeddings and daily course

- Acquire the selected permitted model with provenance; build/filter vocab and generate genuine rankings. If download is blocked, report it and provide exact commands; keep the demo visibly labeled and do not pretend real scoring works.
- Review example volcano hole against real model scores; curate new clues/targets rather than adjusting individual guesses arbitrarily. Prepare and QA the daily bank and 3-hole scorecard. Implement date selection and version stability.
- Add spoiler-free sharing and basic local progress across holes. Test mobile behavior and midnight rollover.

### Phase 3 — polish and public readiness

- Tune distance scaling and par using actual playtests. Ask a small set of friends to play without explanation; observe misunderstandings and improve onboarding. No claim that a specific number of users is guaranteed.
- Add accessible interactions, loading/error states, performance checks, favicon/metadata and share preview (no spoilers). Audit private artifact packaging, licenses, abuse limits, and deployment settings.
- Prepare a deployable production build and document hosting, artifact updates and any cost implications. Deploy publicly only with Rory's explicit approval. Provide README screenshots or GIF after a real working game exists; do not use mock screenshots as proof of completion.

### Phase 4 — only after MVP validation

Potential features: local streaks, archived/practice holes, course themes, optional progressive hints, friends' challenges, verified leaderboards with server-side sessions, model quality bake-off. Prioritize based on actual users. Native iOS app, multiplayer and account systems are non-goals for now.

## 8. Test and acceptance checklist

| Area | Required checks |
|---|---|
| Semantic engine | Identical target = 0; other ranks positive; ordering monotonic; stable ties; missing tokens; zero vectors; reproducible versioned output |
| Guess logic | Case/whitespace normalization; unknown/invalid no stroke; duplicate and tee no stroke; closer and farther both move; target increments exactly once and locks hole |
| Golf visuals | Same distance = same radial distance; no ball outside course; correct hole location; responsive and reduced motion; text status accessible |
| State | Refresh mid-hole; rapid Enter/double click; stale API response; corrupt localStorage; solved/DNF resume; crossing UTC midnight; course scoring version changes |
| Course scoring | Birdie/par/bogey/hole-in-one labels; cumulative stroke totals; DNF not numeric; no double advance; share has no answers |
| Security | Inspect HTML, network payloads and JS bundle for targets/ranks; no future puzzle leakage; request limits and validation; no public answer assets |
| Build | Fresh dependency install, lint, typecheck, unit tests, Python tests, Playwright, and production build/start on documented environment |

Test at common mobile widths (e.g. 320, 375, 390, 768 px) and desktop. Aim for fast first load and responsive guess feedback; measure locally and on deployed host before reporting any latency targets as achieved. Phase 1 is done when one complete fixture hole can be played through. Public MVP is done only when real scoring, reviewed daily puzzles, all gameplay features, deployment-ready build and documentation pass these checks.

## 9. Portfolio deliverables

- Clean repo, setup instructions, model/data provenance, architecture explanation, tests and reproducible preprocessing commands.
- A live URL once approved and deployed, plus short demo video or screenshots of the actual game.
- Short technical write-up explaining why rank-based cosine similarity was selected, how distance is mapped to the visual course, how puzzles are curated, and how feedback informed iteration.
- Track genuine metrics for future résumé bullets. Example templates (fill only with measured values):
  - Built and deployed a mobile-first semantic word game using TypeScript, React and pretrained [model], with deterministic cosine-similarity ranking over [verified vocabulary size] words.
  - Designed an offline NLP pipeline that precomputed [verified number] puzzle rankings, enabling server-side scoring without live model inference.
  - Reached [verified unique players] and improved [measured metric] from [baseline] to [result] through [specific tested change].

## 10. Suggested first Codex prompt

> Read WORD_LINKS_HANDOFF.md in full. Inspect this VS Code workspace and implement Word Links from phase 0 through the first playable vertical slice. Make reasonable engineering decisions without asking about minor details. Use a labeled synthetic test fixture initially, with a clean path to the real GloVe ranking pipeline. Prioritize a genuinely fun, visually polished mobile-first golf hole, where a guess can move the ball closer OR farther from a hidden word and only an exact match finishes. Preserve unrelated files. Run the unit tests, browser tests and production build; fix failures. Then continue with real embeddings and daily course features if feasible. Do not spend money or publish anything publicly. Report exact launch commands, test results and remaining work.

