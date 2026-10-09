// ---- 07_gameplay.js ----
// ============================================================
//  Gameplay: fighters, weapons, projectiles, Legion units, bosses, pickups, targets, hazards, dialogue
// ============================================================
const CHARS = {
  krake: {
    name: 'Oktavian', title: { de: 'Der Kommandant', en: 'The Commander', fr: 'Le Commandant', es: 'El Comandante', it: 'Il Comandante', pt: 'O Comandante', pl: 'Dowódca', ru: 'Командир' },
    hp: 120, speed: 14, weapon: 'plasma', special: 'ink', specialCd: 12, r: 1.3,
    color: { base: '#c75a2e', dark: '#8d3a1b', light: '#f0a16e' },
    desc: { de: 'Acht Arme, zwei Plasmakanonen. Robust, ausgeglichen, geduldig.', en: 'Eight arms, two plasma cannons. Sturdy, balanced, patient.', fr: 'Huit bras, deux canons à plasma. Robuste, équilibré, patient.', es: 'Ocho brazos, dos cañones de plasma. Robusto, equilibrado, paciente.', it: 'Otto braccia, due cannoni al plasma. Robusto, equilibrato, paziente.', pt: 'Oito braços, dois canhões de plasma. Robusto, equilibrado, paciente.', pl: 'Osiem ramion, dwa działa plazmowe. Wytrzymały, zrównoważony, cierpliwy.', ru: 'Восемь рук, две плазменные пушки. Крепкий, сбалансированный, терпеливый.' },
    weaponName: { de: 'Doppel-Plasma', en: 'Twin plasma', fr: 'Double plasma', es: 'Doble plasma', it: 'Doppio plasma', pt: 'Plasma duplo', pl: 'Podwójna plazma', ru: 'Двойная плазма' },
    specialName: { de: 'Tintenwolke', en: 'Ink cloud', fr: 'Nuage d’encre', es: 'Nube de tinta', it: 'Nube d’inchiostro', pt: 'Nuvem de tinta', pl: 'Chmura atramentu', ru: 'Чернильное облако' },
    specialDesc: { de: 'Blendet Gegner 4 s lang und halbiert erlittenen Schaden.', en: 'Blinds enemies for 4 s and halves damage taken.', fr: 'Aveugle les ennemis 4 s et réduit de moitié les dégâts subis.', es: 'Ciega a los enemigos 4 s y reduce a la mitad el daño recibido.', it: 'Acceca i nemici per 4 s e dimezza i danni subiti.', pt: 'Cega inimigos por 4 s e reduz o dano recebido pela metade.', pl: 'Oślepia wrogów na 4 s i zmniejsza otrzymywane obrażenia o połowę.', ru: 'Ослепляет врагов на 4 с и вдвое снижает получаемый урон.' },
    stats: { armor: 3, speed: 3, fire: 3 }
  },
  schwert: {
    name: 'Säbel', title: { de: 'Die Klinge', en: 'The Blade', fr: 'La Lame', es: 'La Hoja', it: 'La Lama', pt: 'A Lâmina', pl: 'Ostrze', ru: 'Клинок' },
    hp: 80, speed: 20, weapon: 'rail', special: 'dash', specialCd: 6, r: 1.3,
    color: { base: '#3d6a8a', dark: '#23455d', light: '#bcd3e0', sword: '#dfe6ea' },
    desc: { de: 'Schnellster Fisch der Tiefe. Wenig Panzer, viel Präzision.', en: 'Fastest fish in the deep. Little armor, lots of precision.', fr: 'Le poisson le plus rapide des profondeurs. Peu de blindage, beaucoup de précision.', es: 'El pez más rápido de las profundidades. Poco blindaje, mucha precisión.', it: 'Il pesce più veloce degli abissi. Poca corazza, molta precisione.', pt: 'O peixe mais rápido das profundezas. Pouca blindagem, muita precisão.', pl: 'Najszybsza ryba głębin. Mało pancerza, dużo precyzji.', ru: 'Самая быстрая рыба глубин. Мало брони, много точности.' },
    weaponName: { de: 'Railgun', en: 'Railgun', fr: 'Canon magnétique', es: 'Cañón de riel', it: 'Railgun', pt: 'Railgun', pl: 'Railgun', ru: 'Рельсотрон' },
    specialName: { de: 'Sturmstoß', en: 'Ram dash', fr: 'Charge', es: 'Embestida', it: 'Scatto d’assalto', pt: 'Investida', pl: 'Szarża', ru: 'Таранный рывок' },
    specialDesc: { de: 'Unverwundbarer Sprint, der alles auf dem Weg durchbohrt.', en: 'Invulnerable sprint that pierces everything in its path.', fr: 'Sprint invulnérable qui transperce tout sur son passage.', es: 'Sprint invulnerable que atraviesa todo a su paso.', it: 'Scatto invulnerabile che trafigge tutto sul suo cammino.', pt: 'Investida invulnerável que perfura tudo no caminho.', pl: 'Niewrażliwy sprint przebijający wszystko na drodze.', ru: 'Неуязвимый рывок, пробивающий всё на пути.' },
    stats: { armor: 2, speed: 5, fire: 3 }
  },
  hammer: {
    name: 'Hammer', title: { de: 'Der Rammbock', en: 'The Battering Ram', fr: 'Le Bélier', es: 'El Ariete', it: 'L’Ariete', pt: 'O Aríete', pl: 'Taran', ru: 'Таран' },
    hp: 170, speed: 11, weapon: 'minigun', special: 'torpedo', specialCd: 10, r: 1.7,
    color: { base: '#5c6b73', dark: '#3b464c', light: '#d9dde0' },
    desc: { de: 'Gepanzerter Hammerhai mit Minigun. Langsam, aber nicht aufzuhalten.', en: 'Armored hammerhead with a minigun. Slow, but unstoppable.', fr: 'Requin-marteau blindé avec minigun. Lent, mais inarrêtable.', es: 'Tiburón martillo blindado con minigun. Lento, pero imparable.', it: 'Squalo martello corazzato con minigun. Lento, ma inarrestabile.', pt: 'Tubarão-martelo blindado com minigun. Lento, mas imparável.', pl: 'Opancerzony rekin młot z minigunem. Powolny, ale nie do zatrzymania.', ru: 'Бронированная акула-молот с миниганом. Медленный, но неудержимый.' },
    weaponName: { de: 'Minigun', en: 'Minigun', fr: 'Minigun', es: 'Minigun', it: 'Minigun', pt: 'Minigun', pl: 'Minigun', ru: 'Миниган' },
    specialName: { de: 'Torpedosalve', en: 'Torpedo salvo', fr: 'Salve de torpilles', es: 'Salva de torpedos', it: 'Salva di torpedini', pt: 'Salva de torpedos', pl: 'Salwa torped', ru: 'Торпедный залп' },
    specialDesc: { de: 'Vier zielsuchende Torpedos mit Sprengwirkung.', en: 'Four homing torpedoes with blast damage.', fr: 'Quatre torpilles à tête chercheuse avec dégâts de zone.', es: 'Cuatro torpedos guiados con daño explosivo.', it: 'Quattro torpedini a ricerca con danno esplosivo.', pt: 'Quatro torpedos teleguiados com dano explosivo.', pl: 'Cztery samonaprowadzające torpedy z obrażeniami obszarowymi.', ru: 'Четыре самонаводящиеся торпеды с взрывным уроном.' },
    stats: { armor: 5, speed: 2, fire: 4 }
  }
};
const WEAPONS = {
  plasma: { rate: 7, dmg: 11, speed: 95, spread: 0.02, count: 1, kind: 'plasma', color: 'cyan', hex: 0x4fe3ff },
  rail: { rate: 1.9, dmg: 48, kind: 'rail', pierce: 3, color: 'cyan', hex: 0xb8f2ff, hitscan: true },
  minigun: { rate: 13, dmg: 6.5, speed: 110, spread: 0.045, count: 1, kind: 'mini', color: 'yellow', hex: 0xffd27a },
  spread: { rate: 5, dmg: 9, speed: 85, spread: 0.09, count: 3, kind: 'plasma', color: 'green', hex: 0x8dff6a, label: 'weaponSpread' },
  hyper: { rate: 3, dmg: 30, kind: 'rail', pierce: 6, color: 'pink', hex: 0xff6ad5, label: 'weaponHyper', hitscan: true },
  rocket: { rate: 2.2, dmg: 42, speed: 55, spread: 0.01, count: 1, kind: 'rocket', explode: 7, color: 'orange', hex: 0xff9f43, label: 'weaponRocket' },
};
const ENEMIES = {
  diver: { hp: 34, r: 1.0, speed: 8, score: 100, fire: { rate: 0.9, burst: 3, dmg: 8, speed: 60 }, keepDist: 24 },
  heavy: { hp: 115, r: 1.25, speed: 5, score: 300, fire: { rate: 0.55, burst: 1, dmg: 16, speed: 52 }, keepDist: 20, shield: true },
  jet: { hp: 40, r: 1.0, speed: 17, score: 180, fire: { rate: 1.2, burst: 2, dmg: 8, speed: 70 } },
  drone: { hp: 16, r: 0.8, speed: 18, score: 60, contact: 1.4, dmg: 18 },
  turret: { hp: 70, r: 1.3, speed: 0, score: 200, fire: { rate: 0.7, burst: 2, dmg: 10, speed: 58 } },
  mine: { hp: 8, r: 0.9, speed: 0, score: 40, contact: 1.6, dmg: 22 },
};

// ---------- helpers ----------
function livingPlayers() { return G.players.filter(p => p && !p.dead); }
function nearestPlayer(pos) { let best = null, bd = 1e12; for (const p of livingPlayers()) { const d = p.pos.distanceToSquared(pos); if (d < bd) { bd = d; best = p; } } return best; }
function nearestEnemyTo(pos) {
  let best = null, bd = 1e12;
  for (const e of G.enemies) { if (e.dead) continue; const d = pos.distanceToSquared(e.pos); if (d < bd) { bd = d; best = e; } }
  if (G.boss && !G.boss.dead && G.boss.state !== 'enter') { const d = pos.distanceToSquared(G.boss.pos); if (d < bd) best = G.boss; }
  return best;
}
function segPointDist2(a, b, p) { // squared distance from point p to segment ab
  _v1.subVectors(b, a); const l2 = _v1.lengthSq(); if (l2 < 1e-8) return p.distanceToSquared(a);
  const tt = clamp(_v2.subVectors(p, a).dot(_v1) / l2, 0, 1); _v2.copy(a).addScaledVector(_v1, tt); return p.distanceToSquared(_v2);
}
function addScore(n, pos) {
  const mult = 1 + Math.min(3, Math.floor(G.combo / 4)); const v = Math.round(n * mult); G.score += v;
  if (pos) hudFloat(pos, '+' + v + (mult > 1 ? ' ×' + mult : ''), mult > 1 ? '#ffd27a' : '#e8e2d2');
}
function areaDamage(pos, r, dmg, owner, src) {
  if (owner === 'p') {
    for (const e of G.enemies) { if (e.dead) continue; const d = e.pos.distanceTo(pos); if (d < r + e.r) { e.hurt(dmg * (0.5 + 0.5 * (1 - d / (r + e.r))), null, src); if (src && !src.counted) { src.counted = true; G.hits++; } } }
    if (G.boss && !G.boss.dead) for (const n of G.boss.nodes()) { const d = n.pos.distanceTo(pos); if (d < r + n.r) { G.boss.hurt(dmg * 0.8, n, src); if (src && !src.counted) { src.counted = true; G.hits++; } break; } }
    for (const tg of G.targets) { if (!tg.alive) continue; const d = tg.pos.distanceTo(pos); if (d < r + tg.r) { tg.hurt(dmg, src && src.by); if (src && !src.counted) { src.counted = true; G.hits++; } } }
  } else {
    for (const p of livingPlayers()) { const d = p.pos.distanceTo(pos); if (d < r + p.r) p.hurt(dmg * D().dmg * clamp(1.2 - d / (r + p.r), 0.4, 1), pos); }
  }
}
function toast(txt, dur = 2.5) { G.toast = txt; G.toastT = dur; }
function hudFloat(pos, txt, col) { G.floats = G.floats || []; G.floats.push({ pos: pos.clone(), txt, col, t: 1.2 }); if (G.floats.length > 24) G.floats.shift(); }
function say(lines) { for (const l of lines) G.dialog.push(l); }

// ---------- projectiles ----------
const Proj = {
  pool: [], active: [],
  init(scene) {
    this.mats = { cyan: MAT.std('pr_cy', { color: 0xaef4ff, emissive: 0x4fe3ff, emissiveIntensity: 2 }), yellow: MAT.std('pr_ye', { color: 0xfff0c0, emissive: 0xffd27a, emissiveIntensity: 2 }), green: MAT.std('pr_gr', { color: 0xd0ffc0, emissive: 0x8dff6a, emissiveIntensity: 2 }), orange: MAT.std('pr_or', { color: 0xffd0a0, emissive: 0xff9f43, emissiveIntensity: 2 }), red: MAT.std('pr_rd', { color: 0xffb0a0, emissive: 0xff3b2f, emissiveIntensity: 2 }), pink: MAT.std('pr_pk', { color: 0xffc0f0, emissive: 0xff6ad5, emissiveIntensity: 2 }), enemy: MAT.std('pr_en', { color: 0xffd0a0, emissive: 0xff8a3d, emissiveIntensity: 2.2 }) };
    for (let i = 0; i < 240; i++) {
      const m = new THREE.Mesh(GEO.sphere(1, 8, 6), this.mats.cyan); m.visible = false; const sp = new THREE.Sprite(FX.spriteMats.cyan); sp.scale.setScalar(2); m.add(sp); m.userData.glow = sp; scene.add(m); this.pool.push(m);
    }
  },
  reset() { for (const p of this.active) p.mesh.visible = false; this.active.length = 0; },
  spawn(o) {
    let m = null; for (const c of this.pool) if (!c.visible) { m = c; break; }
    if (!m) return null;
    const p = Object.assign({ pos: V3(), vel: V3(), dmg: 10, owner: 'p', kind: 'plasma', life: 2.2, r: 0.35, pierce: 0, explode: 0, homing: 0, turn: 3, target: null, color: 'cyan', counted: false, hit: new Set(), prev: V3(), t: 0 }, o);
    p.prev.copy(p.pos); p.mesh = m; m.visible = true; m.position.copy(p.pos);
    const isE = p.owner === 'e'; m.material = isE ? (p.kind === 'eheavy' ? this.mats.red : this.mats.enemy) : (this.mats[p.color] || this.mats.cyan);
    m.userData.glow.material = FX.spriteMats[isE ? (p.kind === 'eheavy' ? 'red' : 'orange') : p.color] || FX.spriteMats.cyan;
    const s = p.kind === 'rocket' || p.kind === 'torpedo' || p.kind === 'etorp' ? 0.32 : p.kind === 'eheavy' ? 0.45 : p.kind === 'mini' ? 0.16 : 0.22;
    m.scale.set(s, s, s * (p.kind === 'mini' ? 5 : 3.2)); m.userData.glow.scale.setScalar(p.kind === 'eheavy' ? 4 : 2.2 + s * 4);
    this.active.push(p); return p;
  },
  kill(p, i) { p.mesh.visible = false; this.active.splice(i, 1); },
  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i]; p.t += dt; p.life -= dt;
      if (p.homing) {
        let tg = p.target; if (!tg || tg.dead) { tg = p.owner === 'p' ? nearestEnemyTo(p.pos) : nearestPlayer(p.pos); p.target = tg; }
        if (tg) { _v1.subVectors(tg.pos, p.pos).normalize(); const sp = p.vel.length(); _v2.copy(p.vel).normalize(); _v2.lerp(_v1, Math.min(1, p.turn * dt)).normalize(); p.vel.copy(_v2).multiplyScalar(sp); }
        if (Math.random() < dt * 20) FX.bubble(p.pos, 1, 0.8);
      }
      p.prev.copy(p.pos); p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos); p.mesh.quaternion.setFromUnitVectors(V3(0, 0, 1), _v1.copy(p.vel).normalize());
      let dead = p.life <= 0;
      if (!dead) { const blk = WB.segmentBlocked(p.prev, p.pos); if (blk) { dead = true; p.pos.copy(blk); if (p.explode) this.detonate(p); else { FX.sprite(p.pos, V3(0, 0.5, 0), 0.25, 0.8, p.owner === 'e' ? 'orange' : p.color, 0, 0); FX.bubble(p.pos, 2); } } }
      if (!dead) {
        if (p.owner === 'p') {
          for (const e of G.enemies) { if (e.dead || p.hit.has(e)) continue; if (segPointDist2(p.prev, p.pos, e.pos) < (e.r + p.r) ** 2) { this.onHit(p, e, null); if (p.explode) { this.detonate(p); dead = true; break; } p.hit.add(e); if (p.pierce-- <= 0) { dead = true; break; } } }
          if (!dead && G.boss && !G.boss.dead && !p.hit.has(G.boss)) { for (const n of G.boss.nodes()) { if (segPointDist2(p.prev, p.pos, n.pos) < (n.r + p.r) ** 2) { if (p.explode) { this.detonate(p); } else { G.boss.hurt(p.dmg, n, p); if (!p.counted) { p.counted = true; G.hits++; } } p.hit.add(G.boss); dead = true; break; } } }
          if (!dead) for (const tg of G.targets) { if (!tg.alive || p.hit.has(tg)) continue; if (segPointDist2(p.prev, p.pos, tg.pos) < (tg.r + p.r) ** 2) { if (p.explode) this.detonate(p); else { tg.hurt(p.dmg, p.by); if (!p.counted) { p.counted = true; G.hits++; } FX.sprite(p.pos, V3(), 0.2, 1, 'white'); } p.hit.add(tg); dead = true; break; } }
        } else {
          for (const pl of livingPlayers()) { if (segPointDist2(p.prev, p.pos, pl.pos) < (pl.r + p.r) ** 2) { if (p.explode) this.detonate(p); else pl.hurt(p.dmg, p.prev); dead = true; break; } }
        }
      }
      if (dead) this.kill(p, i);
    }
  },
  onHit(p, e) { e.hurt(p.dmg, p, p); if (!p.counted) { p.counted = true; G.hits++; } FX.sprite(p.pos, V3(), 0.18, 0.9, p.color); },
  detonate(p) { FX.explode(p.pos, p.explode / 5, p.owner === 'e' ? 'red' : p.color); areaDamage(p.pos, p.explode, p.dmg, p.owner, p); p.life = 0; }
};
function hitscan(from, dir, maxDist, dmg, pierce, color, hex, by) {
  const hits = [];
  const consider = (obj, pos, r) => { _v1.subVectors(pos, from); const tt = _v1.dot(dir); if (tt < 0 || tt > maxDist) return; _v2.copy(from).addScaledVector(dir, tt); const d2 = _v2.distanceToSquared(pos); if (d2 < r * r) hits.push({ obj, t: tt }); };
  for (const e of G.enemies) if (!e.dead) consider(e, e.pos, e.r + 0.4);
  if (G.boss && !G.boss.dead) for (const n of G.boss.nodes()) consider({ bossNode: n }, n.pos, n.r + 0.3);
  for (const tg of G.targets) if (tg.alive) consider(tg, tg.pos, tg.r + 0.3);
  hits.sort((a, b) => a.t - b.t);
  let endT = maxDist; const blk = WB.segmentBlocked(from, _v3.copy(from).addScaledVector(dir, maxDist)); if (blk) endT = Math.min(endT, blk.distanceTo(from));
  let n = 0, counted = false;
  for (const h of hits) {
    if (h.t > endT) break;
    if (h.obj.bossNode) { G.boss.hurt(dmg, h.obj.bossNode, { by }); endT = h.t + 1; }
    else if (h.obj.alive !== undefined) { h.obj.hurt(dmg, by); }
    else { h.obj.hurt(dmg, { vel: dir.clone(), by }, null); }
    if (!counted) { counted = true; G.hits++; }
    const hp = from.clone().addScaledVector(dir, h.t); FX.sprite(hp, V3(), 0.2, 1.2, color);
    if (++n > pierce) { endT = h.t; break; }
  }
  const end = from.clone().addScaledVector(dir, endT);
  FX.beam(from, end, 0.09, hex, 0.14, 0.9); FX.beam(from, end, 0.25, hex, 0.1, 0.35);
  if (!hits.length || endT < maxDist) FX.sprite(end, V3(), 0.2, 1, 'white');
}

// ---------- fighters (players) ----------
class Player {
  constructor(charId, input, index) {
    this.id = charId; this.ch = CHARS[charId]; this.input = input; this.index = index;
    this.pos = V3(0, 10, 0); this.vel = V3(); this.yaw = 0; this.pitch = 0; this.r = this.ch.r;
    this.hpMax = Math.round(this.ch.hp * D().playerHp); this.hp = this.hpMax; this.special = 0; this.weapon = null; this.weaponT = 0; this.shield = 0; this.inv = 0;
    this.dead = false; this.deadT = 0; this.fireT = 0; this.flash = 0; this.alt = 0; this.dash = 0; this.dashDir = V3(); this.dashHit = new Set(); this.shake = 0; this.hitT = 0; this.hitDir = 0; this.t = rnd(10);
    this.camera = new THREE.PerspectiveCamera(G.settings.fov, 16 / 9, 0.1, 1200); this.camPos = V3(); this.camInit = false;
    this.model = buildFighter(charId); R3.addActor(this.model);
    this.aimPoint = V3(); this.fwd = V3(0, 0, -1); this.right = V3(1, 0, 0); this.fwd3 = V3(0, 0, -1);
    this.speedMul = 1; this.lastFire = 0;
    Hooks.emit('playerCreated', this);
  }
  spawnAt(pos, yaw) { this.pos.copy(pos); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.camInit = false; this.model.visible = true; this.model.position.copy(pos); }
  get weaponDef() { return WEAPONS[this.weapon || this.ch.weapon]; }
  update(dt) {
    this.t += dt; this.inv -= dt; this.flash = Math.max(0, this.flash - dt * 9); this.special = Math.max(0, this.special - dt); this.hitT = Math.max(0, this.hitT - dt);
    if (this.weapon) { this.weaponT -= dt; if (this.weaponT <= 0) this.weapon = null; }
    const st = this.input.state();
    if (this.dead) { this.deadT -= dt; this.updateCamera(dt, true); return; }
    this.yaw -= st.lookX; this.pitch = clamp(this.pitch - st.lookY, -1.25, 1.25);
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    this.fwd.set(-sy, 0, -cy); this.right.set(cy, 0, -sy); this.fwd3.set(-sy * cp, sp, -cy * cp);
    if (this.dash > 0) {
      this.dash -= dt; this.pos.addScaledVector(this.dashDir, 70 * dt);
      FX.sprite(this.pos, V3(), 0.3, 2.2, 'cyan', 0, 0); FX.bubble(this.pos, 2, 1.5);
      for (const e of G.enemies) if (!e.dead && !this.dashHit.has(e) && e.pos.distanceTo(this.pos) < e.r + 2.4) { this.dashHit.add(e); e.hurt(60, { vel: this.dashDir.clone(), by: this, dash: true }, null); G.hits++; G.shots++; }
      if (G.boss && !G.boss.dead && !this.dashHit.has(G.boss)) for (const n of G.boss.nodes()) if (n.pos.distanceTo(this.pos) < n.r + 2.4) { this.dashHit.add(G.boss); G.boss.hurt(60, n, { by: this, dash: true }); break; }
      this.vel.copy(this.dashDir).multiplyScalar(this.ch.speed);
    } else {
      _v1.set(0, 0, 0).addScaledVector(this.right, st.x).addScaledVector(this.fwd3, st.z).addScaledVector(V3(0, 1, 0), st.y);
      if (_v1.lengthSq() > 1) _v1.normalize();
      _v1.multiplyScalar(this.ch.speed * this.speedMul);
      this.vel.lerp(_v1, Math.min(1, 6 * dt));
      this.pos.addScaledVector(this.vel, dt);
    }
    if (WB.resolve(this.pos, this.r, this.vel)) { this.vel.multiplyScalar(0.6); }
    // aim point: ray from camera through screen center
    this.computeAim();
    // body orientation
    const m = this.model, body = m.userData.body; m.position.copy(this.pos);
    const targetYaw = this.yaw + Math.PI; // models face +Z; camera forward is -Z at yaw 0
    m.rotation.y += angDiff(m.rotation.y, targetYaw) * Math.min(1, 10 * dt);
    if (this.id === 'krake') { m.userData.pivot.rotation.x = -this.pitch * 0.9; body.rotation.z = clamp(-this.vel.dot(this.right) * 0.02, -0.35, 0.35); }
    else { body.rotation.x = -this.pitch * 0.85; body.rotation.z = clamp(-this.vel.dot(this.right) * 0.03, -0.6, 0.6); if (m.userData.pivot) m.userData.pivot.rotation.x = 0; }
    const spd = this.vel.length(); _v2.copy(this.vel); m.worldToLocal(_v2.add(this.pos));
    m.anim(dt, this.t, { speed: spd, moveDir: _v2.normalize(), flash: this.flash, alt: this.alt, firing: st.fire && this.fireT > -0.1 });
    // fire
    this.fireT -= dt;
    if (st.fire && this.fireT <= 0) this.fire();
    if (st.special && this.special <= 0) this.useSpecial();
    if (Math.random() < dt * 3) FX.bubble(_v1.copy(this.pos).add(V3(0, 0.8, 0)), 1, 0.8);
    this.updateCamera(dt, false);
    if (this.index === 0) { R3.heroLight.position.copy(this.pos).add(V3(0, 2, 0)); }
  }
  computeAim() {
    const from = this.camera.position, dir = this.fwd3; let best = 130, hitObj = null;
    const consider = (obj, pos, r) => { _v1.subVectors(pos, from); const tt = _v1.dot(dir); if (tt < 2 || tt > best) return; _v2.copy(from).addScaledVector(dir, tt); if (_v2.distanceToSquared(pos) < r * r) { best = tt; hitObj = obj; } };
    for (const e of G.enemies) if (!e.dead) consider(e, e.pos, e.r + 0.6);
    if (G.boss && !G.boss.dead) for (const n of G.boss.nodes()) consider(G.boss, n.pos, n.r);
    for (const tg of G.targets) if (tg.alive) consider(tg, tg.pos, tg.r + 0.4);
    this.aimTarget = hitObj;
    this.aimPoint.copy(from).addScaledVector(dir, best);
    if (!hitObj) { const blk = WB.segmentBlocked(from, this.aimPoint); if (blk) this.aimPoint.copy(blk); }
  }
  muzzle() { const guns = this.model.userData.guns; const g = guns[this.id === 'krake' ? this.alt : 0]; return g.userData.muzzleObj.getWorldPosition(V3()); }
  fire() {
    const w = this.weaponDef; this.fireT = 1 / w.rate; this.flash = 1; this.alt = 1 - this.alt; this.lastFire = G.time;
    const m = this.muzzle(); _v1.subVectors(this.aimPoint, m); if (_v1.lengthSq() < 4) _v1.copy(this.fwd3); _v1.normalize();
    if (w.hitscan) { hitscan(m, _v1.clone(), 140, w.dmg, w.pierce || 0, w.color, w.hex, this); G.shots++; }
    else {
      const n = w.count || 1;
      for (let i = 0; i < n; i++) {
        const d = _v1.clone();
        if (n > 1) { const off = (i - (n - 1) / 2) * w.spread; _v2.copy(this.right).multiplyScalar(off); d.add(_v2).normalize(); }
        else { d.add(_v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(w.spread)).normalize(); }
        Proj.spawn({ pos: m.clone(), vel: d.multiplyScalar(w.speed), dmg: w.dmg, owner: 'p', kind: w.kind, color: w.color, explode: w.explode || 0, r: w.kind === 'rocket' ? 0.5 : 0.35, life: 2.4, by: this });
        G.shots++;
      }
    }
    FX.bubble(m, 1);
    Sound.play('shot_' + (w.kind === 'rail' ? 'rail' : w.kind === 'mini' ? 'mini' : w.kind === 'rocket' ? 'rocket' : 'plasma'), this.index === 0 ? null : m);
    if (w.kind === 'rocket' || w.kind === 'rail') this.shake = Math.max(this.shake, 0.8);
    FX.light(m, 1.2, w.hex);
    Hooks.emit('playerFire', this, w, m);
  }
  useSpecial() {
    this.special = this.ch.specialCd; Sound.play('special');
    if (this.ch.special === 'ink') { G.ink = 4; Sound.play('ink'); for (let i = 0; i < 18; i++) FX.smoke(this.pos.clone().add(V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))), V3(rnd(-2, 2), rnd(-1, 1), rnd(-2, 2)), rnd(3, 4.5), rnd(4, 8), true); }
    else if (this.ch.special === 'dash') { this.dash = 0.32; this.dashDir.copy(this.fwd3); this.dashHit.clear(); this.inv = Math.max(this.inv, 0.6); Sound.play('dash'); this.shake = 2; }
    else { for (let i = 0; i < 4; i++) { const d = this.fwd3.clone().addScaledVector(this.right, (i - 1.5) * 0.35).addScaledVector(V3(0, 1, 0), 0.2).normalize(); Proj.spawn({ pos: this.pos.clone().add(V3(0, -0.5, 0)), vel: d.multiplyScalar(26), dmg: 40, owner: 'p', kind: 'torpedo', color: 'yellow', explode: 6, homing: 1, turn: 3.2, life: 6, r: 0.5, by: this }); G.shots++; } Sound.play('torpedo'); }
    Hooks.emit('playerSpecial', this, this.ch.special);
  }
  hurt(d, fromPos) {
    if (this.inv > 0 || this.dead) return;
    if (G.ink > 0) d *= 0.5;
    if (this.shield > 0) { const s = Math.min(this.shield, d); this.shield -= s; d -= s; Sound.play('hit_metal'); FX.sprite(this.pos, V3(), 0.25, 4, 'blue', 0, 0); if (d <= 0.5) { this.inv = 0.3; return; } }
    this.hp -= d; this.inv = 0.7; this.shake = Math.max(this.shake, 2.5); this.hitT = 0.8; G.combo = 0;
    Hooks.emit('playerHurt', this, d, fromPos);
    if (fromPos) { _v1.subVectors(fromPos, this.pos); this.hitDir = Math.atan2(_v1.dot(this.right), _v1.dot(this.fwd)); }
    Sound.play('hurt'); FX.bubble(this.pos, 5, 1.5);
    if (this.hp <= 0) this.die();
  }
  die() { this.dead = true; this.deadT = G.mode === 'coop' ? 5 : 3; this.hp = 0; G.deaths++; G.combo = 0; FX.explode(this.pos, 1.6, 'cyan'); Sound.play('death'); this.shake = 6; this.model.visible = false; G.score = Math.max(0, G.score - 500); toast(t('deathPenalty'), 2); Hooks.emit('playerDied', this); }
  respawn(pos, yaw) { this.dead = false; this.hp = this.hpMax; this.inv = 2.5; this.weapon = null; this.special = 0; this.shield = 0; this.dash = 0; this.spawnAt(pos, yaw); toast(t('respawn'), 1.5); Hooks.emit('playerRespawned', this); }
  setWeapon(k, dur) { this.weapon = k; this.weaponT = dur; }
  updateCamera(dt, dead) {
    const cam = this.camera; cam.fov = G.settings.fov; const dist = 9 + this.ch.r * 1.5, up = V3(0, 1, 0);
    const desired = this.pos.clone().addScaledVector(this.fwd3, -dist).addScaledVector(up, 2.4 + this.pitch * 1.5).addScaledVector(this.right, 1.4);
    if (dead) desired.addScaledVector(up, 4);
    // keep camera out of geometry
    const h = R3.world.heightAt(desired.x, desired.z); if (desired.y < h + 1.2) desired.y = h + 1.2;
    const c = R3.world.ceilAt(desired.x, desired.z); if (desired.y > c - 1) desired.y = c - 1;
    const b = R3.world.bounds; desired.x = clamp(desired.x, b.minX - 6, b.maxX + 6); desired.z = clamp(desired.z, b.minZ - 6, b.maxZ + 6);
    if (!this.camInit) { this.camPos.copy(desired); this.camInit = true; } else this.camPos.lerp(desired, Math.min(1, 14 * dt));
    this.shake = Math.max(0, this.shake - dt * 6);
    const sh = G.settings.shake ? this.shake * 0.06 : 0;
    cam.position.copy(this.camPos).add(V3(rnd(-sh, sh), rnd(-sh, sh), rnd(-sh, sh)));
    const look = this.pos.clone().addScaledVector(this.fwd3, 14).addScaledVector(up, 0.8).addScaledVector(this.right, 1.4);
    cam.lookAt(look);
  }
}

// ---------- Legion units ----------
class Enemy {
  constructor(type, pos, o = {}) {
    const def = ENEMIES[type];
    Object.assign(this, { type, def, pos: pos.clone(), vel: V3(), r: def.r, hpMax: def.hp * D().hp, score: def.score, t: rnd(10), fireT: rnd(0.8, 1.8), burst: 0, burstT: 0, dead: false, flash: 0, aimDir: V3(0, 0, 1), yaw: rnd(TAU), seed: rnd(100), static: type === 'turret' || type === 'mine', orbitA: rnd(TAU), orbitDir: Math.random() < 0.5 ? -1 : 1, orbitY: rnd(-6, 8), wave: o.wave ?? -1, mount: o.mount || 'floor', normal: o.normal || V3(0, 1, 0), sink: !!o.sink, strafeT: 0, strafeTarget: null, hitFlash: 0 });
    this.hp = this.hpMax;
    this.model = type === 'drone' ? buildDrone() : type === 'turret' ? buildTurret() : type === 'mine' ? buildMine(o.chain || 0) : buildDiver(type);
    this.model.position.copy(pos); R3.addActor(this.model);
    if (type === 'turret') { this.model.quaternion.setFromUnitVectors(V3(0, 1, 0), this.normal); this.model.rotation.y += o.yaw || 0; }
    if (type === 'mine' && !this.sink) this.basePos = pos.clone();
  }
  update(dt) {
    const def = this.def; this.t += dt; this.flash = Math.max(0, this.flash - dt * 8); this.hitFlash = Math.max(0, this.hitFlash - dt);
    const tgt = nearestPlayer(this.pos); const tp = tgt ? tgt.pos : null;
    const w = R3.world, b = w.bounds;
    switch (this.type) {
      case 'diver': case 'heavy': {
        if (tp) {
          this.orbitA += this.orbitDir * dt * (0.25 + (this.seed % 1) * 0.2);
          const want = _v1.set(tp.x + Math.cos(this.orbitA) * def.keepDist, clamp(tp.y + this.orbitY, b.minY + 2, b.maxY - 2), tp.z + Math.sin(this.orbitA) * def.keepDist);
          const h = w.heightAt(want.x, want.z); if (want.y < h + 3) want.y = h + 3;
          _v2.subVectors(want, this.pos); const d = _v2.length(); const sp = def.speed * clamp(d / 6, 0.2, 1);
          this.vel.lerp(_v2.normalize().multiplyScalar(sp), Math.min(1, 2.5 * dt));
        }
        break;
      }
      case 'jet': {
        if (tp) {
          this.strafeT -= dt;
          if (!this.strafeTarget || this.strafeT <= 0 || this.pos.distanceTo(this.strafeTarget) < 4) { const a = rnd(TAU); this.strafeTarget = V3(tp.x + Math.cos(a) * 28, clamp(tp.y + rnd(-8, 10), b.minY + 3, b.maxY - 3), tp.z + Math.sin(a) * 28); this.strafeT = rnd(2.5, 4); }
          _v2.subVectors(this.strafeTarget, this.pos).normalize().multiplyScalar(def.speed); this.vel.lerp(_v2, Math.min(1, 2 * dt));
          if (Math.random() < dt * 25) FX.sprite(this.pos.clone().addScaledVector(this.vel, -0.08), this.vel.clone().multiplyScalar(-0.3), 0.25, 0.7, 'orange', 0, 1);
        }
        break;
      }
      case 'drone': {
        if (tp) { _v2.subVectors(tp, this.pos).normalize().multiplyScalar(def.speed); this.vel.lerp(_v2, Math.min(1, 2.2 * dt)); if (this.pos.distanceTo(tp) < def.contact + tgt.r) this.explodeOn(tgt); }
        break;
      }
      case 'mine': {
        if (this.sink) { this.vel.set(0, -5, 0); const h = w.heightAt(this.pos.x, this.pos.z); if (this.pos.y < h + 1.5) { this.sink = false; this.vel.set(0, 0, 0); this.basePos = this.pos.clone(); } }
        else if (this.basePos) { this.pos.y = this.basePos.y + Math.sin(this.t * 0.7 + this.seed) * 0.4; }
        if (tp && this.pos.distanceTo(tp) < def.contact + tgt.r) this.explodeOn(tgt);
        break;
      }
    }
    if (!this.static || this.sink) { this.pos.addScaledVector(this.vel, dt); if (!this.static) WB.resolve(this.pos, this.r, this.vel); }
    // orientation & aim
    if (def.fire && tp) {
      _v1.subVectors(tp, this.pos).normalize(); this.aimDir.lerp(_v1, Math.min(1, 5 * dt)).normalize();
      const inRange = this.pos.distanceTo(tp) < 75;
      if (this.burst > 0) { this.burstT -= dt; if (this.burstT <= 0) { this.shoot(tgt); this.burst--; this.burstT = 0.14; } }
      else { this.fireT -= dt * D().rate; if (this.fireT <= 0 && inRange) { this.burst = def.fire.burst; this.burstT = 0; this.fireT = (1 / def.fire.rate) * rnd(0.8, 1.3); } }
    }
    const m = this.model;
    if (this.type === 'turret') {
      // yaw/pitch in local frame of the mount
      const local = m.worldToLocal(_v1.copy(this.pos).add(this.aimDir)); const yaw = Math.atan2(local.x, local.z), pitch = Math.atan2(local.y, Math.hypot(local.x, local.z));
      m.userData.yaw.rotation.y = yaw; m.userData.pitch.rotation.x = -pitch;
    } else if (this.type === 'mine') { m.rotation.y += dt * 0.3; }
    else {
      const face = this.type === 'drone' ? this.vel : (def.fire ? this.aimDir : this.vel);
      if (face.lengthSq() > 0.01) { const yaw = Math.atan2(face.x, face.z); m.rotation.y += angDiff(m.rotation.y, yaw) * Math.min(1, 6 * dt); if (this.type === 'drone') m.rotation.x = -Math.asin(clamp(face.y / (face.length() || 1), -1, 1)); else if (m.userData.pivot) m.userData.pivot.rotation.x = -Math.asin(clamp(this.aimDir.y, -1, 1)); }
    }
    m.position.copy(this.pos);
    m.anim(dt, this.t, { speed: this.vel.length(), flash: this.flash, seed: this.seed });
  }
  shoot(tgt) {
    const f = this.def.fire, g = this.model.userData.guns[0]; const from = g.userData.muzzleObj.getWorldPosition(V3());
    const inacc = G.ink > 0 ? 0.35 : 0.06;
    // lead the target a little
    const dir = _v1.subVectors(tgt.pos, from).addScaledVector(tgt.vel, 0.25).normalize().add(_v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(inacc)).normalize();
    const heavy = this.type === 'heavy';
    Proj.spawn({ pos: from, vel: dir.clone().multiplyScalar(f.speed), dmg: f.dmg * D().dmg, owner: 'e', kind: heavy ? 'eheavy' : 'e', life: 3.5, r: heavy ? 0.6 : 0.35, ownerRef: this });
    this.flash = 1; Sound.play(heavy ? 'shot_heavy' : 'shot_enemy', from); FX.light(from, 0.6, 0xff8a3d);
  }
  explodeOn(p) { p.hurt(this.def.dmg * D().dmg, this.pos); this.hp = 0; this.die(true); }
  hurt(d, proj, src) {
    if (this.dead) return;
    if (this.def.shield && proj && proj.vel) { _v1.copy(proj.vel).normalize(); if (_v1.dot(this.aimDir) < -0.35) { d *= 0.22; Sound.play('hit_metal', this.pos); FX.sprite(this.pos.clone().addScaledVector(this.aimDir, 1.2), V3(), 0.2, 1.6, 'white'); } else Sound.play('hit', this.pos); }
    else Sound.play('hit', this.pos);
    this.hp -= d; this.hitFlash = 0.1; FX.sprite(this.pos, V3(rnd(-2, 2), rnd(-2, 2), rnd(-2, 2)), 0.25, 0.6, 'orange');
    Hooks.emit('enemyHurt', this, d, proj, src);
    if (this.hp <= 0) this.die();
  }
  die(silentScore) {
    this.dead = true; R3.actorGroup.remove(this.model);
    const big = this.type === 'heavy' || this.type === 'turret';
    FX.explode(this.pos, big ? 1.6 : (this.type === 'mine' || this.type === 'drone') ? 1.2 : 0.9, this.type === 'mine' || this.type === 'drone' ? 'red' : 'orange');
    if (this.type === 'mine') { areaDamage(this.pos, 6, 30, 'p', null); areaDamage(this.pos, 5, 22, 'e', null); }
    if (!silentScore) { G.kills++; G.combo++; G.comboT = 2.4; addScore(this.score, this.pos); }
    if (this.type !== 'mine') dropPickup(this.pos, this.type === 'heavy');
    Hooks.emit('enemyKilled', this, !!silentScore);
  }
}
// ---------- lasers ----------
class Laser {
  constructor(o) {
    Object.assign(this, { from: V3(), dir: V3(0, 0, 1), charge: 0.9, fire: 0.5, width: 1.1, dmg: 22, sweep: 0, t: 0, dead: false, len: 160, src: null, lastHit: -1 }, o);
    this.curDir = this.dir.clone();
    this.mesh = new THREE.Mesh(GEO.cyl(1, 1, 1, 10), new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); R3.scene.add(this.mesh);
    this.core = new THREE.Mesh(GEO.cyl(1, 1, 1, 8), new THREE.MeshBasicMaterial({ color: 0xffe0d0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); R3.scene.add(this.core);
    Sound.play('laser_charge', this.from);
  }
  update(dt) {
    this.t += dt; if (this.src) this.from.copy(this.src());
    if (this.t >= this.charge + this.fire) { this.dead = true; R3.scene.remove(this.mesh); R3.scene.remove(this.core); return; }
    const firing = this.t >= this.charge;
    if (firing && this.t - dt < this.charge) { Sound.play('laser', this.from); shakeNear(this.from, 3); }
    if (this.sweep) { const k = firing ? (this.t - this.charge) / this.fire : 0; const a = -this.sweep / 2 + k * this.sweep; this.curDir.copy(this.dir).applyAxisAngle(V3(0, 1, 0), a); }
    const end = _v3.copy(this.from).addScaledVector(this.curDir, this.len);
    const place = (m, radius) => { m.position.copy(this.from).addScaledVector(this.curDir, this.len / 2); m.scale.set(radius, this.len, radius); m.quaternion.setFromUnitVectors(V3(0, 1, 0), this.curDir); };
    if (!firing) { const k = this.t / this.charge; place(this.mesh, 0.06 + k * 0.1); this.mesh.material.opacity = 0.25 + k * 0.4; this.core.visible = false; FX.light(this.from, 1.5 * k, 0xff3b2f); }
    else {
      const k = 1 - (this.t - this.charge) / this.fire; place(this.mesh, this.width * (0.6 + 0.4 * k)); this.mesh.material.opacity = 0.35 + 0.3 * k; this.core.visible = true; place(this.core, this.width * 0.3 * (0.5 + 0.5 * k)); FX.light(this.from, 3, 0xff3b2f);
      for (const p of livingPlayers()) { if (segPointDist2(this.from, end, p.pos) < (this.width / 2 + p.r * 0.8) ** 2) p.hurt(this.dmg * D().dmg, this.from); }
      if (Math.random() < dt * 30) FX.sprite(this.from.clone().addScaledVector(this.curDir, rnd(2, this.len * 0.5)), V3(), 0.15, 0.8, 'red', 0, 0);
    }
  }
}

// ---------- bosses ----------
const BOSSES = {
  uboat: { hp: 760, name: { de: 'U-Fuchs', en: 'U-Fox', fr: 'U-Renard', es: 'U-Zorro', it: 'U-Volpe', pt: 'U-Raposa', pl: 'U-Lis', ru: 'U-Лис' }, sub: { de: 'Wachboot der Legion · Kapitän Wessel', en: 'Legion guard boat · Captain Wessel', fr: 'Navire de garde de la Légion · Capitaine Wessel', es: 'Guardacostas de la Legión · Capitán Wessel', it: 'Battello di guardia della Legione · Capitano Wessel', pt: 'Barco de guarda da Legião · Capitão Wessel', pl: 'Okręt strażniczy Legionu · Kapitan Wessel', ru: 'Сторожевая лодка Легиона · капитан Вессель' } },
  courier: { hp: 460, name: { de: 'Kurier K-3', en: 'Courier K-3', fr: 'Courrier K-3', es: 'Correo K-3', it: 'Corriere K-3', pt: 'Mensageiro K-3', pl: 'Kurier K-3', ru: 'Курьер K-3' }, sub: { de: 'Schnellboot der Legion', en: 'Legion fast boat', fr: 'Vedette rapide de la Légion', es: 'Lancha rápida de la Legión', it: 'Battello veloce della Legione', pt: 'Lancha rápida da Legião', pl: 'Szybka łódź Legionu', ru: 'Быстроходный катер Легиона' } },
  krake: { hp: 1050, name: { de: 'Projekt Stahlkrake', en: 'Project Steel Kraken', fr: 'Projet Kraken d’Acier', es: 'Proyecto Kraken de Acero', it: 'Progetto Kraken d’Acciaio', pt: 'Projeto Kraken de Aço', pl: 'Projekt Stalowa Kraken', ru: 'Проект «Стальной кракен»' }, sub: { de: 'Wächter der Docks · Oberingenieurin Harms', en: 'Guardian of the docks · Chief Engineer Harms', fr: 'Gardien des docks · Ingénieure en chef Harms', es: 'Guardián de los muelles · Ingeniera jefe Harms', it: 'Guardiano dei moli · Ingegnera capo Harms', pt: 'Guardião das docas · Engenheira-chefe Harms', pl: 'Strażnik doków · Główna inżynier Harms', ru: 'Страж доков · главный инженер Хармс' } },
  admiral: { hp: 1450, name: { de: 'Großadmiral von Stahlgrund', en: 'Grand Admiral von Stahlgrund', fr: 'Grand Amiral von Stahlgrund', es: 'Gran Almirante von Stahlgrund', it: 'Grande Ammiraglio von Stahlgrund', pt: 'Grande Almirante von Stahlgrund', pl: 'Wielki Admirał von Stahlgrund', ru: 'Гросс-адмирал фон Штальгрунд' }, sub: { de: 'Herr der Festung Abgrund', en: 'Master of Fortress Abyss', fr: 'Maître de la Forteresse Abysse', es: 'Señor de la Fortaleza Abismo', it: 'Signore della Fortezza Abisso', pt: 'Senhor da Fortaleza Abismo', pl: 'Władca Twierdzy Otchłań', ru: 'Хозяин Крепости Бездна' } },
};
class Boss {
  constructor(kind, pos, o = {}) {
    const def = BOSSES[kind];
    Object.assign(this, { kind, def, t: 0, pos: pos.clone(), vel: V3(), hpMax: Math.round(def.hp * D().hp), state: 'enter', stateT: 0, dead: false, finished: false, cycleT: 2.5, attackIdx: 0, phase: 1, dying: 0, flash: 0, isBoss: true, emit: null, dashT: 0, r: 6, center: o.center || pos.clone(), pathA: 0, laserI: -1, laserT: 0, slam: null, aimDir: V3(0, 0, 1), hitFlash: 0 });
    this.hp = this.hpMax;
    this.model = (kind === 'uboat' || kind === 'courier') ? buildUboat() : kind === 'krake' ? buildStahlkrake() : buildAdmiral();
    if (kind === 'courier') { this.model.scale.setScalar(0.62); this.orbitR = 38; this.orbitH = 20; } else { this.orbitR = 55; this.orbitH = 26; }
    this.model.position.copy(pos); R3.addActor(this.model);
  }
  nodes() { const sc = this.model.scale.x; return this.model.userData.hitNodes.map(n => ({ pos: n.obj.localToWorld(n.off.clone()), r: n.r * sc, weak: !!n.weak })); }
  hurt(d, node, src) {
    if (this.state === 'enter' || this.dying > 0 || this.dead) return;
    if (node && node.weak) d *= 1.5;
    this.hp -= d; this.hitFlash = 0.08; Sound.play(node && node.weak ? 'hit' : 'hit_metal', node ? node.pos : this.pos);
    Hooks.emit('bossHurt', this, d, node, src);
    FX.sprite(node ? node.pos : this.pos, V3(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)), 0.25, 1, 'orange');
    if (this.hp <= 0) { this.hp = 0; this.dying = this.kind === 'admiral' ? 4 : 3; for (const l of G.lasers) l.t = 1e9; Sound.play('explode_big', this.pos); shakeNear(this.pos, 8); for (const p of Proj.active) if (p.owner === 'e') p.life = 0; }
  }
  nextAttack(list) { const a = list[this.attackIdx % list.length]; this.attackIdx++; return a; }
  fireAt(from, dir, speed, dmg, kind = 'e') { Proj.spawn({ pos: from.clone(), vel: dir.clone().normalize().multiplyScalar(speed), dmg: dmg * D().dmg, owner: 'e', kind, life: 4.5, r: kind === 'eheavy' ? 0.6 : 0.4 }); }
  torpedo(from, dir, target) { Proj.spawn({ pos: from.clone(), vel: dir.clone().normalize().multiplyScalar(26), dmg: 20 * D().dmg, owner: 'e', kind: 'etorp', life: 8, homing: 1, turn: 1.8, target, explode: 4.5, r: 0.6 }); Sound.play('torpedo', from); }
  gunMuzzle() { const g = this.model.userData.guns[0]; return g.userData.muzzleObj.getWorldPosition(V3()); }
  update(dt) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt * 8); this.hitFlash = Math.max(0, this.hitFlash - dt);
    const tgt = nearestPlayer(this.pos); const tp = tgt ? tgt.pos : this.center.clone().add(V3(0, 0, 30));
    if (this.dying > 0) {
      this.dying -= dt; this.pos.y -= dt * 2.5; this.model.position.copy(this.pos); this.model.rotation.z += dt * 0.15;
      if (Math.random() < dt * 10) FX.explode(this.pos.clone().add(V3(rnd(-6, 6), rnd(-3, 3), rnd(-8, 8))), rnd(0.8, 1.8), pick(['orange', 'red', 'white']), Math.random() < 0.6);
      if (this.dying <= 0) { this.dead = true; FX.explode(this.pos, 4, 'white'); R3.actorGroup.remove(this.model); G.flash = 0.9; G.flashCol = 'rgba(255,255,255,0.9)'; shakeNear(this.pos, 12); onBossDefeated(this); }
      return;
    }
    if (this.emit) { const e = this.emit; e.t -= dt; while (e.t <= 0 && e.i < e.n) { e.fn(e.i); e.i++; e.t += e.every; } if (e.i >= e.n) this.emit = null; }
    const rage = this.hp / this.hpMax < 0.35;
    if (this.kind === 'uboat' || this.kind === 'courier') this.updateUboat(dt, tgt, tp, rage); else if (this.kind === 'krake') this.updateKrake(dt, tgt, tp, rage); else this.updateAdmiral(dt, tgt, tp, rage);
    if (this.state !== 'enter') for (const p of livingPlayers()) for (const n of this.nodes()) if (p.pos.distanceTo(n.pos) < n.r + p.r - 0.5) { p.hurt(14 * D().dmg, n.pos); _v1.subVectors(p.pos, n.pos).normalize(); p.vel.addScaledVector(_v1, 18); break; }
    this.model.position.copy(this.pos);
  }
  aimGun(tp) {
    const m = this.model; if (this.kind === 'uboat' || this.kind === 'courier') { const local = m.userData.gunYaw.parent.worldToLocal(tp.clone()); const rel = local.sub(m.userData.gunYaw.position); m.userData.gunYaw.rotation.y = Math.atan2(rel.x, rel.z); m.userData.gunPitch.rotation.x = -Math.atan2(rel.y, Math.hypot(rel.x, rel.z)); }
    else if (this.kind === 'admiral') { const piv = m.userData.pivot; const local = piv.parent.worldToLocal(tp.clone()).sub(piv.position); piv.rotation.y = Math.atan2(local.x, local.z); piv.rotation.x = -Math.atan2(local.y, Math.hypot(local.x, local.z)); }
  }
  updateUboat(dt, tgt, tp, rage) {
    const c = this.center, R = this.orbitR, h = this.orbitH, courier = this.kind === 'courier';
    if (this.state === 'enter') { this.stateT += dt; this.pathA = Math.PI * 0.5; const want = V3(c.x + Math.cos(this.pathA) * R, h, c.z + Math.sin(this.pathA) * R); this.pos.lerp(want, Math.min(1, 1.2 * dt)); if (this.stateT > 3) { this.state = 'fight'; this.cycleT = 1.5; } }
    else { this.pathA += dt * (rage ? 0.22 : 0.16) * (courier ? 1.6 : 1); this.pos.set(c.x + Math.cos(this.pathA) * R, h + Math.sin(this.t * 0.4) * 6, c.z + Math.sin(this.pathA) * R); }
    // face along the path tangent
    const tx = -Math.sin(this.pathA), tz = Math.cos(this.pathA); const yaw = Math.atan2(tx, tz); this.model.rotation.y += angDiff(this.model.rotation.y, yaw) * Math.min(1, 3 * dt);
    this.aimGun(tp); this.model.anim(dt, this.t, { flash: this.flash });
    if (this.state !== 'fight') return;
    this.cycleT -= dt;
    if (this.cycleT <= 0) {
      this.cycleT = rage ? 1.8 : 2.7;
      const a = this.nextAttack(courier ? ['gun', 'torpedo', 'gun', 'gun', 'torpedo'] : ['gun', 'torpedo', 'gun', 'mines', 'gun', 'torpedo', 'spawn']);
      if (a === 'torpedo') { const tubes = this.model.userData.tubes.map(v => this.model.userData.body.localToWorld(v.clone())); for (let i = 0; i < (rage ? 3 : 2); i++) { const from = tubes[i % 2]; this.torpedo(from, _v1.subVectors(tp, from), tgt); } }
      else if (a === 'gun') { const n = rage ? 7 : 5; this.emit = { n, i: 0, t: 0, every: 0.12, fn: () => { const from = this.gunMuzzle(); const dir = _v1.subVectors(tp, from).normalize().add(_v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(0.05)); this.fireAt(from, dir, 62, 10); this.flash = 1; Sound.play('shot_heavy', from); } }; }
      else if (a === 'mines') { const hatch = this.model.userData.body.localToWorld(this.model.userData.hatch.clone()); for (let i = 0; i < 3; i++) G.enemies.push(new Enemy('mine', hatch.clone().add(V3(rnd(-3, 3), -3, rnd(-3, 3))), { sink: true, wave: 99 })); Sound.play('torpedo', hatch); }
      else if (a === 'spawn') { if (G.enemies.filter(e => !e.dead && e.type === 'diver').length < 3) { const hatch = this.model.userData.body.localToWorld(this.model.userData.hatch.clone()); for (let i = 0; i < 2; i++) G.enemies.push(new Enemy('diver', hatch.clone().add(V3(rnd(-2, 2), -2, rnd(-2, 2))), { wave: 99 })); FX.bubble(hatch, 14, 1.5); } else this.cycleT = 0.5; }
    }
  }
  updateKrake(dt, tgt, tp, rage) {
    const c = this.center;
    if (this.state === 'enter') { this.stateT += dt; const want = V3(c.x, c.y, c.z); this.pos.lerp(want, Math.min(1, 1.2 * dt)); if (this.stateT > 3) { this.state = 'fight'; this.cycleT = 1.2; } }
    else { this.pos.set(c.x + Math.sin(this.t * 0.4) * 10, c.y + Math.sin(this.t * 0.7) * 4, c.z + Math.cos(this.t * 0.3) * 8); }
    const m = this.model; const yaw = Math.atan2(tp.x - this.pos.x, tp.z - this.pos.z); m.rotation.y += angDiff(m.rotation.y, yaw) * Math.min(1, 1.5 * dt);
    const tents = m.userData.tents; const localT = m.userData.body.worldToLocal(tp.clone());
    for (let i = 0; i < 6; i++) { const tn = tents[i]; const aimed = this.laserI === i; const slam = this.slam && this.slam.i === i; tn.aimK = damp(tn.aimK, aimed || slam ? 1 : 0, 6, dt); tn.slamK = slam ? ease(clamp(this.slam.t / 0.5, 0, 1)) * (this.slam.t < 0.7 ? 1 : Math.max(0, 1 - (this.slam.t - 0.7) / 0.5)) : damp(tn.slamK, 0, 6, dt); if (aimed || slam) tn.target = slam ? m.userData.body.worldToLocal(this.slam.target.clone()) : localT; }
    m.anim(dt, this.t, {});
    if (this.laserT > 0) { this.laserT -= dt; if (this.laserT <= 0) this.laserI = -1; }
    if (this.slam) { this.slam.t += dt; const tipW = m.userData.body.localToWorld(tents[this.slam.i].tip.position.clone()); if (this.slam.t > 0.3 && this.slam.t < 0.8) for (const p of livingPlayers()) if (p.pos.distanceTo(tipW) < p.r + 2.2) p.hurt(18 * D().dmg, tipW); if (this.slam.t > 1.2) this.slam = null; }
    if (this.state !== 'fight') return;
    this.cycleT -= dt;
    if (this.cycleT <= 0) {
      this.cycleT = rage ? 1.7 : 2.5;
      const a = this.nextAttack(['spiral', 'laser', 'slam', 'spiral', 'laser', 'drones', 'slam', 'aimed']);
      const eye = m.userData.body.localToWorld(V3(0, -0.8, 5.6));
      if (a === 'spiral') { const a0 = rnd(TAU), n = rage ? 24 : 16; this.emit = { n, i: 0, t: 0, every: 0.055, fn: (i) => { const ang = a0 + i * 0.42; const dir = V3(Math.cos(ang), -0.25 + 0.15 * Math.sin(i * 0.9), Math.sin(ang)); this.fireAt(eye, dir, 40, 9); } }; Sound.play('shot_heavy', eye); }
      else if (a === 'aimed') { this.emit = { n: 6, i: 0, t: 0, every: 0.14, fn: () => { const dir = _v1.subVectors(tp, eye).normalize().add(_v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(0.06)); this.fireAt(eye, dir, 58, 11, 'eheavy'); } }; Sound.play('shot_heavy', eye); }
      else if (a === 'laser') {
        let bi = 0, bd = -1e9; for (let i = 0; i < 6; i++) { const tipW = m.userData.body.localToWorld(tents[i].tip.position.clone()); const d = -tipW.distanceTo(tp); if (d > bd) { bd = d; bi = i; } }
        this.laserI = bi; this.laserT = rage ? 1.3 : 1.6; const self = this;
        const tipPos = () => self.model.userData.body.localToWorld(self.model.userData.tents[bi].tip.position.clone());
        const tp0 = tipPos(); const dir = _v1.subVectors(tp, tp0).normalize().clone();
        G.lasers.push(new Laser({ from: tp0, dir, charge: rage ? 0.7 : 0.95, fire: 0.55, dmg: 22, width: 1.2, src: tipPos }));
      }
      else if (a === 'slam') { let bi = 0, bd = 1e9; for (let i = 0; i < 6; i++) { const tipW = m.userData.body.localToWorld(tents[i].tip.position.clone()); const d = tipW.distanceTo(tp); if (d < bd) { bd = d; bi = i; } } this.slam = { i: bi, t: 0, target: tp.clone() }; Sound.play('dash', this.pos); }
      else if (a === 'drones') { for (let i = 0; i < 3; i++) G.enemies.push(new Enemy('drone', this.pos.clone().add(V3(rnd(-6, 6), -6, rnd(-6, 6))), { wave: 99 })); Sound.play('torpedo', this.pos); }
    }
  }
  updateAdmiral(dt, tgt, tp, rage) {
    const w = R3.world, floorY = w.heightAt(this.pos.x, this.pos.z) + 4.4, ratio = this.hp / this.hpMax;
    const newPhase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
    if (newPhase !== this.phase) { this.phase = newPhase; this.cycleT = 1.4; this.emit = null; Sound.play('alarm'); shakeNear(this.pos, 6); G.flash = 0.4; G.flashCol = 'rgba(255,60,40,0.4)'; this.attackIdx = 0; toast(this.phase === 2 ? (G.lang === 'de' ? 'SCHUBDÜSEN AKTIV' : 'THRUSTERS ONLINE') : (G.lang === 'de' ? 'KEIN RÜCKZUG' : 'NO RETREAT'), 2.5); }
    const m = this.model; let walking = false;
    if (this.state === 'enter') { this.stateT += dt; this.pos.y = floorY; _v1.subVectors(this.center, this.pos); _v1.y = 0; if (_v1.length() > 1) { this.pos.addScaledVector(_v1.normalize(), 6 * dt); walking = true; } if (this.stateT > 3) { this.state = 'fight'; this.cycleT = 1.5; } }
    else if (this.phase === 1) {
      _v1.subVectors(tp, this.pos); _v1.y = 0; const d = _v1.length(); const want = d > 30 ? 1 : d < 18 ? -1 : 0;
      if (want !== 0) { this.pos.addScaledVector(_v1.normalize(), want * 7 * dt); walking = true; }
      this.pos.y = floorY + Math.abs(Math.sin(this.t * 5)) * 0.3;
    } else {
      if (this.dashT > 0) { this.dashT -= dt; this.pos.addScaledVector(this.dashDir, 48 * dt); FX.sprite(this.pos.clone().add(V3(0, -4, 0)), V3(0, -3, 0), 0.3, 1.5, 'orange', 0, 1); }
      else { const hover = V3(this.center.x + Math.sin(this.t * 0.5) * 14, this.center.y + 14 + Math.sin(this.t * 0.9) * 6, this.center.z + Math.cos(this.t * 0.4) * 14); this.pos.lerp(hover, Math.min(1, 1.2 * dt)); }
      if (Math.random() < dt * 30) FX.sprite(this.pos.clone().add(V3(rnd(-1.5, 1.5), -4.6, rnd(-1, 1))), V3(0, -6, 0), 0.3, 1.2, 'orange', 0, 1);
    }
    WB.resolve(this.pos, 4, this.vel);
    const yaw = Math.atan2(tp.x - this.pos.x, tp.z - this.pos.z); m.rotation.y += angDiff(m.rotation.y, yaw) * Math.min(1, 3 * dt);
    this.aimGun(tp); m.anim(dt, this.t, { walking, thrusters: this.phase >= 2, flash: this.flash, speed: this.dashT > 0 ? 40 : 0 });
    if (this.state !== 'fight') return;
    this.cycleT -= dt;
    if (this.cycleT <= 0) {
      const gun = () => this.gunMuzzle(); const shoulderL = () => m.userData.body.localToWorld(V3(-2.5, 4.1, 1.6)), shoulderR = () => m.userData.body.localToWorld(V3(2.5, 4.1, 1.6));
      const burst = (n, every, spread, speed, dmg, kind) => { this.emit = { n, i: 0, t: 0, every, fn: () => { const from = gun(); const dir = _v1.subVectors(tp, from).normalize().add(_v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(spread)); this.fireAt(from, dir, speed, dmg, kind); this.flash = 1; Sound.play('shot_heavy', from); FX.light(from, 1.5, 0xff8a3d); } }; };
      if (this.phase === 1) { this.cycleT = 2.4; const a = this.nextAttack(['cannon', 'torp', 'cannon', 'cannon', 'torp']); if (a === 'cannon') burst(6, 0.12, 0.05, 64, 11, 'e'); else { this.torpedo(shoulderL(), _v1.subVectors(tp, shoulderL()), tgt); this.torpedo(shoulderR(), _v1.subVectors(tp, shoulderR()), tgt); } }
      else if (this.phase === 2) { this.cycleT = 2.2; const a = this.nextAttack(['dash', 'spiral', 'mines', 'dash', 'cannon']); if (a === 'dash') { this.dashT = 0.6; this.dashDir = _v1.subVectors(tp, this.pos).normalize().clone(); Sound.play('dash', this.pos); } else if (a === 'spiral') { const a0 = rnd(TAU); const c0 = this.pos.clone(); this.emit = { n: 16, i: 0, t: 0, every: 0.05, fn: (i) => { const ang = a0 + i * 0.39; this.fireAt(c0, V3(Math.cos(ang), -0.2, Math.sin(ang)), 42, 10); } }; Sound.play('shot_heavy', this.pos); } else if (a === 'mines') { for (let i = 0; i < 3; i++) G.enemies.push(new Enemy('mine', this.pos.clone().add(V3(rnd(-4, 4), -5, rnd(-4, 4))), { sink: true, wave: 99 })); Sound.play('torpedo', this.pos); } else burst(7, 0.1, 0.06, 66, 11, 'e'); }
      else { this.cycleT = 1.8; const a = this.nextAttack(['laser', 'burst', 'jets', 'torp3', 'laser', 'dash']); if (a === 'laser') { const from = gun(); const dir = _v1.subVectors(tp, from).normalize().clone(); const self = this; G.lasers.push(new Laser({ from, dir, charge: 0.8, fire: 1.2, dmg: 24, sweep: 1.3, width: 1.4, src: () => self.gunMuzzle() })); } else if (a === 'burst') burst(10, 0.07, 0.08, 74, 12, 'eheavy'); else if (a === 'jets') { if (G.enemies.filter(e => !e.dead).length < 5) for (let i = 0; i < 2; i++) G.enemies.push(new Enemy('jet', this.pos.clone().add(V3(rnd(-20, 20), 10, rnd(-20, 20))), { wave: 99 })); } else if (a === 'torp3') { for (let i = 0; i < 3; i++) this.torpedo(i % 2 ? shoulderL() : shoulderR(), _v1.subVectors(tp, this.pos).add(V3(rnd(-8, 8), 4, rnd(-8, 8))), tgt); } else { this.dashT = 0.55; this.dashDir = _v1.subVectors(tp, this.pos).normalize().clone(); Sound.play('dash', this.pos); } }
    }
  }
}

// ---------- pickups ----------
const PICKUP_COL = { hp: '#39d4ff', spread: '#8dff6a', hyper: '#ff6ad5', rocket: '#ff9f43', shield: '#b8f2ff', score: '#ffd27a' };
class Pickup {
  constructor(pos, kind) { this.pos = pos.clone(); this.kind = kind; this.t = rnd(TAU); this.vel = V3(rnd(-2, 2), rnd(1, 3), rnd(-2, 2)); this.r = 1.4; this.life = 25; this.dead = false; this.model = buildPickup(kind); this.model.position.copy(pos); R3.addActor(this.model); }
  update(dt) {
    this.t += dt; this.life -= dt; this.vel.multiplyScalar(1 - 1.5 * dt); this.pos.addScaledVector(this.vel, dt); WB.resolve(this.pos, 0.8, this.vel);
    const p = nearestPlayer(this.pos);
    if (p) { const d = p.pos.distanceTo(this.pos); if (d < 9) { _v1.subVectors(p.pos, this.pos).normalize(); this.pos.addScaledVector(_v1, 22 * dt); } if (d < p.r + this.r) this.collect(p); }
    this.model.position.copy(this.pos); this.model.anim(dt, this.t);
    if (this.life < 5) this.model.visible = Math.floor(this.t * 8) % 2 === 0;
    if (this.life <= 0) this.remove();
  }
  remove() { this.dead = true; R3.actorGroup.remove(this.model); }
  collect(p) {
    this.remove(); const col = PICKUP_COL[this.kind];
    switch (this.kind) {
      case 'hp': p.hp = Math.min(p.hpMax, p.hp + Math.round(p.hpMax * 0.35)); Sound.play('heal'); hudFloat(this.pos, '+' + t('health'), col); break;
      case 'shield': p.shield = 40; Sound.play('pickup'); hudFloat(this.pos, t('shield'), col); break;
      case 'score': addScore(250, this.pos); Sound.play('pickup'); break;
      default: p.setWeapon(this.kind, 25); Sound.play('pickup'); hudFloat(this.pos, t(WEAPONS[this.kind].label), col); break;
    }
    for (let i = 0; i < 8; i++) FX.sprite(this.pos, V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(5), 0.4, 0.7, this.kind === 'hp' ? 'cyan' : this.kind === 'score' ? 'yellow' : 'green', 0, 2);
    Hooks.emit('pickupCollected', p, this.kind, this.pos);
  }
}
function dropPickup(pos, force) {
  const r = Math.random(); let kind = null;
  if (force || r < 0.32) { const r2 = Math.random(); kind = r2 < 0.38 ? 'hp' : r2 < 0.56 ? 'score' : r2 < 0.7 ? 'shield' : pick(['spread', 'hyper', 'rocket']); }
  if (kind) G.pickups.push(new Pickup(pos, kind));
}

// ---------- mission targets (destroyable props) ----------
class Target {
  constructor(kind, pos, rotY = 0, o = {}) {
    this.kind = kind; this.pos = pos.clone(); this.alive = true; this.model = buildTarget(kind); this.model.position.copy(pos); this.model.rotation.y = rotY; if (o.rotX) this.model.rotation.x = o.rotX; if (o.rotZ) this.model.rotation.z = o.rotZ;
    this.r = this.model.userData.radius; if (this.model.userData.hitY) this.pos.y += this.model.userData.hitY; this.hpMax = this.model.userData.hp * (0.8 + 0.2 * D().hp); this.hp = this.hpMax; this.t = rnd(10); this.onDestroy = o.onDestroy || null; this.label = o.label || ''; this.tag = o.tag || kind;
    R3.addActor(this.model); if (o.solid !== false) WB.obstacleSphere(pos, this.r * 0.8); G.targets.push(this);
  }
  update(dt) { this.t += dt; if (this.model.anim) this.model.anim(dt, this.t); }
  hurt(d, by) {
    if (!this.alive) return; this.hp -= d; Hooks.emit('targetHurt', this, d, by); FX.sprite(this.pos.clone().add(V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))), V3(), 0.2, 1, 'orange'); Sound.play('hit_metal', this.pos);
    if (this.hp <= 0) this.destroy();
  }
  destroy() {
    this.alive = false; FX.explode(this.pos, this.kind === 'rack' ? 3.2 : 2.4, 'orange'); addScore(500, this.pos); G.targetsDestroyed = (G.targetsDestroyed || 0) + 1;
    if (this.kind === 'rack') { areaDamage(this.pos, 9, 70, 'p', null); areaDamage(this.pos, 8, 45, 'e', null); shakeNear(this.pos, 6); }
    const m = this.model; m.traverse(o => { if (o.isMesh && o.material && (o.material.emissive || o.material.color) && o !== m) { o.material = MAT.rust; } });
    if (m.userData.lamp) m.userData.lamp.visible = false; if (m.userData.ring) m.userData.ring.visible = false;
    m.rotation.z += rnd(-0.4, 0.4); m.position.y -= 0.6;
    for (let i = 0; i < 6; i++) FX.smoke(this.pos.clone().add(V3(rnd(-1, 1), rnd(0, 2), rnd(-1, 1))), V3(0, 1.5, 0), rnd(2, 4), 2.5);
    Sound.play('objective');
    if (this.onDestroy) this.onDestroy(this);
    Hooks.emit('targetDestroyed', this);
  }
}

// ---------- hazards (turbines) ----------
class Hazard {
  constructor(pos, axis, radius, thickness, speed) {
    this.pos = pos.clone(); this.axis = axis.clone().normalize(); this.r = radius; this.th = thickness; this.speed = speed; this.cool = 0;
    const g = new THREE.Group(); g.position.copy(pos); g.quaternion.setFromUnitVectors(V3(0, 1, 0), this.axis);
    g.add(mesh(GEO.torus(radius + 0.6, 0.6, 8, 32), MAT.darkSteel).rotateX(Math.PI / 2));
    const rotor = new THREE.Group(); g.add(rotor); this.rotor = rotor;
    for (let i = 0; i < 4; i++) { const blade = mesh(new THREE.BoxGeometry(radius * 0.9, 0.25, 2.2), MAT.steel, radius * 0.5, 0, 0); blade.rotation.x = 0.5; const h = new THREE.Group(); h.rotation.y = i * Math.PI / 2; h.add(blade); rotor.add(h); }
    rotor.add(mesh(GEO.cyl(1.2, 1.2, 1.2, 12), MAT.gunmetal)); rotor.add(mesh(GEO.sphere(0.5, 8, 6), MAT.neonRed, 0, 0.8, 0));
    R3.add(g); this.group = g;
  }
  update(dt) {
    this.rotor.rotation.y += dt * this.speed; this.cool -= dt;
    for (const p of livingPlayers()) { _v1.subVectors(p.pos, this.pos); const along = _v1.dot(this.axis); const radial = _v2.copy(_v1).addScaledVector(this.axis, -along).length(); if (Math.abs(along) < this.th + p.r && radial < this.r + p.r * 0.5) { p.hurt(16 * D().dmg, this.pos); p.vel.addScaledVector(this.axis, Math.sign(along || 1) * 25); FX.sprite(p.pos, V3(), 0.3, 2, 'orange', 0, 0); } }
    for (const e of G.enemies) { if (e.dead || e.static) continue; _v1.subVectors(e.pos, this.pos); const along = _v1.dot(this.axis); const radial = _v2.copy(_v1).addScaledVector(this.axis, -along).length(); if (Math.abs(along) < this.th + e.r && radial < this.r) { e.hurt(40, null, null); } }
  }
}

