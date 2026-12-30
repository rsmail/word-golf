# ADR 0007: Progressive paid Caddie Hints after par

- **Status:** Accepted product direction; hint count, cap interaction, and eligibility details pending; not implemented (2026-12-30)
- **Decision maker:** Product owner
- **Related:** ADR 0003 (par calibration), ADR 0005 (numeric cap), ADR 0006 (early pickup)

## Context

Word Links begins with one free clue. A player can get stuck even when semantic distance feedback is working. The owner prefers optional help over forced guesses, but wants a meaningful score trade-off. Additional hints should be **better / more revealing** than earlier hints.

## Accepted decision

1. The first hint is free and visible at the start of the hole.
2. **After the player reaches par without solving the target, they may request additional Caddie Hints.** Hints are optional, not automatically revealed.
3. **Each additional Caddie Hint costs another +1 penalty stroke** on the hole score. Thus one purchased hint costs +1 total, two purchased hints cost +2 total, etc.
4. **Hints progress from broad to increasingly useful and specific.** Each subsequent clue must give the player more actionable guidance without simply saying the target word.
5. Buying a hint is not a word guess, does not change ball distance, and does not fabricate an accepted shot. Guess count and hint penalties remain distinct.
6. A hole ended by pickup or automatic cap still receives the maximum numerical score under ADR 0005–0006. Exact cap/penalty interaction needs a separate rule; penalties must not make a capped hole exceed the published maximum.
7. Par, maximum, hint count, and hint quality require review with real NLP scoring and playtesting. These are product decisions, not features already implemented in the fixture prototype.

## Implementation recommendations (not yet accepted as final rules)

- Unlock the first purchasable hint when **accepted word guesses** reach par (rather than when the score reaches par due to penalties).
- Author a finite, ordered sequence of per-hole hint text in the private puzzle bank; reveal each next hint only upon explicit purchase. Do not include unrevealed hint text in the initial client payload.
- Show a clear preview like `Caddie Hint 2 • +1 stroke` and an accessible confirmation. Persist purchased hint indices across reloads, and never double-charge an already purchased hint.
- Display score as `accepted guesses + hint penalties`, with separate counters, subject to the hole cap. A solved hole may finish with a score greater than its accepted-guess count.
- Test paid hints in order, rapid repeat taps, refresh, hint availability, exact solve after paid hints, early pickup, cap boundary and spoiler-safe sharing.

## Open question for product owner

**Deferred by product owner (2026-12-30):** How many progressively stronger paid hints should one hole offer? A small fixed number (for example, two or three), or should that vary by puzzle difficulty? No count is approved yet; revisit after scoring and playtests. We also need to settle how hint penalties interact with reaching the maximum score.

## Implementation impact

- Add a private ordered `extraHints` list to puzzle metadata, served one hint at a time on a validated request.
- Add a hint action that records which hint has been purchased and charges a single +1 per distinct hint. With local guest state, do not claim cheating is prevented.
- Keep score, actual guesses, and penalty strokes separate; mark `Holed` vs `Capped` clearly.
- The current prototype has **not** implemented purchased hints or calibrated numerical capped scoring.
