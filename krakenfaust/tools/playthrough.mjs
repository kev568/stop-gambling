#!/usr/bin/env node
// Fast-forward playthrough: drives every mission phase by phase (simulation only, no rendering)
// until the results screen, then follows the between-mission flow to the next briefing.
// Fails on any uncaught error, console error, or a mission that does not complete.
//
//   node tools/playthrough.mjs [--missions 0,1,horde] [--coop] [--file dist/krakenfaust.html]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require(join(execSync('npm root -g').toString().trim(), 'playwright')); }
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, d) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : d; };
const FILE = resolve(arg('file', join(ROOT, 'dist/krakenfaust.html')));
const COOP = process.argv.includes('--coop');

const browser = await playwright.chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message)));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
await page.goto(pathToFileURL(FILE).href);
await page.waitForFunction(() => window.KF && window.KF.state() !== 'boot', null, { timeout: 30000 });
const count = await page.evaluate(() => window.KF.MISSIONS.length);
const list = arg('missions', [...Array(count).keys()].join(',') + ',horde').split(',');

let failed = 0;
for (const m of list) {
  const errBefore = errors.length;
  const res = await page.evaluate(({ m, coop }) => {
    const KF = window.KF, G = KF.G, log = [];
    G.mode = coop ? 'coop' : 'solo'; G.fromMissionSelect = false;
    if (m === 'horde') KF.horde(); else { G.charIds[0] = 'krake'; KF.startMission(Number(m)); }
    KF.god(true); KF.sim({ z: 0.5, lookX: 0.02, fire: true });
    let guard = 0, lastPhase = -2;
    while (G.state === 'play' && guard++ < 400) {
      KF.advance(1.5);
      if (G.phaseIdx !== lastPhase) { lastPhase = G.phaseIdx; log.push(G.phase ? G.phase.def.type : 'none'); }
      if (m === 'horde') { for (const e of G.enemies) if (!e.dead) { e.hp = 0; e.die(); } if (G.hordeWave >= 3 || guard > 40) { KF.god(false); for (const p of G.players) { p.inv = 0; p.hurt(1e6); } } continue; }
      if (G.boss && !G.boss.dead) KF.killBoss(); else if (G.phase && G.phase.done !== 'wait') KF.skipPhase();
    }
    const out = { state: G.state, phases: log, guard, missionIdx: G.missionIdx, kills: G.kills, score: G.score };
    if (G.state === 'stats' && m !== 'horde' && Number(m) < KF.MISSIONS.length - 1) {
      // follow the campaign flow to the next briefing, letting every flow step finish on its own
      const scr = KF.Screens.stats; scr.menu.items[0].action();
      let g2 = 0; const seen = [G.state];
      while (G.state !== 'briefing' && g2++ < 60) { KF.advance(1); if (seen[seen.length - 1] !== G.state) seen.push(G.state); if (KF.Flow.active() && KF.Screens[G.state] && KF.Screens[G.state].autoFinish) KF.Screens[G.state].autoFinish(); }
      out.flow = seen; out.nextBriefing = G.state === 'briefing' ? G.missionIdx : null;
    }
    KF.release();
    return out;
  }, { m, coop: COOP });
  const newErr = errors.slice(errBefore);
  const ok = res.state === 'stats' && !newErr.length && (m === 'horde' || Number(m) === count - 1 || res.nextBriefing === Number(m) + 1);
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${String(m).padEnd(5)} state=${res.state} phases=${res.phases.join('>')} kills=${res.kills} flow=${(res.flow || []).join('>')}${newErr.length ? '\n  ' + newErr.slice(0, 5).join('\n  ') : ''}`);
  await page.evaluate(() => window.KF.title());
}
await browser.close();
console.log(`${list.length - failed}/${list.length} passed, ${errors.length} errors`);
process.exit(failed || errors.length ? 1 : 0);
