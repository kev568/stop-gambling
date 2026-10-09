# Krakenfaust

Third-person underwater 3D shooter (Three.js r128, WebGL) — deep-sea resistance against the Legion of the Abyss.
Originally built as a claude.ai artifact; this folder is its source.

## Layout

| Path | What |
| --- | --- |
| `src/page.html` | Page template (styles, canvases, script slots). Markers `@@THREE@@`, `@@GAME@@`, `url(@font:…)` are filled by the build. |
| `src/game/*.js` | Game modules, concatenated in `src/game/ORDER` into one IIFE (shared scope). |
| `vendor/three.r128.min.js` | Three.js r128 (MIT). |
| `assets/fonts/` | Black Ops One, Barlow Condensed (OFL), inlined as base64 at build time. |
| `build.mjs` | Builds `dist/krakenfaust.html` (standalone, playable from disk) and `dist/krakenfaust.page.html` (artifact page content). |
| `tools/smoke.mjs` | Headless Chromium smoke test: boots the game, plays every mission briefly, fails on any error. |

## Commands

```sh
node build.mjs                 # build
node tools/smoke.mjs --shots   # smoke test (screenshots in dist/smoke/)
```

Open `dist/krakenfaust.html` in a browser to play.
