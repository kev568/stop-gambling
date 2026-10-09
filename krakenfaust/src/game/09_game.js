// ---- 09_game.js ----
// ============================================================
//  Game: screens, menus, HUD, mission runner, loop, export, boot
// ============================================================
const UI_COL = { bone: '#e8e2d2', dim: 'rgba(232,226,210,0.6)', sonar: '#39d4ff', red: '#ff3b2f', amber: '#ffb347', panel: 'rgba(8,14,18,0.78)', line: 'rgba(57,212,255,0.35)' };
const Screens = {}; let menuStack = [];
function objText(def) { if (!def) return ''; if (typeof def.objective === 'string') return t(def.objective); const tx = MTEXT[G.mission.id]; return tx ? L(tx.objectives[def.objective]) : ''; }
function missionName(m) { return m.horde ? t('horde') : L(MTEXT[m.id].name); }
function setState(name, arg) { const prev = Screens[G.state]; if (prev && prev.leave) prev.leave(); G.state = name; const s = Screens[name]; if (s && s.enter) s.enter(arg); Input.endFrame(); }

// ---------- 2D UI helpers ----------
function panel(c, x, y, w, h, o = {}) {
  c.save(); c.fillStyle = o.fill || UI_COL.panel; rr(c, x, y, w, h, 4); c.fill();
  c.strokeStyle = o.line || UI_COL.line; c.lineWidth = 1.5; rr(c, x, y, w, h, 4); c.stroke();
  c.strokeStyle = o.accent || UI_COL.sonar; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 14); c.lineTo(x, y + 2); c.lineTo(x + 12, y + 2); c.moveTo(x + w - 12, y + h - 2); c.lineTo(x + w, y + h - 2); c.lineTo(x + w, y + h - 14); c.stroke();
  c.restore();
}
function heading(c, s, x, y, size = 40, color = UI_COL.bone) { text(c, s.toUpperCase(), x, y, { font: FD(size), color, shadow: 'rgba(57,212,255,0.35)', blur: 18 }); }
function label(c, s, x, y, o = {}) { text(c, s.toUpperCase(), x, y, Object.assign({ font: FU(14, 700), color: UI_COL.dim }, o)); }
function bar(c, x, y, w, h, k, col, bg = 'rgba(255,255,255,0.12)') { c.fillStyle = bg; rr(c, x, y, w, h, 2); c.fill(); if (k > 0) { c.fillStyle = col; rr(c, x, y, Math.max(2, w * clamp(k, 0, 1)), h, 2); c.fill(); } }
function drawPortrait(c, id, x, y, r, tm) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = 'rgba(6,24,34,0.95)'; c.fill(); c.clip();
  c.translate(x, y + r * 0.25); c.scale(r / 42, r / 42); drawCreature(c, id, tm || G.time, -0.35, 0, 0); c.restore();
  c.strokeStyle = CHARS[id].color.light; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
}
function drawRadioIcon(c, x, y, r, hostile) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = hostile ? 'rgba(40,10,10,0.95)' : 'rgba(10,22,30,0.95)'; c.fill();
  c.strokeStyle = hostile ? UI_COL.red : UI_COL.sonar; c.lineWidth = 2; c.stroke();
  c.lineWidth = 2.5; for (let i = 1; i <= 3; i++) { c.beginPath(); c.arc(x, y + r * 0.35, r * 0.22 * i, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); }
  c.beginPath(); c.arc(x, y + r * 0.35, r * 0.08, 0, TAU); c.fillStyle = c.strokeStyle; c.fill();
  if (hostile) drawEmblem(c, x + r * 0.55, y - r * 0.55, r * 0.3, { bg: '#1a0a0a', fg: '#ff6a5a' });
  c.restore();
}
class Menu {
  constructor(items, o = {}) { this.items = items; this.sel = 0; this.x = o.x ?? 80; this.y = o.y ?? 210; this.w = o.w ?? 380; this.lineH = o.lineH ?? 42; this.onBack = o.onBack; this.font = o.font || FU(26, 600); this.visible = items; }
  update() {
    const items = this.items.filter(i => !(i.hidden && i.hidden())); this.visible = items; if (!items.length) return;
    this.sel = clamp(this.sel, 0, items.length - 1);
    if (Input.menuUp()) { this.sel = (this.sel - 1 + items.length) % items.length; Sound.play('ui_move'); }
    if (Input.menuDown()) { this.sel = (this.sel + 1) % items.length; Sound.play('ui_move'); }
    const mx = Input.mouse.x, my = Input.mouse.y, recent = G.time - Input.mouse.moved < 0.4;
    items.forEach((it, i) => { const yy = this.y + i * this.lineH; if (mx >= this.x - 12 && mx <= this.x + this.w + 12 && my >= yy - this.lineH * 0.72 && my <= yy + this.lineH * 0.28) { if (recent) this.sel = i; if (Input.mouse.clicked) this.activate(it, it.adjust ? (mx < this.x + this.w * 0.55 ? -1 : 1) : 1); } });
    const it = items[this.sel];
    if (Input.confirm()) this.activate(it, 1);
    if (it && it.adjust) { if (Input.menuLeft()) { it.adjust(-1); Sound.play('ui_move'); } if (Input.menuRight()) { it.adjust(1); Sound.play('ui_move'); } }
    if (Input.back() && this.onBack) { Sound.play('ui_back'); this.onBack(); }
  }
  activate(it, dir) {
    if (!it) return; if (it.disabled && it.disabled()) { Sound.play('ui_back'); toast(t('unlockHint'), 2); return; }
    if (it.adjust && !it.action) { it.adjust(dir || 1); Sound.play('ui_move'); return; }
    if (it.action) { Sound.play('ui_ok'); it.action(); }
  }
  draw(c) {
    const items = this.visible;
    items.forEach((it, i) => {
      const yy = this.y + i * this.lineH, sel = i === this.sel, dis = it.disabled && it.disabled();
      const col = dis ? 'rgba(232,226,210,0.3)' : sel ? UI_COL.sonar : UI_COL.bone;
      if (sel) { c.fillStyle = 'rgba(57,212,255,0.08)'; rr(c, this.x - 10, yy - this.lineH * 0.7, this.w + 20, this.lineH * 0.92, 3); c.fill(); c.fillStyle = UI_COL.sonar; c.fillRect(this.x - 10, yy - this.lineH * 0.7, 3, this.lineH * 0.92); }
      text(c, typeof it.label === 'function' ? it.label() : it.label, this.x + 6, yy, { font: this.font, color: col });
      if (it.value) { const v = it.value(); text(c, (it.adjust && sel ? '‹ ' : '') + v + (it.adjust && sel ? ' ›' : ''), this.x + this.w, yy, { font: this.font, color: sel ? UI_COL.bone : UI_COL.dim, align: 'right' }); }
      if (it.hint && sel) text(c, it.hint(), this.x + 6, yy + 18, { font: FU(14), color: UI_COL.dim });
    });
  }
}
function drawMenuBackdrop(c) { // darken the left side so menus read over the live scene
  const g = c.createLinearGradient(0, 0, 620, 0); g.addColorStop(0, 'rgba(2,10,16,0.88)'); g.addColorStop(0.75, 'rgba(2,10,16,0.5)'); g.addColorStop(1, 'rgba(2,10,16,0)'); c.fillStyle = g; c.fillRect(-400, -200, 1020, UH + 400);
}
function drawLogo(c, x, y, size) {
  text(c, 'KRAKENFAUST', x, y, { font: FD(size), color: '#f0e9d8', shadow: 'rgba(57,212,255,0.55)', blur: size * 0.5 });
  c.fillStyle = UI_COL.red; c.fillRect(x, y + size * 0.14, size * 5.2, Math.max(2, size * 0.06));
}
function drawControlsHelp(c, x, y, w) {
  let yy = y; for (const k of ['ctrlKeys', 'ctrlPad', 'ctrlTouch']) { yy = wrapText(c, t(k), x, yy, w, 20, { font: FU(16), color: UI_COL.dim }) + 8; }
  return yy;
}
function drawVersionLine(c) { text(c, 'v' + VERSION + ' · ' + (G.electron ? 'Desktop' : 'Web') + ' · ' + LANG_NAMES[G.lang], UW - 20, UH - 14, { font: FU(13), color: UI_COL.dim, align: 'right' }); }

// ---------- title diorama (3D background for menus) ----------
const Title = {
  heroes: [], cam: null, t: 0, built: false,
  build() {
    R3.clearWorld(); R3.setPalette(MISSIONS[0].pal); G.enemies = []; G.targets = []; G.hazards = []; G.pickups = []; G.lasers = []; G.boss = null; Proj.reset();
    R3.world.bounds = { minX: -120, maxX: 120, minY: 0, maxY: 60, minZ: -120, maxZ: 120 };
    const hf = (x, z) => 6 * WB.noise2(x * 0.02, z * 0.02, 1) + 2 * WB.noise2(x * 0.08, z * 0.08, 4) - 1;
    WB.terrain(260, 60, hf, (x, z, h, col) => { const k = clamp((h + 5) / 12, 0, 1); col.setRGB(0.42 + k * 0.25, 0.5 + k * 0.2, 0.46 + k * 0.1); });
    const r = mulberry(5); for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 220, z = (r() - 0.5) * 220; if (Math.hypot(x, z) < 18) continue; const s = 1.5 + r() * 4; WB.rock(x, hf(x, z) + s * 0.3, z, s, i + 500); }
    for (let i = 0; i < 50; i++) { const x = (r() - 0.5) * 200, z = (r() - 0.5) * 200; WB.coral(x, hf(x, z) - 0.2, z, 0.8 + r() * 1.4); }
    for (let i = 0; i < 30; i++) { const x = (r() - 0.5) * 200, z = (r() - 0.5) * 200; WB.kelp(x, hf(x, z) - 0.3, z, 5 + r() * 6, 3); }
    WB.fortressExterior(0, -4, -200, 0);
    this.heroes = [];
    const ids = ['krake', 'schwert', 'hammer']; const offs = [[0, 10, 0], [-5.5, 9.2, 2.5], [5.5, 8.8, 2.5]];
    ids.forEach((id, i) => { const m = buildFighter(id); m.position.set(offs[i][0], offs[i][1], offs[i][2]); m.rotation.y = Math.PI * 0.15 + i * 0.1; R3.addActor(m); this.heroes.push({ id, m, t: rnd(10) }); });
    if (!this.cam) this.cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1200);
    this.built = true; this.focus = -1;
  },
  update(dt) {
    this.t += dt;
    this.heroes.forEach((h, i) => { h.t += dt; h.m.position.y = [10, 9.2, 8.8][i] + Math.sin(this.t * 0.8 + i) * 0.4; h.m.anim(dt, h.t, { speed: 0, moveDir: V3(), flash: 0, alt: 0 }); h.m.rotation.y = Math.PI * 0.15 + i * 0.1 + Math.sin(this.t * 0.3 + i) * 0.1; if (this.focus >= 0) { const target = this.focus === i ? 1 : 0.35; h.m.scale.setScalar(damp(h.m.scale.x, target === 1 ? 1 : 0.0001 + 0.0001, 4, dt)); h.m.visible = this.focus === i; } else { h.m.visible = true; h.m.scale.setScalar(1); } });
    const cam = this.cam; const a = this.t * 0.08;
    if (this.focus >= 0) { const h = this.heroes[this.focus]; h.m.position.set(2.5, 9, 0); h.m.rotation.y = this.t * 0.5; cam.position.set(2.5 + Math.sin(0.3) * 8, 10.3, Math.cos(0.3) * 8); cam.lookAt(-0.6, 9.4, 0); }
    else { cam.position.set(Math.sin(a) * 15 + 7, 11.5 + Math.sin(this.t * 0.2) * 1.2, Math.cos(a) * 15 + 7); cam.lookAt(1.5, 9.4, -3); }
    R3.update(dt, cam.position); Sound.listener.x = cam.position.x; Sound.listener.y = cam.position.y; Sound.listener.z = cam.position.z;
  },
  views() { return [{ camera: this.cam, x: 0, y: 0, w: view.w, h: view.h }]; }
};

// ---------- screens ----------
function withExtras(base, extras) { return base.concat(extras || []).map((it, i) => ({ it, i })).sort((a, b) => ((a.it.order ?? 60) - (b.it.order ?? 60)) || (a.i - b.i)).map(x => x.it); }
Screens.notice = {
  enter() { this.menu = new Menu([{ label: () => t('noticeOk'), action: () => { G.settings.seenNotice = true; saveSettings(); setState(G.returnTo === 'options' ? 'options' : 'title'); } }], { x: 330, y: 452, w: 300 }); },
  update(dt) { Title.update(dt); this.menu.update(); },
  draw(c) { uiBegin('fit'); c.fillStyle = 'rgba(2,8,12,0.78)'; c.fillRect(-400, -200, UW + 800, UH + 400); panel(c, 230, 70, 500, 420); heading(c, t('noticeTitle'), 262, 125, 34); wrapText(c, t('noticeBody'), 262, 165, 436, 24, { font: FU(19), color: UI_COL.bone }); this.menu.draw(c); drawVersionLine(c); },
  views() { return Title.views(); }
};
Screens.title = {
  enter() {
    if (!Title.built) Title.build(); Title.focus = -1; Sound.setIntensity(0);
    this.menu = new Menu(withExtras([
      { order: 10, label: () => t('continue'), hidden: () => !G.progress.campaign, action: () => { const cpn = G.progress.campaign; G.mode = cpn.mode || 'solo'; G.charIds = cpn.charIds; G.missionIdx = cpn.missionIdx; G.score = cpn.score || 0; G.fromMissionSelect = false; Hooks.emit('campaignLoad', cpn); setState('briefing'); } },
      { order: 20, label: () => t('newGame'), action: () => { G.mode = 'solo'; G.score = 0; G.missionIdx = 0; G.selectIndex = 0; G.fromMissionSelect = false; G.hordeNext = false; setState('select'); } },
      { order: 30, label: () => t('coop'), action: () => { G.mode = 'coop'; G.score = 0; G.missionIdx = 0; G.selectIndex = 0; G.fromMissionSelect = false; G.hordeNext = false; setState('select'); } },
      { order: 40, label: () => t('missions'), action: () => setState('missions') },
      { order: 50, label: () => t('horde'), hint: () => t('hordeDesc') + (G.progress.bestWave ? '  ·  ' + t('bestWave') + ': ' + G.progress.bestWave : ''), action: () => { G.mode = 'solo'; G.score = 0; G.selectIndex = 0; G.hordeNext = true; setState('select'); } },
      { order: 80, label: () => t('options'), action: () => { G.returnTo = 'title'; setState('options'); } },
      { order: 90, label: () => t('credits'), action: () => setState('credits') },
      { order: 99, label: () => t('quit'), hidden: () => !G.electron, action: () => { if (window.kfBridge) window.kfBridge.quit(); } },
    ], Menus.title), { x: 80, y: 250, w: 380, lineH: 38 });
    this.menu.lineH = Math.min(38, Math.floor(270 / Math.max(1, this.menu.items.filter(i => !(i.hidden && i.hidden())).length)));
  },
  update(dt) { Title.update(dt); this.menu.update(); if (Input.jp('F9')) exportStoreAssets(); },
  draw(c) { uiBegin('fit'); drawMenuBackdrop(c); drawLogo(c, 76, 150, 58); text(c, t('tagline'), 80, 186, { font: FU(20), color: UI_COL.dim }); this.menu.draw(c); drawVersionLine(c); if (G.progress.best.some(b => b > 0)) text(c, t('highscore') + ': ' + fmtNum(G.progress.best.reduce((a, b) => a + b, 0)), 80, UH - 20, { font: FU(16), color: UI_COL.dim }); },
  views() { return Title.views(); }
};
Screens.select = {
  enter() {
    this.ids = ['krake', 'schwert', 'hammer']; this.i = this.ids.indexOf(G.charIds[G.selectIndex] || 'krake'); if (this.i < 0) this.i = 0; Title.focus = this.i; this.t = 0;
  },
  leave() { Title.focus = -1; },
  update(dt) {
    Title.update(dt); this.t += dt;
    if (Input.menuLeft()) { this.i = (this.i + 2) % 3; Sound.play('ui_move'); } if (Input.menuRight()) { this.i = (this.i + 1) % 3; Sound.play('ui_move'); }
    // click on cards
    if (Input.mouse.clicked) { for (let k = 0; k < 3; k++) { const x = 60 + k * 150; if (Input.mouse.x >= x && Input.mouse.x <= x + 130 && Input.mouse.y >= 300 && Input.mouse.y <= 470) { if (this.i === k) this.confirm(); else { this.i = k; Sound.play('ui_move'); } } } if (Input.mouse.x >= 60 && Input.mouse.x <= 500 && Input.mouse.y >= 480 && Input.mouse.y <= 520) this.confirm(); }
    Title.focus = this.i;
    if (Input.confirm()) this.confirm();
    if (Input.back()) { Sound.play('ui_back'); if (G.selectIndex > 0) { G.selectIndex--; this.enter(); } else setState('title'); }
  },
  confirm() {
    Sound.play('ui_ok'); G.charIds[G.selectIndex] = this.ids[this.i];
    if (G.mode === 'coop' && G.selectIndex === 0) { G.selectIndex = 1; this.enter(); return; }
    if (G.hordeNext) { G.hordeNext = false; startMission(HORDE); return; }
    if (!G.fromMissionSelect) { G.progress.campaign = Hooks.filter('campaignSave', { mode: G.mode, charIds: G.charIds.slice(), missionIdx: G.missionIdx, score: G.score }); saveProgress(); }
    if (!G.fromMissionSelect && G.missionIdx === 0) Flow.begin('start', { missionIdx: 0 }); else setState('briefing');
  },
  draw(c) {
    uiBegin('fit'); drawMenuBackdrop(c);
    heading(c, t('chooseFighter'), 60, 80, 36); if (G.mode === 'coop') label(c, t(G.selectIndex === 0 ? 'player1' : 'player2'), 60, 108, { color: UI_COL.sonar, font: FU(18, 700) });
    const ch = CHARS[this.ids[this.i]];
    panel(c, 60, 125, 440, 160); text(c, ch.name, 80, 165, { font: FD(30), color: UI_COL.bone }); text(c, L(ch.title), 80, 190, { font: FU(18), color: UI_COL.sonar });
    wrapText(c, L(ch.desc), 80, 216, 400, 20, { font: FU(16), color: UI_COL.dim });
    const stats = [['armor', ch.stats.armor], ['speed', ch.stats.speed], ['firepower', ch.stats.fire]];
    stats.forEach((s, i) => { const y = 244 + i * 13; label(c, t(s[0]), 80, y + 8, { font: FU(12, 700) }); for (let k = 0; k < 5; k++) { c.fillStyle = k < s[1] ? UI_COL.sonar : 'rgba(255,255,255,0.12)'; c.fillRect(170 + k * 16, y, 12, 8); } });
    text(c, t('weapon') + ': ' + L(ch.weaponName) + '   ·   ' + t('special') + ': ' + L(ch.specialName), 300, 252, { font: FU(15, 600), color: UI_COL.bone });
    wrapText(c, L(ch.specialDesc), 300, 272, 190, 16, { font: FU(13), color: UI_COL.dim });
    for (let k = 0; k < 3; k++) { const x = 60 + k * 150, sel = k === this.i; panel(c, x, 300, 130, 170, { line: sel ? UI_COL.sonar : UI_COL.line, accent: sel ? UI_COL.sonar : 'rgba(57,212,255,0.3)', fill: sel ? 'rgba(10,30,40,0.85)' : UI_COL.panel }); drawPortrait(c, this.ids[k], x + 65, 370, 44, this.t); text(c, CHARS[this.ids[k]].name, x + 65, 448, { font: FU(18, 700), color: sel ? UI_COL.sonar : UI_COL.bone, align: 'center' }); }
    c.fillStyle = UI_COL.sonar; rr(c, 60, 482, 440, 36, 3); c.fill(); text(c, t('confirm').toUpperCase(), 280, 507, { font: FU(20, 700), color: '#041620', align: 'center' });
    drawVersionLine(c);
  },
  views() { return Title.views(); }
};
Screens.missions = {
  enter() {
    const items = MISSIONS.map((m, i) => ({ label: () => (i + 1) + '. ' + L(MTEXT[m.id].name) + (i >= G.progress.unlocked ? '  ·  ' + t('locked') : ''), value: () => G.progress.best[i] ? t('best') + ' ' + fmtNum(G.progress.best[i]) : '', disabled: () => i >= G.progress.unlocked, action: () => { G.mode = 'solo'; G.missionIdx = i; G.score = 0; G.selectIndex = 0; G.fromMissionSelect = true; setState('select'); } }));
    items.push({ label: () => t('back'), action: () => setState('title') });
    this.menu = new Menu(items, { x: 80, y: 150, w: 520, lineH: 34, font: FU(23, 600), onBack: () => setState('title') });
  },
  update(dt) { Title.update(dt); this.menu.update(); },
  draw(c) { uiBegin('fit'); drawMenuBackdrop(c); heading(c, t('missions'), 80, 100, 36); this.menu.draw(c); const i = clamp(this.menu.sel, 0, MISSIONS.length - 1); if (this.menu.sel < MISSIONS.length) wrapText(c, L(MTEXT[MISSIONS[i].id].sub), 80, 470, 500, 20, { font: FU(16), color: UI_COL.dim }); drawVersionLine(c); },
  views() { return Title.views(); }
};
Screens.options = {
  enter() {
    const back = () => { saveSettings(); setState(G.returnTo === 'pause' ? 'play' : 'title'); if (G.returnTo === 'pause') G.paused = true; };
    const langIdx = () => LANG_ORDER.indexOf(G.settings.lang);
    const diffs = ['easy', 'normal', 'hard'], quals = ['low', 'medium', 'high', 'ultra'];
    const cyc = (arr, cur, d) => arr[(arr.indexOf(cur) + d + arr.length) % arr.length];
    this.menu = new Menu([
      { label: () => t('language'), value: () => LANG_NAMES[G.settings.lang], adjust: (d) => { G.settings.lang = LANG_ORDER[(langIdx() + d + LANG_ORDER.length) % LANG_ORDER.length]; G.lang = G.settings.lang; } },
      { label: () => t('difficulty'), value: () => t(G.settings.diff), adjust: (d) => { G.settings.diff = cyc(diffs, G.settings.diff, d); } },
      { label: () => t('quality'), value: () => t(G.settings.quality), adjust: (d) => { G.settings.quality = cyc(quals, G.settings.quality, d); applyQuality(); } },
      { label: () => t('fov'), value: () => G.settings.fov + '°', adjust: (d) => { G.settings.fov = clamp(G.settings.fov + d * 5, 60, 100); } },
      { label: () => t('sensitivity'), value: () => G.settings.sens.toFixed(1), adjust: (d) => { G.settings.sens = clamp(Math.round((G.settings.sens + d * 0.1) * 10) / 10, 0.3, 3); } },
      { label: () => t('invertY'), value: () => t(G.settings.invertY ? 'on' : 'off'), adjust: () => { G.settings.invertY = !G.settings.invertY; } },
      { label: () => t('music'), value: () => G.settings.music + '%', adjust: (d) => { G.settings.music = clamp(G.settings.music + d * 10, 0, 100); Sound.applyVolumes(); } },
      { label: () => t('sfx'), value: () => G.settings.sfx + '%', adjust: (d) => { G.settings.sfx = clamp(G.settings.sfx + d * 10, 0, 100); Sound.applyVolumes(); } },
      { label: () => t('shake'), value: () => t(G.settings.shake ? 'on' : 'off'), adjust: () => { G.settings.shake = !G.settings.shake; } },
      { label: () => t('showFps'), value: () => t(G.settings.showFps ? 'on' : 'off'), adjust: () => { G.settings.showFps = !G.settings.showFps; } },
      { label: () => t('fullscreen'), action: () => toggleFullscreen() },
      { label: () => t('contentNotice'), action: () => { G.returnTo = 'options'; setState('notice'); } },
      { label: () => t('storeAssets'), hidden: () => !!window.claude && !window.kfBridge, action: () => exportStoreAssets() },
      { label: () => t('back'), action: back },
    ], { x: 80, y: 120, w: 440, lineH: 27, font: FU(21, 600), onBack: back });
  },
  update(dt) { if (G.returnTo !== 'pause') Title.update(dt); this.menu.update(); },
  draw(c) { uiBegin('fit'); drawMenuBackdrop(c); heading(c, t('options'), 80, 80, 34); this.menu.draw(c); panel(c, 580, 100, 350, 330); label(c, t('controls'), 600, 130, { color: UI_COL.sonar }); drawControlsHelp(c, 600, 158, 310); drawVersionLine(c); },
  views() { return G.returnTo === 'pause' ? playViews() : Title.views(); }
};
Screens.credits = {
  enter() { this.menu = new Menu([{ label: () => t('back'), action: () => setState('title') }], { x: 80, y: 500, w: 200, onBack: () => setState('title') }); },
  update(dt) { Title.update(dt); this.menu.update(); },
  draw(c) { uiBegin('fit'); drawMenuBackdrop(c); heading(c, t('storyTitle'), 80, 70, 30); let y = wrapText(c, t('storyBody'), 80, 100, 520, 20, { font: FU(16), color: UI_COL.bone }); heading(c, t('credits'), 80, y + 26, 22); wrapText(c, t('creditsBody'), 80, y + 50, 520, 19, { font: FU(15), color: UI_COL.dim }); this.menu.draw(c); drawVersionLine(c); },
  views() { return Title.views(); }
};
Screens.briefing = {
  enter() {
    this.m = MISSIONS[G.missionIdx]; this.tx = MTEXT[this.m.id]; this.t = 0; Sound.setIntensity(0);
    this.menu = new Menu([{ label: () => t('dive'), action: () => startMission(G.missionIdx) }, { label: () => t('back'), action: () => setState('title') }], { x: 80, y: 440, w: 300, onBack: () => setState('title') });
    if (!Title.built) Title.build();
  },
  update(dt) { Title.update(dt); this.t += dt; this.menu.update(); },
  draw(c) {
    uiBegin('fit'); drawMenuBackdrop(c);
    label(c, t('mission') + ' ' + (G.missionIdx + 1) + ' / ' + MISSIONS.length, 80, 70, { color: UI_COL.sonar, font: FU(16, 700) });
    heading(c, L(this.tx.name), 80, 112, 40); text(c, L(this.tx.sub), 80, 140, { font: FU(20), color: UI_COL.dim });
    label(c, t('briefing'), 80, 180, {});
    const full = L(this.tx.brief); const n = Math.min(full.length, Math.floor(this.t * 60)); wrapText(c, full.slice(0, n), 80, 206, 500, 22, { font: FU(17), color: UI_COL.bone });
    label(c, t('objective'), 80, 340, {}); this.tx.objectives.forEach((o, i) => { text(c, (i + 1) + '.  ' + L(o), 80, 366 + i * 22, { font: FU(16, 600), color: UI_COL.bone }); });
    this.menu.draw(c);
    const ids = G.mode === 'coop' ? G.charIds.slice(0, 2) : [G.charIds[0]]; ids.forEach((id, i) => { drawPortrait(c, id, 860 - i * 90, 90, 34, this.t); text(c, CHARS[id].name, 860 - i * 90, 142, { font: FU(14, 700), color: UI_COL.dim, align: 'center' }); });
    drawVersionLine(c);
  },
  views() { return Title.views(); }
};
Screens.play = {
  enter() { Input.lockFailed = false; },
  leave() { Input.releaseLock(); },
  update(dt) { updatePlay(dt); },
  draw(c) { drawPlayHUD(c); },
  views() { return playViews(); }
};
Screens.stats = {
  enter(arg) {
    this.t = 0; this.data = arg; Sound.setIntensity(0); Sound.play('clear'); Input.releaseLock();
    const last = G.missionIdx >= MISSIONS.length - 1; const horde = !!arg.horde;
    const items = horde ? [{ label: () => t('horde'), action: () => { G.hordeNext = false; startMission(HORDE); } }] : [{ label: () => last ? t('ending') : t('nextMission'), action: () => { if (last) setState('ending'); else { G.missionIdx++; if (!G.fromMissionSelect) { G.progress.campaign = Hooks.filter('campaignSave', { mode: G.mode, charIds: G.charIds.slice(), missionIdx: G.missionIdx, score: G.score }); saveProgress(); } if (G.fromMissionSelect) setState('briefing'); else Flow.begin('between', { missionIdx: G.missionIdx, prev: MISSIONS[G.missionIdx - 1] }); } } }];
    items.push({ label: () => t('tomenu'), action: () => { Title.build(); setState('title'); } });
    this.menu = new Menu(Hooks.filter('statsMenu', items, arg), { x: 80, y: 440, w: 300 });
    this.endLines = horde || MISSIONS[G.missionIdx].id === 'core' ? [] : (MTEXT[MISSIONS[G.missionIdx].id].dialogue.end || []);
  },
  update(dt) { this.t += dt; updateWorldOnly(dt); this.menu.update(); },
  draw(c) {
    uiBegin('fit'); drawMenuBackdrop(c); const d = this.data;
    label(c, d.horde ? t('horde') : L(MTEXT[MISSIONS[G.missionIdx].id].name), 80, 70, { color: UI_COL.sonar, font: FU(16, 700) }); heading(c, d.horde ? t('hordeOver') : t('missionClear'), 80, 115, 40);
    const rows = d.horde ? [[t('wave'), d.wave], [t('time'), fmtTime(d.time)], [t('kills'), d.kills], [t('accuracy'), Math.round(d.acc * 100) + ' %'], [t('bestWave'), Math.max(d.wave, G.progress.bestWave || 0)], [t('score'), fmtNum(d.scoreMission)], [t('total'), fmtNum(G.score)]] : [[t('time'), fmtTime(d.time)], [t('kills'), d.kills], [t('accuracy'), Math.round(d.acc * 100) + ' %'], [t('deaths'), d.deaths], [t('bonus'), '+' + fmtNum(d.bonus)], [t('score'), fmtNum(d.scoreMission)], [t('total'), fmtNum(G.score)]];
    rows.forEach((r, i) => { const y = 160 + i * 28, show = this.t > i * 0.25; if (!show) return; text(c, r[0], 80, y, { font: FU(20), color: UI_COL.dim }); text(c, String(r[1]), 400, y, { font: FU(20, 700), color: i >= 5 ? UI_COL.sonar : UI_COL.bone, align: 'right' }); });
    if (d.noDeath && this.t > 2) text(c, '★ ' + t('noDeathBonus'), 80, 370, { font: FU(18, 700), color: UI_COL.amber });
    if (d.record && this.t > 2.3) text(c, t('newRecord'), 80, 396, { font: FU(18, 700), color: UI_COL.sonar });
    if (this.endLines.length && this.t > 1.5) { panel(c, 560, 110, 370, 130); drawRadioIcon(c, 600, 150, 24, false); text(c, t('speakerFalk'), 640, 146, { font: FU(16, 700), color: UI_COL.sonar }); wrapText(c, L(this.endLines[0]), 640, 170, 270, 19, { font: FU(15), color: UI_COL.bone }); }
    this.menu.draw(c); drawVersionLine(c);
  },
  views() { return playViews(); }
};
Screens.ending = {
  enter() { this.t = 0; Sound.setIntensity(0); this.menu = new Menu([{ label: () => t('tomenu'), action: () => { Title.build(); setState('title'); } }], { x: 330, y: 500, w: 300 }); G.progress.campaign = null; saveProgress(); },
  update(dt) { this.t += dt; updateWorldOnly(dt); if (Math.random() < dt * 2 && G.players[0]) FX.explode(G.players[0].pos.clone().add(V3(rnd(-40, 40), rnd(-10, 20), rnd(-40, 40))), rnd(1, 2.5), 'orange', true); if (this.t > 6) this.menu.update(); },
  draw(c) {
    uiBegin('fit'); c.fillStyle = `rgba(2,6,10,${clamp(this.t / 3, 0, 0.85)})`; c.fillRect(-400, -200, UW + 800, UH + 400);
    heading(c, t('victory'), UW / 2 - 300, 110, 42); c.textAlign = 'left';
    const lines = [t('endText1'), t('endText2'), t('endText3')]; lines.forEach((l, i) => { const a = clamp((this.t - 1.5 - i * 2.2) / 1.2, 0, 1); if (a <= 0) return; c.save(); c.globalAlpha = a; wrapText(c, l, 180, 180 + i * 70, 600, 24, { font: FU(21), color: UI_COL.bone }); c.restore(); });
    if (this.t > 8.5) { text(c, t('thanks'), UW / 2, 420, { font: FD(26), color: UI_COL.sonar, align: 'center' }); text(c, t('total') + ': ' + fmtNum(G.score), UW / 2, 455, { font: FU(20, 700), color: UI_COL.bone, align: 'center' }); }
    if (this.t > 6) this.menu.draw(c); drawVersionLine(c);
  },
  views() { return playViews(); }
};

// ---------- settings / progress ----------
function saveSettings() { Store.set('settings', G.settings); }
function saveProgress() { Store.set('progress', G.progress); }
function applyQuality() { R3.init(); resize(); }
function toggleFullscreen() { try { if (window.kfBridge && window.kfBridge.toggleFullscreen) { window.kfBridge.toggleFullscreen(); return; } if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* unsupported */ } }

// ---------- mission runner ----------
function startMission(idx) {
  const m = typeof idx === 'object' ? idx : MISSIONS[idx]; G.missionIdx = typeof idx === 'object' ? -1 : idx; G.mission = m; G.runId = (G.runId || 0) + 1; if (m.horde) G.score = 0;
  R3.clearWorld(); G.enemies = []; G.targets = []; G.hazards = []; G.pickups = []; G.lasers = []; G.boss = null; G.dialog = []; G.dialogT = 0; G.floats = []; Proj.reset();
  G.kills = 0; G.shots = 0; G.hits = 0; G.deaths = 0; G.combo = 0; G.levelTime = 0; G.ink = 0; G.scoreAtStart = G.score; G.targetsDestroyed = 0; G.bossIntro = 0; G.escapeT = 0; G.meltdown = 0; G.hordeEndT = 0; G.hordeWave = 0;
  R3.setPalette(m.pal); R3.currentRays = m.pal.rays;
  m.build();
  // players
  for (const p of G.players) if (p.model) R3.actorGroup.remove(p.model);
  G.players = [];
  const n = G.mode === 'coop' ? 2 : 1;
  for (let i = 0; i < n; i++) {
    let src; if (i === 0) src = G.settings.p1pad && Input.connectedPads() > 0 ? new PadSource(0) : (G.isTouch ? new TouchSource() : new KBMSource()); else src = new PadSource(G.settings.p1pad ? 1 : 0);
    const p = new Player(G.charIds[i] || 'krake', src, i); const s = R3.world.start; p.spawnAt(s.pos.clone().add(V3(i * 5 - (n - 1) * 2.5, 0, 0)), s.yaw); G.players.push(p);
  }
  Hooks.emit('playersSpawned', G.players, m);
  G.phaseIdx = -1; nextPhase();
  Sound.setIntensity(1); setState('play'); Input.releaseLock(); toast(missionName(m), 3);
  Hooks.emit('missionStart', m);
}
function phaseTargets(ph) { return G.targets.filter(tg => tg.tag === ph.tag); }
function nextPhase() {
  const m = G.mission; G.phaseIdx++;
  if (G.phaseIdx >= m.phases.length) { missionComplete(); return; }
  const def = m.phases[G.phaseIdx];
  const ph = G.phase = { def, t: 0, spawnT: def.defenders ? def.defenders.delay : 0, done: false, waveCount: 0, timer: def.timer || 0, markers: [], holdT: def.duration || 0, mineT: 0, groupIdx: 0, groupT: 0 };
  const alive = livingPlayers(); const cp = alive.length ? alive[0].pos.clone() : (G.players[0] ? G.players[0].pos.clone() : R3.world.start.pos.clone());
  const h = R3.world.heightAt(cp.x, cp.z); cp.y = clamp(cp.y, h + 4, R3.world.ceilAt(cp.x, cp.z) - 4); G.checkpoint = { pos: cp, yaw: alive.length ? alive[0].yaw : R3.world.start.yaw };
  if (def.type === 'wave') { spawnWaveGroup(ph); }
  if (def.type === 'boss') { const c = R3.world.bossCenter || V3(0, 20, 0); const start = m.id === 'docks' ? V3(c.x, 60, c.z - 30) : m.id === 'core' ? V3(c.x, c.y, c.z - 110) : m.id === 'sonar' ? V3(c.x - 110, c.y + 14, c.z + 40) : V3(c.x + 120, c.y + 10, c.z - 60); G.boss = new Boss(m.boss, start, { center: c }); G.bossIntro = 3.2; Sound.play('alarm'); Sound.setIntensity(2); }
  if (def.type === 'horde') { ph.wave = 0; ph.restT = 5; ph.active = false; }
  if (def.music) Sound.setIntensity(def.music);
  if (def.onStart) def.onStart();
  const runId = G.runId;
  if (def.dialogue && MTEXT[m.id]) { const lines = MTEXT[m.id].dialogue[def.dialogue]; if (lines && lines.length) Timers.after(def.type === 'boss' ? 2.5 : 1.2, () => { if (G.runId === runId && (G.state === 'play' || G.paused)) say(lines); }); }
  if (G.phaseIdx > 0) { toast(t('objective') + ': ' + objText(def), 4); Sound.play('objective'); }
  Hooks.emit('phaseStart', def, G.phaseIdx, ph);
}
function spawnWaveGroup(ph) {
  const def = ph.def; if (ph.groupIdx >= def.groups.length) return;
  const grp = def.groups[ph.groupIdx++]; const p = livingPlayers()[0] || G.players[0]; const c = p ? p.pos : V3(0, 10, 0);
  for (const ty of grp) { const pos = ringPos(c, rnd(38, 55), c.y + rnd(-6, 12)); if (ty === 'jetleader') { const e = spawnEnemy('jet', pos, { wave: G.phaseIdx, hpMul: 4 }); e.leader = true; } else spawnEnemy(ty, pos, { wave: G.phaseIdx, hpMul: def.hpMul || 1 }); }
  ph.groupT = 6;
}
function phaseEnemiesAlive() { return G.enemies.filter(e => !e.dead && e.wave === G.phaseIdx).length; }
function updatePhase(dt) {
  const ph = G.phase; if (!ph || ph.done === 'wait') return; const def = ph.def; ph.t += dt;
  // trickle defenders
  if (def.defenders && ph.done !== true) {
    ph.spawnT -= dt;
    const dd = def.defenders; const active = G.enemies.filter(e => !e.dead && !e.static).length;
    if (ph.spawnT <= 0 && active < dd.cap) {
      ph.spawnT = dd.every; const ty = dd.types[ph.waveCount++ % dd.types.length];
      const pl = livingPlayers()[0] || G.players[0]; const c = pl ? pl.pos : V3(0, 10, 0);
      let pos; if (dd.from && R3.world.spawns[dd.from]) { pos = pick(R3.world.spawns[dd.from]).clone(); } else pos = ringPos(c, rnd(42, 60), c.y + rnd(-6, 12));
      spawnEnemy(ty, pos, { wave: -1 });
    }
  }
  ph.markers = [];
  if (ph.done !== true) switch (def.type) {
    case 'destroy': { const tg = phaseTargets(def); const need = def.count || tg.length; const got = tg.filter(x => !x.alive).length; ph.markers = tg.filter(x => x.alive).map(x => x.pos); ph.progress = Math.min(got, need) + ' / ' + need; if (tg.length && got >= need) ph.done = true; break; }
    case 'horde': {
      if (!ph.active) { ph.restT -= dt; ph.progress = t('wave') + ' ' + (ph.wave + 1) + '  ·  ' + Math.ceil(Math.max(0, ph.restT)); if (ph.restT <= 0) { ph.wave++; G.hordeWave = ph.wave; hordeSpawn(ph.wave); ph.active = true; toast(t('wave') + ' ' + ph.wave, 2.5); Sound.play('alarm'); Sound.setIntensity(ph.wave % 5 === 0 ? 2 : 1); } }
      else { const n = phaseEnemiesAlive(); ph.progress = t('wave') + ' ' + ph.wave + '  ·  ' + n; ph.markers = G.enemies.filter(e => !e.dead && e.wave === G.phaseIdx).slice(0, 6).map(e => e.pos); if (n === 0) { ph.active = false; ph.restT = 6; addScore(300 * ph.wave); toast(t('nextWaveIn') + ' 6', 2); for (let i = 0; i < 2; i++) dropPickup(G.players[0].pos.clone().add(V3(rnd(-6, 6), 3, rnd(-6, 6))), true); } }
      break;
    }
    case 'wave': { if (ph.groupIdx < def.groups.length) { ph.groupT -= dt; if (ph.groupT <= 0 || phaseEnemiesAlive() <= 1) spawnWaveGroup(ph); } const n = phaseEnemiesAlive(); ph.progress = String(n); ph.markers = G.enemies.filter(e => !e.dead && e.wave === G.phaseIdx).slice(0, 6).map(e => e.pos); if (ph.groupIdx >= def.groups.length && n === 0) ph.done = true; break; }
    case 'boss': { if (G.boss && G.boss.dead) ph.done = true; else if (G.boss) ph.markers = G.boss.state === 'enter' ? [G.boss.pos] : []; break; }
    case 'hold': { ph.holdT -= dt; ph.progress = fmtTime(Math.max(0, ph.holdT)); if (ph.holdT <= 0) { ph.done = true; if (def.onDone) def.onDone(); } break; }
    case 'reach': {
      const ex = R3.world[def.target]; ph.markers = [ex];
      if (def.timer) { ph.timer -= dt; G.escapeT = ph.timer; if (ph.timer <= 0) { for (const p of livingPlayers()) { p.inv = 0; p.hurt(9999, p.pos); } ph.timer = def.timer; } }
      if (def.mineStorm) { ph.mineT -= dt; if (ph.mineT <= 0) { ph.mineT = 1.4; const mines = G.enemies.filter(e => !e.dead && e.type === 'mine'); if (mines.length) { const mn = pick(mines); mn.hp = 0; mn.die(true); } for (const p of livingPlayers()) p.shake = Math.max(p.shake, 1.5); } }
      if (def.rackStorm) { ph.mineT -= dt; if (ph.mineT <= 0) { ph.mineT = 5; const racks = G.targets.filter(x => x.alive && x.kind === 'rack'); if (racks.length) pick(racks).destroy(); else FX.explode(V3(rnd(-60, 60), rnd(4, 24), rnd(-60, 60)), rnd(1.5, 3), 'orange'); for (const p of livingPlayers()) p.shake = Math.max(p.shake, 2); } }
      if (def.meltdown) { G.meltdown += dt; if (Math.random() < dt * 1.5) { FX.explode(V3(rnd(-70, 70), rnd(5, 55), rnd(-70, 70)), rnd(1, 2.4), pick(['orange', 'red', 'green']), Math.random() < 0.5); } for (const p of livingPlayers()) p.shake = Math.max(p.shake, 0.8 + Math.sin(G.time * 7) * 0.5); if (R3.world.coreLight) R3.world.coreLight.intensity = 2.5 + Math.sin(G.time * 12) * 2; if (R3.world.core) R3.world.core.material.emissiveIntensity = 1 + Math.sin(G.time * 9) * 0.8; }
      for (const p of livingPlayers()) if (p.pos.distanceTo(ex) < def.radius) ph.done = true;
      break;
    }
  }
  if (ph.done === true) { toast(t('objectiveDone'), 2.5); Sound.play('objective'); addScore(800); const runId = G.runId; Timers.after(1.4, () => { if (G.runId === runId && G.phase === ph && G.state === 'play') nextPhase(); }); ph.done = 'wait'; Hooks.emit('phaseDone', def, G.phaseIdx, ph); }
}
function onBossDefeated(b) { addScore(3000, b.pos); G.flash = 0.8; Hooks.emit('bossDefeated', b); }
function hordeSpawn(n) {
  const pool = ['drone', 'diver', 'diver']; if (n >= 2) pool.push('drone', 'jet'); if (n >= 4) pool.push('heavy'); if (n >= 6) pool.push('jet', 'heavy'); if (n >= 9) pool.push('heavy', 'jetleader');
  const count = 3 + Math.floor(n * 1.4); const types = []; for (let i = 0; i < count; i++) types.push(pick(pool)); if (n % 5 === 0) types.push('heavy', 'heavy', 'jetleader');
  const p = livingPlayers()[0] || G.players[0]; const c = p ? p.pos : V3(0, 10, 0);
  const runId = G.runId;
  types.forEach((ty, i) => { Timers.after(i * 0.35, () => { if (G.runId !== runId || G.state !== 'play' || !G.phase || G.phase.def.type !== 'horde') return; const pos = ringPos(c, rnd(40, 60), c.y + rnd(-6, 12)); spawnEnemy(ty, pos, { wave: G.phaseIdx, hpMul: 1 + n * 0.05 }); }); });
}
function hordeEnd() {
  const wave = G.hordeWave || 0; const best = G.progress.bestWave || 0; const record = wave > best; if (record) G.progress.bestWave = wave; if (G.score > (G.progress.bestHorde || 0)) G.progress.bestHorde = G.score; saveProgress();
  const data = { horde: true, wave, time: G.levelTime, kills: G.kills, acc: G.shots ? G.hits / G.shots : 0, deaths: G.deaths, bonus: 0, scoreMission: G.score, noDeath: false, record };
  Hooks.emit('missionEnd', data); setState('stats', data);
}
function missionComplete() {
  const m = G.mission; if (m.horde) { hordeEnd(); return; } const time = G.levelTime, acc = G.shots ? G.hits / G.shots : 0;
  while (G.progress.best.length < MISSIONS.length) G.progress.best.push(0);
  let bonus = Math.max(0, Math.round((600 - time) * 4)) + Math.round(acc * 1500); const noDeath = G.deaths === 0; if (noDeath) bonus += 2000;
  G.score += bonus; const scoreMission = G.score - G.scoreAtStart;
  const record = scoreMission > (G.progress.best[G.missionIdx] || 0); if (record) G.progress.best[G.missionIdx] = scoreMission;
  G.progress.unlocked = Math.max(G.progress.unlocked, Math.min(MISSIONS.length, G.missionIdx + 2)); saveProgress();
  const data = { time, kills: G.kills, acc, deaths: G.deaths, bonus, scoreMission, noDeath, record, missionIdx: G.missionIdx };
  Hooks.emit('missionEnd', data); setState('stats', data);
}
function updateWorldOnly(dt) { // ambience keeps running on stats/ending screens
  for (const p of G.players) if (p) { p.updateCamera(dt, false); p.model.anim(dt, p.t += dt, { speed: 0, moveDir: V3(), flash: 0, alt: 0 }); }
  for (const tg of G.targets) tg.update(dt); for (const h of G.hazards) h.rotor.rotation.y += dt * h.speed;
  const cam = G.players[0] ? G.players[0].camera : Title.cam; R3.update(dt, cam.position);
}
function updatePlay(dt) {
  if (G.paused) { pauseMenu.update(); return; }
  if (Input.pause()) { G.paused = true; Input.releaseLock(); pauseMenu = makePauseMenu(); Sound.play('ui_back'); return; }
  if (Input.jp('KeyM')) Sound.toggleMute(); if (Input.jp('KeyF')) toggleFullscreen(); if (Input.jp('F9')) exportStoreAssets(); if (Input.jp('F12')) G.wantShot = true;
  G.levelTime += dt; G.ink = Math.max(0, G.ink - dt); G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; G.bossIntro = Math.max(0, G.bossIntro - dt);
  for (const p of G.players) p.update(dt);
  // respawns
  if (G.mission.horde && livingPlayers().length === 0) { if (!G.hordeEndT) G.hordeEndT = 2.5; G.hordeEndT -= dt; if (G.hordeEndT <= 0) { G.hordeEndT = 0; hordeEnd(); return; } }
  else for (const p of G.players) if (p.dead && p.deadT <= 0) { const partner = livingPlayers()[0]; if (partner) p.respawn(partner.pos.clone().add(V3(3, 1, 0)), partner.yaw); else p.respawn(G.checkpoint.pos.clone(), G.checkpoint.yaw); }
  Proj.update(dt);
  for (let i = G.enemies.length - 1; i >= 0; i--) { const e = G.enemies[i]; if (e.dead) { G.enemies.splice(i, 1); continue; } e.update(dt); }
  if (G.boss) { G.boss.update(dt); }
  for (let i = G.lasers.length - 1; i >= 0; i--) { const l = G.lasers[i]; l.update(dt); if (l.dead) G.lasers.splice(i, 1); }
  for (let i = G.pickups.length - 1; i >= 0; i--) { const pk = G.pickups[i]; pk.update(dt); if (pk.dead) G.pickups.splice(i, 1); }
  for (const tg of G.targets) tg.update(dt); for (const h of G.hazards) h.update(dt);
  updatePhase(dt);
  Hooks.emit('update', dt);
  // dialogue timing
  if (G.dialog.length) { if (G.dialogT <= 0) { G.dialogT = 3.2 + L(G.dialog[0]).length * 0.035; Sound.play('radio'); G.dialogShown = G.dialog[0]; } G.dialogT -= dt; if (G.dialogT <= 0) { G.dialog.shift(); G.dialogShown = null; } }
  else G.dialogShown = null;
  if (G.toastT > 0) G.toastT -= dt; if (G.floats) for (let i = G.floats.length - 1; i >= 0; i--) { G.floats[i].t -= dt; if (G.floats[i].t <= 0) G.floats.splice(i, 1); }
  G.flash = Math.max(0, G.flash - dt * 2.2);
  const p0 = G.players[0]; R3.update(dt, p0.camera.position);
  const l = Sound.listener; l.x = p0.camera.position.x; l.y = p0.camera.position.y; l.z = p0.camera.position.z; _v1.set(1, 0, 0).applyQuaternion(p0.camera.quaternion); l.rx = _v1.x; l.ry = _v1.y; l.rz = _v1.z;
  // music intensity: fight when enemies near
  if (!(G.phase && (G.phase.def.type === 'boss' || G.phase.def.music === 2))) Sound.setIntensity(G.enemies.some(e => !e.dead && !e.static && e.pos.distanceTo(p0.pos) < 60) ? 1 : 1);
}
let pauseMenu = null;
function makePauseMenu() {
  return new Menu(withExtras([
    { label: () => t('resume'), action: () => { G.paused = false; } },
    { label: () => t('retry'), action: () => { G.paused = false; for (const p of G.players) { p.dead = false; p.respawn(G.checkpoint.pos.clone(), G.checkpoint.yaw); } } },
    { label: () => t('options'), action: () => { G.returnTo = 'pause'; G.paused = false; setState('options'); } },
    { order: 90, label: () => t('tomenu'), action: () => { G.paused = false; Hooks.emit('leaveMission'); Title.build(); setState('title'); } },
  ], Menus.pause), { x: 330, y: 230, w: 300, onBack: () => { G.paused = false; } });
}
function playViews() {
  const W = view.w, H = view.h;
  if (G.players.length <= 1) return [{ camera: G.players[0] ? G.players[0].camera : Title.cam, x: 0, y: 0, w: W, h: H }];
  return [{ camera: G.players[0].camera, x: 0, y: Math.floor(H / 2), w: W, h: Math.ceil(H / 2) }, { camera: G.players[1].camera, x: 0, y: 0, w: W, h: Math.floor(H / 2) }];
}

// ---------- HUD ----------
function projectTo(pos, cam, vp) { // vp in CSS pixels, top-left origin
  _v1.copy(pos).project(cam); const behind = _v1.z > 1 || _v1.z < -1;
  return { x: vp.x + (_v1.x + 1) / 2 * vp.w, y: vp.y + (1 - _v1.y) / 2 * vp.h, behind, nx: _v1.x, ny: _v1.y };
}
function drawPlayHUD(c) {
  uiBegin('full');
  const n = G.players.length, vps = n <= 1 ? [{ x: 0, y: 0, w: view.w, h: view.h }] : [{ x: 0, y: 0, w: view.w, h: view.h / 2 }, { x: 0, y: view.h / 2, w: view.w, h: view.h / 2 }];
  Input.touchButtons = [];
  G.players.forEach((p, i) => drawPlayerHUD(c, p, vps[i], i));
  if (n > 1) { c.fillStyle = 'rgba(0,0,0,0.8)'; c.fillRect(0, view.h / 2 - 1.5, view.w, 3); }
  // shared: toast, flash, boss intro, pause, fps
  const s = Math.min(view.w / 960, view.h / 540);
  if (G.flash > 0) { c.fillStyle = G.flashCol; c.globalAlpha = clamp(G.flash, 0, 1); c.fillRect(0, 0, view.w, view.h); c.globalAlpha = 1; }
  if (G.toastT > 0 && G.toast) { c.save(); c.globalAlpha = clamp(G.toastT, 0, 1); text(c, G.toast, view.w / 2, 66 * s + (n > 1 ? view.h / 2 - 60 * s : 0), { font: FD(22 * s), color: UI_COL.bone, align: 'center', stroke: 'rgba(0,0,0,0.7)', lw: 4 }); c.restore(); }
  if (G.bossIntro > 0 && G.boss) { const k = clamp(G.bossIntro / 3.2, 0, 1); c.save(); c.globalAlpha = Math.min(1, k * 3); c.fillStyle = 'rgba(120,10,10,0.35)'; c.fillRect(0, view.h / 2 - 50 * s, view.w, 100 * s); text(c, t('bossWarning'), view.w / 2, view.h / 2 - 14 * s, { font: FD(30 * s), color: UI_COL.red, align: 'center' }); text(c, L(G.boss.def.name).toUpperCase(), view.w / 2, view.h / 2 + 22 * s, { font: FD(24 * s), color: UI_COL.bone, align: 'center' }); text(c, L(G.boss.def.sub), view.w / 2, view.h / 2 + 42 * s, { font: FU(15 * s), color: UI_COL.dim, align: 'center' }); c.restore(); }
  Hooks.emit('hud', c, s);
  if (G.settings.showFps) text(c, Math.round(G.fps) + ' fps', view.w - 10, 16, { font: FU(13, 700), color: UI_COL.dim, align: 'right' });
  if (G.paused) { c.fillStyle = 'rgba(2,8,12,0.7)'; c.fillRect(0, 0, view.w, view.h); uiBegin('fit'); heading(c, t('paused'), 330, 190, 40); pauseMenu.draw(c); panel(c, 600, 160, 320, 240); label(c, t('controls'), 620, 190, { color: UI_COL.sonar }); drawControlsHelp(c, 620, 214, 280); drawVersionLine(c); }
  else if (!Input.locked && !G.isTouch && !Input.lockFailed && G.players[0] && G.players[0].input.kind === 'kbm' && G.levelTime < 6) { text(c, t('lookHint'), view.w / 2, view.h - 30 * s, { font: FU(16 * s), color: UI_COL.dim, align: 'center' }); }
}
function drawPlayerHUD(c, p, vp, idx) {
  const s = Math.min(vp.w / 960, vp.h / 540) * (G.players.length > 1 ? 1.25 : 1), cam = p.camera, cx = vp.x + vp.w / 2, cy = vp.y + vp.h / 2;
  // damage vignette
  if (p.hitT > 0) { const g = c.createRadialGradient(cx, cy, vp.h * 0.3, cx, cy, vp.h * 0.75); g.addColorStop(0, 'rgba(200,20,20,0)'); g.addColorStop(1, `rgba(200,20,20,${0.5 * p.hitT})`); c.fillStyle = g; c.fillRect(vp.x, vp.y, vp.w, vp.h); }
  if (p.hp / p.hpMax < 0.3 && !p.dead) { const k = 0.25 + 0.2 * Math.sin(G.time * 6); const g = c.createRadialGradient(cx, cy, vp.h * 0.35, cx, cy, vp.h * 0.8); g.addColorStop(0, 'rgba(160,0,0,0)'); g.addColorStop(1, `rgba(160,0,0,${k})`); c.fillStyle = g; c.fillRect(vp.x, vp.y, vp.w, vp.h); }
  if (G.ink > 0 && p.id === 'krake') { c.fillStyle = `rgba(8,6,24,${0.18 * clamp(G.ink, 0, 1)})`; c.fillRect(vp.x, vp.y, vp.w, vp.h); }
  // crosshair
  if (!p.dead) {
    const hot = p.aimTarget; const col = hot ? UI_COL.red : 'rgba(232,226,210,0.9)'; const r = (hot ? 12 : 10) * s; c.strokeStyle = col; c.lineWidth = 1.6 * s; c.lineCap = 'round';
    c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; c.moveTo(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.stroke();
    c.fillStyle = col; c.beginPath(); c.arc(cx, cy, 1.6 * s, 0, TAU); c.fill();
    if (G.time - p.lastFire < 0.08) { c.strokeStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(cx, cy, r * 1.3, 0, TAU); c.stroke(); }
    if (hot && hot.hp !== undefined && !hot.isBoss) { const k = clamp(hot.hp / hot.hpMax, 0, 1); bar(c, cx - 24 * s, cy + 18 * s, 48 * s, 4 * s, k, UI_COL.red); }
  }
  // damage direction
  if (p.hitT > 0.2) { const a = p.hitDir; c.save(); c.translate(cx, cy); c.rotate(a); c.globalAlpha = p.hitT; c.strokeStyle = UI_COL.red; c.lineWidth = 4 * s; c.beginPath(); c.arc(0, 0, 60 * s, -Math.PI / 2 - 0.4, -Math.PI / 2 + 0.4); c.stroke(); c.restore(); }
  // left bottom: portrait, health, special, weapon
  const bx = vp.x + 22 * s, by = vp.y + vp.h - 24 * s;
  drawPortrait(c, p.id, bx + 30 * s, by - 34 * s, 28 * s, p.t);
  bar(c, bx + 66 * s, by - 50 * s, 220 * s, 12 * s, p.hp / p.hpMax, p.hp / p.hpMax > 0.3 ? UI_COL.sonar : UI_COL.red);
  if (p.shield > 0) bar(c, bx + 66 * s, by - 56 * s, 220 * s * (p.shield / 40), 4 * s, 1, '#b8f2ff');
  text(c, Math.ceil(Math.max(0, p.hp)) + ' / ' + p.hpMax, bx + 294 * s, by - 40 * s, { font: FU(14 * s, 700), color: UI_COL.bone });
  label(c, t('health'), bx + 66 * s, by - 55 * s, { font: FU(11 * s, 700) });
  const sk = 1 - p.special / p.ch.specialCd; bar(c, bx + 66 * s, by - 30 * s, 140 * s, 7 * s, sk, sk >= 1 ? UI_COL.amber : 'rgba(255,179,71,0.5)');
  text(c, L(p.ch.specialName).toUpperCase() + (sk >= 1 ? '  ·  ' + (p.input.kind === 'pad' ? 'LT' : p.input.kind === 'touch' ? '◆' : 'SHIFT') : ''), bx + 66 * s, by - 10 * s, { font: FU(12 * s, 700), color: sk >= 1 ? UI_COL.amber : UI_COL.dim });
  const wd = p.weaponDef; text(c, (wd.label ? t(wd.label) : L(p.ch.weaponName)).toUpperCase() + (p.weapon ? '  ' + Math.ceil(p.weaponT) + 's' : ''), bx + 215 * s, by - 10 * s, { font: FU(12 * s, 700), color: p.weapon ? '#' + wd.hex.toString(16).padStart(6, '0') : UI_COL.dim });
  if (p.weapon) bar(c, bx + 215 * s, by - 30 * s, 80 * s, 7 * s, p.weaponT / 25, '#' + wd.hex.toString(16).padStart(6, '0'));
  // right top: score / combo (player 0 only or per viewport in coop)
  if (idx === 0 || G.players.length > 1) { text(c, fmtNum(G.score), vp.x + vp.w - 20 * s, vp.y + 36 * s, { font: FD(22 * s), color: UI_COL.bone, align: 'right' }); if (G.combo >= 4) text(c, '×' + (1 + Math.min(3, Math.floor(G.combo / 4))) + '  ' + G.combo, vp.x + vp.w - 20 * s, vp.y + 58 * s, { font: FU(15 * s, 700), color: UI_COL.amber, align: 'right' }); }
  // objective (top-left)
  const ph = G.phase; if (ph) {
    const ob = objText(ph.def) + (ph.progress ? '   ' + ph.progress : '');
    label(c, t('objective'), vp.x + 20 * s, vp.y + 28 * s, { color: UI_COL.sonar, font: FU(11 * s, 700) }); text(c, ob, vp.x + 20 * s, vp.y + 48 * s, { font: FU(17 * s, 600), color: UI_COL.bone, stroke: 'rgba(0,0,0,0.6)', lw: 3 });
    if (ph.def.timer) { const k = ph.timer / ph.def.timer; text(c, t('escapeIn') + '  ' + fmtTime(Math.max(0, ph.timer)), cx, vp.y + 40 * s, { font: FD(22 * s), color: k < 0.25 ? UI_COL.red : UI_COL.amber, align: 'center', stroke: 'rgba(0,0,0,0.6)', lw: 3 }); }
    // markers
    for (const mpos of ph.markers) {
      const pr = projectTo(mpos, cam, vp); const d = Math.round(p.pos.distanceTo(mpos));
      const inside = !pr.behind && pr.x > vp.x + 30 && pr.x < vp.x + vp.w - 30 && pr.y > vp.y + 30 && pr.y < vp.y + vp.h - 30;
      if (inside) { c.strokeStyle = UI_COL.amber; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(pr.x, pr.y - 14 * s); c.lineTo(pr.x + 10 * s, pr.y); c.lineTo(pr.x, pr.y + 14 * s); c.lineTo(pr.x - 10 * s, pr.y); c.closePath(); c.stroke(); text(c, d + ' m', pr.x, pr.y + 30 * s, { font: FU(13 * s, 700), color: UI_COL.amber, align: 'center', stroke: 'rgba(0,0,0,0.6)', lw: 3 }); }
      else { // edge arrow
        _v2.subVectors(mpos, p.pos); const rx = _v2.dot(p.right), fz = _v2.dot(p.fwd), uy = _v2.y; const ang = Math.atan2(rx, Math.max(0.0001, Math.abs(fz)) * (fz < 0 ? -1 : 1) * 1 + (fz < 0 ? 0 : 0)); let ex, ey; const dirX = rx, dirY = -(uy * 0.6 + (fz < 0 ? -Math.abs(fz) : 0.001 * fz)); const a2 = Math.atan2(dirY, dirX); const R = Math.min(vp.w, vp.h) * 0.42; ex = cx + Math.cos(a2) * R; ey = cy + Math.sin(a2) * R; c.save(); c.translate(ex, ey); c.rotate(a2); c.fillStyle = 'rgba(255,179,71,0.85)'; c.beginPath(); c.moveTo(12 * s, 0); c.lineTo(-8 * s, -8 * s); c.lineTo(-8 * s, 8 * s); c.closePath(); c.fill(); c.restore(); text(c, d + ' m', ex, ey + (ey > cy ? 24 * s : -14 * s), { font: FU(12 * s, 700), color: UI_COL.amber, align: 'center', stroke: 'rgba(0,0,0,0.6)', lw: 3 }); void ang;
      }
    }
  }
  // boss bar
  if (G.boss && !G.boss.dead && G.boss.state !== 'enter') { const w = Math.min(vp.w * 0.5, 520 * s); const x = cx - w / 2, y = vp.y + 104 * s; text(c, L(G.boss.def.name).toUpperCase(), cx, y - 6 * s, { font: FU(14 * s, 700), color: UI_COL.red, align: 'center', stroke: 'rgba(0,0,0,0.6)', lw: 3 }); bar(c, x, y, w, 9 * s, G.boss.hp / G.boss.hpMax, UI_COL.red, 'rgba(0,0,0,0.5)'); }
  // floats
  if (G.floats) for (const f of G.floats) { const pr = projectTo(f.pos, cam, vp); if (pr.behind) continue; text(c, f.txt, pr.x, pr.y - (1.2 - f.t) * 40 * s, { font: FU(15 * s, 700), color: f.col, align: 'center', alpha: clamp(f.t, 0, 1), stroke: 'rgba(0,0,0,0.6)', lw: 3 }); }
  // dialogue
  if (G.dialogShown && (idx === G.players.length - 1)) { const dl = G.dialogShown; const w = Math.min(560 * s, vp.w - 40 * s), x = vp.x + vp.w / 2 - w / 2 + 120 * s, y = vp.y + vp.h - 150 * s; panel(c, x, y, w, 76 * s, { accent: dl.s === 'LEGION' || dl.s === 'ADMIRAL' ? UI_COL.red : UI_COL.sonar }); const hostile = dl.s === 'LEGION' || dl.s === 'ADMIRAL'; if (CHARS[dl.s]) drawPortrait(c, dl.s, x + 36 * s, y + 38 * s, 26 * s, G.time); else drawRadioIcon(c, x + 36 * s, y + 38 * s, 26 * s, hostile); const name = CHARS[dl.s] ? CHARS[dl.s].name : t(dl.s === 'FALK' ? 'speakerFalk' : dl.s === 'ADMIRAL' ? 'speakerAdmiral' : 'speakerLegion'); text(c, name.toUpperCase(), x + 74 * s, y + 22 * s, { font: FU(13 * s, 700), color: hostile ? UI_COL.red : UI_COL.sonar }); wrapText(c, L(dl), x + 74 * s, y + 42 * s, w - 90 * s, 17 * s, { font: FU(15 * s), color: UI_COL.bone }); }
  // death overlay
  if (p.dead) { c.fillStyle = 'rgba(40,0,0,0.35)'; c.fillRect(vp.x, vp.y, vp.w, vp.h); text(c, t('contactLost'), cx, cy + 60 * s, { font: FU(20 * s, 700), color: UI_COL.bone, align: 'center' }); text(c, Math.ceil(Math.max(0, p.deadT)), cx, cy + 100 * s, { font: FD(36 * s), color: UI_COL.red, align: 'center' }); }
  Hooks.emit('hudPlayer', c, p, vp, idx, s);
  // touch controls
  if (G.isTouch && idx === 0) {
    const btn = (id, x, y, r, glyph, col) => { Input.touchButtons.push({ id, x, y, r }); c.fillStyle = Input.touch.buttons[id] ? 'rgba(57,212,255,0.35)' : 'rgba(10,20,26,0.55)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = col || UI_COL.line; c.lineWidth = 2; c.stroke(); text(c, glyph, x, y + r * 0.35, { font: FU(r * 0.9, 700), color: UI_COL.bone, align: 'center' }); };
    const S = Math.min(view.w, view.h) / 540 * 1.0;
    btn('fire', view.w - 90 * S, view.h - 90 * S, 46 * S, '●', UI_COL.red); btn('up', view.w - 180 * S, view.h - 60 * S, 30 * S, '▲'); btn('down', view.w - 180 * S, view.h - 130 * S, 30 * S, '▼'); btn('special', view.w - 90 * S, view.h - 190 * S, 32 * S, '◆', UI_COL.amber); btn('pause', view.w - 34 * S, 34 * S, 24 * S, 'II');
    const m = Input.touch.move; if (m) { c.strokeStyle = UI_COL.line; c.lineWidth = 2; c.beginPath(); c.arc(m.ox, m.oy, 50, 0, TAU); c.stroke(); c.fillStyle = 'rgba(57,212,255,0.5)'; c.beginPath(); c.arc(m.ox + clamp(m.x - m.ox, -50, 50), m.oy + clamp(m.y - m.oy, -50, 50), 20, 0, TAU); c.fill(); }
  }
}

// ---------- store artwork (2D key art) ----------
function drawKeyArt(c, w, h, variant) {
  const sc = Math.min(w / 960, h / 540);
  if (variant !== 'logo') {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b4a66'); g.addColorStop(0.55, '#062b40'); g.addColorStop(1, '#02101a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    drawLightRays(c, 2, 0, w, h, 0.7);
    // fortress silhouette
    c.save(); c.translate(w * 0.72, h * 0.95); c.scale(sc * 1.1, sc * 1.1); c.fillStyle = '#0a1d28';
    for (const b of [[-220, -170, 440, 170], [-330, -110, 140, 110], [110, -130, 160, 130], [-80, -230, 160, 70]]) c.fillRect(b[0], b[1], b[2], b[3]);
    c.fillStyle = 'rgba(255,150,70,0.7)'; for (let j = 0; j < 7; j++) { c.fillRect(-200, -150 + j * 22, 400, 4); } c.fillStyle = '#c2231f'; c.fillRect(-2, -300, 4, 70); c.beginPath(); c.arc(0, -305, 6, 0, TAU); c.fill();
    c.restore();
    // heroes
    const hx = w * (variant === 'portrait' ? 0.5 : 0.36), hy = h * (variant === 'portrait' ? 0.56 : 0.6), hs = sc * (variant === 'portrait' ? 2.9 : 2.3);
    c.save(); c.translate(hx - 92 * hs, hy - 26 * hs); c.scale(hs * 0.75, hs * 0.75); drawCreature(c, 'schwert', 1, 0.3, 0, 0); c.restore();
    c.save(); c.translate(hx + 98 * hs, hy - 12 * hs); c.scale(hs * 0.8, hs * 0.8); drawCreature(c, 'hammer', 1, -0.2, 0, 0); c.restore();
    c.save(); c.translate(hx, hy); c.scale(hs, hs); drawCreature(c, 'krake', 1, 0.1, 1, 0); c.restore();
    // bubbles
    for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(190,230,255,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(((i * 977) % w), ((i * 613) % h), 2 + (i % 5), 0, TAU); c.stroke(); }
  }
  const ts = variant === 'portrait' ? w / 8.8 : Math.min(w / 9.5, h / 4.6);
  const tx = variant === 'portrait' ? w / 2 : (variant === 'logo' ? w / 2 : w * 0.06), ty = variant === 'portrait' ? h * 0.2 : (variant === 'logo' ? h * 0.55 : h * 0.26);
  text(c, 'KRAKENFAUST', tx, ty, { font: FD(ts), color: '#f0e9d8', align: variant === 'portrait' || variant === 'logo' ? 'center' : 'left', shadow: 'rgba(57,212,255,0.7)', blur: ts * 0.5 });
  const tw = ts * 5.9; c.fillStyle = '#c2231f'; c.fillRect(variant === 'portrait' || variant === 'logo' ? tx - tw / 2 : tx, ty + ts * 0.14, tw, ts * 0.06);
  if (variant !== 'logo') text(c, t('tagline'), variant === 'portrait' ? w / 2 : tx, ty + ts * 0.5, { font: FU(ts * 0.3), color: 'rgba(232,226,210,0.85)', align: variant === 'portrait' ? 'center' : 'left' });
}
function exportStoreAssets() {
  const sizes = [['steam_header_capsule_920x430.png', 920, 430, 'landscape'], ['steam_small_capsule_462x174.png', 462, 174, 'landscape'], ['steam_main_capsule_1232x706.png', 1232, 706, 'landscape'], ['steam_vertical_capsule_748x896.png', 748, 896, 'portrait'], ['steam_library_capsule_600x900.png', 600, 900, 'portrait'], ['steam_library_hero_3840x1240.png', 3840, 1240, 'landscape'], ['steam_library_logo_1280x720.png', 1280, 720, 'logo'], ['steam_page_background_1438x810.png', 1438, 810, 'landscape'], ['epic_offer_portrait_1200x1600.png', 1200, 1600, 'portrait'], ['epic_offer_landscape_2560x1440.png', 2560, 1440, 'landscape'], ['gog_cover_vertical_1400x1900.png', 1400, 1900, 'portrait'], ['keyart_1920x1080.png', 1920, 1080, 'landscape'], ['icon_1024.png', 1024, 1024, 'portrait']];
  const files = [];
  for (const s of sizes) { const cv = document.createElement('canvas'); cv.width = s[1]; cv.height = s[2]; const c2 = cv.getContext('2d'); drawKeyArt(c2, s[1], s[2], s[3]); files.push({ name: s[0], data: cv.toDataURL('image/png') }); }
  deliverFiles(files);
}
function deliverFiles(files) {
  if (window.kfBridge && window.kfBridge.saveFiles) { window.kfBridge.saveFiles(files).then(dir => toast(dir ? t('exportDone', dir) : t('exportBlocked'), 5)).catch(() => toast(t('exportBlocked'), 5)); return; }
  if (window.claude) { toast(t('exportBlocked'), 5); return; } // hosted artifact viewer: downloads are not available here
  try { let i = 0; const next = () => { if (i >= files.length) return; const a = document.createElement('a'); a.href = files[i].data; a.download = files[i].name; document.body.appendChild(a); a.click(); a.remove(); i++; setTimeout(next, 350); }; next(); toast(t('exportBrowser'), 4); } catch (e) { toast(t('exportBlocked'), 5); }
}
function takeScreenshot() {
  try { const cv = document.createElement('canvas'); cv.width = glCanvas.width; cv.height = glCanvas.height; const c2 = cv.getContext('2d'); c2.drawImage(glCanvas, 0, 0); c2.drawImage(uiCanvas, 0, 0, cv.width, cv.height); deliverFiles([{ name: 'screenshot_' + Date.now() + '.png', data: cv.toDataURL('image/png') }]); } catch (e) { toast(t('exportBlocked'), 4); }
}

// ---------- main loop ----------
let lastT = 0, fpsAcc = 0, fpsN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dtRaw = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
  if (G.hold) { Input.endFrame(); return; } // test harness is driving the simulation (KF.advance)
  tick(dtRaw, true);
}
function tick(dt, render) {
  G.dt = dt; G.time += dt; G.frame++;
  fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { G.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  Input.pollPads();
  Timers.run();
  Hooks.emit('frame', dt);
  const scr = Screens[G.state]; const P = G.prof || (G.prof = { update: 0, render: 0, draw: 0, n: 0 }); let tp = performance.now();
  try { if (scr && scr.update) scr.update(dt); } catch (e) { console.error(e); }
  P.update += performance.now() - tp; tp = performance.now();
  if (!render) { Input.endFrame(); return; }
  // 3D
  if (R3.renderer) { try { const vws = scr && scr.views ? scr.views() : Title.views(); R3.renderViews(vws); } catch (e) { console.error(e); } }
  P.render += performance.now() - tp; tp = performance.now();
  // 2D overlay
  ui.setTransform(1, 0, 0, 1, 0, 0); ui.clearRect(0, 0, uiCanvas.width, uiCanvas.height);
  try { if (scr && scr.draw) scr.draw(ui); } catch (e) { console.error(e); }
  P.draw += performance.now() - tp; P.n++;
  if (G.noWebGL) { uiBegin('fit'); ui.fillStyle = '#03111c'; ui.fillRect(-400, -200, UW + 800, UH + 400); heading(ui, 'Krakenfaust', 80, 200, 40); wrapText(ui, 'WebGL ist nicht verfügbar. Bitte einen aktuellen Browser oder die Desktop-Version verwenden. / WebGL is not available. Please use a current browser or the desktop build.', 80, 240, 700, 24, { font: FU(18), color: UI_COL.bone }); }
  if (G.wantShot) { G.wantShot = false; takeScreenshot(); }
  Input.endFrame();
}
// ---------- boot ----------
function boot(hot) {
  const ss = Store.get('settings', null); if (ss) Object.assign(G.settings, ss); if (hot && hot.settings) Object.assign(G.settings, hot.settings);
  const pr = Store.get('progress', null); if (pr) Object.assign(G.progress, pr);
  // English is the primary language; the player can switch in the options (the choice is remembered)
  if (!ss || !ss.lang) G.settings.lang = 'en';
  G.lang = G.settings.lang;
  Input.init(); resize(); R3.init();
  if (R3.renderer) { Proj.init(R3.scene); Title.build(); }
  setState(G.settings.seenNotice ? 'title' : 'notice');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { G.fontsReady = true; });
  window.KF = {
    version: VERSION, G, Input, Sound, R3, FX, startMission, builders: { buildDiver, buildDrone, buildTurret, buildMine, buildUboat, buildStahlkrake, buildAdmiral, buildTarget, buildPickup, buildFighter }, Title, start: (i, id) => { if (id) G.charIds[0] = id; G.mode = 'solo'; startMission(i || 0); }, skipPhase: () => { if (G.phase) { G.phase.done = true; } }, killBoss: () => { if (G.boss) { if (G.boss.dying > 0) G.boss.dying = Math.min(G.boss.dying, 0.3); else { G.boss.state = 'fight'; G.boss.hp = 1; G.boss.hurt(10, null, null); } } },
    renderArt: (w, h, variant) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; drawKeyArt(cv.getContext('2d'), w, h, variant); return cv.toDataURL('image/png'); },
    horde: () => { G.mode = 'solo'; startMission(HORDE); }, sim: (st) => { const src = { kind: 'sim', s: Object.assign({ x: 0, y: 0, z: 0, lookX: 0, lookY: 0, fire: false, special: false }, st), state() { const o = Object.assign({}, this.s); this.s.special = false; return o; } }; for (const p of G.players) p.input = src; return src; },
    god: (v = true) => { for (const p of G.players) p.hurt = v ? () => {} : Player.prototype.hurt; }, state: () => G.state, setState, export: exportStoreAssets, title: () => { Title.build(); setState('title'); },
    // Fast-forward the simulation without rendering (tests). Holds the rAF loop while running; KF.release() resumes it.
    advance: (seconds, step = 1 / 30) => { G.hold = true; const n = Math.max(1, Math.round(seconds / step)); for (let i = 0; i < n; i++) tick(step, false); return { state: G.state, time: G.time }; },
    release: () => { G.hold = false; lastT = performance.now(); },
    Hooks, Flow, Timers, Menus, Screens, MISSIONS, CHARS, WEAPONS, ENEMIES, t, L, Store,
  };
  Hooks.emit('boot');
  requestAnimationFrame(frame);
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ settings: G.settings }));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(boot); else boot((window.claude && window.claude.hot && window.claude.hot.data) || {});

