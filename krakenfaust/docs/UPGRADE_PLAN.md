# Krakenfaust 2.0 — Upgrade plan

Goal (from the owner): turn Krakenfaust into a high-quality 3D game — **more realistic graphics, a longer storyline, shooter-RPG systems, and multiplayer** — while keeping it a single self-contained web page that runs as a claude.ai artifact.

Read first: `docs/ARCHITECTURE.md` (code map), `docs/STORY.md` (narrative bible), this file.

## Hard constraints (all tracks)

- **One page, no network.** Everything ships inside `dist/krakenfaust.page.html` (CSP blocks fetch/XHR/WebSocket/external assets). Procedural textures, geometry and audio only. Keep the built page under 4 MB.
- **Three.js r128** stays (vendored). Do not upgrade.
- **Performance.** Target 60 fps on a mid-range laptop at quality `high`. Every new effect scales with `QUALITY[G.settings.quality]` (`low`, `medium`, `high`, `ultra`); `low` must stay close to today's cost. Add new per-tier knobs to `QUALITY` in `03_core.js` rather than ad-hoc checks.
- **No regressions.** `node build.mjs && node tools/smoke.mjs && node tools/playthrough.mjs` must pass with zero console errors before every commit. Add tests for new systems (extend `tools/playthrough.mjs` or add `tools/*.mjs`).
- **Use the extension layer** (`src/game/03_zext.js`): `Hooks.on/emit/filter`, `Timers.after` (never `setTimeout` for gameplay), `Flow.register` for between-mission screens, `Menus.add('title'|'pause', item)`, `addText({ key: { de, en } })` for strings. New modules go into their own files listed in `src/game/ORDER`. Edit existing modules only where a hook is not enough, and keep those edits small and commented.
- **Localization.** All new player-facing text goes through `t('key')` (or `{ k: 'key' }` objects for `L()`), registered with `addText` in **German and English** (German is the owner's language, English the default). Other languages fall back to English; a later pass translates them. Keep keys namespaced per track (`gfx.*`, `rpg.*`, `cmb.*`, `st.*`, `net.*`).
- **Style.** Match the existing code: compact, dense one-liners where the original uses them, `// ----` section comments, no frameworks. UI is drawn on the 2D overlay canvas with the existing helpers (`panel`, `heading`, `label`, `bar`, `text`, `wrapText`, `Menu`) and the `UI_COL` palette.
- **Content guardrails** (STORY.md §10.9): fictional gear-anchor emblem and Balkenkreuz only; no swastikas, SS runes, real people, slogans, songs or salutes; the Legion never gets a persuasive speech or the last word; keep the content notice.
- **Input.** Keyboard+mouse, gamepad and touch must all keep working for every new action.
- **Module placement.** All modules share one scope: a duplicate top-level name is a SyntaxError that kills the game, so prefix new globals (`Gfx*`, `Cmb*`, `Rpg*`, `Story*`, `Net*`). `boot()` runs from `99_boot.js`, the last module; new modules go anywhere before it (after the modules they depend on at load time). `05_zpost.js` must stay after `05_three.js`.
- **Saves.** Never break existing `localStorage` data (`kf3_settings`, `kf3_progress`). New data uses new keys via `Store`; migrate old progress where IDs/indices change.

## Known bugs and debts, by owner (from ARCHITECTURE.md §6–§10)

- **G:** `applyQuality` rebuilds the renderer (antialias can never change, GPU resources leak) — reuse/dispose properly; `QUALITY.shadowSize` is never read and the shadow box is not texel-snapped; varying point-light counts (3–12) recompile shader programs (programs 17→54 per session) — keep the light count constant per scene; geometry leak across missions (338→1,054 geometries) in `clearWorld`/`Enemy.die`/`Laser`; no instancing (coral/kelp/rocks, 370–940 draw calls) — instance them; plankton moved on the CPU every frame; docks lamps never turn on (08:118); bloom bleeds across the split-screen seam; post hurt effect follows player 0 only.
- **C:** explosive direct hits damage the same enemy twice (07:120); boss torpedo blasts apply `D().dmg` twice (07:420 + 07:77); `Proj.spawn` silently returns null when the pool is full; `Pickup.collect` default branch crashes on an unknown kind; music intensity bug `? 1 : 1` (09:408); `Sound.noise` allocates a buffer per call (cache it, cap voices).
- **S:** `Title.built` is never reset, so the briefing between missions shows the previous mission's world; Pause → Retry only respawns players and does not reset the phase; the stats screen shows only the first end line and always labels it Falk; Admiral phase toasts are hard-coded (07:491); horde start position can be inside a rock; non-WebGL boot crash for returning visitors (09:574-576).
- **N:** code assumes `G.players[0]` is the local player (R3.update camera, Sound.listener, heroLight, own-shot sounds, post hurt effect, spawn anchors) — introduce `G.localIdx`/`localPlayer()` and use it; pause must not freeze an online simulation.

## Track G — Realistic graphics (`05_zgfx.js` + edits in `05_three.js`, `05_zpost.js`, `06_models.js`)

1. **Image-based lighting.** Build a PMREM environment map per mission palette from a procedural underwater scene (bright, sun-tinted surface dome above, dark abyss below, soft light-shaft streaks) and set `scene.environment`; tune `envMapIntensity` per material class so metal, visors and wet skin pick up believable reflections. Rebuild on `R3.setPalette`.
2. **Materials.** Creatures: `MeshPhysicalMaterial` with clearcoat for a wet sheen (high/ultra). Metal: procedural roughness + normal detail (scratches, rivets, rust streaks). Concrete/rock/terrain: higher-frequency normal maps, sand ripples and per-vertex AO on terrain. Keep `MAT` as the single factory.
3. **Water volume.** (a) Depth-based absorption in post (Beer–Lambert per channel: red dies first, distant objects shift to blue-green) using a depth texture; (b) screen-space god rays from the surface light direction; (c) marine snow — camera-relative wrapping GPU particles with parallax; (d) better caustics (two layers, slight chromatic split); (e) a visible water surface with Snell's-window brightening when looking up in open-water missions.
4. **Life.** Instanced fish schools with simple boids that scatter from players and explosions; drifting jellyfish with emissive glow in deep/dark missions; GPU-swayed instanced kelp; bubble streams from vents and wrecks.
5. **Post & shadows.** Better bloom (threshold + mip chain), per-mission color grading, PCF soft shadows with the shadow camera fitted around the player, optional SSAO-lite on `ultra` only.
6. **Quality.** Keep/extend the four tiers; add an automatic first-run tier pick based on measured frame time; show the active tier in options.
7. **Proof.** Before/after screenshots of title, reef, docks, shaft and core at `high`, viewed and judged; frame-time comparison (smoke `fps`) per tier.

## Track C — Shooter feel + RPG progression (`07_zcombat.js`, `07_zrpg.js`, `09_zarmory.js` + edits in `07_gameplay.js`, `09_game.js`, `03_core.js`)

**Combat feel**
- Hit markers (white on hit, red on kill), floating damage numbers (crits larger, gold), kill-confirm sound.
- Weak points: per enemy type (diver visor/head, heavy back pack, jet engine, drone eye, turret sensor) and the existing boss weak nodes → critical hits (×2 base).
- Aim mode on right mouse / left trigger: FOV zoom, reduced spread, slower movement. Move the special to `Shift`/`Q` (keyboard), `LB`?/`X`/`Y` (pad) — update the control help strings.
- Recoil and camera kick per weapon, spread bloom while firing, heat on rapid-fire weapons (overheat lockout), better muzzle/impact effects.
- Dodge burst (`E` / pad `B`): short invulnerable dash in the move direction with a cooldown.
- Two weapon slots: the fighter's signature primary plus a secondary slot. Weapon pickups now fill the secondary slot with ammo instead of a 25 s timer. New secondaries: harpoon (pierce + pull), scatter shot, arc thrower (chains). Switch with `1`/`2`, mouse wheel, pad `Y`.
- Enemy reactions: stagger on heavy hits, knockback, shield break, death spin-and-sink.

**RPG**
- XP and levels per fighter (1–20) from kills by type, objectives, bosses and mission completion. Level-up: small +HP/+damage and 1 skill point, fanfare and toast.
- Skill tree per fighter: three branches (Offense, Defense, Tech) × 4 tiers, multi-rank nodes, plus a fighter-specific capstone that upgrades the special (ink cloud heals allies; ram dash leaves an arc trail; torpedoes split).
- Loot: enemies and bosses drop salvage items with rarity (common/rare/epic/legendary, color-coded) and random affixes (+damage %, +fire rate %, +crit chance, +heat capacity, +pierce, +max HP, −special cooldown, …). Gear slots per fighter: weapon mod, armor plate, tech module. Shared inventory (cap 40), salvage to scrap.
- Workshop ("Werkstatt"): upgrade the signature weapon Mk I–V with scrap; equip/compare/salvage items; spend skill points. Reachable as a between-mission `Flow` step, from the title menu and from the briefing.
- Stat pipeline: one function computes a player's effective stats from base + level + skills + gear (+ temporary buffs) and is applied on `playersSpawned`/level-up/equip. Enemy HP/damage scale gently with mission index so the campaign stays challenging; `hard` stays hard.
- HUD: level badge + XP bar, heat bar, secondary weapon + ammo, loot toasts in rarity color, level-up banner.
- Persistence in `Store('rpg')` with a version field; co-op: both players earn team XP, each fighter keeps its own progression.

## Track S — Storyline (`08_zstory.js`, new missions in `08_missions.js`/`08_zmissions.js`, edits to `09_game.js`)

- **Interludes** between missions: radio-drama scenes (portraits left/right, typed lines, 4–10 lines), set in Krakenfaust's base "Die Grotte" (a repurposed wreck), with optional choices that set story flags. Registered as a `Flow` step; skippable.
- **Fix continuity** (STORY.md §9): end lines that point to the wrong next mission, the Command Center reveal, the doubled "dort", unlisted objectives, Rabe without a boss card.
- **Four new missions** (12 total), following the body metaphor: *Das Leck / The Leak* (prologue + tutorial: the uplift and first contact with Falk), *Netzsperre / The Net Barrier* (Hammer's past), *Das Labor / The Specimen Labs* (Harms, Oktavian's origin, a new boss), *Rabenhorst / Raven's Roost* (Hauptmann Rabe as a real boss with his own model and boss card). Order: Leak → Reef → Listening Post → Net Barrier → Wrecks → Docks → Labs → Magazine → Raven's Roost → Shaft → Command → Core.
- **Choices with consequences**: help the Legion defector technician; capture or abandon Harms; deny the Admiral his martyrdom. Flags change later dialogue, small gameplay details and the **ending** (several epilogue variants).
- **Cutscenes**: in-engine establishing shots at mission start, boss intro cameras, and an ending sequence (letterbox, skippable).
- **Codex / Archive**: 1–2 hidden intercepted Legion transmissions per mission (bureaucratic farce), collectible and readable from the title menu.
- **Fighter-specific lines** where the chosen fighter answers, and a framed horde mode ("Riffverteidigung / Reef Defense") with Falk barks every 5 waves.
- **Saves**: progress keyed by mission id; migrate old index-based progress.

## Track N — Online co-op (`10_room.js` transport exists; `11_net.js` + small edits)

- Uses the claude.ai artifact `room` capability (presence only; works for every viewer role; ~4 KiB per peer object, ~15 Hz from the game). `LocalRoom` (BroadcastChannel) for tests on `http://localhost`.
- Title menu "Online co-op" when `Room.available()`. Lobby: create game (short code), join by code, list of open games from lobby presence, pick fighter, host picks mission, ready check. 2–4 players.
- Host-authoritative world (enemies, boss, targets, phases, pickups, timers); each client is authoritative for its own fighter (responsive movement). Same world on every client by seeding `Math.random` during `m.build()`.
- Sequenced event logs inside presence (`ev` ring with seq numbers) for spawns, kills, hits, pickups, phase changes, mission start/end; snapshots with interpolation for enemies/boss; guests report hits to the host; host confirms kills (team XP), pickups and deaths.
- Remote players rendered with their fighter model, name tag and interpolation; revive/respawn rules as in split-screen co-op.
- Robust to drops: late join, host leaving (guests return to title with a message), guest leaving.
- Tests: two Playwright pages on a local server play a mission together.

## Track I — Localization pass

After content is final: translate every new `de`/`en` key to fr, es, it, pt, pl, ru (one file per language under `src/game/i18n_*.js`), keeping the tone guide.

## Delivery

Each track works on its own branch in its own git worktree, commits with clear messages, and reports what it built, what it verified, and known gaps. Integration, cross-track QA, publishing the artifact and the final push happen on `claude/trusting-maxwell-mkn8gc`.
