#!/usr/bin/env node
// Headless smoke test: boots dist/krakenfaust.html in Chromium (SwiftShader WebGL), walks the
// title screen, plays every campaign mission + the horde arena for a few seconds with a scripted
// input source and god mode, and fails on any uncaught error or console error.
//
//   node tools/smoke.mjs [--out DIR] [--missions 0,3,horde] [--seconds 6] [--shots]
//
// Playwright is resolved from the global install (no package.json needed).
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch {
  playwright = require(join(execSync('npm root -g').toString().trim(), 'playwright'));
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, d) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : d; };
const flag = (name) => process.argv.includes('--' + name);
const OUT = resolve(arg('out', join(ROOT, 'dist/smoke')));
const SECONDS = Number(arg('seconds', 6));
const SHOTS = flag('shots');
const MISSIONS = arg('missions', '0,1,2,3,4,5,6,7,horde').split(',');
const FILE = resolve(arg('file', join(ROOT, 'dist/krakenfaust.html')));
mkdirSync(OUT, { recursive: true });

const browser = await playwright.chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
const warnings = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message)));
page.on('console', (m) => {
  const txt = m.text();
  if (m.type() === 'error') errors.push('console.error: ' + txt);
  else if (m.type() === 'warning' && !/GPU stall|GL Driver Message|WebGL/.test(txt)) warnings.push(txt);
});

const report = { file: FILE, missions: [], errors, warnings };
const shot = async (name) => { if (SHOTS) await page.screenshot({ path: join(OUT, name + '.png') }); };
const step = (ms) => page.waitForTimeout(ms);

await page.goto(pathToFileURL(FILE).href);
await page.waitForFunction(() => window.KF && window.KF.state && window.KF.state() !== 'boot', null, { timeout: 30000 });
report.version = await page.evaluate(() => window.KF.version);
report.boot = await page.evaluate(() => window.KF.state());
await step(1500); await shot('00_boot');
await page.mouse.click(640, 360); await step(800);
report.afterClick = await page.evaluate(() => window.KF.state());
await page.evaluate(() => window.KF.title()); await step(1500); await shot('01_title');

for (const m of MISSIONS) {
  const res = { mission: m };
  const errBefore = errors.length;
  try {
    await page.evaluate((m) => {
      const KF = window.KF;
      if (m === 'horde') KF.horde(); else KF.start(Number(m), 'krake');
    }, m);
    await step(500);
    await page.evaluate(() => { const KF = window.KF; KF.god(true); KF.sim({ z: 1, x: 0.3, lookX: 0.4, fire: true }); });
    const t0 = await page.evaluate(() => window.KF.G.time);
    const f0 = await page.evaluate(() => window.KF.G.frame);
    // advance through any briefing / dialogue by pressing keys while the sim input fires
    for (let s = 0; s < SECONDS; s++) {
      await step(1000);
      await page.keyboard.press('Enter').catch(() => {});
      if (s === Math.floor(SECONDS / 2)) await shot(`m_${m}_mid`);
    }
    await shot(`m_${m}_end`);
    Object.assign(res, await page.evaluate(([t0, f0]) => {
      const G = window.KF.G;
      return {
        state: window.KF.state(), mission: G.mission && G.mission.id, phaseIdx: G.phaseIdx,
        enemies: G.enemies.length, kills: G.kills, shots: G.shots, players: G.players.length,
        simSeconds: +(G.time - t0).toFixed(2), frames: G.frame - f0, fps: Math.round(G.fps),
      };
    }, [t0, f0]));
  } catch (e) {
    res.error = String(e && e.stack || e);
  }
  res.newErrors = errors.slice(errBefore);
  report.missions.push(res);
  await page.evaluate(() => window.KF.title()).catch(() => {});
  await step(500);
}

await browser.close();
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
for (const r of report.missions) {
  console.log(`${String(r.mission).padEnd(6)} state=${r.state} phase=${r.phaseIdx} enemies=${r.enemies} kills=${r.kills} shots=${r.shots} frames=${r.frames} fps=${r.fps}${r.error ? ' ERROR ' + r.error : ''}${r.newErrors.length ? ' ERRORS ' + r.newErrors.length : ''}`);
}
console.log(`boot=${report.boot} afterClick=${report.afterClick} errors=${errors.length} warnings=${warnings.length}`);
if (errors.length) { console.log(errors.slice(0, 20).join('\n')); process.exit(1); }
