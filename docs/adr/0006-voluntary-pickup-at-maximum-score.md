# ADR 0006: Voluntary early pickup receives the maximum hole score

- **Status:** Accepted as a product decision; not yet implemented (2026-12-30)
- **Decision maker:** Product owner
- **Related:** ADR 0003 (par calibration), ADR 0004 (sequential holes), ADR 0005 (capped numerical scores)

## Context

A player may know they are stuck well before they reach a hole's maximum number of accepted guesses. Forcing pointless guesses creates friction and does not meaningfully measure skill. The product owner has already decided that every concluded hole should produce a numeric score to make three-hole totals possible and eventually support a carefully calibrated personal handicap-like measure.

## Decision

1. A player may **Pick up** at any point during an unsolved hole, including at zero strokes, after an explicit confirmation. The UI will explain that picking up scores the hole's full published **Maximum Strokes**, even if the player has taken fewer actual guesses.
2. The hole ends as **Capped** and records `holeScore = maximumStrokes` for course-scoring purposes. Do not add the difference as synthetic guesses to stroke history; keep `strokesTaken` as the number of valid words actually submitted.
3. Reveal the **Target Word** only after the player confirms pickup. Save `endedReason = 'voluntary-pickup'` separately from automatic pickup upon reaching the cap, so future playtest analysis can distinguish them.
4. Unlock the next hole in sequence. A three-hole daily course in which one or more holes are capped still has a valid numeric total, with clearly marked caps. In a spoiler-free share, never include revealed target words.
5. No extra penalty beyond the published maximum. Keep the maximum configurable per hole, and calibrate it alongside par later. Do not treat the resulting personal-score aggregates as an official golf handicap.
6. A correct exact guess on the final allowed stroke counts as **Holed**, not **Capped**, per ADR 0005. Once a hole is terminal, neither another guess nor another pickup changes the score.

## Implementation impact

- Replace the fixture prototype's destructive `Give up → DNF` path with `Pick up → Capped` and numerical scoring in a future implementation pass. This ADR does **not** claim that behavior is already implemented.
- Add a confirmation that visibly states the hole score and answer-reveal consequence before the action.
- Separate `strokesTaken` from `holeScore`; use `holeScore` for daily totals and relative-to-par, and the former for history and progress display. Use a terminal status and an explicit `endedReason`.
- Persist pickup atomically, keep confirmation and submission from racing, and disallow pickup of a finished hole. Handle reloads, repeated clicks, and older DNF saves without silently converting records.
- Test pickup at zero guesses, early pickup, automatic cap, exact target at cap, and the spoiler-free three-hole scorecard.

## Deferred

The maximum-strokes value, relationship to par, handicap calculations, and whether additional hints are useful remain open to model-based research and real playtests.
