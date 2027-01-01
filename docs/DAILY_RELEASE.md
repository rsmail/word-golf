# Daily Word Golf release

The local default is synthetic practice. Model-ranked preview runs are also labeled practice. A reviewed bank serves a finite schedule of three holes per UTC date. If today is outside that schedule the API returns `COURSE_UNAVAILABLE`. Previous dates in the loaded bank remain playable. Public deployment requires owner approval.

## Prepare the private bank

1. Obtain the approved embedding source and verify its SHA-256. Record the exact release, source URL, license and vocabulary rules in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). Build embeddings with `scripts/build_embeddings.py --expected-sha256`. Keep the resulting `.npz` and its `.json` sidecar together.
2. Use `scripts/build_puzzles.py` without `--approved` to rank candidates. Use `scripts/inspect_puzzle.py` to inspect the neighbors, likely guesses and tee distance. Review clue clarity, indirect answer giveaways, ambiguity and ranking surprises. Approve a hole only after reviewing that exact configuration and model.
3. Save the private manifest under `data/puzzle-bank/private/`. Include at least seven consecutive UTC dates and three distinct, individually approved holes per day. A target and hole ID can appear only once across the schedule. Use opaque stable IDs unrelated to the answers.

| Manifest field | Value |
| --- | --- |
| `scheduleVersion` | Integer `1` |
| `scoringVersion` | Stable identifier for the scoring model and mapping |
| `rulesVersion` | Version of the applicable stroke and hint rules |
| `modelSha256`, `vocabularySha256` | Values from the verified embedding build metadata |
| `courses[]` | Entries with a `date` in `YYYY-MM-DD` and `holeIds` containing exactly three IDs in play order |
| `holes[]` | One entry per scheduled hole with `id`, `target`, `startWord`, `hint`, `par`, `maxScore` and `approved: true`. Optional `extraHints` and `hintCapPolicy` follow the rules implementation |

Build the reviewed artifact from the project directory.

```sh
python scripts/build_puzzles.py --approved --curation data/puzzle-bank/private/curation.json --out data/generated/daily-puzzles.json
```

Both directories are gitignored. Keep production ranks, answer tokens, private clues and future schedules out of Git, the browser bundle, public asset directories and CI logs. Inspect the generated bank privately before using it. The validation enforces the manifest requirements. Human approval and model provenance still need evidence.

Published course IDs combine UTC date and scoring version. Treat the ordered holes, rules, vocabulary and ranks for published dates as immutable. Append reviewed dates while preserving previous entries so in-progress rounds can still score and finish. If a new release replaces the scoring version or retires dates, existing browser progress remains stored under its original course ID. The browser tells the player when a saved course can no longer load.

## Verify a release candidate

- Run `npm run check` and `python -m unittest discover -s tests -p 'test_*.py'`. Run the server with Node 20 or later against the private release artifact. For PowerShell use `$env:NODE_ENV='production'; $env:WORD_LINKS_DATA='data/generated/daily-puzzles.json'; npm start`. Production startup requires a reviewed bank.
- Verify the UTC boundary against a controlled clock. Confirm that the previous day can finish, today's round can be selected explicitly and future dates and mismatched hole IDs fail on course, guess, hint and reveal routes.
- Inspect the candidate's HTML, browser modules, accessible asset paths and course responses for private data. Confirm that guessing only yields the submitted word and its score. Reveal and local guest scores support casual play and are unsuitable for verified competition. Configure host-level request throttling and inspect actual host logs before public traffic.
- Test screen widths of 320, 375, 390 and 768 CSS px, plus physical iOS and Android. Check keyboard guesses, screen-reader labels, focus, reduced motion, share and clipboard fallbacks, and a round with both holed and capped scores. Record load and interaction timings on the release build and host.
- Confirm app and third-party licenses, provider logs and retention. The application currently stores progress locally and has no analytics SDK. Approve the provider and privacy plan before collecting analytics.

## Deployment and rollback

Use a Node-capable host with a private file mount or equivalent secret storage for `WORD_LINKS_DATA`. Package the application and the reviewed artifact as matching releases. Keep the last known good application and private artifact together for rollback, including any days already opened by players. After a rollback, verify the current and previous UTC dates, course versions and asset isolation. If neither release covers the active date, serve the unavailable state while a reviewed bank is restored.

Local fixture play uses no paid services. Hosting costs depend on the selected provider, runtime, private storage, egress and logs. Confirm the plan, spending limits and expected usage with the owner before provisioning.

Release approval still requires an actual reviewed 21-hole bank, pinned license/provenance evidence, real-device and host measurements, host abuse limits and privacy review. The provisional pars, stroke limits and hint policies still need playtesting.
