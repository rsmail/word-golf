# ADR 0002: Three holes per daily course

- **Status:** Accepted (2026-12-30)
- **Decision maker:** Product owner
- **Context:** The game is intended to work as a short, shareable daily golf-themed semantic word puzzle. We considered a single daily hole, three daily holes, or unlimited holes with a daily challenge.

## Decision

Offer **three holes in each Daily Course**. Present them in a fixed order, with per-hole strokes/par and a combined course score. The player subsequently chose **sequential progression** (see ADR 0004). Each hole has its own hidden Target Word, Tee Word, and Hint. The initial design proposes three difficulty levels, provisionally par 3, par 4, and par 5.

## Rationale

Three holes reinforce the golf theme and provide a meaningful combined score without asking a first-time player to commit to a long round. A fixed daily course supports friendly comparison and spoiler-free sharing. The product should remain playable on mobile without registration.

## Consequences

- The Daily Course UI, persistence, scoring, and share text must support three independent holes.
- Players must be able to resume progress without losing completed holes.
- The original DNF rule must not be silently changed to a numerical course score. ADR 0004 leaves the precise treatment of a future maximum-strokes cap open pending a product decision.
- All players on a given UTC date and scoring version should receive the same holes.
- A three-hole bank requires more reviewed target words than a one-hole bank.

## Deferred

- Whether pars of **3/4/5 strokes** are achievable or fun will be tested against actual semantic rankings and player completion data. They are **provisional**, not established difficulty calibrations.
- Optional unlimited practice mode can be evaluated after the daily experience works well; it is not part of this decision.
