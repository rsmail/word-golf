# ADR 0005: Numerical scores for capped, unsolved holes

- **Status:** Accepted as a product decision; not yet implemented (2026-12-30)
- **Decision maker:** Product owner
- **Related:** ADR 0003 (par calibration), ADR 0004 (sequential holes and maximum strokes)

## Context

The daily course has three sequential holes. A player may struggle to guess a hidden target within a reasonable number of strokes. The owner wants every hole to contribute a numerical result so the course always has a comparable score, potentially supporting a personal handicap-like metric in the future. An uncapped, unsolved hole should not dominate the entire course.

## Decision

1. Each hole will have a published **Maximum Strokes** value, calibrated later using model-based puzzle tests and real playtesting. A provisional cap can be used in development, but should not be advertised as calibrated.
2. On reaching the maximum without guessing the exact target, the player **picks up** and receives that numeric maximum as the hole's score. The hole is marked **Capped**, not **Holed**; the target can be revealed and the next hole unlocks.
3. A correctly guessed exact target on the maximum permitted stroke counts as **Holed** with that numeric stroke count, not Capped.
4. The daily total is the sum of three numerical hole scores; relative-to-par score can be calculated from these and the course par. Display a capped indicator so a completed solution is not confused with a pickup.
5. Continue preserving the distinction between accepted guesses (strokes) and rejected guesses (no strokes). Score cannot exceed the maximum through ordinary play.
6. Do **not** label a simple running relative-to-par average as an official golf handicap. A useful personal skill or handicap-like index requires enough rounds, stable scoring and difficulty calibration. Define that separately after playtests.

## Resolved by ADR 0006

Players **may pick up early**, after confirmation, and receive the full numeric maximum with the target revealed. Track valid guesses separately from the scoring value and preserve an explicit reason for the capped result.

## Questions still open

- How should the precise cap relate to par and hole difficulty? This is deferred to research and playtests (ADR 0003).

## Implementation impact

- Add `capped` as a terminal per-hole status, distinct from `solved`/`playing`; version the persisted client state and validate migrations instead of silently interpreting older DNF entries as capped.
- Record `holeScore` numerically: solved = accepted strokes, capped = published maximum. Do not record uncompleted holes as finished until solved or capped.
- Calculate the daily total after all three holes are terminal; label pickups in the scorecard and spoiler-free share text.
- Enforce sequential progression (ADR 0004) and cap the number of accepted strokes. Test exact match at cap, cap on wrong last guess, refresh after cap, duplicate rejection, multi-hole totals, and share not leaking answers.
- Current synthetic fixture prototype still uses DNF for give-up/max and allows free navigation. This ADR is **not** an assertion that those behaviors have already changed.
