# Krakenfaust: Architecture Reference

Krakenfaust is a third-person underwater shooter built on Three.js r128 and WebGL. It ships as a single self-contained HTML page. The game logic is about 3,550 lines of plain JavaScript in 10 modules, with no package manager and no runtime dependencies besides the vendored Three.js.

This document describes the code as of commit `79c0e33` ("Add multiplayer room transport"). Every `file:line` reference was checked against that source. Paths are relative to `krakenfaust/`, and source modules are cited by file name alone (`09_game.js:548` means `src/game/09_game.js`, line 548). The story canon lives in [`STORY.md`](STORY.md).

> **After this snapshot** the extension layer was added (`03_zext.js`: `Hooks`, `Timers`, `Flow`, `Menus`, `addText`; boot moved to `99_boot.js`; `KF.advance`). Hook calls shifted a few lines in `07_gameplay.js` and `09_game.js`, so treat line numbers as approximate and search by name. The `setTimeout`s listed below are now `Timers.after`, and hits carry a `by` (the firing `Player`). See [`UPGRADE_PLAN.md`](UPGRADE_PLAN.md) for the planned work.

**Contents**

1. [Build and module layout](#1-build-and-module-layout)
2. [The global scope](#2-the-global-scope)
3. [Game state machine and screen flow](#3-game-state-machine-and-screen-flow)
4. [Main loop and update order](#4-main-loop-and-update-order)
5. [Rendering pipeline and its cost](#5-rendering-pipeline-and-its-cost)
6. [Entity model, damage and score](#6-entity-model-damage-and-score)
7. [Input abstraction and split-screen co-op](#7-input-abstraction-and-split-screen-co-op)
8. [Missions and phase scripts](#8-missions-and-phase-scripts)
9. [Save data and settings](#9-save-data-and-settings)
10. [Localization](#10-localization)
11. [The `window.KF` debug API](#11-the-windowkf-debug-api)
12. [Extension points](#12-extension-points)
13. [Risks and invariants](#13-risks-and-invariants)

---

## 1. Build and module layout

### 1.1 Repository

| Path | Contents |
|---|---|
| `src/page.html` | Page template: `@font-face` blocks, CSS, `<div id="stage">` holding `<canvas id="game">` (WebGL) and `<canvas id="ui" tabindex=0>` (2D overlay plus all pointer input), a `<noscript>` fallback, and two `<script>` slots. |
| `src/skeleton-head.txt` | The `<!doctype html><head>…<body>` prefix used only for the standalone build. |
| `src/game/ORDER` | Module concatenation order, one file name per line (`#` comments allowed). |
| `src/game/*.js` | Game modules (table below). |
| `vendor/three.r128.min.js` | Three.js r128, MIT license, 603 KB. |
| `assets/fonts/*.woff2` | Black Ops One (display) and Barlow Condensed 400/600/700 (UI), both OFL, inlined as base64. |
| `build.mjs` | The build script (no dependencies). |
| `tools/smoke.mjs` | Headless Chromium smoke test (Playwright from the global npm root, SwiftShader WebGL). |
| `dist/` | Build output, git-ignored. |

### 1.2 Build

`node build.mjs` does the following:

1. It reads `src/game/ORDER` and concatenates the listed modules, making sure each ends with a newline.
2. It replaces `url(@font:NAME)` in `page.html` with a base64 `data:` URL, `@@THREE@@` with the vendored Three.js, and `@@GAME@@` with the concatenated game. The game slot sits inside `<script>(function(){ … })();</script>`, so **all modules share one non-strict function scope** (section 2).
3. It writes `dist/krakenfaust.page.html`, the page content the Artifact tool publishes, and `dist/krakenfaust.html`, the same page wrapped in `skeleton-head.txt` so it plays from disk. The build is about 1.2 MB.
4. `--check FILE` asserts that the wrapped build is byte-identical to `FILE`.

Before the IIFE runs, the page has loaded `THREE`. Fonts load asynchronously; `document.fonts.ready` sets `G.fontsReady` (`09_game.js:577`), but nothing reads that flag.

`node tools/smoke.mjs [--shots] [--missions 0,3,horde] [--seconds 6]` boots the build. It walks title, plays every mission and horde with `KF.god(true)` and a `KF.sim(...)` input, and fails on any `pageerror` or `console.error`. It writes `dist/smoke/report.json` (and PNGs with `--shots`).

### 1.3 Modules (`ORDER`)

| # | File | Lines | Bytes | Role |
|---|---|---|---|---|
| 1 | `02_lang.js` | 558 | 114 K | Pure data: `LANG_ORDER`, `LANG_NAMES`, `STR` (UI strings, 8 languages × 117 keys), `MTEXT` (mission text and dialogue). |
| 2 | `03_core.js` | 335 | 24 K | Math/RNG/format helpers, `t()`/`L()`, `Store`, the global state `G`, `DIFF`, canvases and `view`, `QUALITY`, `uiBegin`, `Input`, per-player input sources, `Sound` (synth SFX plus procedural music). |
| 3 | `04_draw2d.js` | 276 | 20 K | Canvas2D primitives (`rr`, `circ`, `text`, `wrapText`, `glow`), fonts `FD`/`FU`, `mulberry` seeded PRNG, 2D creature portraits, emblem/insignia/texture painters. About half the file is dead code from an earlier 2D version. |
| 4 | `05_three.js` | 455 | 44 K | 3D layer: `V3`, scratch vectors, `TEX`/`MAT`/`GEO` caches, `R3` (renderer, scene, update, view rendering), `FX` pools, `shakeNear`, `WB` (world builders plus collision). |
| 5 | `05_zpost.js` | 98 | 9 K | `CAUSTIC` and `addCaustics` shader injection, `TEX.normalMap`, `Post` (bloom/composite post stack). Runs after `05_three.js` because it attaches to `TEX` at load time. |
| 6 | `06_models.js` | 275 | 34 K | Procedural model builders: fighters, Legion units, bosses, pickups, objective props. |
| 7 | `07_gameplay.js` | 589 | 59 K | Data tables (`CHARS`, `WEAPONS`, `ENEMIES`, `BOSSES`), the combat helpers, `Proj`, `hitscan`, `Player`, `Enemy`, `Laser`, `Boss`, `Pickup`, `dropPickup`, `Target`, `Hazard`. |
| 8 | `08_missions.js` | 270 | 29 K | `ringPos`, `spawnEnemy`, `reefLike`, `MISSIONS` (8), `HORDE`. Data plus `build()` closures. |
| 9 | `09_game.js` | 588 | 60 K | UI kit, `Menu`, `Title` diorama, all `Screens`, the mission runner, `updatePlay`, the HUD, key-art export, `frame()`, `boot()`, `window.KF`. |
| — | `10_room.js` | 105 | 7 K | **Not in `ORDER`, so it is not built.** Multiplayer transport `Room`/`LocalRoom` (section 12.d). Its header refers to an `11_net.js` that does not exist yet. |

**Load-time order rules.** Top-level code runs in `ORDER` sequence, and nearly everything at top level is a declaration. The exceptions are these:
- `03_core.js:63-64` installs resize listeners.
- `05_zpost.js:20` assigns `TEX.normalMap`, which requires `TEX` from `05_three.js`.
- `09_game.js:586-587` **calls `boot()` synchronously at load time** unless `window.claude.hot.ready` defers it.

Anything `boot()` touches synchronously must therefore be declared in a module *before* `09_game.js`. A module after it is still in the temporal dead zone during `boot()`, so a `const` from it throws `ReferenceError`. Code that runs only from `frame()` (rAF) or event handlers may reference any module.

---

## 2. The global scope

Every top-level `const`/`let`/`function`/`class` in any module is visible to every other module. Two consequences follow:

- **Name collisions are fatal.** A second top-level `const text` or `function glow` in a new module is a `SyntaxError` for the whole concatenated script, and the game does not load. Many existing names are very short: `t`, `L`, `G`, `D`, `V3`, `rr`, `circ`, `ell`, `poly`, `text`, `glow`, `FD`, `FU`, `ui`, `view`, `mesh`, `pick`, `rnd`.
- **Shadowing is silent.** Draw functions in `04_draw2d.js` take a parameter named `t` (time), which hides the translation function `t()`.

### 2.1 Key globals by module

**`02_lang.js`**: `LANG_ORDER` :7, `LANG_NAMES` :8, `STR` :9 (language blocks de :10, en :44, fr :78, es :112, it :146, pt :180, pl :214, ru :248), `MTEXT` :284 (reef :285, wrecks :320, docks :353, shaft :388, sonar :421, magazine :455, command :488, core :522).

**`03_core.js`**

| Name | Line | Notes |
|---|---|---|
| `VERSION` | 5 | `'1.0.0'` |
| `UW`, `UH` | 6 | Logical menu space 960×540 |
| `TAU`, `clamp`, `lerp`, `damp`, `rnd`, `rndi`, `pick`, `angDiff`, `ease`, `pad2`, `fmtTime`, `fmtNum` | 7-18 | `rnd`/`rndi`/`pick` use **`Math.random`** (not seeded). `damp(a,b,k,dt)` is frame-rate independent. |
| `t(k, ...a)` | 19 | `STR[G.lang][k] ?? STR.en[k] ?? k`; replaces the first `{i}` per argument only. |
| `L(obj)` | 24 | `obj[G.lang] ?? obj.en` for inline language objects; passes non-objects through. |
| `Store` | 26 | localStorage JSON wrapper, prefix `kf3_`, swallows errors. |
| `G` | 31-41 | The single mutable game-state object (section 2.2). |
| `DIFF`, `D()` | 42-47 | Difficulty multipliers (section 6.9). |
| `glCanvas`, `uiCanvas`, `ui` | 50-52 | `#game`, `#ui`, and the `ui` 2D context. |
| `view`, `resize()` | 53-62 | `{w,h,dpr,fit,fx,fy}`; `resize` also calls `R3.resize()`. |
| `QUALITY` | 65-70 | Graphics tiers (section 5.7). |
| `uiBegin(mode)` | 72 | `'fit'` = letterboxed 960×540; anything else = CSS pixels × dpr. |
| `Input` | 79-174 | Polled input singleton (section 7). |
| `KBMSource`, `PadSource`, `TouchSource` | 176, 188, 197 | Per-player input sources. |
| `Sound` | 209-334 | Web Audio SFX (`play` :270) and procedural music (`setIntensity` :307, `playStep` :314). |

**`04_draw2d.js`**: `rr` :5, `circ` :11, `ell` :12, `poly` :13, `FD` :14, `FU` :15, `text` :16, `wrapText` :23, `glow` :37, **`mulberry` :42** (seeded PRNG used by world generation), `drawEmblem` :46, `drawBalkenkreuz` :60, `drawGun` :71, `drawOctopus`/`drawSwordfish`/`drawHammerhead` :82/108/122, `drawCreature` :135, `drawLightRays` :199, `drawWallPanel` :216, `drawHazardStripe` :234. These are dead (no callers): `drawDiver` :146, `drawDrone` :171, `drawTurret` :179, `drawMine` :188, `drawWaterBackdrop` :195, `drawBanner` :210, `drawPillar` :240, `drawLampCone` :246, `drawKelp` :252, `drawRock` :258, `drawWreck` :264, `drawReactorColumn` :269.

**`05_three.js`**: `V3` :5 (allocates), the shared scratch vectors **`_v1`, `_v2`, `_v3`, `_q1` :6**, `TEX` :9, `MAT` :41, `GEO` :81, `mesh()` :91, `R3` :94, `FX` :200, `shakeNear` :278, `WB` :283.

**`05_zpost.js`**: `CAUSTIC` :6, `addCaustics` :8, `TEX.normalMap` :20, `Post` :39.

**`06_models.js`**: `lathe` :6, `shadowed` :7, `HELMET_PROFILE` :8, `helmetGeo` :9, `buildGun` :12, `setFlash` :23, `buildOctopus` :26, `buildSwordfish` :65, `buildHammerhead` :81, `buildFighter` :98, `buildDiver` :101, `buildDrone` :130, `buildTurret` :139, `buildMine` :151, `buildUboat` :160, `buildStahlkrake` :185, `buildAdmiral` :222, `buildPickup` :250, `buildTarget` :261.

**`07_gameplay.js`**: `CHARS` :5, `WEAPONS` :37, `ENEMIES` :45, `livingPlayers` :55, `nearestPlayer` :56, `nearestEnemyTo` :57, `segPointDist2` :63, `addScore` :67, `areaDamage` :71, `toast` :80, `hudFloat` :81, `say` :82, `Proj` :85, `hitscan` :133, `Player` :157, `Enemy` :276, `Laser` :369, `BOSSES` :395, `Boss` :401, `PICKUP_COL` :519, `Pickup` :520, `dropPickup` :542, `Target` :549, `Hazard` :573.

**`08_missions.js`**: `ringPos` :5, `spawnEnemy` :15, `ELITE` :20, `reefLike` :21, `MISSIONS` :34, `HORDE` :264.

**`09_game.js`**: `UI_COL` :5, `Screens`/`menuStack` (unused) :6, `objText` :7, `missionName` :8, `setState` :9, `panel` :12, `heading` :18, `label` :19, `bar` :20, `drawPortrait` :21, `drawRadioIcon` :26, `Menu` :34, `drawMenuBackdrop` :65, `drawLogo` :68, `drawControlsHelp` :72, `drawVersionLine` :76, `Title` :79, `Screens.*` :108-272, `saveSettings` :275, `saveProgress` :276, `applyQuality` :277, `toggleFullscreen` :278, `startMission` :281, `phaseTargets` :298, `nextPhase` :299, `spawnWaveGroup` :315, `phaseEnemiesAlive` :321, `updatePhase` :322, `onBossDefeated` :358, `hordeSpawn` :359, `hordeEnd` :366, `missionComplete` :370, `updateWorldOnly` :379, `updatePlay` :384, `pauseMenu`/`makePauseMenu` :410-411, `playViews` :419, `projectTo` :426, `drawPlayHUD` :430, `drawPlayerHUD` :445, `drawKeyArt` :507, `exportStoreAssets` :531, `deliverFiles` :537, `takeScreenshot` :542, `frame` :548, `boot` :568.

### 2.2 The `G` object

`G` (`03_core.js:31-41`) mixes four kinds of state in one flat object. **Never JSON-serialize it wholesale**: it holds Three.js objects and cyclic references.

| Kind | Fields |
|---|---|
| Persistent | `settings`, `progress`, `lang` (mirrors `settings.lang`) |
| Run/campaign | `mode` (`'solo'`/`'coop'`), `charIds` (slot → fighter id), `missionIdx` (-1 = horde), `score`, `mission`, `phaseIdx`, `phase`, `levelTime`, `kills`, `shots`, `hits`, `deaths`, `combo`, `comboT`, `ink`, `escapeT` |
| Entity arrays | `players`, `enemies`, `pickups`, `lasers`, `boss`, `targets`, `hazards` |
| UI/transient | `state`, `time`, `frame`, `fps`, `flash`, `flashCol`, `paused`, `returnTo`, `toast`, `toastT`, `dialog`, `dialogT`, `bossIntro`, `isTouch`, `hasPad`, `electron`, `fontsReady` |
| Dead (never read) | `lives`, `shake`, `bullets`, `msg`, `msgT`, `phaseT`, `world` |

Other modules create these fields lazily: `dt` (09:550), `floats` (07:81, 09:283), `selectIndex`, `hordeNext`, `fromMissionSelect` (title/select), `runId` (09:282), `checkpoint` (09:305), `dialogShown` (09:401), `wantShot` (09:387), `targetsDestroyed`, `scoreAtStart`, `meltdown`, `hordeEndT`, `hordeWave` (09:284), `prof` (09:553), `noWebGL` (05:101). `Input.lockFailed` is likewise undeclared (03:96).

---

## 3. Game state machine and screen flow

### 3.1 Mechanism

`Screens` (`09_game.js:6`) is a registry of screen records:

```js
{ enter?(arg), leave?(), update(dt), draw(ctx2d), views() -> [{camera, x, y, w, h}] }
```

`setState(name, arg)` (`09_game.js:9`) is the only transition. It calls `prev.leave()`, sets `G.state`, calls `next.enter(arg)`, then **`Input.endFrame()`**, so the press that caused the transition is not seen by the new screen. `G.state` starts as `'boot'`, which has no record.

Each frame, `frame()` calls `Screens[G.state].update(dt)`, renders `views()` in 3D, then calls `draw(ui)` on the 2D overlay. Menus draw under `uiBegin('fit')` because `Menu` hit-testing uses logical 960×540 coordinates. The in-play HUD draws under `uiBegin('full')`.

### 3.2 Screens

| Screen | Line | 3D views | Notes |
|---|---|---|---|
| `notice` | 108 | `Title` | Content notice on first boot; sets `settings.seenNotice`. |
| `title` | 114 | `Title` | Continue / New Game / Co-op / Missions / Horde / Options / Credits / Quit (Electron only). F9 exports store art. |
| `select` | 132 | `Title` (hero turntable through `Title.focus`) | Runs twice in co-op (`G.selectIndex` 0, then 1). `confirm()` :146 routes to horde, the campaign save plus briefing, or briefing. |
| `missions` | 169 | `Title` | List gated by `progress.unlocked`; sets `G.fromMissionSelect=true`. |
| `options` | 179 | `Title`, or `playViews()` when opened from pause | Returns to title, or to `play` with `G.paused=true`. |
| `credits` | 206 | `Title` | `storyBody` plus `creditsBody`. |
| `briefing` | 212 | `Title` | Typewriter brief (60 chars/s) and objectives; Dive → `startMission(G.missionIdx)`. |
| `play` | 232 | `playViews()` | `update=updatePlay`, `draw=drawPlayHUD`; `enter` resets `Input.lockFailed`; `leave` releases pointer lock. **Pause is not a state**: it is `G.paused` inside `play`. |
| `stats` | 239 | `playViews()` (mission world kept alive) | Results; `updateWorldOnly` keeps ambience running. |
| `ending` | 261 | `playViews()` | Victory text and random explosions; clears `progress.campaign`. |

### 3.3 Flow

```
boot ──► notice ──► title ◄────────────────────────────────────────────┐
           ▲          │ Continue ─────────────► briefing                │
           │          │ New Game / Co-op ─► select (×2 in co-op) ──► briefing ──Dive──► startMission ──► play
        options ◄─────┤ Missions ──► missions ──► select ──► briefing                                    │
           ▲          │ Horde ──► select ──► startMission(HORDE) ──► play                                │
           │          └ Options / Credits                                                               │
           │                                                                                            │
           └───── pause menu (G.paused within play) ◄───────────────────────────────────────────────────┤
                                                                                                        │
play ── missionComplete() ─► stats ── next mission ─► briefing          (campaign save updated, :243)   │
     ── hordeEnd() ─────────► stats ── retry ──────► startMission(HORDE)                                │
                              stats ── last mission ─► ending ──► title                                 │
     ── pause "To menu" / stats "To menu" ─► Title.build() ─► title ────────────────────────────────────┘
```

Mode flags that drive the routing: `G.mode` (`'solo'`/`'coop'`), `G.selectIndex`, `G.hordeNext` (select → horde), `G.fromMissionSelect` (skip the campaign save), and `G.returnTo` (`'title'`/`'pause'`/`'options'`).

**Horde is solo only.** The title Horde item (09:122) and `KF.horde()` both force `G.mode='solo'`.

There is **no mission-fail state**. A death costs 500 points and the player respawns. Only horde ends when every player is dead (09:391). In escape phases, timer expiry kills all players and restarts the timer (09:348).

**Quirk.** `Title.built` is never reset after `startMission` clears the world. When a briefing follows a stats screen, or briefing "Back" returns to title, `Title.cam` renders the *previous mission's* world, and the hero models are gone. Only "To menu" calls `Title.build()` explicitly.

---

## 4. Main loop and update order

### 4.1 `frame(now)` (`09_game.js:548-566`)

1. `requestAnimationFrame(frame)`.
2. `dt = min(0.05, Δt)`. This is a **variable timestep clamped at 50 ms**. Then `G.dt`, `G.time` (always advances, even when paused), `G.frame`, and the FPS average update.
3. `Input.pollPads()` (03:141) rebuilds pad state and edges.
4. `Screens[G.state].update(dt)` inside `try/catch → console.error`.
5. `R3.renderViews(scr.views())` (3D) inside `try/catch`.
6. Clear `ui`, then `scr.draw(ui)` inside `try/catch`.
7. The no-WebGL overlay, if `G.noWebGL`.
8. Screenshot, if `G.wantShot` (F12).
9. `Input.endFrame()` (03:173) clears edges, clicks and mouse/touch deltas.

`G.prof` accumulates update/render/draw milliseconds. Errors in a stage are logged every frame without stopping the loop, and any `console.error` fails the smoke test.

### 4.2 `updatePlay(dt)` (`09_game.js:384-409`)

1. If `G.paused`, update only `pauseMenu` and **return**. Nothing else ticks, but wall-clock `setTimeout`s still fire (section 13).
2. Pause key (Esc/P/Start) → `G.paused=true`. Hotkeys: M mute, F fullscreen, F9 export, F12 screenshot.
3. Timers: `levelTime`, `ink` decay, combo window (`comboT` → `combo=0`), `bossIntro`.
4. **Players**: `p.update(dt)` for each (07:170).
5. **Respawns**: in horde, when all are dead, wait 2.5 s then `hordeEnd()`. Otherwise a dead player with `deadT<=0` respawns next to the first living partner (+3,+1,0), or at `G.checkpoint`.
6. **Projectiles**: `Proj.update(dt)` (07:106).
7. **Enemies**: reverse loop; splice dead ones, else `e.update(dt)` (07:286).
8. **Boss**: `G.boss.update(dt)` (07:422).
9. **Lasers**: update, splice dead.
10. **Pickups**: update, splice dead.
11. **Targets and hazards**: `tg.update`, `h.update`.
12. **`updatePhase(dt)`** (09:322): objectives, trickle spawns, completion.
13. **Dialogue queue**: each line shows for `3.2 + 0.035 × L(line).length` s with a `'radio'` cue.
14. Toast and floating-text decay, flash decay.
15. **`R3.update(dt, p0.camera.position)`**: sky, god rays, plankton, `R3.animated`, `FX.update`, and the sun/shadow box. This is **centered on player 0 only**.
16. `Sound.listener` = player 0 camera position and right vector.
17. Music intensity. The ternary `… ? 1 : 1` at 09:408 is a no-op bug.

### 4.3 `Player.update(dt)` (`07_gameplay.js:170-209`)

Timers → **`input.state()` exactly once** (also while dead) → if dead, update the camera and return → look (`yaw -= lookX`, `pitch` clamped to ±1.25) → basis vectors `fwd`/`right`/`fwd3` → dash or normal movement (`vel.lerp(target, 6dt)`) → `WB.resolve` → `computeAim()` (camera ray, using the *previous* frame's camera) → model orientation and `model.anim` → fire if `st.fire && fireT<=0` → special if `st.special && special<=0` → `updateCamera` → `heroLight` follows player 0.

### 4.4 Asynchronous timers

All four timers use wall-clock time and are guarded by `G.runId`:

| Site | Purpose |
|---|---|
| `09_game.js:312` | Phase dialogue, 1200 ms after phase start (2500 ms for boss phases). Fires if `state==='play' \|\| G.paused`. |
| `09_game.js:356` | `nextPhase()` 1400 ms after completion. **Requires `G.state==='play'`, otherwise the callback is dropped and the mission soft-locks** (section 13). |
| `09_game.js:364` | Horde spawns staggered by `i × 350 ms`. |
| `09_game.js:540` | Staggered browser downloads (export only). |
| `03_core.js:308` | Music scheduler `setInterval(70 ms)` with 0.3 s look-ahead. |

---

## 5. Rendering pipeline and its cost

### 5.1 Two canvases

- `#game` is the WebGL canvas, rendered by `R3`.
- `#ui` is a transparent 2D canvas on top. It receives all pointer events and pointer lock, and draws every menu and HUD element.
- `view` (03:53) holds the stage size in CSS px (min 320×180), `dpr` capped by `QUALITY.dprMax`, and the letterbox `fit`/`fx`/`fy` for the logical 960×540 menu space.
- `resize()` (03:54) runs on window resize and on `ResizeObserver(#stage)`.

### 5.2 Renderer (`R3.init`, `05_three.js:97-108`)

- `new THREE.WebGLRenderer({canvas: glCanvas, antialias: q.aa, powerPreference:'high-performance', alpha:false})`. On failure it sets `G.noWebGL` and returns.
- `outputEncoding = sRGBEncoding`, `toneMapping = ACESFilmicToneMapping`, `toneMappingExposure = 1.2`.
- `shadowMap.enabled = q.shadows`, `type = PCFSoftShadowMap`. `autoClear = false`; every path clears explicitly.
- `buildScene()` runs once. `Post.init(renderer)`, then `resize()`.
- `R3.resize()` (:143) calls `setPixelRatio(min(dpr, q.dprMax))` and `setSize(view.w, view.h, false)`, then sets `Post.enabled = q.post` and calls `Post.setup(w·pr, h·pr)` or `Post.dispose()`.
- **Changing quality** calls `applyQuality()` (09:277), which re-runs `R3.init()`. It disposes the renderer and creates a new one on the **same canvas**, which returns the original GL context: the `antialias` attribute can never change after the first creation. The old renderer's GPU resources are orphaned in the shared context, every shader recompiles, and `Post.init` allocates new materials without disposing the old ones.

### 5.3 Scene (`R3.buildScene`, `05_three.js:109-142`)

| Element | Setup |
|---|---|
| Fog | `FogExp2(0x062a3a, 0.018)`; background is the same color. |
| Hemisphere light | `HemisphereLight(0x9fd8ff, 0x0b2a30, 0.9)` |
| Sun | `DirectionalLight(0xcfeeff, 1.2)`, `castShadow`, **`mapSize` hard-coded to 1024** (:114), ortho ±70, near 10, far 220, bias −0.0008. It follows the camera every frame with no texel snapping (:184). |
| `heroLight` | `PointLight(0x9fd8ff, 0.6, 30)`, follows player 0 (07:208). |
| Sky | `SphereGeometry(700)` BackSide `ShaderMaterial` with a top/bottom gradient that includes the tonemapping and encodings chunks itself; `renderOrder -10`. |
| God rays | 7 open additive cones, opacity about 0.016, swaying. |
| Plankton | `Points` with 1600 vertices, **wrapped on the CPU each frame** in a 140×100×140 box around the camera (:173-181). |
| FX pools | `FX.init` (:202): 360 sprites, 120 smoke sprites, 60 debris boxes, 16 beam cylinders (cloned materials), a 500-point bubble cloud, and `flash`/`flash2` PointLights. `flash2` is never triggered but occupies a light slot. |
| Groups | `worldGroup` (level geometry) and `actorGroup` (models). `R3.clearWorld()` (:159) empties both, disposing non-cached geometry only (never materials or textures), clears `R3.animated`, resets `FX`, and resets `R3.world`. |

`R3.update(dt, camPos)` (:168): advances `R3.time` and `CAUSTIC.uTime`, moves the sky to the camera, sways the god rays, wraps the plankton, runs `R3.animated[]` callbacks (kelp, banners, gates, searchlights, beacon), calls `FX.update`, and moves the sun and its target to the camera.

### 5.4 Materials, textures, geometry

- **`TEX`** (:9) caches procedural `CanvasTexture`s (anisotropy 4, sRGB unless `linear`). Generators: glow, smoke, dot, ring, emblem, banner, balkenkreuz, hazard, concrete, concreteWindows, floorGrid, hull, sand, `sign(txt,…)`, `textPlate(txt,…)`. **Cache keys are incomplete**: `sign` ignores bg and accent, and `textPlate` ignores font and color.
- **`TEX.normalMap(key, cells, strength, repeat)`** (05_zpost:20) builds a 256² tileable height field on the CPU (about 3M inner iterations per key) and caches it **by `key` only**. Its seed is `key.length*31+cells`.
- **`MAT`** (:41) caches materials by name only, so **the first options win**. `std(key, opts)` creates a `MeshStandardMaterial` and converts color and emissive from sRGB to linear on creation. `basic(key, opts)` creates a `MeshBasicMaterial`. Getters (:45-72) cover steel, darkSteel, gunmetal, concrete, concreteW, floor, hull, rust, rock, sand, feldgrau(Dark), helmet, black, skin, gold, coat, neon{Red,Cyan,Amber,Green,Blue}, glass, emblemDecal/bkDecal (polygonOffset −2), banner, hazard, kelp. `creature(id, part)` (:73) colors from `CHARS`. `additive` (:77) and `sprite` (:78) are the other factories. There are no Physical/Lambert/Phong materials and **no environment map**.
- **`addCaustics(mat, strength)`** (05_zpost:8) **replaces** `onBeforeCompile`. It adds a world-XZ caustic term before `tonemapping_fragment` and sets `customProgramCacheKey = 'caustic'`. Users: `MAT.concrete` 0.18, `floor` 0.3, `rock` 0.5, `sand` 0.55, and the terrain 0.6. The getters re-apply it on every property access. `CAUSTIC.uStrength`, set by `setPalette`, is read by no shader (dead).
- **`GEO`** (:81) caches parameter-keyed primitives (sphere, box, cyl, cone, plane, torus). Many builders bypass it with `new …Geometry`: rocks, kelp blades, boxes, terrain, gates, Laser and Hazard parts.

### 5.5 Cameras and views

- Each `Player` owns a `PerspectiveCamera(fov=settings.fov, 16/9, 0.1, 1200)` (07:163).
- `Player.updateCamera` (07:258-272) places it over the shoulder: `pos − fwd3·(9+1.5r) + up·(2.4+1.5·pitch) + right·1.4`. It is clamped to height, ceiling and bounds only (**not** obstacles), smoothed with `lerp(min(1, 14dt))`, shaken with random jitter `shake × 0.06`, and looks at `pos + fwd3·14`.
- `Title.cam` (09:93) orbits the menu diorama.
- `views()` returns `[{camera, x, y, w, h}]` in CSS px with a **bottom-left origin**. `playViews()` (09:419-423) returns one full view, or P1 on top (`y=floor(H/2)`) and P2 on the bottom.
- `R3.renderViews(views)` (:186-196) hands off to `Post.render` when post is enabled. Otherwise it renders each view directly with viewport and scissor; camera aspect and projection are updated every frame.

### 5.6 Post-processing (`Post`, `05_zpost.js:39-97`)

The render targets are allocated by `Post.setup(w,h)` (:66) in device pixels:

- `rt`: RGBA8, `sRGBEncoding`, depth renderbuffer, **no depth texture**. It is a `WebGLMultisampleRenderTarget` with 4 samples when WebGL2 and `q.aa`.
- `rtHalf`: half resolution.
- `rtQa` / `rtQb`: quarter resolution.

`Post.render(views, pr)` (:79) runs this chain each frame:

1. Render the scene for each view into `rt` with viewport and scissor.
2. Bright pass into `rtHalf` (luma smoothstep, threshold 0.62).
3. 9-tap Gaussian horizontally into `rtQa`.
4. 9-tap Gaussian vertically into `rtQb`.
5. Composite to the canvas: sine wobble (`distort` 0.0022), radial chromatic aberration (0.0012, plus more when hurt), bloom add (0.7), tint, vignette (0.42), hurt desaturation toward red, and grain (0.03).

**Color pipeline.** r128 applies the renderer's tone mapping and the target's sRGB encoding *when rendering into a render target*. `rt` therefore holds ACES-tonemapped, gamma-encoded LDR, and all post math (including the bloom threshold) works in display space. Fog is applied *after* encoding in r128's chunk order. Only `tint` and `bloom` are ever changed (by `setPalette`), and no mission sets them. `uHurt` comes from `G.players[0]` only (:93), and distortion and vignette are centered on the whole canvas, not per view. Bloom bleeds across the split seam.

### 5.7 Quality tiers (`QUALITY`, `03_core.js:65-70`)

| Tier | `dprMax` | `shadows` | `particles` | `aa` | `shadowSize` | `post` |
|---|---|---|---|---|---|---|
| low | 0.75 | no | 0.4 | no | 512 | no (direct render) |
| medium | 1 | no | 0.7 | yes | 1024 | yes |
| high (default) | 1.5 | yes | 1.0 | yes | 1024 | yes |
| ultra | 2 | yes | 1.4 | yes | 2048 | yes |

Where each flag is read:

- `dprMax`: `resize` (03:58) and `R3.resize` (05:146).
- `shadows`: `R3.init` (05:104).
- `particles`: only `FX.explode` (05:258).
- `aa`: the renderer `antialias` flag (fixed after first boot) and the MSAA `rt` (05_zpost:70).
- `post`: `R3.resize` (05:148).
- **`shadowSize` is never read.**

### 5.8 Mission palettes

`R3.setPalette(p)` (05:150-158) sets fog color and density, background, sky top (the sky bottom is always the fog color, and `skyBottom` is ignored), hemisphere colors and intensity, sun color and intensity, god-ray visibility, plankton color, `Post.params.tint`/`bloom`, and the dead `CAUSTIC.uStrength`. Palette shape:

```js
{ fog, density, skyTop, skyBottom, hemiSky, hemiGround, hemi, sunColor, sun, rays, particleColor, tint?:[r,g,b], bloom?, caustics? }
```

`R3.currentRays` = `pal.rays` (09:285).

### 5.9 Cost

Measured headless (Chromium with SwiftShader, 1280×720, quality `high`, with post and shadows), about 2.5 s into each mission. `calls` includes the shadow pass and the four post quads. SwiftShader timings are CPU-bound and not representative, so only the counts are listed.

| Scene | Draw calls | Triangles | Visible drawables | Visible shadow casters | Point lights | Obstacles | GPU geometries | Programs (cumulative) |
|---|---|---|---|---|---|---|---|---|
| Title | 584 | 46 K | 638 | 218 | 3 | 40 | 338 | 17 |
| reef | 872 | 69 K | 875 | 237 | 3 | 79 | 745 | 19 |
| sonar | 874 | 63 K | 738 | 400 | 7 | 48 | 804 | 30 |
| wrecks | 942 | 63 K | 827 | 570 | 4 | 86 | 966 | 37 |
| docks | 622 | 34 K | 470 | 339 | 3 | 41 | 912 | 38 |
| magazine | 664 | 31 K | 492 | 310 | 12 | 29 | 916 | 46 |
| shaft | 372 | 28 K | 368 | 201 | 12 | 0 | 875 | 47 |
| command | 492 | 24 K | 313 | 235 | 9 | 23 | 916 | 53 |
| core | 505 | 28 K | 364 | 231 | 12 | 26 | 929 | 54 |
| horde | 491 | 43 K | 617 | 192 | 3 | 54 | 1054 | 54 |

What drives the cost:

- **Draw calls dominate.** Every coral is 6 meshes and every kelp blade is its own mesh with unique geometry; reef has about 71 rocks, 71 corals and 43 kelp clumps. Each rock is a unique non-indexed `IcosahedronGeometry(1,3)`, so its normals are faceted. There is no instancing or merging, and shadow casters render twice. Models: the octopus is 139 meshes (9.3 K triangles) and the Stahlkrake 125 meshes (17.4 K); four octopus players would add about 560 calls.
- **Lights.** The baseline is 3 point lights (`heroLight`, `flash`, `flash2`). `WB.lamp` adds up to 10 (05:396), and missions add more directly (08:102, 189, 207, 218, 238). Every `MeshStandardMaterial` evaluates all point lights per fragment. A different light count per mission compiles new shader programs (the program count grows from 17 to 54 over a session), which causes hitches.
- **Measured anomaly.** The docks lamp formula `((x/40 + z/40) % 2 === 0)` (08:118) is never true because `z/40` is a half-integer, so docks get no lamp lights. The GPU geometry count also rose from 338 to 1054 across this single mission sequence; this points to leaks (models removed without dispose, `Laser`/`Hazard` geometry, uncached builder geometry) and is worth profiling.
- **CPU hot spots**:
  - the plankton wrap (1600 points plus a buffer upload);
  - linear free-slot scans in `FX.sprite`/`smoke`/`bubble` and `Proj.spawn`;
  - **`WB.segmentBlocked`**, which is O(distance/1.5 × obstacles) with no spatial index and is called per projectile per frame, per player per frame (`computeAim`), and by `hitscan` (about 94 steps over 140 units);
  - `Boss.nodes()`, which allocates on every call and is called per projectile, per player and per hitscan;
  - many `V3()`/`clone()` allocations per frame (GC churn).
- **Audio.** `Sound.noise()` allocates a fresh `AudioBuffer` per call (including every music hi-hat), and there is no voice limit.
- **2D HUD.** `drawPortrait` (about 100 arcs plus a gradient) runs every frame per HUD player and again for the dialogue box. Vignette radial gradients are rebuilt every frame (09:448-449).

---

## 6. Entity model, damage and score

### 6.1 Overview

| Entity | Class/object | Stored in | Created by | Removed by | Updated from |
|---|---|---|---|---|---|
| Player | `Player` 07:157 | `G.players` | `startMission` 09:290-294 | the next `startMission` or `Title.build` | `updatePlay` 09:389 |
| Enemy | `Enemy` 07:276 | `G.enemies` | `spawnEnemy` 08:15 (missions, waves, defenders, horde); **directly** `new Enemy` in boss attacks 07:455, 456, 485, 512, 513 (`wave:99`) | `die()` hides the model; spliced in `updatePlay` 09:394 | 09:394 |
| Boss | `Boss` 07:401 | `G.boss` | `nextPhase` boss phase 09:307 | `dead=true` and model removed after `dying` | 09:395 |
| Projectile | plain object in `Proj.active` | `Proj.active` (pool of 240 meshes) | `Proj.spawn` 07:94 | `Proj.kill` 07:105 | `Proj.update` 09:393 |
| Hitscan | function `hitscan` 07:133 | — | `Player.fire` 07:224 | — | instant |
| Laser | `Laser` 07:369 | `G.lasers` | boss attacks 07:482, 513 | `dead` → spliced 09:396 | 09:396 |
| Pickup | `Pickup` 07:520 | `G.pickups` | `dropPickup` 07:542 | `remove()` → spliced 09:397 | 09:397 |
| Target | `Target` 07:549 | `G.targets` (self-registers, plus a WB obstacle) | mission `build()` | never removed; `alive=false` | 09:398 |
| Hazard | `Hazard` 07:573 | `G.hazards` | shaft `build()` 08:184 | world clear | 09:398 |

All entities are plain mutable objects with **no ids**. Positions are `THREE.Vector3`. Models come from `06_models.js` builders: each returns a `THREE.Group` with `g.anim(dt, t, state?)` and a `userData` contract (`body`, `pivot`, `guns[].userData.muzzleObj`/`flash`, `hitNodes`, `tents`, `tubes`, `hatch`, `gunYaw`/`gunPitch`, `radius`, `hp`). Models face +Z. Animation is procedural (no skinning). The dispatchers fall back silently: an unknown fighter id builds a Hammerhead, an unknown enemy type a diver, and an unknown boss the Admiral.

### 6.2 Player (`07_gameplay.js:157-273`)

The fighters are defined in `CHARS` (:5):

| id | Name | HP | Speed | Weapon | Special (cooldown) | r |
|---|---|---|---|---|---|---|
| `krake` | Oktavian | 120 | 14 | plasma | ink (12 s) | 1.3 |
| `schwert` | Säbel | 80 | 20 | rail | dash (6 s) | 1.3 |
| `hammer` | Hammer | 170 | 11 | minigun | torpedo (10 s) | 1.7 |

`stats{armor,speed,fire}` is shown only in the select screen.

Key fields: `pos`, `vel`, `yaw`, `pitch`, `hp`/`hpMax` (`round(ch.hp × D().playerHp)`), `shield` (0-40), `inv` (i-frames), `special` (cooldown remaining), `weapon`/`weaponT` (temporary override), `dash`/`dashDir`/`dashHit`, `dead`/`deadT`, `fireT`, `flash`, `alt` (krake alternates guns), `shake`, `hitT`/`hitDir` (HUD damage indicator), `camera`, `camPos`, `model`, `aimPoint`/`aimTarget`, `fwd`/`right`/`fwd3`, `speedMul` (an unused hook, =1), `lastFire`, `index`, `input`.

- **`computeAim()`** (:210): a ray from the camera along `fwd3`, up to 130 units. It tests enemy spheres at `r+0.6` (implicit aim assist), boss nodes, and targets at `r+0.4`, otherwise the world.
- **`fire()`** (:221): `fireT = 1/rate`, direction from the muzzle to `aimPoint`. Hitscan weapons call `hitscan(muzzle, dir, 140, dmg, pierce, color, hex)`; others call `Proj.spawn` per projectile, either as a fan (`count>1`) or a random cone (`rnd`). Then a sound (non-positional for player 0), shake 0.8 for rail and rocket, and `FX.light`.
- **`useSpecial()`** (:240):
  - `ink`: global `G.ink=4`.
  - `dash`: 0.32 s at 70 u/s, 60 damage once per enemy and once per boss, i-frames ≥0.6.
  - any other id: 4 homing torpedoes (40 damage, explode 6).
- **`hurt(d, fromPos)`** (:246): ignored while `inv>0` or dead. `G.ink` halves the damage. The shield absorbs first. Then `inv=0.7`, the combo resets, and `die()` runs at 0 HP.
- **`die()`** (:255): `deadT` = 5 s (co-op) or 3 s (solo), `G.deaths++`, −500 score.
- **`respawn()`** (:256): full HP, `inv=2.5`, clears the temporary weapon, cooldown, shield and dash.

**`WEAPONS`** (:37):

| Weapon | Rate (shots/s) | Damage | Other | Kind / color |
|---|---|---|---|---|
| plasma | 7 | 11 | speed 95, spread 0.02 | plasma / cyan |
| rail | 1.9 | 48 | hitscan, pierce 3 | rail / cyan |
| minigun | 13 | 6.5 | speed 110, spread 0.045 | mini / yellow |
| spread | 5 | 9 | ×3 fan, spread 0.09 | plasma / green (pickup) |
| hyper | 3 | 30 | hitscan, pierce 6 | rail / pink (pickup) |
| rocket | 2.2 | 42 | speed 55, explode 7 | rocket / orange (pickup) |

`Player.fire` never passes `w.pierce` to `Proj.spawn`, so projectile pierce is unused.

### 6.3 Enemies (`ENEMIES` :45, `Enemy` :276)

| Type | HP | r | Speed | Score | Behaviour |
|---|---|---|---|---|---|
| diver | 34 | 1.0 | 8 | 100 | Orbits the nearest player at `keepDist` 24; bursts of 3 × 8 damage. |
| heavy | 115 | 1.25 | 5 | 300 | Orbits at 20; 1 × 16 damage; **frontal shield ×0.22** (projectile `vel · aimDir < −0.35`). |
| jet | 40 | 1.0 | 17 | 180 | Strafes to random points 28 u around the target; 2 × 8 damage. `jetleader` is a jet with HP and score ×4 and `leader=true`, which has no visual difference. |
| drone | 16 | 0.8 | 18 | 60 | Kamikaze; contact 1.4 → 18 damage. |
| turret | 70 | 1.3 | 0 | 200 | Static, floor or ceiling `normal`; 2 × 10 damage. |
| mine | 8 | 0.9 | 0 | 40 | Static or sinking; contact 1.6 → 22 damage. On death: area 6 r / 30 damage to enemies and 5 r / 22 to players. |

- Enemies fire only within 75 u. `fireT` decreases at `dt × D().rate`. Shots lead the target by `vel × 0.25` with inaccuracy 0.06, or 0.35 under ink.
- `hpMax = def.hp × D().hp`. `spawnEnemy` multiplies HP and score by `hpMul`.
- `Enemy.die(silent)` (:359) removes the model immediately and plays `FX.explode`. Unless silent, it adds `G.kills++`, `G.combo++`, `comboT=2.4` and `addScore`. Every type except mines then calls `dropPickup`.
- `hitFlash` is computed but never rendered.

### 6.4 Bosses (`BOSSES` :395, `Boss` :401)

| Kind | HP | Model | Attack cycle |
|---|---|---|---|
| uboat (U-Fox) | 760 | `buildUboat` | orbit R 55 / H 26; gun burst, homing torpedoes, mines from the hatch, diver spawns |
| courier (K-3) | 460 | `buildUboat` at 0.62 scale | orbit R 38 / H 20, 1.6× faster; gun and torpedo only |
| krake (Steel Kraken) | 1050 | `buildStahlkrake` | spiral, tentacle-tip laser, slam, drones, aimed burst |
| admiral (von Stahlgrund) | 1450 | `buildAdmiral` | 3 phases at HP ratios 0.66 / 0.33 (walk / hover / laser and summons) |

- States: `'enter'` (3 s, **invulnerable**) → `'fight'` → `dying` (3 s, or 4 s for the admiral; sinks with random explosions) → `dead`. `onBossDefeated` (09:358) adds +3000 and a flash.
- `nodes()` (:410) maps `model.userData.hitNodes` to world spheres; `weak` nodes take ×1.5.
- `rage` = HP below 35% shortens cycles.
- The `emit` runner (:431) fires timed bursts: `{n, i, t, every, fn(i)}`.
- Contact damage is 14 plus an 18 u/s knockback.
- On death, all lasers end and all enemy projectiles expire.
- Attack origins are hard-coded offsets that duplicate model geometry: the eye `V3(0,-0.8,5.6)` (07:474) and the shoulders `V3(±2.5,4.1,1.6)` (07:509).

### 6.5 Projectiles and hitscan

`Proj` (:85) keeps a fixed pool of **240** sphere meshes, each with a glow sprite. `spawn(o)` returns `null` silently when the pool is exhausted, and callers never check.

Projectile object:

```js
{ pos, vel, prev, dmg, owner:'p'|'e', kind:'plasma'|'mini'|'rocket'|'torpedo'|'e'|'eheavy'|'etorp',
  life, r, pierce, explode, homing, turn, target, color, counted, hit:Set, t, mesh, ownerRef? }
```

`Proj.update` (:106) works as follows:

1. Homing projectiles steer toward their target.
2. Integrate the position.
3. `WB.segmentBlocked(prev, pos)` handles world hits.
4. Player projectiles test a swept segment against the point distance to each enemy, each boss node and each target. `pierce` and `explode` apply.
5. Enemy projectiles test against living players.

There is **no shooter reference** on player projectiles: the owner is only `'p'`.

`hitscan` (:133) collects sphere hits along the ray, sorts them by distance and clips them at the world. Each hit takes `dmg`, up to `pierce+1` objects. A boss node stops the ray one unit later.

### 6.6 Pickups

`dropPickup(pos, force)` (:542) drops with probability 32% (or always when forced). The kind is 38% `hp`, 18% `score`, 14% `shield`, and 30% `spread`/`hyper`/`rocket`.

- `Pickup` lives 25 s and blinks during the last 5 s. Within 9 u it is magnetized toward the *nearest* player and collected on contact.
- `collect(p)` (:531) applies the effect: `hp` +35% `hpMax`, `shield`=40, `score` +250, otherwise `setWeapon(kind, 25)`. The HUD duplicates 25 (09:471) and 40 (09:465).

### 6.7 Targets, hazards, lasers

- **`Target(kind, pos, rotY, {tag, solid, onDestroy, …})`** (:549) reads `radius`/`hp`/`hitY` from `buildTarget`. Its HP is `hp × (0.8 + 0.2 × D().hp)`. Unless `solid:false`, it registers a WB sphere obstacle. `destroy()` (:560) adds +500, swaps every material to `MAT.rust`, calls `onDestroy`, and for `rack` deals area damage (9 r / 70 damage to enemies, 8 r / 45 damage to players).
- **`Hazard`** (turbine, :573) damages players for 16 × `D().dmg` with a 25 u/s knockback, and enemies for **40 per frame**.
- **`Laser`** (:369) charges, then fires. While firing it damages players per frame (gated by player i-frames) and can sweep. It creates new materials per instance.

### 6.8 Model contract highlights (`06_models.js`)

- Fighters: `userData.body` (tilt), `pivot` (aim), `guns[]` (from `buildGun` with `muzzleObj`), `radius`.
- The `anim` state passed by `Player`: `{speed, moveDir, flash, alt, firing}`. `moveDir` is the shared `_v2`.
- Gameplay owns these transforms (anims must not overwrite them): `g.position`/`rotation`, `body.rotation`, `pivot.rotation`, turret `yaw`/`pitch`, uboat `gunYaw`/`gunPitch`, and Stahlkrake `tents[i].aimK`/`slamK`/`target`.
- The `MAT` cache is shared. The Stahlkrake anim mutates the shared `krakeEye` material (06:218), so per-instance effects must clone materials first.

### 6.9 Damage model

Difficulty (`DIFF`, 03:42-46; `respawnRestart` is never read):

| | Enemy/boss HP | Enemy damage | Enemy fire rate | Player HP |
|---|---|---|---|---|
| easy | ×0.7 | ×0.6 | ×0.8 | ×1.3 |
| normal | ×1 | ×1 | ×1 | ×1 |
| hard | ×1.35 | ×1.4 | ×1.25 | ×0.85 |

Player damage to the enemy side:

| Source | Damage |
|---|---|
| Projectile hits enemy | `w.dmg`, heavy frontal ×0.22. **Explosive direct hits double-dip**: `onHit` full damage, then `detonate` → `areaDamage` falloff 0.5-1.0 on the same enemy (07:120). |
| Projectile hits boss node | `w.dmg`, weak ×1.5. Explosive: `areaDamage` deals ×0.8 to the first node in range only. |
| Projectile hits target | `w.dmg`; explosive deals full area damage. |
| Hitscan | `w.dmg` to each hit up to `pierce+1`; it passes `{vel:dir}`, so heavy shields apply. |
| Dash | 60, once per enemy and once per boss; bypasses shields. |
| Torpedo special | 4 × 40, explode 6, homing. |
| Area (`areaDamage` 07:71, owner `'p'`) | Enemies `dmg × (0.5 + 0.5 × (1 − d/(r+e.r)))`, boss `dmg × 0.8` (first node), targets full. Bypasses shields. |
| Hazard (turbine) | 40 per frame to enemies. |

Enemy-side damage to players. Everything is ×`D().dmg` at spawn time.

| Source | Damage |
|---|---|
| Enemy projectiles | `fire.dmg × D().dmg`; boss `fireAt` damage × `D().dmg`. |
| Contact (drone/mine) | `def.dmg × D().dmg` |
| Boss contact / slam / laser | 14 / 18 / 22-24 × `D().dmg`. The laser applies every frame, limited only by player i-frames. |
| Boss torpedo (`etorp`) | 20 × `D().dmg` at spawn, then `areaDamage` (owner `'e'`) multiplies by `D().dmg` again (07:77): **the difficulty multiplier is applied twice** (×1.96 on hard, ×0.36 on easy). |
| Turbine | 16 × `D().dmg`, knockback 25 |
| Escape timer expiry | 9999 to every living player (09:348) |

Player defenses, in order: dead or `inv>0` → ignored; `G.ink` → ×0.5 (global, protects **all** players); shield absorbs; `inv=0.7`. Respawn grants `inv=2.5`, dash `inv≥0.6`.

### 6.10 Score model

All of these use `addScore(n, pos)` (07:67), which multiplies by the combo: `1 + min(3, floor(combo/4))` (up to ×4). The combo grows by 1 per kill, expires after 2.4 s without a kill, and **resets when any player is hurt**.

| Event | Points |
|---|---|
| Kill | `def.score` (× `hpMul` for scaled spawns) |
| Target destroyed | 500 |
| Objective complete | 800 |
| Boss defeated | 3000 |
| Horde wave cleared | 300 × wave (plus 2 forced pickups) |
| Score pickup | 250 |
| Death | −500, floored at 0, not multiplied |
| Mission bonus (added directly, no multiplier) | `max(0, round((600 − t) × 4)) + round(acc × 1500) + (deaths==0 ? 2000 : 0)` |

`acc = G.hits / G.shots`. Hits count once per projectile or hitscan; shots count per projectile. The dash adds to both, which inflates accuracy. `G.score` is cumulative across a campaign. `progress.best[idx]` stores the per-mission delta `G.score − G.scoreAtStart`. **All of these counters are global, not per player.**

---

## 7. Input abstraction and split-screen co-op

### 7.1 `Input` (`03_core.js:79-174`)

- **Keyboard**: `keys` (held set of `e.code`) and `pressed` (this frame's edges, no repeats). Game keys have their default prevented (:86).
- **Mouse**: `x`/`y` in logical UI coordinates, `px`/`py` in CSS px, `dx`/`dy` accumulated `movementX`/`Y`, `down[3]`, `clicked`, `rclicked`. Synthetic codes `Mouse0/1/2` are added to `pressed`. Pointer lock is requested on `pointerdown` during play (tries `unadjustedMovement` first). `locked` tracks `pointerlockchange`, and `lockFailed` is set on `pointerlockerror`.
- **Touch** (only within `play`): the left half is a virtual stick (`touch.move`), the right half look-drag (`touch.look`). Circular buttons are hit-tested against `Input.touchButtons`, which the HUD rebuilds every frame (so tests use the previous frame's layout). Outside play, a tap becomes `mouse.clicked` plus `'Tap'`.
- **Gamepads**: `pollPads()` (:141) polls `navigator.getGamepads()` with deadzone 0.16. `pads[i] = {on, lx, ly, rx, ry, b[], jp:Set}` uses the **raw browser index**. Button edges map to `A B X Y LB RB LT RT Select Start Up Down Left Right`, and left-stick flicks past 0.6 add direction edges. `padEvents` is the union of all pads' edges, so any pad drives the menus.
- **Menu semantics**: `menuUp/Down/Left/Right`, `confirm` (Enter/Space/A), `back` (Esc/Backspace/B), `pause` (Esc/P/Start), `anyKey`.
- **`endFrame()`** (:173) clears `pressed`, clicks and deltas. It is called at the end of `frame()` **and** inside `setState()`.
- There is no wheel listener. `KeyE` and `Tab` have their default prevented but are unused.

### 7.2 Per-player source contract

```js
source.kind   // 'kbm' | 'pad' | 'touch' | 'sim'
source.state() -> { x, y, z,        // -1..1 strafe, vertical (up = +), forward
                    lookX, lookY,   // yaw / pitch DELTA in radians for THIS frame
                    fire,           // bool, held
                    special }       // bool, EDGE (true for one frame)
```

`Player.update` calls `state()` **exactly once per frame**, including while dead. Look values are per-frame deltas and `special` is a one-frame edge, so skipping or doubling calls loses input.

| Source | Line | Move | Look | Fire | Special |
|---|---|---|---|---|---|
| `KBMSource` | 176 | WASD/arrows; Space up; C/Ctrl down | `mouse.dx/dy × 0.0022 × sens`, only when locked, lock failed, or a mouse button is held | LMB held | `jp(Shift, Mouse2, Q)` |
| `PadSource(i)` | 188 | left stick; RB up, LB down | right stick `\|v\|^1.6 × 2.8` (yaw) or `2.0` (pitch) × `sens × G.dt` | RT | edge on LT, X or Y |
| `TouchSource` | 197 | left stick ±50 px | drag × 0.0045 rad/px | fire button held | `jp('TouchSpecial')` |
| `KF.sim(st)` | 09:581 | — | — | — | Returns a copy of `st` and clears `special` after each read. **This is the template for a network source.** |

`invertY` flips `lookY` in all three real sources.

### 7.3 How split-screen co-op is wired

| Concern | Where | Behaviour |
|---|---|---|
| Mode | title :120 | `G.mode='coop'`; select runs for slot 0 and then slot 1. |
| Player count | `startMission` 09:290 | `n = coop ? 2 : 1` |
| Input assignment | 09:292 | P1: `PadSource(0)` if `settings.p1pad` and a pad is connected, else `TouchSource` if touch, else `KBMSource`. **P2: `PadSource(p1pad ? 1 : 0)`**, so local co-op needs at least one gamepad. `p1pad` has no options entry. |
| Spawn | 09:293 | `start.pos + (i×5 − (n−1)×2.5, 0, 0)` |
| Cameras | 07:163 | One `PerspectiveCamera` per player. |
| 3D views | `playViews` 09:419-423 | Horizontal split; P1 on top (GL bottom-left origin, `y=floor(H/2)`). |
| HUD | `drawPlayHUD` 09:430-444 | Top-left-origin viewports (P1 `y=0`); per-viewport `drawPlayerHUD` with scale ×1.25; a 3 px divider. Score/combo appears in each viewport. The **dialogue box appears only in the last viewport** (:494), the toast once near the seam, and **touch controls only for P1** (:498). |
| Shared state | `G` | Score, combo, kills, shots, hits, deaths and `ink` are shared. A Krake's ink protects both players but darkens only Krake viewports (:450). |
| Death/respawn | 07:255, 09:392 | `deadT=5` in co-op; respawn next to the living partner. |
| AI | `nearestPlayer` 07:56 | Enemies, bosses, homing projectiles and the pickup magnet target the nearest living player. |
| Player-0-only effects | 05:184 (`R3.update` camera), 07:208 (`heroLight`), 07:236 (P1 shots non-positional), 09:405-406 (sky, plankton, shadow box, listener), 05_zpost:93 (`uHurt`), 09:443 (look hint) | P2 is lit, panned and shadowed relative to P1. Beyond about 70 u from P1, P2 loses sun shadows and plankton. |
| Spawn anchors | 09:304, 317, 330, 340, 362 | Checkpoints, wave rings, defenders and horde drops use `livingPlayers()[0]` or `G.players[0]`. |
| Menus | `Input.padEvents` | Any pad navigates. |
| Save | 09:150, 243 | `progress.campaign` stores `mode` and `charIds`. |

---

## 8. Missions and phase scripts

### 8.1 Mission contract (`08_missions.js`)

```js
{ id: 'reef',                      // key into MTEXT (required for non-horde missions)
  boss: 'uboat'|'courier'|'krake'|'admiral'|null,
  horde?: true,
  pal: { …palette… },              // section 5.8
  build() { … },                   // builds geometry through WB, spawns static enemies and Targets, sets R3.world fields
  phases: [PhaseDef, …] }
```

`build()` **must** set `R3.world.start = {pos, yaw}`. Boss missions should set `bossCenter` (the default is `V3(0,20,0)`). `reach` phases read `R3.world[def.target]` (normally `exit`). `from:'far'` defenders read `R3.world.spawns.far`. `build()` may also set `R3.world.gate` (from `WB.gate()`), `core` and `coreLight`. There are three environment archetypes:

- **exterior heightfield**: `WB.terrain`, rock/coral/kelp scatter and explicit bounds (reef, sonar, wrecks, horde);
- **box interior**: `WB.interiorShell` (docks, magazine, command, core);
- **custom cylinder**: `R3.world.cyl` with `heightAt`/`ceilAt` (shaft).

Collision is entirely analytic. `R3.world` holds bounds, the optional `cyl`, `heightAt(x,z)`, `ceilAt(x,z)`, and an `obstacles[]` list of `cyl`/`sphere`/`box` entries. `WB.resolve(pos, r, vel)` (05:301) pushes a sphere out. `WB.segmentBlocked(a, b)` (05:330) ray-marches in 1.5-unit steps and returns a hit-point clone or `null`. Both are **pure functions of `R3.world`**.

### 8.2 Runner (`09_game.js`)

- **`startMission(idxOrDef)`** (:281):
  1. `runId++`.
  2. `R3.clearWorld()` and reset the entity arrays and per-run counters.
  3. `setPalette`, then `m.build()`.
  4. Create players and input sources.
  5. `phaseIdx=-1`, `nextPhase()`, music intensity 1, `setState('play')`, toast the mission name.
- **`nextPhase()`** (:299):
  1. After the last phase, call `missionComplete()`.
  2. Create the runtime phase `G.phase = {def, t, spawnT, done, waveCount, timer, markers, holdT, mineT, groupIdx, groupT}`.
  3. Set the **checkpoint** at the first living player.
  4. Type-specific init: `wave` → `spawnWaveGroup`; `boss` → `new Boss(m.boss, start, {center})` with the start offset **hard-coded per mission id** (docks/core/sonar, otherwise `c+(120,10,−60)`), plus `bossIntro=3.2`, an alarm and music 2; `horde` → rest 5 s.
  5. Apply `def.music`, call `def.onStart()`, schedule the dialogue `setTimeout`, and toast the objective.
- **`updatePhase(dt)`** (:322): the defender trickle (`cap` counts *all* non-static living enemies), then the per-type check. On completion: toast, `'objective'` cue, +800, `setTimeout(nextPhase, 1400)`, `done='wait'`.
- **`missionComplete()`** (:370): bonus, `best[]`, `unlocked = max(unlocked, min(8, idx+2))`, `saveProgress`, `setState('stats', {...})`. **`hordeEnd()`** (:366) records `bestWave`/`bestHorde`.

### 8.3 Phase types

| Type | Fields | Completes when |
|---|---|---|
| `destroy` | `tag`, `count?` | `count` (default: all) targets with that tag are dead. Markers are the living targets. **Zero matching targets never completes.** |
| `wave` | `groups: string[][]`, `hpMul?` | All groups are spawned (the next group comes after 6 s, or when ≤1 enemy is left) and no phase enemy is alive. `jetleader` always gets hpMul 4 here (09:318). |
| `hold` | `duration`, `onDone?` | The countdown ends. **Only `hold` calls `onDone`** (09:345). |
| `reach` | `target`, `radius`, `timer?`, `mineStorm?`, `rackStorm?`, `meltdown?` | **Any** living player is within `radius` of `R3.world[target]`. When `timer` expires, everyone dies and the timer resets. The scripted storms share `ph.mineT`. |
| `boss` | — | `G.boss.dead` |
| `horde` | — | Never; a rest/wave state machine. `hordeSpawn(n)` (:359) builds the pool by wave; the count is `3 + floor(1.4n)`, every 5th wave adds `heavy, heavy, jetleader`, and HP is ×`(1 + 0.05n)`. |

Common optional fields: `objective` (a number indexes `MTEXT[id].objectives`, a string is an `STR` key), `dialogue` (an `MTEXT[id].dialogue` block name; any string works), `music` (1/2), `defenders {types, cap, every, delay, from?}`, `onStart()`.

Enemy `wave` tags: `-2` = static pieces from `build()`, `-1` = defender trickle, `G.phaseIdx` = wave and horde enemies (counted by `phaseEnemiesAlive`), `99` = boss summons.

### 8.4 Campaign

| # | id | Boss | Build | Phases (line: type → objective) |
|---|---|---|---|---|
| 0 | reef | uboat | `reefLike(3, 320, buoys)`, wreck, fortress silhouette | 46 destroy buoy ×3 · 47 wave ×2 · 48 boss |
| 1 | sonar | courier | seamount terrain, bunker, 3 turrets, 14 chained mines (unseeded) | 76 destroy antenna ×3 · 77 hold 45 s · 78 boss |
| 2 | wrecks | — | 6 wrecks, 26 mines, trench exit | 106 destroy depot ×4 · 107 wave (hpMul 1.2) · 108 reach 90 s + mineStorm |
| 3 | docks | krake | interior 200×44×150, 2 static U-boats, crates (unseeded, solid), 8 turrets, gate | 136 destroy gen ×4 (far) · 137 wave `objRepel` · 138 hold 40 s → open gate · 139 boss |
| 4 | magazine | — | interior, 8 racks, 4 turrets, side lock | 166 destroy rack 6/8 · 167 hold 40 s → gate + `minX=-124` · 168 reach 75 s + rackStorm |
| 5 | shaft | — | 200 m cylinder, 3 turbines (random spin), 7 turrets | 194 destroy valve ×3 · 195 wave jets + jetleader (Rabe) · 196 reach bottom |
| 6 | command | — | interior, map table, screens, 4 servers | 223 destroy server ×4 · 224 wave ELITE + jetleader · 225 hold 45 s · 226 reach lift |
| 7 | core | admiral | interior, glass reactor, 4 clamps, crates (unseeded, solid), gate | 256 destroy clamp ×4 · 257 wave `objRepel` · 258 boss (onStart: `say(core.mid)`) · 259 reach 90 s + meltdown, dialogue `end`, onStart: gate + `minZ=-142` |
| — | horde | — | `reefLike(12, 220, [])` and a wreck; start `(0,14,0)` | `horde`, objective `objSurviveWaves` |

`MISSIONS` index = campaign order = `G.missionIdx` = `progress.best[]` slot.

---

## 9. Save data and settings

`Store` (03:26) wraps localStorage with JSON and the `kf3_` prefix, swallowing errors (private mode and so on). **Only two keys exist:**

| Key | Contents | Written | Read |
|---|---|---|---|
| `kf3_settings` | `G.settings`: `{lang:'en', diff:'normal', music:70, sfx:80, shake:true, quality:'high', fov:72, sens:1, invertY:false, showFps:false, seenNotice:false, p1pad:false}` | `saveSettings()` 09:275, from notice and options back | `boot` 09:569 |
| `kf3_progress` | `G.progress`: `{unlocked:1, best:[0×8], campaign:null \| {mode, charIds, missionIdx, score}, bestWave:0, bestHorde:0}` | `saveProgress()` 09:276, from select confirm :150, stats next :243, ending :262, `hordeEnd` :367, `missionComplete` :376 | `boot` 09:570 |

Loading is a **shallow `Object.assign`** onto the defaults, with no schema version or migration. A nested default added later is replaced wholesale by an old save, and `best[]` is only padded inside `missionComplete`. Without a saved language, the language is forced to `'en'` (09:572), with no `navigator.language` detection.

`window.claude.hot.snapshot` (09:586) keeps only `{settings}` across artifact hot reloads.

Progress is **index-based**: reordering or inserting `MISSIONS` scrambles `best[]`, `unlocked` and `campaign.missionIdx`.

---

## 10. Localization

- **Languages**: `LANG_ORDER = ['en','de','fr','es','it','pt','pl','ru']` (02:7). DE and EN are the reference texts; the rest need native review.
- **`STR`** (02:9): flat UI strings, 8 × 117 keys with no gaps. Each language block is 34 lines with the **same key on the same relative line** (de 10-43, en 44-77, …), so add new keys at the same offset in every block. Only `exportDone` has a placeholder (`{0}`). Twelve keys are unused (`campaign`, `yes`, `no`, `pressStart`, `missionFailed`, `graphics`, `checkpoint`, `coopHint`, `coopReady`, `coopWaiting`, `objHoldPos`, `price`). About 24 keys are referenced only indirectly through string values (difficulty and quality names, `on`/`off`, `player1/2`, `ctrl*`, weapon labels, `objRepel`, `speaker*`), so renaming them breaks the UI silently.
- **`MTEXT`** (02:284): `MTEXT[id] = {name, sub, brief, objectives[], dialogue:{start, mid, boss, end}}`. Every leaf is `{de, en, fr, es, it, pt, pl, ru}`, and dialogue lines are `{s: speaker, de, en, …}`. There are 8 missions, 25 objectives and 42 lines. Missing `MTEXT[id]` crashes the mission list, briefing and stats (`missionName` 09:8).
- **Lookups**:
  - `t(k, …a)` (03:19) falls back to `STR.en`, then the raw key, so a missing key shows the key name.
  - `L(obj)` (03:24) falls back to `obj.en` **only**, so an object without `en` yields `undefined`, which later crashes in `.length` or `wrapText`.
  - `fmtNum` knows only `de-DE` vs `en-US`.
- **Inline language objects elsewhere**: `CHARS` title/desc/weaponName/specialName/specialDesc (07:5-35), `BOSSES` name/sub (07:395-400). `CHARS[id].name` is not localized.
- **Hard-coded text**:
  - the admiral phase toast (DE/EN only, 07:491);
  - the no-WebGL message (09:563);
  - the HUD speaker ternary (09:494: `FALK` → `speakerFalk`, `ADMIRAL` → `speakerAdmiral`, anything else → `speakerLegion`);
  - the stats screen, which always labels the end line `speakerFalk` (09:256) and shows only `endLines[0]`;
  - diegetic German signage in `build()` (intended).
- **Timing**: a dialogue line shows for `3.2 + 0.035 s/char`, so timing varies by language.
- **Fonts**: Barlow Condensed and Black Ops One have no `unicode-range`, so Cyrillic probably falls back to Arial Narrow/Arial with different metrics. Fixed-width panels (the 560 px dialogue box) may overflow.

---

## 11. The `window.KF` debug API

Defined in `boot()` at `09_game.js:578-583`. `tools/smoke.mjs` depends on `version`, `state`, `title`, `start`, `horde`, `god`, `sim` and `G`, so keep those stable.

| Member | Behaviour |
|---|---|
| `version` | `VERSION` |
| `G`, `Input`, `Sound`, `R3`, `FX`, `Title` | Live singletons |
| `startMission(idx \| def)` | Raw runner |
| `builders` | `{buildDiver, buildDrone, buildTurret, buildMine, buildUboat, buildStahlkrake, buildAdmiral, buildTarget, buildPickup, buildFighter}` |
| `start(i=0, charId?)` | Solo start of mission `i`, optionally setting `charIds[0]` |
| `horde()` | Solo horde |
| `skipPhase()` | `G.phase.done = true` (also recovers the `'wait'` soft-lock) |
| `killBoss()` | Forces the boss into dying, or shortens dying |
| `sim(st)` | Replaces **every** player's input with a sim source; returns it so callers can mutate `src.s` |
| `god(v=true)` | Replaces `hurt` on the current players. **Re-apply after each `startMission`.** |
| `state()`, `setState(name, arg)` | Read or force a screen |
| `title()` | `Title.build()` then `setState('title')` |
| `renderArt(w, h, variant)` | Key-art data URL |
| `export()` | `exportStoreAssets()` (13 store PNGs) |

---

## 12. Extension points

Hooks are given as `file:function:line`. The tracks below are independent but share three **prerequisites**:

1. **Stable entity ids and attribution**: needed for XP, online play and hit markers.
2. **Game-time timers instead of `setTimeout`**: needed for pause, online play and cutscenes.
3. **A local-player index (`G.localIdx`) instead of `G.players[0]`**: needed for online play, per-player RPG and split-screen post effects.

Do these first.

### 12.a Realistic graphics

| Upgrade | Hook | Notes and cost |
|---|---|---|
| Quality flags | `03_core.js:QUALITY:65-70` | Add `hdr`, `bloomMips`, `ssao`, `rays`, `dof`, `envMap`, `instancing`, `shadowCascade`/`shadowSize`. Read them in `R3.init`/`R3.resize` and `Post.setup`. The menu row is at `09_game.js:Screens.options:188`, which calls `applyQuality` (`09_game.js:277`). Fix `applyQuality` so it does not create a new `WebGLRenderer` (reuse it and only toggle shadow and post state), and create the renderer with `antialias:false` when post is on, since MSAA happens in `Post.rt`. |
| Shadow resolution and stability | `05_three.js:R3.buildScene:114`, `R3.update:184` | Use `q.shadowSize` (dispose `sun.shadow.map` when it changes). Snap the sun position to shadow-texel size (`140/mapSize`) in light space to stop shimmer. Optionally center the box ahead of the local camera. Cost: one extra depth pass over all `castShadow` meshes (190-570 now). |
| Environment lighting | `05_three.js:R3.buildScene` after :124; `R3.setPalette:150` | Use `PMREMGenerator.fromScene` on a small scene (the sky dome plus emissive cards), set `scene.environment`, and regenerate it per palette. One-time cost of about 10-50 ms per mission. Metal materials (steel, darkSteel, gunmetal, hull, gold; metalness 0.7-0.9) are flat without it. |
| HDR pipeline | `05_zpost.js:Post.setup:66-76`, `Post.render:79-96`, comp shader :49-61, `05_three.js:R3.init:103` | Make `rt` `HalfFloatType` + `LinearEncoding`, set `renderer.toneMapping = NoToneMapping` while Post is enabled, and apply exposure, ACES and linear-to-sRGB in comp *after* the bloom add. The sky shader (05:121) includes the tonemapping and encodings chunks itself and must follow the same rule. Raise the emissive values (projectiles 2, neon basics). Retune the palettes, because fog and background brighten. |
| Better bloom | `Post.render:89-91`, `Post.setup` and `Post.dispose:77` | Use a mip chain with a soft-knee threshold and Karis average, then tent upsampling. **Add every new RT to `Post.dispose`**, which uses a fixed key list. |
| Depth-based effects | `Post.setup:70-71` (add `rt.depthTexture`, `UnsignedIntType`), `Post.render` between :88 and :89 | Depth enables SSAO-lite, screen-space god rays (sun from `R3.sun.position − target`), DOF (focus = `player.aimPoint`), soft particles and absorption. Raise camera `near` from 0.1 to 0.3-0.5 for depth precision (07:163, 09:93). Split screen: run the passes per view or select uniforms by `vUv.y`. |
| Water absorption and fog | override `THREE.ShaderChunk.fog_fragment` at the top of `05_zpost.js` (before `boot` compiles anything), or compose into `MAT.std` | Per-channel extinction (red first) plus a height term. It is cheapest because it covers all tiers and split screen. Expose `p.absorb` in `setPalette`. |
| Shader hook composition | `05_zpost.js:addCaustics:8-19`, `05_three.js:MAT.std:43` | Build one `addWater(mat, {caustics, fog, triplanar})` that **chains** `onBeforeCompile` and returns a variant-specific `customProgramCacheKey`. Today a second hook silently drops caustics, or reuses the wrong program. Bind `CAUSTIC.uStrength`, mask caustics by world-up normal, multiply by albedo, and use `instanceMatrix` under `USE_INSTANCING`. Guard against re-applying in the getters (`userData.caustic`). |
| Materials | `05_three.js:MAT:45-72`, `MAT.creature:73` | Glass → `MeshPhysicalMaterial` (clearcoat or roughness rather than transmission). Roughness and metalness maps from `TEX.make(..., {linear:true})`. A creature skin normal map plus caustics. Fix the `TEX.normalMap` cache key (include `cells`/`strength`/`repeat`) and seed it from a string hash. |
| Instancing (largest performance win) | `05_three.js:WB.rock:346`, `WB.coral:354`, `WB.kelp:360`; call a flush at the end of `09_game.js:startMission` after `m.build()` (:286) | Batch per material with `InstancedMesh`. Rocks: 8 seeded variants via `mulberry`, keeping `obstacleSphere` per instance. Kelp sway moves to the vertex shader (`CAUSTIC.uTime`). This removes about 400-600 calls on exterior maps. |
| Smooth rocks | `WB.rock:347-350` | Weld vertices by position before displacement, since `BufferGeometryUtils` is not bundled. |
| Terrain | `WB.terrain:290-297` | Higher segment counts; splat colors; triplanar detail normals. |
| Particles | `05_three.js:FX:200-277` | Replace the individual sprites (they share per-color materials and **cannot fade individually**, :268) with one or two `Points`/`InstancedBufferGeometry` systems (position, color, size, alpha, rotation) and free lists. **Keep the `FX.sprite`/`smoke`/`explode`/`beam`/`bubble`/`light` signatures**: callers are 07:112, 117, 122, 130, 148-153, 180, 206, 242, 255, 306, 349, 356, 362, 389, 415, 427, 501, 539, 557, 561-566 and 09:263, 350-351. |
| Lights budget | `05_three.js:WB.lamp:389-398`, `FX.init:218-219` | **Keep a constant point-light count** across all missions (pre-create N lights and toggle intensity), or every mission compiles new programs. Repurpose the unused `flash2` as the muzzle light. Fix the docks lamp formula (08:118). |
| Models | `06_models.js` builders; `shadowed:7` | Replace the sphere-chain tentacles (octopus :36-59, Stahlkrake :196-217) with one dynamic tube `BufferGeometry` or `SkinnedMesh` per arm, which cuts about 90% of their draw calls. Add a `detail` parameter for LOD. Merge static sub-parts per material. Clone materials per instance before per-instance effects. |
| Textures | `05_three.js:TEX:20-39` | Raise resolutions and add grime and edge-wear passes, using the same seeded painters (`drawWallPanel` and others). Re-bake text plates after `document.fonts.ready`, since `TEX.make` caches forever and plates baked earlier keep the fallback font. |
| Leaks | `05_three.js:R3.clearWorld:159-165`, `07_gameplay.js:Enemy.die:360`, `Pickup.remove:530`, `Laser:373-379`, `08_missions.js:178, 206, 208`, `WB.sign:380` | Dispose uncached materials, textures and geometries on removal. The measured GPU geometry count rose 338 → 1054 in one session. |

### 12.b RPG progression

| Concern | Hook | Notes |
|---|---|---|
| Profile and save | `03_core.js:G.progress:34` or a **new key** `Store.set('profile', …)` with `version`; load and migration at `09_game.js:boot:569-570`; `saveProgress:276` | Use a deep merge plus a migration step. Example shape: `profile: {xp, level, skillPts, skills:{}, inventory:[], equipped:{}, credits, perChar:{krake:{…}}}`. Add per-player RPG state and story flags to the `campaign` snapshot at 09:150 and 09:243. Migrate `best[]` to an id-keyed map. |
| Stat block | `07_gameplay.js:Player constructor:158-167` | Build `this.stats` from `CHARS[id]`, level and gear, and apply it at: `hpMax` :161; move speed :187 (multiply `speedMul`); dash 70 u/s and 0.32 s :179, :243; fire rate :222 (`fireT = 1/(rate × rateMul)`); damage :224 (hitscan argument) and :231 (`Proj` damage); special cooldown :241; special magnitudes :242-244; armor in `hurt` :246-250 before `hp -= d`; pickup potency :534-537. `CHARS.stats` (1-5) could seed the base values. |
| Kill and damage attribution (required for XP) | `07_gameplay.js:Proj.spawn:94` (add `by`), `Player.fire:231`, `useSpecial:244`, `hitscan:133` (add a `by` parameter, pass it at :144-146), dash :181-182 (`{by:this}`), `areaDamage:71` (`src.by` already flows through) | Store `this.lastHitBy = (proj \|\| src)?.by` in `Enemy.hurt:352` and `Boss.hurt:411`. |
| XP awards | `Enemy.die:359-366` (next to `G.kills++`), `Boss.update:428` / `09_game.js:onBossDefeated:358`, `Target.destroy:560`, phase completion `09_game.js:356`, `missionComplete:370-377`, `hordeEnd:366`, horde wave clear `09_game.js:340` | In co-op, decide whether XP goes to the killer or is split across `livingPlayers()`. |
| Loot | `07_gameplay.js:dropPickup:542-546` (pass the `Enemy`), boss burst before :428, `Pickup.collect:531-540` (the `default` branch assumes a `WEAPONS` key and **crashes** on unknown kinds), `PICKUP_COL:519`, `06_models.js:buildPickup:250` | `collect(p)` already receives the player, so rarity and XP orbs can be per player. |
| Weapons and loadout | `07_gameplay.js:WEAPONS:37`, `weaponDef:169`, `setWeapon:257`, `fire:221-239`, `Proj.spawn:101-102` (size per kind), `Proj.mats:88` and `FX.spriteMats` (05:205) colors, `06_models.js:buildGun:12` | Replace the single override with `loadout[]`, `slot` and ammo or heat. Rebuild the pivot guns in `setWeapon` so the visible gun changes. HUD at `09_game.js:468-471`. |
| Enemy scaling and affixes | `08_missions.js:spawnEnemy:15-19` (the single choke point, except boss summons at 07:455, 456, 485, 512, 513), `03_core.js:D():47`, horde HP at `09_game.js:364` | Apply level and affix after `hpMul`; add an elite visual (`06_models.js:buildDiver:101`). |
| Crits and weak points | `07_gameplay.js:Boss.nodes:410` pattern, `Boss.hurt:413` | Add `Enemy.nodes()` (head and body) and route `Proj.update:120`, `hitscan:136`, `computeAim:213` and `areaDamage:73` through one `dealDamage(target, base, {by, node, crit, kind})` helper. |
| Hub, shop and skill screens | new `Screens.hub` modeled on `09_game.js:Screens.missions:169-178` (`views()` → `Title.views()`); route from `Screens.stats:243`, title Continue :118, select `confirm:150-151` | Build the UI from `panel`/`heading`/`label`/`bar`/`Menu` (09:12-64) under `uiBegin('fit')`. `Title.focus` (09:98-100) already gives a hero turntable. |
| HUD | `09_game.js:drawPlayerHUD:462-471` | Add an XP bar at about `by-40s` and a level badge on the portrait (:463). Use `hudFloat` (07:81) for `+XP`, and the toast or the boss-intro band (:439-440) for a level-up banner. Multiply everything by `s`. Rows on the stats screen go in `rows` (:252). |
| Strings | `02_lang.js:STR` (same relative line in all 8 blocks) | en and de alone are runtime-safe. Use `{0}` placeholders. |

### 12.c Storyline, cutscenes and hub

| Concern | Hook | Notes |
|---|---|---|
| Story data | `02_lang.js:MTEXT:284` | Block names are free-form: any `def.dialogue` string is looked up at `09_game.js:nextPhase:312`. Extend line objects with optional fields such as `{s, en, de, …, cam, dur, choices:[{en, de, next, flag}]}`; `L(line)` ignores unknown keys. For a long story, move `MTEXT` into per-chapter modules placed **before** `09_game.js`. |
| Dialogue runtime | queue tick `09_game.js:updatePlay:401`, render `drawPlayerHUD:494`, `say()` `07_gameplay.js:82` | Add pause/skip, host-driven advance by index (online), and per-line duration overrides. Replace the speaker ternary at :494 with a `SPEAKERS` map `{id: {nameKey, hostile, portrait}}`. Add portrait painters in `04_draw2d.js` (the dead `drawDiver` :146 can serve as a Legion portrait). Map fighter lines to the selected fighters (`G.charIds`) via a `'self'`/`'ally1'` alias. |
| Phase-level scripting | `09_game.js:updatePhase:336-354`, `nextPhase:302-310` | New types: `cutscene` (camera path, lines, skip), `talk`, `choice` (pauses spawns, writes flags), `escort`/`defend` (with a fail condition). **Move the `onDone` call from :345 into the common completion block at :356** so every phase type can run side effects. |
| Cutscene screen | new `Screens.cutscene` with `enter({lines, path, next:{state, arg}})` | It owns a `PerspectiveCamera` and returns `[{camera, x:0, y:0, w:view.w, h:view.h}]` from `views()`, like `Title.views` (09:104). Call `R3.update(dt, cam.position)` so the sky, rays and shadows follow it. Letterbox bars go on the 2D overlay. Re-entering `play` is safe (`play.enter` only resets `lockFailed`). Insertion points: briefing Dive :215; after `m.build()` in `startMission` :286/:296; phase `onStart`/`onDone`; the stats end lines :246/:256; `Screens.ending` :261-272. |
| Boss intros | `07_gameplay.js:Boss.updateUboat:443`, `updateKrake:461`, `updateAdmiral:493` (3 s invulnerable `'enter'`); `G.bossIntro` `09_game.js:307`/:440 | A natural slot for a scripted reveal camera. The admiral phase change at 07:491 suits mid-fight lines, and its toast should move to `STR`. Title cards come from `BOSSES` name/sub. |
| Post-mission scenes | `09_game.js:Screens.stats:246, 256` | Play all `end` lines with real speakers (currently only `[0]`, always labelled Falk, and skipped for `core`). |
| Branching campaign | `09_game.js:Screens.stats:243` (`G.missionIdx++`) | Add a mission `next` or `branches` field, and store `story = {chapter, flags, choices}` in the profile or campaign save. |
| Hub | new `Screens.hub` (12.b) and a `Title.build`-like hub diorama (`09_game.js:Title.build:81-95`) | Map table for mission select; Falk's bench for upgrades. |
| Look | `05_zpost.js:Post.params`, comp shader | Add `Post.blendTo(preset, s)`, `uFade`, a color-grade LUT after `uTint` (:56), and DOF. Add per-mission `tint`/`bloom`/`grade` in `pal`. |
| Text fixes | `MTEXT` reef/docks/shaft `end`, sonar DE typo, unlisted `objRepel` objectives | See `STORY.md` §9. |

### 12.d Online co-op multiplayer (host-authoritative)

**Transport (exists, not built).** `src/game/10_room.js` provides `Room.init()` → `Promise<bool>` (it tries `window.claude.use('room')`, otherwise a `BroadcastChannel` loopback outside claude.ai and off `file:`), `Room.join(code)`, and a handle with these members:
- `presence(patch)`: rejects if the JSON exceeds **4096 bytes**;
- `peers()`, `onPeers(fn({peers, joined, left, updated}))`, `connected()`, `onConnection()`, `leave()`.

Presence is **latest-value-wins**. The local backend sends at most every 33 ms and drops peers after 4 s. Reliable events (spawns, deaths, phase changes) therefore need a **sequenced event ring inside each peer's presence**, and peers acknowledge by sequence number. That is the planned `11_net.js`.

**Module placement.** Put `10_room.js` and `11_net.js` in `ORDER` **before `09_game.js`**, or move the `boot()` call into a final `99_boot.js`. `boot()` runs synchronously at load (`09_game.js:586-587`), so later modules are still in the temporal dead zone.

**Recommended topology.** The host runs the full simulation (`updatePlay` 09:389-399, including `updatePhase`). Clients:
- send input at 20-30 Hz;
- receive snapshots at 10-20 Hz plus the event ring;
- interpolate remote entities (about 100 ms buffer);
- run all cosmetics locally (`R3.update`, `FX`, model `anim`, `Sound`).

Clients may predict **their own** movement, since `WB.resolve` is a pure function of `R3.world`, and reconcile toward host positions. Lockstep is not viable (section "Deterministic vs random" below).

| Step | Hook |
|---|---|
| Lobby | Add a title menu item at `09_game.js:Screens.title:117-126` → `Screens.lobby` (host/join a room code; `coopReady`/`coopWaiting`/`player1/2` strings exist) → `select` → `briefing` → `startMission`. Add `G.mode='online'` cases next to the `'coop'` checks at 09:148, :155, :227, :290 and `07_gameplay.js:Player.die:255`. |
| Remote input | A new `NetSource` next to `03_core.js:176-206` with `kind:'net'`. Packets should carry **absolute yaw and pitch** plus monotonic counters (`specialSeq`, later `swapSeq`/`reloadSeq`). `state()` converts to deltas against the player's current yaw and pitch, and fires `special` once per counter increment. `KF.sim` (09:581) is the template. On the client, sample the local source once per frame and accumulate look into absolute angles. |
| Player creation | `09_game.js:startMission:290-294`. Use n = lobby size and slots by peer order. The local slot gets a KBM/Pad/Touch source and remote slots get a `NetSource` (host) or a puppet (client). Set `G.localIdx`. |
| Local-player sites | Replace `G.players[0]` / `index===0` at: `playViews` 09:419-423 (render only the local camera), `drawPlayHUD` :432-434 (local viewport only), `R3.update` and `Sound.listener` :405-406, `07_gameplay.js:208` (`heroLight`), `07:236` (non-positional own shots), `05_zpost.js:93` (`uHurt`), touch :498, look hint :443, ending :263, `Post.render`. Keep the host-side spawn anchors (09:304, 317, 330, 340, 362), but pick a random living player or the centroid. |
| Pause | `09_game.js:updatePlay:385-386`. Online, the pause menu must be a local overlay **that does not stop the simulation**. |
| Entity ids | Add `id` in `Enemy` ctor 07:279, `Boss` 07:404, `Pickup` 07:521, `Laser` 07:371 and `Proj.spawn` 07:97 from a host counter. `Target` ids can be creation order, since `build()` creates them identically on all peers once build is seeded. Boss summons bypass `spawnEnemy` (07:455, 456, 485, 512, 513), so emit spawn events there too. |
| Timers | Replace the `setTimeout`s at 09:312, :356, :364 with a game-time timer queue ticked in `updatePlay` (host-owned). |
| Text over the wire | Never send resolved strings. Send `{k, a:[]}` for `toast`/`hudFloat` (add `toastKey`/`floatKey` wrappers, 07:80-81) and `{block, idx}` for dialogue. Each client renders in its own `G.lang`, and the host owns dialogue advancement by index because timing depends on language. |
| FX and sound events | Wrap the gameplay call sites (not `FX` itself): `FX.explode` (`Enemy.die` 07:362, `Proj.detonate` :131, `Target.destroy` :561, `Boss` :427-428, meltdown 09:351), hitscan beams (07:152), shots (07:236, 349). Send compact tuples such as `['x', px, py, pz, size, kindIdx]` and replay them locally with `quiet=true` plus local shake. |
| Results | Host `missionComplete`/`hordeEnd` → broadcast the stats payload; each client writes its own `progress`/profile. |

**State to synchronize.**

| When | Payload |
|---|---|
| Mission start (reliable) | `missionIdx` or `'horde'`, `diff`, `charIds[slot]`, build `seed` (after build is seeded), `runId` |
| Snapshot, players | `slot, pos, vel, yaw, pitch, hp, hpMax, shield, dead, deadT, inv, weapon, weaponT, special, dash, hitT/hitDir` (for the owner's HUD) |
| Snapshot, enemies | `id, type, pos, yaw` (or `aimDir`), `hp/hpMax, leader, dead` |
| Snapshot, boss | `kind, pos, rotY, hp, state, phase, dying, laserI, slam {i, t}`, `tents[i].aimK/slamK` (or tip positions), gun yaw and pitch |
| Snapshot, lasers | `id, from, curDir, t, charge, fire, width, sweep` |
| Snapshot, pickups | `id, kind, pos` |
| Snapshot, targets | `id, alive, hp` |
| Snapshot, world | gate `{open, k}`, runtime bound changes (`magazine minX` 08:167, `core minZ` 08:259) |
| Snapshot, phase | `phaseIdx, done, progress, holdT, timer, wave, restT, markers` |
| Snapshot, globals | `score, combo, comboT, kills, ink, escapeT, meltdown, bossIntro, flash` |
| Events (reliable, sequenced) | projectile spawn `{id, pos, vel, kind, color, owner, homingTargetId}` (clients integrate visually), hitscan `{from, end, hex}`, explosion, hit, kill, pickup collected, damage taken `{slot, hitDir}`, target destroyed, boss defeated, dialogue `{block, idx}`, toast key, phase change, mission end payload |

Budget: about 30 enemies × 40 bytes plus players and boss fits in 4 KiB of compact JSON (quantize positions to 0.01, use arrays rather than objects).

**Deterministic vs random.**

Deterministic, safe to rebuild on every peer:
- `WB.noise2` and every height function (terrain and collision heights);
- `mulberry` streams: `reefLike` rock/coral/kelp *positions* (08:26-29), sonar rocks (08:59-60), Title rocks (09:86), and `WB.rock` geometry (05:347);
- `TEX.normalMap`;
- `WB.resolve` and `WB.segmentBlocked` (pure functions of `R3.world`);
- all phase data and damage formulas, given the same inputs.

**Not deterministic:**
- the variable `dt` and `Math.random() < dt × k` patterns;
- wall-clock `setTimeout`s;
- the unseeded `rnd`/`pick` uses listed below.

`build()` itself is non-deterministic where it affects collision: the solid crates in docks (08:124) and core (08:245). Swap these for `mulberry(seed)` so peers build identical obstacles.

**`Math.random` (`rnd`/`rndi`/`pick`) uses that affect gameplay state.** The host must own these outcomes and replicate them.

| Site | What it decides |
|---|---|
| `07_gameplay.js:230` | Player single-projectile spread cone |
| `07:279` | Enemy init: `fireT`, `orbitA`, `orbitDir`, `orbitY`, `seed` (orbit speed), `yaw` |
| `07:304` | Jet strafe target and interval |
| `07:327` | Enemy fire cadence jitter |
| `07:346` | Enemy shot inaccuracy |
| `07:455-456` | U-boat mine and diver spawn offsets |
| `07:475-476` | Stahlkrake spiral start angle, aimed-burst spread |
| `07:485` | Stahlkrake drone spawn offsets |
| `07:510`, `07:512-513` | Admiral burst spread, spiral angle, mine/jet offsets, `torp3` aim offsets |
| `07:521` | Pickup initial velocity |
| `07:543-544` | `dropPickup` chance and kind |
| `06_models.js:200` | Stahlkrake tentacle phases, which move the tips: the **laser origin and slam hits** depend on them |
| `08_missions.js:7` (`ringPos`) | Spawn ring angle |
| `08:72` | Sonar mine placements (enemies) |
| `08:124`, `08:245` | Docks and core crate positions (**solid obstacles**) |
| `09_game.js:318`, `:331` | Wave and defender spawn radius/height; defender spawn-point pick |
| `09:340` | Horde wave-clear pickup offsets |
| `09:349`, `:350` | `mineStorm` mine pick; `rackStorm` rack pick (rack destruction does area damage) |
| `09:361`, `:364` | Horde enemy types and positions |

Cosmetic only (each peer may roll its own): textures (05:30, 32), god rays (05:129), plankton (05:135), FX internals (05:224, 235, 251-252, 259, 261), coral and kelp details (05:356-357, 362), banner phase (05:379), model phases and flames (06:39, 127, 153, 245), FX spawns in gameplay (07:112, 206, 242, 306, 356, 389, 415, 427, 501, 539, 557, 565-566), camera shake (07:269), anim time (07:162, 279 `t`; 09:92), turbine spin (08:184; the damage zone does not depend on rotation), antenna yaw (08:70; `solid:false`), meltdown and ending explosions (09:351, 263), and room codes and peer ids (10_room.js).

### 12.e Shooter feel

| Feature | Hook | Notes |
|---|---|---|
| Recoil, view kick, FOV punch | `07_gameplay.js:Player.fire:221-239` and `Player.updateCamera:258-272` | Add per-weapon `recoil` to `WEAPONS`, a pitch/yaw impulse and a `camPos` kick in `fire`. In `updateCamera`, add a FOV punch (`cam.fov`; `renderViews` already updates projection each frame), ADS zoom, a shoulder swap, and a dash FOV widen. Replace `lerp(min(1, 14dt))` with `damp()`. |
| Camera collision | `Player.updateCamera:263-265` | Use `WB.segmentBlocked(this.pos, desired)` and pull in to the hit point. Today the camera clips through rocks, wrecks and props. |
| Trauma shake | `Player.updateCamera:267-269`, `05_three.js:shakeNear:278` | Noise-based trauma (squared) with a rotational component, instead of random positional jitter. |
| Muzzle flash, tracers, impacts | new `FX.muzzleFlash`, `FX.tracer`, `FX.impact` (decal pool with `polygonOffset` like `MAT.bkDecal` 05:69), `FX.shockwave` (`TEX.ring`) | Call from `Player.fire` (:235-238, which today only adds a bubble and `FX.light`), `hitscan:148-153`, `Proj.update:117/120-122`. Use the unused `flash2` (05:219) as the dedicated muzzle light, and keep the light count constant. |
| Model recoil and spin-up | `06_models.js` fighter `anim` (:45, :78, :95) | `gun.position.z -= st.flash × k`, minigun spin-up instead of a constant `dt×30` (:95), heat glow (clone the material). |
| Hit markers and kill confirm | confirmed-hit sites `07_gameplay.js:73, 74, 75, 121, 122, 130, 147, 181` (`G.hits++`); kills in `Enemy.die:364` and boss death :428 | Needs attribution (12.b). Set `by.hitMarkT`/`killMarkT` there and draw them in the crosshair block `09_game.js:drawPlayerHUD:452-458` (`p.lastFire` already drives a bloom ring at :456). Add a crit ping for weak nodes (`Boss.hurt:413`). |
| Damage numbers | `07_gameplay.js:hudFloat:81`, drawn at `09_game.js:492` (cap 24) | Add a toggle in options (09:185-199). |
| Enemy reactions | `Enemy.hurt:352-358` (knockback from `proj.vel`, flinch), `hitFlash` (07:287/356, `Boss` 07:414/423) | Pass the flash to `model.anim` (07:340, 447, 466, 505) and render an emissive overlay on per-instance cloned materials. Death animations or gibs go in `Enemy.die:360`, which currently removes the model instantly. |
| Aim assist | `Player.computeAim:213` (`e.r + 0.6`) | Make it a per-input-kind setting: stronger for pads, plus slowdown near targets. |
| Hitstop and time scale | `09_game.js:frame:550` | Add `G.timeScale` multiplied into the simulation dt only. Online: host-side only, or cosmetic-only on clients. |
| Screen effects | `05_zpost.js:Post.render:92-93`, comp shader | `Post.kick(kind, amount, worldPos?)` with `uFlash`, `uShock` (ring distortion at the projected explosion), `uRadial` (dash), and a saturation punch on kills. Make `uHurt` per view. |
| Input verbs | `03_core.js:KBMSource:178-186`, `PadSource:190-195`, `TouchSource:199-205`, `KF.sim` 09:581 | Extend `state()` with `aim` (RMB/LT, which are currently "special"), `reload` (R/X), `swap` (wheel, 1-4, Y), `interact` (E, already preventDefault-ed). Add a `wheel` listener in `Input.init:85` that accumulates into `Input.mouse.wheel` and is cleared in `endFrame:173`. Add rumble via `gamepad.vibrationActuator` in `pollPads:141`, using a player-to-pad map. |
| Audio | `03_core.js:Sound.play:270-305`, `Sound.out:238-244`, `Sound.noise:258-269`, `setIntensity:307` | Cues: hit tick, crit, kill, reload, empty, low-HP heartbeat, shield break, level-up. Add a ducking bus, an HRTF `PannerNode`, and an underwater reverb/lowpass bus. **Cache one noise buffer and add per-cue voice limits first.** Fix the intensity no-op at `09_game.js:408`. |
| Accuracy stat | `07_gameplay.js:181` | The dash increments both hits and shots. Separate them. |

---

## 13. Risks and invariants

### 13.1 Invariants: keep these true

1. **One shared scope.** No duplicate top-level names across modules. New top-level names should be prefixed (for example `NET_`, `RPG_`), and you should grep before adding one.
2. **Module order.** `02_lang` → `03_core` → … → `09_game`. `05_zpost` must follow `05_three`. Anything `boot()` touches synchronously must be declared before `09_game.js`.
3. **Input contract.** `input.state()` is called exactly once per player per frame. `lookX`/`lookY` are deltas and `special` is an edge. `Input.endFrame()` runs at the end of `frame()` and inside `setState()`.
4. **Scratch vectors.** `_v1`/`_v2`/`_v3` are shared across modules. `segPointDist2` writes `_v1`/`_v2`, `WB.resolve` writes `_v1`, `WB.segmentBlocked` writes `_v2`, and `FX.beam` writes `_v1`. Never hold them across a helper call, and never pass `_v2` into `segmentBlocked`.
5. **Caches are keyed by name.** `MAT`, `TEX` and `GEO` return the first instance for a key. Change options by changing the key. Clone a material before any per-instance mutation.
6. **Shader programs.** Keep the point-light count constant at runtime, and compose `onBeforeCompile` hooks with variant-specific `customProgramCacheKey`s.
7. **r128 color rules.** Tone mapping and encoding apply when rendering into render targets, and fog runs after encoding. Any HDR change must disable renderer tone mapping during scene rendering, including the hand-written sky shader.
8. **Mission data contract.** Every `MISSIONS[i].id` has `MTEXT[id]` with an `en` leaf everywhere. A numeric `objective` indexes `MTEXT[id].objectives`. `build()` sets `R3.world.start`. Every `destroy` tag matches at least one target.
9. **Model contracts.** Fighters expose `body`, `pivot`, `guns[].userData.muzzleObj` and `radius`. Bosses expose `hitNodes` and `guns[0]`. Boss scale stays uniform (`nodes()` uses `scale.x`). Gameplay-owned transforms are not touched by `anim`.
10. **Determinism.** Keep `mulberry` bit-identical and the world seeds stable (05:347, 05_zpost:22, 08:26/59, 09:86); online play will depend on identical geometry.
11. **Smoke-test API.** `KF.version`, `state`, `title`, `start`, `horde`, `god`, `sim` and `G` keep their signatures. Zero `console.error` per run.
12. **Content guardrails.** The Legion uses only the fictional gear-anchor emblem (`drawEmblem`) and the Balkenkreuz marking (`drawBalkenkreuz`). No prohibited symbols in any graphics overhaul, and the content notice stays (see `STORY.md` §10.9).

### 13.2 Known bugs and hazards

| # | Risk | Where |
|---|---|---|
| 1 | **Soft-lock.** If a phase completes and the player opens pause → Options within 1.4 s, the `nextPhase` timeout sees `state!=='play'` and is dropped, and the phase stays `'wait'` forever. | 09:356, 09:323 |
| 2 | **Wall-clock timers keep running during pause.** While `G.paused` (state stays `play`), phases advance, the boss spawns, dialogue queues and horde enemies spawn. | 09:312, 356, 364 |
| 3 | **Boot crash without WebGL on return visits.** `R3.init` fails → `Title.build` skipped → `setState('title')` → `Title.build()` → `R3.clearWorld` on an undefined `worldGroup` → throws inside `boot`, so neither `window.KF` nor the loop starts, and the no-WebGL overlay never shows. First visits take the `notice` path and survive. | 09:574-576, 05:101 |
| 4 | Quality change re-creates `WebGLRenderer` on the same canvas: the antialias toggle is ineffective, GPU resources leak, everything recompiles. | 09:277, 05:97-108 |
| 5 | `QUALITY.shadowSize` is ignored; the shadow frustum is ±70 around player 0 with shimmer. | 05:114, 184 |
| 6 | `CAUSTIC.uStrength` is dead; caustics show indoors. The `addCaustics` hook does not compose. | 05_zpost:6-19 |
| 7 | Explosive direct hits double-dip on enemies; the difficulty multiplier is applied twice to boss torpedo blasts. | 07:120, 07:420 + 07:77 |
| 8 | No damage or kill attribution; score, combo, kills, accuracy and ink are global. | 07 throughout |
| 9 | `Proj` pool is fixed at 240; `spawn` returns `null` silently. | 07:89, 96 |
| 10 | Unknown pickup kind crashes `collect`; unknown fighter/enemy/boss ids silently fall back to the hammerhead/diver/admiral. | 07:537, 06:98, 07:281, 07:406 |
| 11 | Progress is index-based with a shallow merge and no migration. | 03:34, 09:569-570 |
| 12 | `G.players[0]` is treated as "the local player" in about 15 places. | §7.3 |
| 13 | Split-screen coordinate systems differ (GL bottom-left vs HUD top-left; `floor/ceil` vs `/2`). Change `playViews` and `drawPlayHUD` together. | 09:422, 09:432 |
| 14 | Local co-op P2 is pad-only. `p1pad` has no UI. Raw pad indices can be sparse. | 09:292, 03:188 |
| 15 | Draw-call bound: no instancing; light count varies per mission → program compiles; geometry leaks across missions. | §5.9 |
| 16 | `Laser` and `Hazard` damage per frame, gated only by player i-frames (enemies get no i-frames from turbines). | 07:388, 07:586 |
| 17 | Music intensity no-op; `Sound.noise` allocates per call with no voice limit. | 09:408, 03:261 |
| 18 | `L()` with no `en` → `undefined` → crash; `t()` with a missing key shows the raw key; `t()` replaces only the first `{i}`, and `$&` in arguments is interpreted. | 03:19-24 |
| 19 | Text plates baked before fonts load keep fallback fonts (`TEX.make` caches forever). | 05:33-39, 09:577 |
| 20 | Story continuity: the reef/docks/shaft end lines name the wrong next mission; the stats screen shows only the first end line, labelled Falk. | 02 MTEXT, 09:246/256 |
| 21 | `Title.built` is never reset, so the briefing between missions renders the old mission world. | 09:216, 116 |
| 22 | Pause "Retry" only respawns players at the checkpoint; it does not reset the phase, enemies or timers. | 09:414 |
| 23 | `frame()` swallows errors per stage (logs every frame); one bad update can spam errors without visibly failing. | 09:554-561 |
| 24 | `ringPos` validity only checks the point itself (spawns can appear behind walls); the horde start `(0,14,0)` is outside the rock-exclusion zone, so the player can spawn inside a rock. | 08:5-13, 08:27, 08:267 |
| 25 | The docks lamp formula never lights any lamp. | 08:118 |
