// ---- 03_core.js ----
// ============================================================
//  Core: utilities, game state, storage, input (keyboard/mouse/pad/touch), synthesized sound
// ============================================================
const VERSION = '1.0.0';
const UW = 960, UH = 540;                 // logical UI space (menus), letterboxed to the window
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const pad2 = (n) => (n < 10 ? '0' : '') + n;
const fmtTime = (s) => pad2(Math.floor(s / 60)) + ':' + pad2(Math.floor(s % 60));
const fmtNum = (n) => Math.round(n).toLocaleString(G.lang === 'de' ? 'de-DE' : 'en-US');
function t(k, ...a) {
  let s = (STR[G.lang] && STR[G.lang][k]) ?? STR.en[k] ?? k;
  for (let i = 0; i < a.length; i++) s = s.replace('{' + i + '}', a[i]);
  return s;
}
const L = (obj) => (obj && typeof obj === 'object') ? (obj.k ? t(obj.k) : (obj[G.lang] ?? obj.en)) : obj;

const Store = {
  get(k, d) { try { const v = localStorage.getItem('kf3_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('kf3_' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};

const G = {
  state: 'boot', lang: 'en',
  settings: { lang: 'en', diff: 'normal', music: 70, sfx: 80, shake: true, quality: 'high', fov: 72, sens: 1, invertY: false, showFps: false, seenNotice: false, p1pad: false },
  progress: { unlocked: 1, best: [0, 0, 0, 0, 0, 0, 0, 0], campaign: null, bestWave: 0, bestHorde: 0 },
  mode: 'solo', charIds: ['krake', 'hammer'], missionIdx: 0, score: 0, lives: 3,
  time: 0, frame: 0, fps: 60, shake: 0, flash: 0, flashCol: '#fff', paused: false, returnTo: 'title',
  players: [], enemies: [], bullets: [], pickups: [], lasers: [], boss: null, targets: [], hazards: [],
  mission: null, phaseIdx: 0, phase: null, phaseT: 0, levelTime: 0, kills: 0, shots: 0, hits: 0, deaths: 0, combo: 0, comboT: 0,
  ink: 0, msg: null, msgT: 0, toast: null, toastT: 0, dialog: [], dialogT: 0, bossIntro: 0,
  isTouch: false, hasPad: false, electron: !!(window.kfBridge), fontsReady: false, world: null, escapeT: 0,
};
const DIFF = {
  easy: { hp: 0.7, dmg: 0.6, rate: 0.8, playerHp: 1.3, respawnRestart: false },
  normal: { hp: 1, dmg: 1, rate: 1, playerHp: 1, respawnRestart: false },
  hard: { hp: 1.35, dmg: 1.4, rate: 1.25, playerHp: 0.85, respawnRestart: true },
};
const D = () => DIFF[G.settings.diff] || DIFF.normal;

// ---------- canvases & view ----------
const glCanvas = document.getElementById('game');
const uiCanvas = document.getElementById('ui');
const ui = uiCanvas.getContext('2d');
const view = { w: 960, h: 540, dpr: 1, fit: 1, fx: 0, fy: 0 };
function resize() {
  const stage = document.getElementById('stage');
  view.w = Math.max(320, stage.clientWidth); view.h = Math.max(180, stage.clientHeight);
  const q = QUALITY[G.settings.quality] || QUALITY.high;
  view.dpr = Math.min(window.devicePixelRatio || 1, q.dprMax);
  uiCanvas.width = Math.floor(view.w * view.dpr); uiCanvas.height = Math.floor(view.h * view.dpr);
  view.fit = Math.min(view.w / UW, view.h / UH); view.fx = (view.w - UW * view.fit) / 2; view.fy = (view.h - UH * view.fit) / 2;
  if (typeof R3 !== 'undefined' && R3.renderer) R3.resize();
}
window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(document.getElementById('stage'));
const QUALITY = {
  low: { dprMax: 0.75, shadows: false, particles: 0.4, aa: false, shadowSize: 512, post: false },
  medium: { dprMax: 1, shadows: false, particles: 0.7, aa: true, shadowSize: 1024, post: true },
  high: { dprMax: 1.5, shadows: true, particles: 1, aa: true, shadowSize: 1024, post: true },
  ultra: { dprMax: 2, shadows: true, particles: 1.4, aa: true, shadowSize: 2048, post: true },
};
// UI transforms: 'fit' = logical 960x540 letterboxed; 'full' = window pixels
function uiBegin(mode) {
  ui.setTransform(1, 0, 0, 1, 0, 0);
  if (mode === 'fit') ui.setTransform(view.fit * view.dpr, 0, 0, view.fit * view.dpr, view.fx * view.dpr, view.fy * view.dpr);
  else ui.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
}

// ---------- input ----------
const Input = {
  keys: new Set(), pressed: new Set(), locked: false, wantLock: false,
  mouse: { x: UW / 2, y: UH / 2, px: 0, py: 0, dx: 0, dy: 0, down: [false, false, false], clicked: false, rclicked: false, moved: 0 },
  touch: { move: null, look: null, buttons: {}, lastTap: 0 }, touchButtons: [],
  pads: [], padEvents: new Set(),
  toUI(px, py) { return { x: (px - view.fx) / view.fit, y: (py - view.fy) / view.fit }; },
  init() {
    const gameKeys = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'Enter', 'Escape', 'KeyP', 'KeyM', 'KeyF', 'F9', 'F12', 'Tab', 'KeyQ', 'KeyE']);
    window.addEventListener('keydown', (e) => {
      if (gameKeys.has(e.code)) e.preventDefault();
      if (!e.repeat) { this.pressed.add(e.code); Sound.unlock(); }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.down = [false, false, false]; });
    uiCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === uiCanvas; });
    document.addEventListener('pointerlockerror', () => { this.locked = false; this.lockFailed = true; });
    uiCanvas.addEventListener('pointerdown', (e) => {
      Sound.unlock(); try { uiCanvas.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      const r = uiCanvas.getBoundingClientRect(); const px = e.clientX - r.left, py = e.clientY - r.top;
      if (e.pointerType === 'touch') {
        G.isTouch = true;
        if (G.state === 'play' && !G.paused) {
          for (const b of this.touchButtons) if ((px - b.x) ** 2 + (py - b.y) ** 2 < b.r * b.r) { this.touch.buttons[b.id] = e.pointerId; if (b.id === 'pause') this.pressed.add('Escape'); if (b.id === 'special') this.pressed.add('TouchSpecial'); return; }
          if (px < view.w / 2) { if (!this.touch.move) this.touch.move = { id: e.pointerId, ox: px, oy: py, x: px, y: py }; }
          else { if (!this.touch.look) this.touch.look = { id: e.pointerId, lx: px, ly: py, dx: 0, dy: 0 }; }
          return;
        }
        const u = this.toUI(px, py); this.mouse.x = u.x; this.mouse.y = u.y; this.mouse.px = px; this.mouse.py = py; this.mouse.clicked = true; this.pressed.add('Tap');
        return;
      }
      this.mouse.px = px; this.mouse.py = py; const u = this.toUI(px, py); this.mouse.x = u.x; this.mouse.y = u.y; this.mouse.moved = G.time;
      if (e.button === 0) { this.mouse.down[0] = true; this.mouse.clicked = true; this.pressed.add('Mouse0'); }
      if (e.button === 2) { this.mouse.down[2] = true; this.mouse.rclicked = true; this.pressed.add('Mouse2'); }
      if (e.button === 1) { this.mouse.down[1] = true; this.pressed.add('Mouse1'); }
      if (G.state === 'play' && !G.paused && !this.locked && !G.isTouch) this.requestLock();
    });
    uiCanvas.addEventListener('pointermove', (e) => {
      const r = uiCanvas.getBoundingClientRect(); const px = e.clientX - r.left, py = e.clientY - r.top;
      if (e.pointerType === 'touch') {
        const m = this.touch.move; if (m && m.id === e.pointerId) { m.x = px; m.y = py; }
        const lk = this.touch.look; if (lk && lk.id === e.pointerId) { lk.dx += px - lk.lx; lk.dy += py - lk.ly; lk.lx = px; lk.ly = py; }
        return;
      }
      this.mouse.dx += e.movementX || 0; this.mouse.dy += e.movementY || 0;
      this.mouse.px = px; this.mouse.py = py; const u = this.toUI(px, py); this.mouse.x = u.x; this.mouse.y = u.y; this.mouse.moved = G.time;
    });
    const up = (e) => {
      if (e.pointerType === 'touch') {
        const m = this.touch.move; if (m && m.id === e.pointerId) this.touch.move = null;
        const lk = this.touch.look; if (lk && lk.id === e.pointerId) this.touch.look = null;
        for (const k in this.touch.buttons) if (this.touch.buttons[k] === e.pointerId) delete this.touch.buttons[k];
        return;
      }
      if (e.button >= 0 && e.button < 3) this.mouse.down[e.button] = false;
    };
    uiCanvas.addEventListener('pointerup', up); uiCanvas.addEventListener('pointercancel', up);
    window.addEventListener('gamepadconnected', () => { G.hasPad = true; });
  },
  requestLock() { try { const p = uiCanvas.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(() => { try { uiCanvas.requestPointerLock(); } catch (e) { /* ignore */ } }); } catch (e) { try { uiCanvas.requestPointerLock(); } catch (e2) { /* unsupported */ } } },
  releaseLock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignore */ } },
  pollPads() {
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    this.padEvents.clear();
    const dz = (v) => Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84;
    const map = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'Select', 9: 'Start', 12: 'Up', 13: 'Down', 14: 'Left', 15: 'Right' };
    for (let i = 0; i < gps.length; i++) {
      const gp = gps[i]; if (!gp || !gp.connected) { if (this.pads[i]) this.pads[i].on = false; continue; }
      G.hasPad = true;
      const P = this.pads[i] || (this.pads[i] = { on: true, prev: [], jp: new Set(), prevLy: 0, prevLx: 0 });
      P.on = true; P.jp.clear();
      P.lx = dz(gp.axes[0] || 0); P.ly = dz(gp.axes[1] || 0); P.rx = dz(gp.axes[2] || 0); P.ry = dz(gp.axes[3] || 0);
      const b = gp.buttons.map(x => x.pressed || x.value > 0.5); P.b = b;
      for (const k in map) if (b[k] && !P.prev[k]) { P.jp.add(map[k]); this.padEvents.add(map[k]); Sound.unlock(); }
      if (P.ly < -0.6 && !(P.prevLy < -0.6)) { P.jp.add('Up'); this.padEvents.add('Up'); }
      if (P.ly > 0.6 && !(P.prevLy > 0.6)) { P.jp.add('Down'); this.padEvents.add('Down'); }
      if (P.lx < -0.6 && !(P.prevLx < -0.6)) { P.jp.add('Left'); this.padEvents.add('Left'); }
      if (P.lx > 0.6 && !(P.prevLx > 0.6)) { P.jp.add('Right'); this.padEvents.add('Right'); }
      P.prevLy = P.ly; P.prevLx = P.lx; P.prev = b;
    }
  },
  connectedPads() { return this.pads.filter(p => p && p.on).length; },
  jp(...codes) { for (const c of codes) if (this.pressed.has(c)) return true; return false; },
  down(...codes) { for (const c of codes) if (this.keys.has(c)) return true; return false; },
  pe(code) { return this.padEvents.has(code); },
  menuUp() { return this.jp('ArrowUp', 'KeyW') || this.pe('Up'); },
  menuDown() { return this.jp('ArrowDown', 'KeyS') || this.pe('Down'); },
  menuLeft() { return this.jp('ArrowLeft', 'KeyA') || this.pe('Left'); },
  menuRight() { return this.jp('ArrowRight', 'KeyD') || this.pe('Right'); },
  confirm() { return this.jp('Enter', 'Space') || this.pe('A'); },
  back() { return this.jp('Escape', 'Backspace') || this.pe('B'); },
  anyKey() { return this.pressed.size > 0 || this.padEvents.size > 0; },
  pause() { return this.jp('Escape', 'KeyP') || this.pe('Start'); },
  endFrame() { this.pressed.clear(); this.mouse.clicked = false; this.mouse.rclicked = false; this.mouse.dx = 0; this.mouse.dy = 0; if (this.touch.look) { this.touch.look.dx = 0; this.touch.look.dy = 0; } }
};
// Per-player input sources -------------------------------------------------
class KBMSource {
  constructor() { this.kind = 'kbm'; }
  state() {
    const k = Input.keys; let x = 0, z = 0, y = 0;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1; if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) z += 1; if (k.has('KeyS') || k.has('ArrowDown')) z -= 1;
    if (k.has('Space')) y += 1; if (k.has('KeyC') || k.has('ControlLeft') || k.has('ControlRight')) y -= 1;
    const canLook = Input.locked || Input.lockFailed || Input.mouse.down[2] || Input.mouse.down[0];
    const sens = 0.0022 * G.settings.sens * (canLook ? 1 : 0);
    return { x, y, z, lookX: Input.mouse.dx * sens, lookY: Input.mouse.dy * sens * (G.settings.invertY ? -1 : 1), fire: Input.mouse.down[0], special: Input.jp('ShiftLeft', 'ShiftRight', 'Mouse2', 'KeyQ') };
  }
}
class PadSource {
  constructor(index) { this.kind = 'pad'; this.index = index; }
  state() {
    const P = Input.pads[this.index]; if (!P || !P.on) return { x: 0, y: 0, z: 0, lookX: 0, lookY: 0, fire: false, special: false };
    const curve = (v) => Math.sign(v) * Math.pow(Math.abs(v), 1.6);
    const b = P.b || [];
    return { x: P.lx, z: -P.ly, y: (b[5] ? 1 : 0) - (b[4] ? 1 : 0), lookX: curve(P.rx) * 2.8 * G.settings.sens * G.dt, lookY: curve(P.ry) * 2.0 * G.settings.sens * G.dt * (G.settings.invertY ? -1 : 1), fire: !!b[7], special: P.jp.has('LT') || P.jp.has('X') || P.jp.has('Y') };
  }
}
class TouchSource {
  constructor() { this.kind = 'touch'; }
  state() {
    const m = Input.touch.move; let x = 0, z = 0;
    if (m) { x = clamp((m.x - m.ox) / 50, -1, 1); z = -clamp((m.y - m.oy) / 50, -1, 1); }
    const lk = Input.touch.look; const lx = lk ? lk.dx * 0.0045 : 0, ly = lk ? lk.dy * 0.0045 : 0;
    const bt = Input.touch.buttons;
    return { x, z, y: (bt.up ? 1 : 0) - (bt.down ? 1 : 0), lookX: lx, lookY: ly * (G.settings.invertY ? -1 : 1), fire: !!bt.fire, special: Input.jp('TouchSpecial') };
  }
}

// ---------- sound (Web Audio, fully synthesized, stereo-positioned) ----------
const Sound = {
  ctx: null, master: null, sfx: null, mus: null, ready: false, unlocked: false, muted: false,
  music: { intensity: 0, next: 0, step: 0, timer: null, mode: 'menu' },
  listener: { x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0 },
  unlock() {
    if (this.unlocked) { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
      this.comp = this.ctx.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 4; this.comp.connect(this.master);
      this.sfx = this.ctx.createGain(); this.sfx.connect(this.comp);
      this.mus = this.ctx.createGain(); this.mus.connect(this.comp);
      this.ready = true; this.unlocked = true; this.applyVolumes(); this.startMusic();
    } catch (e) { this.ready = false; }
  },
  applyVolumes() {
    if (!this.ready) return;
    this.sfx.gain.value = (this.muted ? 0 : G.settings.sfx / 100) * 0.9;
    this.mus.gain.value = (this.muted ? 0 : G.settings.music / 100) * 0.4;
  },
  toggleMute() { this.muted = !this.muted; this.applyVolumes(); },
  spatial(pos) {
    if (!pos) return { pan: 0, vol: 1 };
    const l = this.listener, dx = pos.x - l.x, dy = pos.y - l.y, dz = pos.z - l.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const pan = clamp((dx * l.rx + dy * l.ry + dz * l.rz) / d * 0.8, -1, 1);
    const vol = clamp(1.1 - d / 110, 0.08, 1);
    return { pan, vol };
  },
  out(o) { // builds gain->panner chain, returns gain node to connect into
    const c = this.ctx, g = c.createGain(); const sp = this.spatial(o.pos);
    g.gain.value = 1;
    if (c.createStereoPanner && o.pos) { const p = c.createStereoPanner(); p.pan.value = sp.pan; g.connect(p); p.connect(o.music ? this.mus : this.sfx); }
    else g.connect(o.music ? this.mus : this.sfx);
    return { g, vol: sp.vol };
  },
  tone(o) {
    if (!this.ready) return;
    const c = this.ctx, t0 = o.at || c.currentTime, d = o.d || 0.1;
    const osc = c.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + d);
    const { g, vol } = this.out(o); const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0); env.gain.linearRampToValueAtTime((o.g || 0.2) * vol, t0 + (o.a || 0.005)); env.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    let node = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
    node.connect(env); env.connect(g);
    osc.start(t0); osc.stop(t0 + d + 0.05);
  },
  noise(o) {
    if (!this.ready) return;
    const c = this.ctx, t0 = o.at || c.currentTime, d = o.d || 0.2;
    const n = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, n, c.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = o.hp ? 'highpass' : (o.bp ? 'bandpass' : 'lowpass'); f.frequency.setValueAtTime(o.f || 1000, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.f2), t0 + d);
    const { g, vol } = this.out(o); const env = c.createGain();
    env.gain.setValueAtTime((o.g || 0.3) * vol, t0); env.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    src.connect(f); f.connect(env); env.connect(g); src.start(t0); src.stop(t0 + d + 0.02);
  },
  play(name, pos) {
    if (!this.ready) return;
    const now = this.ctx.currentTime, P = (o) => Object.assign({ pos }, o);
    switch (name) {
      case 'shot_plasma': this.tone(P({ type: 'square', f: 920, f2: 380, d: 0.07, g: 0.12 })); break;
      case 'shot_rail': this.noise(P({ f: 2500, hp: true, d: 0.14, g: 0.16 })); this.tone(P({ type: 'sawtooth', f: 220, f2: 1600, d: 0.18, g: 0.12 })); break;
      case 'shot_mini': this.noise(P({ f: 1800, d: 0.05, g: 0.13 })); this.tone(P({ type: 'triangle', f: 320, f2: 180, d: 0.05, g: 0.09 })); break;
      case 'shot_rocket': this.noise(P({ f: 600, f2: 200, d: 0.3, g: 0.2 })); this.tone(P({ type: 'sawtooth', f: 140, f2: 60, d: 0.3, g: 0.1 })); break;
      case 'shot_enemy': this.tone(P({ type: 'triangle', f: 640, f2: 300, d: 0.08, g: 0.1 })); break;
      case 'shot_heavy': this.tone(P({ type: 'sawtooth', f: 200, f2: 90, d: 0.14, g: 0.13 })); this.noise(P({ f: 900, d: 0.1, g: 0.08 })); break;
      case 'torpedo': this.noise(P({ f: 500, f2: 150, d: 0.4, g: 0.18 })); this.tone(P({ type: 'sine', f: 160, f2: 110, d: 0.4, g: 0.1 })); break;
      case 'explode': this.noise(P({ f: 1200, f2: 80, d: 0.55, g: 0.5 })); this.tone(P({ type: 'sine', f: 95, f2: 28, d: 0.5, g: 0.35 })); break;
      case 'explode_big': this.noise(P({ f: 900, f2: 40, d: 1.3, g: 0.7 })); this.tone(P({ type: 'sine', f: 70, f2: 20, d: 1.1, g: 0.5 })); this.tone(P({ type: 'sawtooth', f: 50, f2: 25, d: 0.9, g: 0.2, lp: 300 })); break;
      case 'hit': this.tone(P({ type: 'sine', f: 240, f2: 160, d: 0.04, g: 0.1 })); break;
      case 'hit_metal': this.tone(P({ type: 'square', f: 1800, f2: 900, d: 0.04, g: 0.05 })); this.noise(P({ f: 3000, hp: true, d: 0.04, g: 0.06 })); break;
      case 'hurt': this.tone({ type: 'sawtooth', f: 130, f2: 55, d: 0.28, g: 0.25, lp: 800 }); this.noise({ f: 400, d: 0.2, g: 0.2 }); break;
      case 'death': this.tone({ type: 'sawtooth', f: 220, f2: 30, d: 0.9, g: 0.3, lp: 600 }); this.noise({ f: 300, d: 0.8, g: 0.3 }); break;
      case 'pickup': this.tone({ type: 'square', f: 660, d: 0.08, g: 0.1 }); this.tone({ type: 'square', f: 990, d: 0.12, g: 0.1, at: now + 0.08 }); break;
      case 'heal': this.tone({ type: 'sine', f: 520, f2: 1040, d: 0.25, g: 0.12 }); break;
      case 'special': this.tone({ type: 'sawtooth', f: 180, f2: 1800, d: 0.4, g: 0.15, lp: 2500 }); break;
      case 'dash': this.noise(P({ f: 2000, f2: 400, d: 0.25, g: 0.25 })); break;
      case 'ink': this.noise({ f: 300, f2: 80, d: 0.6, g: 0.25 }); break;
      case 'ui_move': this.tone({ type: 'square', f: 520, d: 0.03, g: 0.05 }); break;
      case 'ui_ok': this.tone({ type: 'square', f: 700, d: 0.06, g: 0.07 }); this.tone({ type: 'square', f: 1050, d: 0.1, g: 0.07, at: now + 0.06 }); break;
      case 'ui_back': this.tone({ type: 'square', f: 500, f2: 300, d: 0.1, g: 0.06 }); break;
      case 'alarm': for (let i = 0; i < 3; i++) { this.tone({ type: 'square', f: 440, d: 0.18, g: 0.1, at: now + i * 0.4, lp: 1500 }); this.tone({ type: 'square', f: 660, d: 0.18, g: 0.1, at: now + i * 0.4 + 0.2, lp: 1500 }); } break;
      case 'laser_charge': this.tone(P({ type: 'sawtooth', f: 200, f2: 1200, d: 0.8, g: 0.08, lp: 3000 })); break;
      case 'laser': this.tone(P({ type: 'sawtooth', f: 900, f2: 500, d: 0.5, g: 0.14, lp: 4000 })); this.noise(P({ f: 4000, hp: true, d: 0.5, g: 0.08 })); break;
      case 'clear': [523, 659, 784, 1046].forEach((f, i) => this.tone({ type: 'triangle', f, d: 0.3, g: 0.12, at: now + i * 0.12 })); break;
      case 'objective': [660, 880].forEach((f, i) => this.tone({ type: 'triangle', f, d: 0.2, g: 0.1, at: now + i * 0.1 })); break;
      case 'gameover': [392, 311, 261, 196].forEach((f, i) => this.tone({ type: 'sawtooth', f, d: 0.5, g: 0.1, lp: 1200, at: now + i * 0.3 })); break;
      case 'radio': this.noise({ f: 2200, bp: true, d: 0.12, g: 0.08 }); this.tone({ type: 'square', f: 1200, d: 0.05, g: 0.04, at: now + 0.1 }); break;
      case 'turbine': this.tone(P({ type: 'sawtooth', f: 60, f2: 58, d: 0.5, g: 0.12, lp: 200 })); break;
      case 'crumble': this.noise({ f: 300, f2: 60, d: 1.4, g: 0.35 }); break;
    }
  },
  // ---- adaptive procedural score: D minor, 8th-note grid, 8 bars ----
  setIntensity(i) { this.music.intensity = i; },
  startMusic() { if (!this.ready || this.music.timer) return; this.music.next = this.ctx.currentTime + 0.15; this.music.timer = setInterval(() => this.schedule(), 70); },
  schedule() {
    if (!this.ready || document.hidden) { this.music.next = this.ctx.currentTime + 0.1; return; }
    const I = this.music.intensity, bpm = I >= 2 ? 132 : I === 1 ? 112 : 88, spb = 60 / bpm / 2;
    while (this.music.next < this.ctx.currentTime + 0.3) { this.playStep(this.music.step, this.music.next, spb, I); this.music.step = (this.music.step + 1) % 64; this.music.next += spb; }
  },
  playStep(step, at, dur, I) {
    const bar = Math.floor(step / 8), s8 = step % 8;
    const roots = [73.42, 73.42, 58.27, 55.0, 73.42, 87.31, 98.0, 55.0];
    const chords = [[146.8, 174.6, 220], [146.8, 174.6, 220], [116.5, 146.8, 174.6], [110, 130.8, 164.8], [146.8, 174.6, 220], [174.6, 220, 261.6], [196, 233.1, 293.7], [110, 130.8, 164.8]];
    const root = roots[bar], ch = chords[bar];
    if (s8 === 0) for (let i = 0; i < 3; i++) this.tone({ type: 'triangle', f: ch[i] * (I >= 2 ? 1 : 0.5), d: dur * 8, a: dur * 2, g: I === 0 ? 0.05 : 0.035, music: true, at, lp: 900 });
    if (I === 0 && s8 === 4 && bar % 2 === 0) this.tone({ type: 'sine', f: ch[2] * 2, f2: ch[2] * 2.01, d: dur * 4, a: dur, g: 0.03, music: true, at });
    if (I >= 1) {
      if (s8 % 2 === 0) this.tone({ type: 'sawtooth', f: root, d: dur * 1.6, g: 0.16, music: true, at, lp: 420 });
      if (s8 === 0 || s8 === 4) this.tone({ type: 'sine', f: 150, f2: 38, d: 0.22, g: 0.5, music: true, at });
      this.noise({ f: 6000, hp: true, d: 0.03, g: s8 % 2 ? 0.06 : 0.03, music: true, at });
      const arpN = [0, 2, 1, 2, 0, 1, 2, 1][s8];
      if (I >= 2 || s8 % 2 === 1 || bar % 2 === 1) this.tone({ type: 'square', f: ch[arpN] * 2, d: dur * 0.9, g: 0.045, music: true, at, lp: 2200 });
    }
    if (I >= 2) {
      if (s8 === 2 || s8 === 6) this.noise({ f: 1800, bp: true, d: 0.12, g: 0.25, music: true, at });
      if (s8 === 7 && bar % 2 === 1) this.tone({ type: 'sawtooth', f: ch[2] * 4, f2: ch[0] * 4, d: dur * 1.5, g: 0.06, music: true, at, lp: 3000 });
      if (s8 === 3 && bar % 4 === 3) this.tone({ type: 'sawtooth', f: root * 2, d: dur * 2, g: 0.05, music: true, at, lp: 900 });
    }
  }
};

