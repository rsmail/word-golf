# ADR 0004: Sequential holes with a provisional maximum-strokes rule

- **Status:** Accepted; numerical cap behavior resolved in ADR 0005 (2026-12-30)
- **Decision maker:** Product owner
- **Context:** The three-hole daily course currently allows free navigation between holes. The product owner prefers sequential progression and proposed a golf-style maximum score so players are not stranded on an unsolved hole. The earlier handoff currently treats giving up or hitting a generous 100-stroke safety limit as DNF, not a numerical score.

## Accepted decisions

1. **Play the daily course sequentially:** Hole 1, then Hole 2, then Hole 3. Do not allow skipping forward to an untouched hole while the preceding hole remains in play.
2. **Provide a maximum-strokes mechanism per hole** so getting stuck does not indefinitely prevent the player from advancing. The exact limit should be calibrated using real embeddings and human playtests, alongside par (ADR 0003).
3. Keep the limit in per-hole metadata (or a versioned course policy), rather than hardcoding the eventual value. Keep published daily course rules stable for the full puzzle date and scoring version.

## Resolved question: numerical score at the maximum

The owner chose **numerical capped scoring** (ADR 0005): reaching the maximum without solving the target scores the published maximum, marks the hole **Capped**, and allows progression. A capped result is different from a solved result, but it counts toward a complete three-hole course score. The maximum and par will be calibrated later. Players may pick up *before* the maximum by confirmation and receive the full capped score (ADR 0006).

## Implementation impact

- Gate hole selection and next-hole navigation after a hole is concluded; keep resume and persistence for all three holes.
- Distinguish the generous 100-stroke *operational safety guard* from a future, much lower and calibrated *gameplay maximum*.
- Implement the `capped` hole status, numeric course totals, share text, and corresponding tests per ADR 0005.
- The current fixture prototype **does not yet enforce sequential progression** and still records DNF at 100 strokes or on give-up. This ADR documents product direction, not a completed code change.
