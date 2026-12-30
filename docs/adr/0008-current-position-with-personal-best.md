# ADR 0008: Show current ball position and personal-best guess

- **Status:** Accepted product direction; visual treatment and any mechanic changes pending (2026-12-30)
- **Decision maker:** Product owner
- **Related:** Core gameplay in `WORD_LINKS_HANDOFF.md`, ADR 0001 (game-first scoring)

## Context

Each accepted guess is evaluated independently against the hidden target word. The current ball position represents the latest accepted guess, so a weak guess can move the ball farther from the flag even after a strong earlier guess. This could make players feel lost if their closest guess is difficult to find.

## Accepted decision

1. **The ball tracks the current guess**, not the historically closest guess. It can move closer or farther after each accepted shot.
2. **Always show a separate personal-best guess** (its word and yardage) so players can get back on track. The best guess must not be overwritten by a worse shot.
3. **Each new valid guess still scores against the hidden target**, not against the previous guess or the best guess. The best is information, not a checkpoint that alters scoring or strokes.
4. Exact target detection remains the only way to hole out. No penalty is added just because a guess is farther away.
5. Preserve and restore both current and best guesses in local progress. If a new guess ties the best rank, prefer the previously established best for a stable display.

## Suggested UX (not yet finalized)

- Put `Current: 230 yd` and `Best: LAVA · 25 yd` near the course, using text and not color alone.
- Consider a faint marker or trail at the best landing point, visually distinct from the live white ball; a marker does not change current ball position or imply a checkpoint.
- Keep the current accepted guess in history with explicit `Closer` / `Farther` / `Same` feedback, based on rank rather than rounded yards.
- Initial tee word is a free anchor; if it remains the best proximity prior to the first accepted shot, label it as the **tee anchor** rather than misrepresenting it as a guessed stroke.
- Test whether the ball moving backwards feels punitive even with a visible personal best, before revising the core mechanic.

## Deferred playtest risk — loss of progress

The owner raised a specific concern: when an accepted guess sends the ball much farther away, **it can feel as though all progress has been lost** even though the prior best guess is saved. This is a potentially fundamental gameplay issue, not merely a cosmetic choice.

**Decision (2026-12-30): Do not redesign the backwards-ball mechanic yet.** First test a working prototype with actual embedding-based scores. Observe whether players can use their persistent best guess to recover, whether the backward movement discourages exploration, and whether the distinction between *current* and *best* is clear on mobile. Revisit the mechanic after hands-on playtesting, not through speculative decisions now.

Candidate ideas such as a visible best-shot marker, alternate progress visualization or mechanics are **not approved changes**; consider them only after testing. Preserving the best guess is accepted and remains mandatory.

## Implementation status

The current fixture prototype already reports a best guess separately and lets the ball move backward. This ADR formalizes the desired behavior for future MVP and real-NLP work; specific visual refinements are not yet verified.
