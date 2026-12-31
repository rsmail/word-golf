# Word Golf — dedicated thread handoffs

The primary repository is https://github.com/rsmail/word-golf . These documents are scoped briefs for **separate conversations inside the WordGolf ChatGPT Project**. A GitHub issue is also created per workstream for persistent tracking, but issues are not ChatGPT chats. ChatGPT chats must be started manually in the app.

| Chat thread title | Handoff | Timing |
| --- | --- | --- |
| Word Golf — Gameplay Reliability | [01 — Reliability and testing](01-reliability-testing.md) | First; stabilize existing demo |
| Word Golf — Real NLP Scoring | [02 — NLP scoring and puzzle quality](02-nlp-scoring-puzzle-quality.md) | Now; can run alongside visual design |
| Word Golf — Golf Rules & Scoring | [03 — Golf rules and Caddie Hints](03-golf-rules-scoring.md) | After reliability interfaces are stable |
| Word Golf — Daily Challenges & Launch | [04 — Daily challenges and launch](04-daily-challenges-launch.md) | Prep now; complete after real NLP + rules |
| Word Golf — 3D Visual Design | Existing dedicated visual thread | Separate; don't duplicate in these handoffs |

## How to start a dedicated conversation

Open a **new chat inside the WordGolf Project**, name it as above, and paste the **Kickoff message** from its corresponding handoff. Ask the agent to open the linked GitHub file before it begins. Keep one thread accountable for each file/interface area.

## Branch and integration discipline

- Read the current `main`, `docs/WORKSTREAMS.md`, `WORD_LINKS_HANDOFF.md` and the appropriate ADRs first.
- Use separate feature branches/PRs. Only one thread should modify `public/app.js` at a time; agree on stable API/game-state contracts before UI integration.
- Avoid concurrent uncoordinated changes to shared files, especially `lib/game.js` and `server.js`.
- At every handoff: link PR/commit, list modified files, actual test commands/results, screenshots/performance where relevant, remaining risks, and owner decisions needed.
- The current game is a **synthetic fixture prototype**, not yet a real NLP or validated production release. Keep real answer/rank assets out of public Git history.

## GitHub tracking issues

These are persistent engineering issue threads, not ChatGPT conversations:

- [#1 — Gameplay reliability](https://github.com/rsmail/word-golf/issues/1)
- [#2 — Real NLP scoring](https://github.com/rsmail/word-golf/issues/2)
- [#3 — Golf rules and Caddie Hints](https://github.com/rsmail/word-golf/issues/3)
- [#4 — Daily challenges and launch](https://github.com/rsmail/word-golf/issues/4)
