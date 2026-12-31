# Thread 2 — Real NLP scoring and puzzle quality

**Mission:** Replace synthetic scores with genuine, deterministic model-derived semantic rankings and demonstrate that the *words make a good game*.

## Non-negotiable product decisions

- We picked **game-first, real-NLP scoring** (ADR 0001). Never manually fudge individual guesses' similarity scores; change the model, filtering or puzzle curation instead.
- All guesses are measured **against the hidden target**, not the previous guess. Exact answer alone sinks the ball.
- Three holes per day; actual par, stroke cap and hint count are deliberately uncalibrated and must not be declared final.
- The player's current ball can move backward; the best guess remains visible (ADR 0008). This concern should be playtested with real rankings, not redesigned speculatively.

## What exists / known shortcomings

- `scripts/build_embeddings.py`: reads licensed plaintext vectors, normalizes float32 matrix, applies ASCII token filter, produces SHA-256 provenance metadata.
- `scripts/build_puzzles.py`: deterministic cosine-rank arrays, stable vocabulary-ID ties, forced exact rank 0, but currently errors deliberately if run with `--approved`. Example curation is **not** an approved daily bank.
- `scripts/inspect_puzzle.py`: nearest-neighbor and individual guess inspection.
- `lib/puzzles.js`, `lib/game.js`, and `server.js` serve game metadata/rank lookups; `WORD_LINKS_DATA` switches local data. The default `data/fixtures/puzzles.json` is synthetic.
- `data/generated/` must remain private/gitignored; live target metadata/rank arrays are **not** safe to commit in a public repo. Confirm whether the repo is still public.
- The README mentions Stanford GloVe 100d as an initial candidate, not as a mandatory final model.

## Implementation phases

1. Read code, `THIRD_PARTY_NOTICES.md`, the original handoff's semantic-engine section and ADR 0001; run existing Node/Python tests.
2. Choose and verify an allowed GloVe release (or compare a compelling alternative), with exact model URL/version, redistribution rights and SHA-256. Do not incur costs. Do not put the full embedding archive or private answer bank in Git.
3. Build a reproducible vocabulary (~30k–60k common single English words initially), track rejected/missing tokens, and evaluate everyday guess coverage. Avoid dismissing obvious English words unnecessarily.
4. Produce versioned, normalized embeddings and full deterministic cosine rank arrays. Use exact target rank 0, tied scores ordered by stable ID. Keep the monotonic rank-to-yard transformation (or propose separately measured tuning; don't silently change scoring version).
5. Build a manual QA report: top neighbors, start-word rank/distance, known intuitive good/bad guess comparisons, ambiguous senses, corpus bias and at least several candidate hole playthroughs. Reject bad target puzzles rather than overriding ranks.
6. Test reproducibility, zero/NaN vectors, unknown words, licensing manifest/checksums, private API payloads and compiled frontend secrets. If unable to obtain the model here, provide exact download/build commands and label the output **not yet real**.
7. Expose a well-documented local `real-unreviewed` mode so another thread can safely consume reviewed puzzle records later. Production schedule belongs to the daily-challenge thread.

## Scope boundaries

- Don't redesign the 3D course or the UI.
- Don't hardcode final pars or limit hints—those need model data and playtests.
- Do not ship or publish unreviewed daily puzzles or a public production build.

## Done when

At least one real model-scored hole can be played end to end in local development; QA sample rankings are inspectable; model/license/provenance are documented; tests and privacy checks pass; no real target data is committed publicly.

## Kickoff message for its own ChatGPT thread

> Focus exclusively on Word Golf's real NLP scoring and puzzle-quality pipeline. Read `docs/handoffs/02-nlp-scoring-puzzle-quality.md`, `WORD_LINKS_HANDOFF.md`, `docs/WORKSTREAMS.md`, and ADR 0001. Evaluate GloVe and the existing Python rank builders, implement a reproducible real-scoring development path and a way to judge 'good words'. Never pass off synthetic scores as embeddings. Do not change 3D art or finalize par/hint policy. Commit code/tests through a scoped branch or PR, keeping real private answer assets out of public Git.