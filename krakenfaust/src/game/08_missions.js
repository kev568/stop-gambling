// ---- 08_missions.js ----
// ============================================================
//  Missions: environments, objectives, phase scripts (8 campaign missions + horde arena)
// ============================================================
function ringPos(center, radius, y) { // random point on a ring, kept inside bounds and above terrain
  for (let i = 0; i < 12; i++) {
    const a = rnd(TAU), p = V3(center.x + Math.cos(a) * radius, y, center.z + Math.sin(a) * radius); const b = R3.world.bounds;
    p.x = clamp(p.x, b.minX + 4, b.maxX - 4); p.z = clamp(p.z, b.minZ + 4, b.maxZ - 4);
    if (R3.world.cyl) { const d = Math.hypot(p.x - R3.world.cyl.x, p.z - R3.world.cyl.z), m = R3.world.cyl.r - 4; if (d > m) { p.x = R3.world.cyl.x + (p.x - R3.world.cyl.x) / d * m; p.z = R3.world.cyl.z + (p.z - R3.world.cyl.z) / d * m; } }
    const h = R3.world.heightAt(p.x, p.z); p.y = clamp(p.y, h + 4, R3.world.ceilAt(p.x, p.z) - 4);
    if (!WB.segmentBlocked(p.clone().add(V3(0, 0.1, 0)), p)) return p;
  }
  return center.clone().add(V3(0, 6, 0));
}
function spawnEnemy(type, pos, o = {}) {
  let hpMul = o.hpMul || 1; if (type === 'jetleader') { type = 'jet'; hpMul *= 4; }
  const e = new Enemy(type, pos, o); if (hpMul !== 1) { e.hpMax *= hpMul; e.hp = e.hpMax; e.score = Math.round(e.score * hpMul); e.leader = hpMul >= 3; }
  G.enemies.push(e); FX.bubble(pos, 6, 1.5); return e;
}
const ELITE = ['heavy', 'heavy', 'jet', 'jet', 'diver'];
function reefLike(seed, size, buoys) { // shared exterior builder for reef, horde arena
  const half = size / 2 - 10;
  R3.world.bounds = { minX: -half, maxX: half, minY: 0, maxY: 56, minZ: -half, maxZ: half };
  const hf = (x, z) => 9 * WB.noise2(x * 0.018, z * 0.018, seed) + 3 * WB.noise2(x * 0.07, z * 0.07, seed + 6) - 2;
  WB.terrain(size + 30, Math.round(size / 4), hf, (x, z, h, col) => { const k = clamp((h + 6) / 14, 0, 1); col.setRGB(0.42 + k * 0.25, 0.5 + k * 0.2, 0.46 + k * 0.1); if (WB.noise2(x * 0.1, z * 0.1, 5) > 0.18) col.setRGB(0.25, 0.33, 0.35); });
  const r = mulberry(seed * 7 + 1), n = Math.round(size / 4.5);
  for (let i = 0; i < n; i++) { const x = (r() - 0.5) * (size - 30), z = (r() - 0.5) * (size - 30); if (Math.hypot(x, z - size * 0.37) < 25) continue; const s = 1.5 + r() * 5; WB.rock(x, hf(x, z) + s * 0.3, z, s, i + seed); }
  for (let i = 0; i < n; i++) { const x = (r() - 0.5) * (size - 40), z = (r() - 0.5) * (size - 40); WB.coral(x, hf(x, z) - 0.2, z, 0.8 + r() * 1.4); }
  for (let i = 0; i < n * 0.6; i++) { const x = (r() - 0.5) * (size - 40), z = (r() - 0.5) * (size - 40); WB.kelp(x, hf(x, z) - 0.3, z, 5 + r() * 7, 3 + Math.floor(r() * 3)); }
  for (const b of buoys) { const pos = V3(b[0], b[1], b[2]); const h = hf(b[0], b[2]); R3.add(mesh(GEO.cyl(0.08, 0.08, b[1] - h, 6), MAT.black, b[0], (b[1] + h) / 2, b[2])); new Target('buoy', pos, 0, { tag: 'buoy' }); }
  return hf;
}

const MISSIONS = [
  // ------------------------------------------------------------ 1 · Outer Reef
  {
    id: 'reef', boss: 'uboat',
    pal: { fog: 0x0a3448, density: 0.012, skyTop: 0x2a86a8, skyBottom: 0x021019, hemiSky: 0x9fd4ec, hemiGround: 0x0a2a30, hemi: 1.0, sunColor: 0xdff4ff, sun: 1.25, rays: 1, particleColor: 0xbfe6ff },
    build() {
      const hf = reefLike(3, 320, [[62, 18, -20], [-72, 22, -62], [12, 24, -112]]);
      WB.wreck(-95, hf(-95, 40) - 1, 40, 0.6, 0.9);
      WB.fortressExterior(0, -4, -255, 0);
      R3.world.start = { pos: V3(0, 14, 118), yaw: 0 }; R3.world.bossCenter = V3(0, 26, -30);
    },
    phases: [
      { type: 'destroy', tag: 'buoy', objective: 0, defenders: { types: ['diver', 'diver', 'drone', 'drone', 'diver'], cap: 5, every: 7, delay: 4 }, dialogue: 'start' },
      { type: 'wave', objective: 1, groups: [['diver', 'diver', 'diver', 'drone', 'drone', 'heavy'], ['jet', 'jet', 'diver', 'diver']], dialogue: 'mid' },
      { type: 'boss', objective: 2, dialogue: 'boss' },
    ]
  },
  // ------------------------------------------------------------ 2 · Fog Bank Listening Post
  {
    id: 'sonar', boss: 'courier',
    pal: { fog: 0x0f333c, density: 0.015, skyTop: 0x1f5f6a, skyBottom: 0x030e10, hemiSky: 0x9fc8d0, hemiGround: 0x0a2422, hemi: 1.0, sunColor: 0xcfe8e8, sun: 1.0, rays: 0.5, particleColor: 0xaad6d0 },
    build() {
      R3.world.bounds = { minX: -130, maxX: 130, minY: 0, maxY: 70, minZ: -130, maxZ: 130 };
      const hf = (x, z) => { const d = Math.hypot(x, z); const mount = 26 * Math.exp(-d * d / 2600); return 5 * WB.noise2(x * 0.02, z * 0.02, 8) + 2 * WB.noise2(x * 0.07, z * 0.07, 3) - 3 + mount; };
      WB.terrain(290, 80, hf, (x, z, h, col) => { const k = clamp((h + 4) / 26, 0, 1); col.setRGB(0.3 + k * 0.22, 0.36 + k * 0.2, 0.34 + k * 0.1); });
      const r = mulberry(21);
      for (let i = 0; i < 50; i++) { const x = (r() - 0.5) * 240, z = (r() - 0.5) * 240; if (Math.hypot(x, z) < 34) continue; const s = 1.5 + r() * 4; WB.rock(x, hf(x, z) + s * 0.3, z, s, i + 300); }
      for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 220, z = (r() - 0.5) * 220; WB.coral(x, hf(x, z) - 0.2, z, 0.7 + r()); }
      for (let i = 0; i < 24; i++) { const x = (r() - 0.5) * 220, z = (r() - 0.5) * 220; if (Math.hypot(x, z) < 34) continue; WB.kelp(x, hf(x, z) - 0.3, z, 4 + r() * 6, 3); }
      const top = hf(0, 0); const base = top - 1;
      WB.box(0, base + 5, 0, 44, 10, 34, MAT.concrete); WB.box(0, base + 13, -6, 30, 6, 20, MAT.concreteW); WB.box(-14, base + 12, 12, 10, 4, 8, MAT.steel);
      for (let x = -18; x <= 18; x += 12) WB.neon(x, base + 10.2, 17.1, 8, 0.2, 0.2, MAT.neonRed);
      WB.decal(MAT.bkDecal, 0, base + 6, 17.2, 6, 0); WB.decal(MAT.emblemDecal, 22.2, base + 7, 0, 6, Math.PI / 2); WB.banner(-22.2, base + 8, 0, -Math.PI / 2, 4, 10);
      WB.sign('HORCHPOSTEN 4', 0, base + 12.5, 4.2, 0, 16, '#ffd27a');
      for (const l of [[-16, 8], [16, 8], [-16, -8], [16, -8]]) WB.lamp(l[0], base + 10.6, l[1], 0xffd9a0, false, 0.6);
      const ant = [[-12, base + 10, 8], [12, base + 10, 8], [0, base + 16, -6]];
      for (const a of ant) new Target('antenna', V3(a[0], a[1], a[2]), rnd(TAU), { tag: 'antenna', solid: false });
      spawnEnemy('turret', V3(-20, base + 10.4, -14), { wave: -2 }); spawnEnemy('turret', V3(20, base + 10.4, -14), { wave: -2 }); spawnEnemy('turret', V3(0, base + 10.4, 15), { wave: -2 });
      for (let i = 0; i < 14; i++) { const a = rnd(TAU), d = rnd(45, 95); const x = Math.cos(a) * d, z = Math.sin(a) * d; const y = hf(x, z) + 5 + rnd(0, 10); spawnEnemy('mine', V3(x, y, z), { chain: y - hf(x, z) - 1, wave: -2 }); }
      R3.world.start = { pos: V3(0, top + 24, 105), yaw: 0 }; R3.world.bossCenter = V3(0, top + 24, 0);
    },
    phases: [
      { type: 'destroy', tag: 'antenna', objective: 0, defenders: { types: ['diver', 'drone', 'diver', 'jet', 'drone'], cap: 5, every: 7, delay: 3 }, dialogue: 'start' },
      { type: 'hold', objective: 1, duration: 45, defenders: { types: ['diver', 'diver', 'heavy', 'drone', 'jet'], cap: 6, every: 5, delay: 1 }, dialogue: 'mid' },
      { type: 'boss', objective: 2, dialogue: 'boss', music: 2 },
    ]
  },
  // ------------------------------------------------------------ 3 · Wreck Field
  {
    id: 'wrecks', boss: null,
    pal: { fog: 0x061f27, density: 0.017, skyTop: 0x175260, skyBottom: 0x020c0c, hemiSky: 0x8fc8d8, hemiGround: 0x0a2420, hemi: 0.8, sunColor: 0xcfe8e8, sun: 1.0, rays: 0.6, particleColor: 0xaad6c8 },
    build() {
      R3.world.bounds = { minX: -140, maxX: 140, minY: 0, maxY: 50, minZ: -150, maxZ: 140 };
      const hf = (x, z) => 5 * WB.noise2(x * 0.02, z * 0.02, 7) + 2 * WB.noise2(x * 0.08, z * 0.08, 2) - 3 - (z < -110 ? (z + 110) * 0.4 : 0);
      WB.terrain(320, 80, hf, (x, z, h, col) => { const k = clamp((h + 5) / 10, 0, 1); col.setRGB(0.3 + k * 0.2, 0.36 + k * 0.2, 0.33 + k * 0.1); });
      const r = mulberry(7);
      const wrecks = [[-60, 20, 0.4, 1.1], [50, -10, -0.9, 1.0], [-20, -70, 2.2, 1.3], [80, -80, 0.2, 0.8], [-100, -40, 1.4, 0.9], [30, 70, 2.8, 1.0]];
      for (const w of wrecks) WB.wreck(w[0], hf(w[0], w[1]) - 1, w[1], w[2], w[3]);
      for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 260, z = (r() - 0.5) * 260; const s = 1.2 + r() * 3.5; WB.rock(x, hf(x, z) + s * 0.3, z, s, i + 100); }
      for (let i = 0; i < 30; i++) { const x = (r() - 0.5) * 260, z = (r() - 0.5) * 260; WB.kelp(x, hf(x, z) - 0.3, z, 4 + r() * 5, 3); }
      for (let i = 0; i < 24; i++) { const x = (r() - 0.5) * 240, z = (r() - 0.5) * 240; WB.coral(x, hf(x, z) - 0.2, z, 0.7 + r()); }
      const depots = [[-66, 30, 0.4], [44, -20, -0.9], [-24, -58, 2.2], [74, -68, 0.2]];
      for (const d of depots) { const y = hf(d[0], d[2]) + 1.3; new Target('depot', V3(d[0], y, d[1]), d[2], { tag: 'depot' }); }
      for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 250, z = -20 + (r() - 0.5) * 220; const y = hf(x, z) + 6 + r() * 14; spawnEnemy('mine', V3(x, y, z), { chain: y - hf(x, z) - 1, wave: -2 }); }
      const ex = V3(0, 14, -138); R3.world.exit = ex;
      R3.add(mesh(GEO.cyl(2.4, 3, 1.2, 12), MAT.steel, ex.x, hf(ex.x, ex.z) + 0.6, ex.z));
      const pillarL = mesh(GEO.box(2, 26, 2), MAT.darkSteel, ex.x - 10, hf(ex.x, ex.z) + 13, ex.z), pillarR = pillarL.clone(); pillarR.position.x = ex.x + 10; R3.add(pillarL); R3.add(pillarR);
      R3.add(mesh(GEO.box(22, 1.5, 1.5), MAT.neonCyan, ex.x, hf(ex.x, ex.z) + 26, ex.z));
      const l = new THREE.PointLight(0x39d4ff, 1.5, 50); l.position.copy(ex); R3.add(l);
      R3.world.start = { pos: V3(0, 14, 115), yaw: 0 };
    },
    phases: [
      { type: 'destroy', tag: 'depot', objective: 0, defenders: { types: ['diver', 'heavy', 'jet', 'diver', 'drone'], cap: 5, every: 7, delay: 5 }, dialogue: 'start' },
      { type: 'wave', objective: 1, groups: [['heavy', 'heavy', 'heavy', 'jet', 'jet'], ['drone', 'drone', 'drone', 'drone', 'drone', 'diver', 'diver']], hpMul: 1.2 },
      { type: 'reach', objective: 2, target: 'exit', radius: 9, timer: 90, music: 2, defenders: { types: ['diver', 'jet', 'drone'], cap: 4, every: 8, delay: 6 }, dialogue: 'mid', mineStorm: true },
    ]
  },
  // ------------------------------------------------------------ 4 · Fortress Docks
  {
    id: 'docks', boss: 'krake',
    pal: { fog: 0x132029, density: 0.009, skyTop: 0x16242e, skyBottom: 0x05080c, hemiSky: 0xa8bccc, hemiGround: 0x1c2428, hemi: 1.25, sunColor: 0xc8d8e4, sun: 0.9, rays: 0, particleColor: 0x9fb8c8 },
    build() {
      WB.interiorShell(0, 0, 200, 44, 150);
      for (let x = -75; x <= 75; x += 50) for (let z = -45; z <= 45; z += 45) WB.pillar(x, 0, z, 44, 2.2, true);
      for (let x = -80; x <= 80; x += 40) for (let z = -60; z <= 60; z += 40) WB.lamp(x, 43, z, 0xffd9a0, true, ((x / 40 + z / 40) % 2 === 0) ? 0.7 : 0);
      for (let x = -90; x <= 90; x += 60) WB.banner(x, 24, -73.5, 0, 6, 16);
      WB.banner(-99, 22, 0, Math.PI / 2, 6, 16); WB.banner(99, 22, 0, -Math.PI / 2, 6, 16);
      WB.sign('FESTUNG ABGRUND · DOCK II', 0, 36, -73.6, 0, 40); WB.sign('KEIN ZUTRITT', -60, 12, 74.6, Math.PI, 18, '#ffd27a'); WB.sign('SEKTOR 7', 60, 12, 74.6, Math.PI, 14, '#ffd27a');
      for (let i = -4; i <= 4; i++) { WB.decal(MAT.bkDecal, -99.4, 30, i * 30 + 15, 6, Math.PI / 2); WB.decal(MAT.bkDecal, 99.4, 30, i * 30 + 15, 6, -Math.PI / 2); }
      for (const sx of [-1, 1]) { const sub = buildUboat(true); sub.position.set(sx * 62, 7, 30); sub.rotation.y = sx > 0 ? Math.PI * 0.08 : -Math.PI * 0.08; R3.add(sub); for (let i = -2; i <= 2; i++) WB.obstacleSphere(V3(sx * 62 + Math.sin(sub.rotation.y) * i * 9, 7, 30 + Math.cos(sub.rotation.y) * i * 9), 4.5); WB.box(sx * 62, 34, 0, 3, 3, 90, MAT.steel, false); for (const z of [-30, 30]) WB.box(sx * 62, 20, z, 2.5, 28, 2.5, MAT.darkSteel); }
      for (let i = 0; i < 10; i++) { const x = rnd(-90, 90), z = rnd(-60, 60); if (Math.abs(x) < 15 && z > 40) continue; WB.box(x, 1.2, z, 2.4, 2.4, 2.4, MAT.std('crateG', { color: 0x3a4a3a, roughness: 0.9 })); }
      for (let x = -90; x <= 90; x += 20) WB.neon(x, 0.08, -72, 10, 0.1, 1.2, MAT.hazard);
      const ceilT = [[-40, -40], [40, -40], [0, 0], [-60, 30], [60, 30], [0, -60]];
      for (const c of ceilT) spawnEnemy('turret', V3(c[0], 43.4, c[1]), { normal: V3(0, -1, 0), wave: -2 });
      spawnEnemy('turret', V3(-25, 0.4, -65), { wave: -2 }); spawnEnemy('turret', V3(25, 0.4, -65), { wave: -2 });
      const gens = [[-75, -45], [75, -45], [-25, 45], [25, 45]];
      for (const g of gens) new Target('generator', V3(g[0] + 5, 0, g[1] + 5), 0, { tag: 'gen' });
      R3.world.gate = WB.gate(0, 0, -74, 0, 30, 26);
      R3.world.start = { pos: V3(0, 10, 62), yaw: 0 }; R3.world.bossCenter = V3(0, 26, -30);
      R3.world.spawns = { far: [V3(-80, 20, -60), V3(80, 20, -60), V3(0, 30, -65), V3(-85, 8, 50), V3(85, 8, 50)] };
    },
    phases: [
      { type: 'destroy', tag: 'gen', objective: 0, defenders: { types: ['diver', 'heavy', 'diver', 'drone', 'jet'], cap: 6, every: 6.5, delay: 3, from: 'far' }, dialogue: 'start' },
      { type: 'wave', objective: 'objRepel', groups: [ELITE, ['drone', 'drone', 'drone', 'drone', 'jet', 'jet']], hpMul: 1.1 },
      { type: 'hold', objective: 1, duration: 40, defenders: { types: ['diver', 'diver', 'heavy', 'drone', 'jet', 'drone'], cap: 7, every: 4.5, delay: 1, from: 'far' }, dialogue: 'mid', onDone() { if (R3.world.gate) R3.world.gate.openGate(); } },
      { type: 'boss', objective: 2, dialogue: 'boss', music: 2 },
    ]
  },
  // ------------------------------------------------------------ 5 · Torpedo Magazine
  {
    id: 'magazine', boss: null,
    pal: { fog: 0x1a1c16, density: 0.01, skyTop: 0x262a20, skyBottom: 0x070806, hemiSky: 0xc0c8a8, hemiGround: 0x22241a, hemi: 1.25, sunColor: 0xd8d0b0, sun: 0.85, rays: 0, particleColor: 0xc8c8a8 },
    build() {
      WB.interiorShell(0, 0, 150, 28, 150, { floorMat: MAT.floor });
      const shelfMat = MAT.std('shelf', { color: 0x3a4044, metalness: 0.6, roughness: 0.6 });
      for (let x = -56; x <= 56; x += 28) for (let z = -52; z <= 52; z += 26) { if (Math.abs(z) < 10) continue; WB.box(x, 4, z, 6, 8, 18, shelfMat); for (let k = -1; k <= 1; k++) { const tp = mesh(GEO.cyl(0.4, 0.4, 5, 10), MAT.std('torpShell', { color: 0x6b7378, metalness: 0.7, roughness: 0.35 }), x + 3.6, 2 + k * 2.5, z); tp.rotation.z = Math.PI / 2; R3.add(tp); } }
      for (let x = -70; x <= 70; x += 35) for (let z = -65; z <= 65; z += 32) WB.lamp(x, 27, z, 0xffe0b0, true, (x === 0 || Math.abs(x) === 70) && Math.abs(z) < 40 ? 0.7 : 0);
      for (let i = -2; i <= 2; i++) WB.banner(i * 30, 16, -74.5, 0, 5, 12);
      WB.sign('TORPEDOMAGAZIN · ZONE B', 0, 24, -74.6, 0, 36, '#ffd27a'); WB.sign('RAUCHEN VERBOTEN', 0, 24, 74.6, Math.PI, 24, '#ff8a7a');
      for (let x = -70; x <= 70; x += 35) WB.neon(x, 0.08, 0, 30, 0.1, 1.5, MAT.hazard);
      const racks = [[-56, -39], [0, -39], [56, -39], [-28, 39], [28, 39], [56, 13], [-56, 13], [0, 65]];
      for (const rk of racks) new Target('rack', V3(rk[0], 0, rk[1]), 0, { tag: 'rack' });
      for (const c of [[-40, -20], [40, -20], [0, 30], [-40, 50]]) spawnEnemy('turret', V3(c[0], 27.4, c[1]), { normal: V3(0, -1, 0), wave: -2 });
      R3.world.gate = WB.gate(-74, 0, 0, Math.PI / 2, 18, 16);
      const tunnelMat = MAT.std('tunnel', { color: 0x6a7278, roughness: 0.95, map: TEX.concrete(), side: THREE.BackSide });
      R3.add(mesh(new THREE.BoxGeometry(50, 16, 18), tunnelMat, -100, 8, 0));
      for (let x = -80; x > -124; x -= 10) R3.add(mesh(GEO.box(0.3, 0.3, 16), MAT.neonCyan, x, 15, 0));
      R3.world.exit = V3(-120, 8, 0);
      R3.world.start = { pos: V3(0, 8, 60), yaw: 0 };
      R3.world.spawns = { far: [V3(-60, 20, -60), V3(60, 20, -60), V3(-60, 20, 60), V3(60, 20, 60)] };
    },
    phases: [
      { type: 'destroy', tag: 'rack', objective: 0, count: 6, defenders: { types: ['diver', 'diver', 'heavy', 'drone', 'jet'], cap: 5, every: 7, delay: 3, from: 'far' }, dialogue: 'start' },
      { type: 'hold', objective: 1, duration: 40, defenders: { types: ['diver', 'heavy', 'heavy', 'jet', 'drone', 'drone'], cap: 7, every: 4.5, delay: 1, from: 'far' }, dialogue: 'mid', onDone() { if (R3.world.gate) R3.world.gate.openGate(); R3.world.bounds.minX = -124; } },
      { type: 'reach', objective: 2, target: 'exit', radius: 7, timer: 75, music: 2, rackStorm: true, defenders: { types: ['drone', 'jet'], cap: 4, every: 6, delay: 3, from: 'far' } },
    ]
  },
  // ------------------------------------------------------------ 6 · Cooling Shaft
  {
    id: 'shaft', boss: null,
    pal: { fog: 0x111c22, density: 0.011, skyTop: 0x101a20, skyBottom: 0x04070a, hemiSky: 0xa0bcc8, hemiGround: 0x1a2226, hemi: 1.2, sunColor: 0xa0c0d0, sun: 0.75, rays: 0, particleColor: 0x9fc8d8 },
    build() {
      const R = 34, H = 200;
      R3.world.bounds = { minX: -R, maxX: R, minY: 1, maxY: H - 1, minZ: -R, maxZ: R }; R3.world.cyl = { x: 0, z: 0, r: R - 1 }; R3.world.heightAt = () => 0; R3.world.ceilAt = () => H; R3.world.interior = true;
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x7e8a92, roughness: 0.9, map: TEX.make('shaftWall', 256, 256, (c, w, h) => drawWallPanel(c, 0, 0, w, h, 5, { col: '#4a5259' }), { repeat: [12, 10] }), normalMap: TEX.normalMap('nConcrete', 7, 1.4, [12, 10]), normalScale: new THREE.Vector2(0.6, 0.6), side: THREE.BackSide }); wallMat.color.convertSRGBToLinear();
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 48, 1, true), wallMat); wall.position.y = H / 2; wall.receiveShadow = true; R3.add(wall);
      const floor = mesh(new THREE.CylinderGeometry(R, R, 1, 48), MAT.floor, 0, -0.5, 0); R3.add(floor); const top = mesh(new THREE.CylinderGeometry(R, R, 1, 48), MAT.darkSteel, 0, H + 0.5, 0); R3.add(top);
      for (let y = 15; y < H; y += 25) { const ring = mesh(GEO.torus(R - 1.2, 1.0, 8, 48), MAT.darkSteel, 0, y, 0); ring.rotation.x = Math.PI / 2; R3.add(ring); const neon = mesh(GEO.torus(R - 0.5, 0.12, 6, 48), y % 50 === 15 ? MAT.neonRed : MAT.neonAmber, 0, y + 1.6, 0); neon.rotation.x = Math.PI / 2; R3.add(neon); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + y * 0.01; WB.lamp(Math.cos(a) * (R - 3), y + 6, Math.sin(a) * (R - 3), 0xffd9a0, true, i === 0 ? 0.8 : 0); } }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; R3.add(mesh(GEO.cyl(0.5, 0.5, H, 8), MAT.rust, Math.cos(a) * (R - 1.5), H / 2, Math.sin(a) * (R - 1.5))); }
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; WB.sign(['KÜHLSCHACHT 1', 'DRUCKVENTIL', 'ACHTUNG TURBINE', 'SEKTOR 9'][i], Math.cos(a) * (R - 1.2), 60 + i * 35, Math.sin(a) * (R - 1.2), -a - Math.PI / 2, 14, i === 2 ? '#ffd27a' : '#e8e2d2'); WB.banner(Math.cos(a + 0.8) * (R - 1.3), 90 + i * 20, Math.sin(a + 0.8) * (R - 1.3), -(a + 0.8) - Math.PI / 2, 5, 13); }
      for (const y of [150, 100, 50]) G.hazards.push(new Hazard(V3(0, y, 0), V3(0, 1, 0), 20, 1.4, 1.6 + Math.random() * 0.6));
      const valves = [[170, 0.3], [122, 2.4], [72, 4.3]];
      for (const v of valves) { const a = v[1]; const x = Math.cos(a) * (R - 3), z = Math.sin(a) * (R - 3); const niche = mesh(GEO.box(5, 7, 5), MAT.darkSteel, Math.cos(a) * (R - 1), v[0], Math.sin(a) * (R - 1)); niche.rotation.y = -a; R3.add(niche); R3.add(mesh(GEO.sphere(0.4, 8, 6), MAT.neonRed, Math.cos(a) * (R - 3.6), v[0] + 4, Math.sin(a) * (R - 3.6))); new Target('valve', V3(x, v[0], z), -a + Math.PI / 2, { solid: false, tag: 'valve' }); }
      for (let i = 0; i < 7; i++) { const a = i * 1.7, y = 35 + i * 22; const n = V3(-Math.cos(a), 0, -Math.sin(a)); spawnEnemy('turret', V3(Math.cos(a) * (R - 1.2), y, Math.sin(a) * (R - 1.2)), { normal: n, wave: -2 }); }
      R3.add(mesh(GEO.cyl(5, 5, 0.8, 24), MAT.steel, 0, 0.4, 0)); const hz = mesh(GEO.torus(5.4, 0.3, 8, 32), MAT.neonCyan, 0, 0.9, 0); hz.rotation.x = Math.PI / 2; R3.add(hz);
      const l = new THREE.PointLight(0x39d4ff, 1.5, 40); l.position.set(0, 4, 0); R3.add(l);
      R3.world.exit = V3(0, 5, 0);
      R3.world.start = { pos: V3(0, 190, 0), yaw: 0 };
    },
    phases: [
      { type: 'destroy', tag: 'valve', objective: 0, defenders: { types: ['jet', 'diver', 'drone', 'jet', 'diver'], cap: 5, every: 7, delay: 4 }, dialogue: 'start' },
      { type: 'wave', objective: 1, groups: [['jet', 'jet', 'jet', 'jet'], ['jet', 'jet', 'heavy', 'jetleader']], dialogue: 'mid' },
      { type: 'reach', objective: 2, target: 'exit', radius: 7, defenders: { types: ['drone', 'drone', 'diver'], cap: 5, every: 6, delay: 2 } },
    ]
  },
  // ------------------------------------------------------------ 7 · Command Center
  {
    id: 'command', boss: null,
    pal: { fog: 0x151a22, density: 0.009, skyTop: 0x1a2230, skyBottom: 0x05070a, hemiSky: 0xb0c0d4, hemiGround: 0x1e2228, hemi: 1.25, sunColor: 0xc8d8e8, sun: 0.85, rays: 0, particleColor: 0xb0c0d0 },
    build() {
      WB.interiorShell(0, 0, 140, 36, 120);
      WB.box(0, 1.5, 0, 22, 3, 14, MAT.darkSteel);
      const map = mesh(GEO.plane(1, 1), new THREE.MeshBasicMaterial({ map: TEX.make('sonarMap', 512, 256, (c, w, h) => { c.fillStyle = '#06202a'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(57,212,255,0.35)'; for (let i = 0; i < w; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } for (let j = 0; j < h; j += 32) { c.beginPath(); c.moveTo(0, j); c.lineTo(w, j); c.stroke(); } c.strokeStyle = '#39d4ff'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 40; i++) c.lineTo(40 + i * 11, 128 + Math.sin(i * 0.6) * 50 + Math.sin(i * 1.7) * 20); c.stroke(); for (let i = 0; i < 6; i++) circ(c, 80 + i * 70, 70 + (i % 3) * 50, 6, '#ff3b2f'); text(c, 'FESTUNG ABGRUND', w / 2, 40, { font: FD(28), color: '#e8e2d2', align: 'center' }); }) }), 0, 3.02, 0); map.rotation.x = -Math.PI / 2; map.scale.set(21, 13, 1); R3.add(map);
      const ml = new THREE.PointLight(0x39d4ff, 1.2, 30); ml.position.set(0, 8, 0); R3.add(ml);
      for (const sx of [-1, 1]) { const wall = mesh(GEO.plane(1, 1), new THREE.MeshBasicMaterial({ map: TEX.make('screen' + sx, 512, 256, (c, w, h) => { c.fillStyle = '#0a1a22'; c.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) { c.fillStyle = i % 5 === 0 ? 'rgba(255,60,50,0.8)' : 'rgba(57,212,255,0.5)'; c.fillRect(20 + (i % 6) * 80, 20 + Math.floor(i / 6) * 56, 60, 40); } text(c, sx < 0 ? 'SEKTORLAGE' : 'REAKTORSTATUS', w / 2, h - 16, { font: FD(26), color: '#e8e2d2', align: 'center' }); }) }), sx * 69.4, 20, 0); wall.rotation.y = -sx * Math.PI / 2; wall.scale.set(50, 24, 1); R3.add(wall); }
      for (let x = -60; x <= 60; x += 40) for (let z = -50; z <= 50; z += 50) WB.lamp(x, 35, z, 0xffd9a0, true, z === 0 ? 0.7 : 0);
      for (let i = -3; i <= 3; i++) WB.banner(i * 20, 20, -59.5, 0, 5, 14);
      WB.sign('KOMMANDOZENTRALE', 0, 31, -59.6, 0, 40, '#ffd27a'); WB.decal(MAT.emblemDecal, 0, 14, -59.4, 10, 0);
      WB.box(0, 9, -48, 60, 1.5, 16, MAT.steel); for (let x = -28; x <= 28; x += 14) WB.box(x, 4.5, -41, 1, 9, 1, MAT.darkSteel);
      for (const p of [[-50, -35], [50, -35], [-50, 35], [50, 35]]) WB.pillar(p[0], 0, p[1], 36, 2.4, true);
      const servers = [[-40, -20], [-40, 20], [40, -20], [40, 20]];
      for (const sv of servers) { new Target('server', V3(sv[0], 0, sv[1]), 0, { tag: 'server' }); for (let k = 1; k <= 2; k++) WB.box(sv[0], 2.1, sv[1] + k * 2.6 * Math.sign(sv[1]), 1.6, 4.2, 1.6, MAT.darkSteel); }
      for (const c of [[-30, -45], [30, -45], [0, 45]]) spawnEnemy('turret', V3(c[0], 35.4, c[1]), { normal: V3(0, -1, 0), wave: -2 });
      WB.box(0, 2, 54, 10, 4, 6, MAT.steel, false); const hz = mesh(GEO.torus(4.5, 0.25, 8, 32), MAT.neonCyan, 0, 4.2, 54); hz.rotation.x = Math.PI / 2; R3.add(hz);
      const el = new THREE.PointLight(0x39d4ff, 1.2, 30); el.position.set(0, 8, 54); R3.add(el);
      R3.world.exit = V3(0, 7, 54);
      R3.world.start = { pos: V3(0, 8, 45), yaw: 0 }; R3.world.spawns = { far: [V3(-55, 18, -45), V3(55, 18, -45), V3(-55, 18, 45), V3(55, 18, 45)] };
    },
    phases: [
      { type: 'destroy', tag: 'server', objective: 0, defenders: { types: ['heavy', 'diver', 'jet', 'diver', 'drone'], cap: 5, every: 7, delay: 3, from: 'far' }, dialogue: 'start' },
      { type: 'wave', objective: 1, groups: [ELITE, ['heavy', 'jet', 'jetleader']], hpMul: 1.2, dialogue: 'mid' },
      { type: 'hold', objective: 2, duration: 45, defenders: { types: ['diver', 'diver', 'heavy', 'drone', 'jet', 'drone'], cap: 7, every: 4.5, delay: 1, from: 'far' } },
      { type: 'reach', objective: 3, target: 'exit', radius: 6, defenders: { types: ['drone', 'jet'], cap: 3, every: 8, delay: 4, from: 'far' } },
    ]
  },
  // ------------------------------------------------------------ 8 · Reactor Core
  {
    id: 'core', boss: 'admiral',
    pal: { fog: 0x1c1218, density: 0.009, skyTop: 0x221018, skyBottom: 0x060408, hemiSky: 0xb09098, hemiGround: 0x241a1c, hemi: 1.2, sunColor: 0xd0a0a0, sun: 0.8, rays: 0, particleColor: 0xd8a0a0 },
    build() {
      WB.interiorShell(0, 0, 170, 60, 170, { wallMat: MAT.std('coreWall', { color: 0x6a6670, roughness: 0.95, map: TEX.concrete() }) });
      const core = mesh(GEO.cyl(9, 9, 56, 24), MAT.std('coreGlass', { color: 0x9fffc8, emissive: 0x5aff9f, emissiveIntensity: 0.9, transparent: true, opacity: 0.55, roughness: 0.2 }), 0, 28, 0); R3.add(core); WB.obstacleCyl(0, 0, 9.5, 0, 60);
      R3.world.core = core;
      for (let y = 6; y < 56; y += 10) { const ring = mesh(GEO.torus(10, 0.6, 8, 32), MAT.darkSteel, 0, y, 0); ring.rotation.x = Math.PI / 2; R3.add(ring); }
      const cl = new THREE.PointLight(0x5aff9f, 2.5, 90); cl.position.set(0, 30, 0); R3.add(cl); R3.world.coreLight = cl;
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; new Target('clamp', V3(Math.cos(a) * 13.5, 28, Math.sin(a) * 13.5), -a + Math.PI / 2, { tag: 'clamp' }); }
      for (const y of [12, 36]) { const cw = mesh(GEO.torus(26, 1.2, 6, 40), MAT.steel, 0, y, 0); cw.rotation.x = Math.PI / 2; R3.add(cw); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; WB.pillar(Math.cos(a) * 50, 0, Math.sin(a) * 50, 60, 2.4, true); }
      for (let x = -70; x <= 70; x += 35) for (let z = -70; z <= 70; z += 35) if (Math.hypot(x, z) > 20) WB.lamp(x, 59, z, 0xff9080, true, (Math.abs(x) === 70 && Math.abs(z) === 70) || (x === 0 && Math.abs(z) === 70) || (z === 0 && Math.abs(x) === 70) ? 0.5 : 0);
      WB.sign('REAKTOR · HAUPTKAMMER', 0, 50, -84.6, 0, 44, '#ff8a7a'); WB.sign('STRAHLUNG', -60, 20, 84.6, Math.PI, 18, '#ffd27a'); WB.sign('FLUCHTTUNNEL', 0, 32, -84.6, 0, 22, '#39d4ff');
      for (let i = -2; i <= 2; i++) { WB.banner(i * 34 + 17, 30, 84.5, Math.PI, 7, 20); WB.decal(MAT.bkDecal, -84.4, 38, i * 34, 7, Math.PI / 2); WB.decal(MAT.emblemDecal, 84.4, 38, i * 34, 7, -Math.PI / 2); }
      for (let i = 0; i < 12; i++) { const a = rnd(TAU), rr2 = rnd(28, 70); WB.box(Math.cos(a) * rr2, 1.5, Math.sin(a) * rr2, 3, 3, 3, MAT.std('crateG', { color: 0x3a4a3a, roughness: 0.9 })); }
      spawnEnemy('turret', V3(-40, 59.4, -40), { normal: V3(0, -1, 0), wave: -2 }); spawnEnemy('turret', V3(40, 59.4, -40), { normal: V3(0, -1, 0), wave: -2 }); spawnEnemy('turret', V3(0, 59.4, 55), { normal: V3(0, -1, 0), wave: -2 });
      R3.world.gate = WB.gate(0, 0, -84, 0, 24, 22);
      const tunnelMat = MAT.std('tunnel', { color: 0x6a7278, roughness: 0.95, map: TEX.concrete(), side: THREE.BackSide });
      R3.add(mesh(new THREE.BoxGeometry(24, 22, 60), tunnelMat, 0, 11, -114));
      for (let z = -90; z > -140; z -= 10) R3.add(mesh(GEO.box(22, 0.3, 0.3), MAT.neonCyan, 0, 21, z));
      R3.world.exit = V3(0, 10, -136);
      R3.world.start = { pos: V3(0, 10, 72), yaw: 0 }; R3.world.bossCenter = V3(0, 4.4, 36);
      R3.world.spawns = { far: [V3(-70, 20, -60), V3(70, 20, -60), V3(-70, 20, 60), V3(70, 20, 60)] };
    },
    phases: [
      { type: 'destroy', tag: 'clamp', objective: 0, defenders: { types: ['heavy', 'diver', 'drone', 'diver', 'jet', 'drone'], cap: 6, every: 6, delay: 3, from: 'far' }, dialogue: 'start' },
      { type: 'wave', objective: 'objRepel', groups: [ELITE, ['jet', 'jet', 'jetleader', 'heavy']], hpMul: 1.25 },
      { type: 'boss', objective: 1, dialogue: 'boss', music: 2, onStart() { say(MTEXT.core.dialogue.mid); } },
      { type: 'reach', objective: 2, target: 'exit', radius: 8, timer: 90, music: 2, dialogue: 'end', meltdown: true, onStart() { if (R3.world.gate) R3.world.gate.openGate(); R3.world.bounds.minZ = -142; } },
    ]
  },
];
// ------------------------------------------------------------ Horde arena (endless)
const HORDE = {
  id: 'horde', boss: null, horde: true,
  pal: { fog: 0x083040, density: 0.013, skyTop: 0x237a9a, skyBottom: 0x021019, hemiSky: 0x9fd4ec, hemiGround: 0x0a2a30, hemi: 1.0, sunColor: 0xdff4ff, sun: 1.2, rays: 0.8, particleColor: 0xbfe6ff },
  build() { reefLike(12, 220, []); WB.wreck(60, R3.world.heightAt(60, -30) - 1, -30, 1.2, 0.8); R3.world.start = { pos: V3(0, 14, 0), yaw: 0 }; },
  phases: [{ type: 'horde', objective: 'objSurviveWaves' }]
};

