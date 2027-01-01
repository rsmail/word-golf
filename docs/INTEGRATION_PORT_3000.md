# Word Golf single-port integration — current state

## What is actually integrated

This branch (`integration/unified-preview`) is based on `word-golf-daily-challenge`, which itself contains `word-golf-scoring`. It therefore incorporates the code from:
- [PR #5](https://github.com/rsmail/word-golf/pull/5): sequential three-hole rules, numerical cap/pickup, Caddie Hints.
- [PR #6](https://github.com/rsmail/word-golf/pull/6): UTC daily schedule validation, scorecards, resume, sharing.

**Not yet incorporated:** The original, stylized WebGL/3D course reportedly runs in a *different local Windows folder*, previously `$env:USERPROFILE\Documents\ChatGPT\WordGolf`, on port **3001**. Its source is not on the GitHub branches currently visible. Do not replace the scoring/daily `public/app.js` wholesale with an old local copy.

**Not yet real NLP:** The checked-in fixture data contains synthetic ranks. The GloVe build pipeline is not the same as a generated, approved live puzzle bank. This branch deliberately serves synthetic data and does not imply a release-ready model.

## Run the combined GitHub portion on one port

Open PowerShell (Windows):

```powershell
cd $env:USERPROFILE\Documents
git clone --branch integration/unified-preview https://github.com/rsmail/word-golf.git word-golf-unified
cd word-golf-unified
npm.cmd run check
python -m unittest discover -s tests -p 'test_*.py'
powershell -ExecutionPolicy Bypass -File .\scripts\start-unified.ps1
```

Visit **http://localhost:3000**. One Node process serves both the UI and the JSON API; there is no need to run separate scoring/daily servers. If port 3000 is occupied by the old clone, stop it in its terminal with **Ctrl+C** before starting this one. Do not blindly kill all Node processes. The helper script checks the port and refuses to start if occupied.

To stop: **Ctrl+C** in the PowerShell window running the app.

## Bring in the 3D course as the next integration step

1. First ensure the separate 3D folder has its newest work **saved and committed** in its own Git branch. Push a branch like `feature/3d-course` to `rsmail/word-golf` if it is a clone; if it is a standalone folder, copy it to a safe folder/repository branch without losing its Git history.
2. Compare its asset, scene and render entry points to this branch. Import the 3D scene as a self-contained module that receives just `distanceYards`, `previousYards`, `bestYards`, `solved`, and viewport size.
3. Preserve the updated rules/daily game state and API logic from this branch. Do not copy an older version of `public/app.js`/server blindly. Wire 3D scene updates from the gameplay state after successful guesses. Keep input, history, accessibility messages and progress UI accessible outside WebGL.
4. Expose the scene's runtime assets from the **same Node server** (`server.js`) with safe static file allowlisting and correct MIME types. Reuse its one server rather than spinning up a second HTTP server on 3001.
5. Inspect any bundler/Three.js dependencies and ensure the browser can resolve them in the integrated server. No external assets without rights. Preserve mobile performance, fallback and reduced motion.
6. Run `npm run check`, Python tests, and **real-browser** tests (repeated guesses, backwards/forwards ball updates, all three holes, hints, pickup, sharing, reload, phone sizes). Record actual results. Only then consider merging to `main`.

## Implementation handoff for the integration thread

> Integrate all Word Golf workstreams into one project/server on localhost:3000. Use GitHub `integration/unified-preview` for scoring + daily-challenge features. Retrieve the latest 3D course code from the separate local `Documents/ChatGPT/WordGolf` workspace (previously served on port 3001), without overwriting its files. Make the WebGL scene a render module in the same app, driven by current game state and the API, preserving scoring/hints/persistence and answer secrecy. Obtain any actual NLP artifacts separately; keep synthetic scoring clearly labeled until real GloVe rankings have been generated and verified. Run tests and browser playthroughs. Do not deploy publicly.

## Merge status

This branch is **integration staging**, not yet a single, fully integrated 3D/NLP release. It should be merged only after the visual local changes have been imported and tested.
