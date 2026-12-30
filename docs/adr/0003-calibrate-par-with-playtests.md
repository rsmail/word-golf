# ADR 0003: Calibrate par using puzzle difficulty and playtests

- **Status:** Accepted provisionally (2026-12-30)
- **Decision maker:** Product owner
- **Context:** Word Links has three holes per daily course. Traditional golf pars of 3, 4, and 5 were proposed, but guessing a hidden word in so few unique attempts may be unrealistic. Arbitrarily high pars would also weaken the golf theme.

## Decision

**Do not commit to fixed par values yet.** Treat displayed pars during development as provisional. Preserve golf scoring as `strokes - par` for solved holes, with numerical capped scores for unsolved holes (ADRs 0005–0006). Research and tune per-hole par only after a real semantic scoring model and a set of human-reviewed puzzles are available, using actual playtest completion and stroke distributions.

This decision does **not** establish a new par scale or promise to use either 3/4/5 or 10/15/20. Provisional scores in synthetic fixtures are for testing mechanics, not difficulty calibration.

## Rationale

Par should represent a meaningful target for human players rather than a number borrowed from golf. Because Word Links requires an exact answer, difficulty depends on clues, starting word, target, vocabulary, and the model's semantic neighborhood. Determining par before those factors are tested risks making every hole feel unfair or trivial.

## Consequences

- Keep each hole's par configurable in puzzle metadata rather than hardcoding a fixed 3/4/5 sequence.
- Do not describe fixture pars as scientifically or empirically calibrated.
- Keep numerical score and scorecard labels consistent when par values change in a future version.
- Once a daily puzzle is published, keep its par and scoring version stable for fair same-day comparisons.

## Deferred research

After real embedding rankings are generated, test candidate holes with people unfamiliar with the game. Track completion, median and spread of valid strokes for completed holes, DNF frequency, and whether hints are interpretable; avoid treating completed-only stroke medians as representative of all players. Use these observations to propose meaningful pars and difficulty tiers. Revisit this ADR after evidence is available.
