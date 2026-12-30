# ADR 0001: Gameplay quality takes priority over a fixed embedding model

- **Status:** Accepted (2026-12-30)
- **Context:** Word Links uses rank-based semantic similarity to move a golf ball toward a hidden target word. Static embedding models can yield relationships that are mathematically consistent but confusing to players.

## Decision

Use genuine NLP-derived scoring for guesses, with deterministic rankings within a scoring version. Prioritize good, intuitive puzzles over allegiance to a specific embedding model. If a target's semantic neighbors feel wrong, prefer excluding or revising that puzzle, or evaluating another model, instead of silently hand-editing individual guess scores.

## Deferred

The exact definition, evaluation rubric, and selection process for "good" words are not decided yet. Revisit after a playable prototype and example-model review. Do not block the vertical slice on these criteria.

## Consequences

- Scores for a given puzzle/version must come from the chosen reproducible NLP pipeline, not ad-hoc per-word adjustments.
- Puzzle curation is an explicit part of the product.
- Model comparisons and playtests may justify changing the scoring model in a new version.
- Synthetic fixture scores remain clearly labeled until real rankings are generated.
