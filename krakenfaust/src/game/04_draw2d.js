// ---- 04_draw2d.js ----
// ============================================================
//  Drawing: primitives, creatures, enemies, insignia, scenery
// ============================================================
function rr(c, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } }
function ell(c, x, y, rx, ry, rot, fill) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } }
function poly(c, pts, fill) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } }
const FD = (size) => `${size}px "Black Ops One", Impact, "Arial Narrow", "Helvetica Neue", sans-serif`;
const FU = (size, w = 600) => `${w} ${size}px "Barlow Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
function text(c, s, x, y, o = {}) {
  c.save(); c.font = o.font || FU(16); c.fillStyle = o.color || '#e8e2d2'; c.textAlign = o.align || 'left'; c.textBaseline = o.base || 'alphabetic';
  if (o.alpha != null) c.globalAlpha = o.alpha;
  if (o.shadow) { c.shadowColor = o.shadow; c.shadowBlur = o.blur || 10; }
  if (o.stroke) { c.lineWidth = o.lw || 3; c.strokeStyle = o.stroke; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillText(s, x, y); c.restore();
}
function wrapText(c, s, x, y, maxW, lineH, o = {}) {
  c.save(); c.font = o.font || FU(16);
  let yy = y;
  for (const p of String(s).split('\n')) {
    if (p === '') { yy += lineH * 0.6; continue; }
    let line = '';
    for (const w of p.split(' ')) {
      const test = line ? line + ' ' + w : w;
      if (c.measureText(test).width > maxW && line) { text(c, line, x, yy, o); yy += lineH; line = w; } else line = test;
    }
    if (line) { text(c, line, x, yy, o); yy += lineH; }
  }
  c.restore(); return yy;
}
function glow(c, x, y, r, color, a = 0.6) {
  if (r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalAlpha = clamp(a, 0, 1); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- insignia ----------
// Fictional faction emblem ("Zahnrad-Anker"): gear ring around an anchor. Not a historical symbol.
function drawEmblem(c, x, y, r, o = {}) {
  c.save(); c.translate(x, y);
  circ(c, 0, 0, r, o.bg || '#101212');
  c.strokeStyle = o.fg || '#e8e2d2'; c.lineWidth = r * 0.11; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, r * 0.8, 0, TAU); c.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84); c.lineTo(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97); c.stroke(); }
  c.lineWidth = r * 0.14;
  c.beginPath(); c.moveTo(0, -r * 0.5); c.lineTo(0, r * 0.5); c.stroke();
  c.beginPath(); c.moveTo(-r * 0.3, -r * 0.28); c.lineTo(r * 0.3, -r * 0.28); c.stroke();
  c.beginPath(); c.arc(0, r * 0.08, r * 0.42, Math.PI * 0.12, Math.PI * 0.88); c.stroke();
  c.lineWidth = r * 0.09; c.beginPath(); c.arc(0, -r * 0.58, r * 0.1, 0, TAU); c.stroke();
  c.restore();
}
// Balkenkreuz: straight-armed black cross with white flank bars (historic vehicle marking, still a Bundeswehr emblem; not a §86a symbol).
function drawBalkenkreuz(c, x, y, s) {
  c.save(); c.translate(x, y);
  const tk = s * 0.36, e = Math.max(0.8, s * 0.16);
  c.fillStyle = '#0e0f0f'; c.fillRect(-s, -tk, 2 * s, 2 * tk); c.fillRect(-tk, -s, 2 * tk, 2 * s);
  c.fillStyle = '#e8e2d2';
  c.fillRect(-s, -tk - e, s - tk, e); c.fillRect(tk, -tk - e, s - tk, e); c.fillRect(-s, tk, s - tk, e); c.fillRect(tk, tk, s - tk, e);
  c.fillRect(-tk - e, -s, e, s - tk); c.fillRect(tk, -s, e, s - tk); c.fillRect(-tk - e, tk, e, s - tk); c.fillRect(tk, tk, e, s - tk);
  c.restore();
}

// ---------- weapons ----------
function drawGun(c, x, y, a, kind, flash, col = '#39d4ff') {
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = '#1e2a30';
  if (kind === 'plasma') { rr(c, -10, -4, 24, 8, 2); c.fill(); c.fillStyle = '#0f171b'; c.fillRect(10, -2, 10, 4); c.fillStyle = col; c.fillRect(-4, -2, 8, 2); circ(c, 20, 0, 1.6, col); }
  else if (kind === 'rail') { rr(c, -14, -5, 30, 10, 2); c.fill(); c.fillStyle = '#0f171b'; c.fillRect(14, -2, 20, 4); c.fillStyle = col; for (let i = 0; i < 3; i++) c.fillRect(16 + i * 5, -4, 2, 8); c.fillRect(-10, -2, 6, 2); }
  else if (kind === 'mini') { rr(c, -14, -7, 26, 14, 3); c.fill(); c.fillStyle = '#0f171b'; c.fillRect(10, -5.5, 22, 3); c.fillRect(10, -1.5, 22, 3); c.fillRect(10, 2.5, 22, 3); c.fillStyle = col; c.fillRect(-10, -2, 6, 4); c.fillStyle = '#2a3b44'; rr(c, -8, 6, 10, 8, 2); c.fill(); }
  if (flash > 0) glow(c, kind === 'mini' ? 34 : 24, 0, 10 + flash * 14, col, flash);
  c.restore();
}

// ---------- player creatures (drawn facing +x; caller mirrors) ----------
function drawOctopus(c, t, aim, flash, col, alt) {
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1, k = i < 4 ? i : i - 4;
    const baseA = Math.PI / 2 + side * (0.22 + k * 0.4);
    let px = Math.cos(baseA) * 12, py = 8 + Math.sin(baseA) * 4, ang = baseA;
    const segs = 9, len = (30 + k * 4) / segs;
    for (let s = 0; s < segs; s++) {
      const r = 5.6 - s * 0.55;
      circ(c, px, py, r, s % 3 === 2 ? col.dark : col.base);
      if (s % 2 === 1) circ(c, px + side * r * 0.3, py + r * 0.45, r * 0.3, col.light);
      ang += Math.sin(t * 4.5 + i * 0.9 + s * 0.65) * 0.26 - side * 0.05;
      px += Math.cos(ang) * len; py += Math.sin(ang) * len;
    }
  }
  const g = c.createRadialGradient(-6, -18, 4, 0, -8, 30); g.addColorStop(0, col.light); g.addColorStop(0.35, col.base); g.addColorStop(1, col.dark);
  c.fillStyle = g; c.beginPath(); c.moveTo(-22, 4); c.bezierCurveTo(-27, -14, -16, -35, 0, -35); c.bezierCurveTo(16, -35, 27, -14, 22, 4); c.bezierCurveTo(14, 11, -14, 11, -22, 4); c.fill();
  c.fillStyle = 'rgba(16,36,46,0.88)'; rr(c, -21, -17, 42, 7, 3); c.fill(); c.fillStyle = '#39d4ff'; c.fillRect(-18, -14.5, 8, 2); c.fillRect(10, -14.5, 6, 2);
  const ex = Math.cos(aim) * 2, ey = Math.sin(aim) * 1.5;
  for (const sx of [-1, 1]) {
    ell(c, sx * 9, -4, 6, 6.5, 0, '#f3efe4'); circ(c, sx * 9 + ex, -4 + ey, 3.2, '#111'); circ(c, sx * 9 + ex - 1, -5.5 + ey, 1, '#fff');
    c.strokeStyle = col.dark; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx * 15, -13); c.lineTo(sx * 4, -9.5); c.stroke();
  }
  const nx = -Math.sin(aim), ny = Math.cos(aim);
  drawGun(c, nx * 10, 6 + ny * 10, aim, 'plasma', alt === 0 ? flash : 0);
  drawGun(c, -nx * 10, 6 - ny * 10, aim, 'plasma', alt === 1 ? flash : 0);
}
function drawSwordfish(c, t, aim, flash, col) {
  const tw = Math.sin(t * 9) * 5;
  poly(c, [-26, 0, -44, -13 + tw, -38, tw * 0.4, -44, 13 + tw], col.dark);
  const g = c.createLinearGradient(0, -10, 0, 10); g.addColorStop(0, col.base); g.addColorStop(0.55, col.base); g.addColorStop(0.6, col.light); g.addColorStop(1, col.light);
  ell(c, 0, 0, 30, 9.5, 0, g);
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-24, 1); c.lineTo(22, 1); c.stroke();
  c.fillStyle = col.dark; c.beginPath(); c.moveTo(-20, -7); c.quadraticCurveTo(-8, -28 + Math.sin(t * 3), 12, -7); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-16 + i * 7, -8); c.lineTo(-12 + i * 6, -16 - i * 1.5); c.stroke(); }
  poly(c, [4, 4, -10, 14 + Math.sin(t * 6) * 2, -6, 4], col.dark);
  poly(c, [27, -2.5, 62, -0.5, 27, 2], col.sword);
  circ(c, 17, -2.5, 3.5, '#f3efe4'); circ(c, 18, -2.5, 2, '#111'); circ(c, 18.6, -3.2, 0.7, '#fff');
  c.strokeStyle = '#1e2a30'; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, -9); c.lineTo(-4, 9); c.moveTo(6, -9); c.lineTo(6, 9); c.stroke();
  drawGun(c, 1, -12, aim, 'rail', flash);
}
function drawHammerhead(c, t, aim, flash, col) {
  const tw = Math.sin(t * 7) * 5;
  poly(c, [-30, 0, -50, -16 + tw, -44, tw * 0.3, -48, 12 + tw], col.dark);
  const g = c.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, col.base); g.addColorStop(0.5, col.base); g.addColorStop(0.56, col.light); g.addColorStop(1, col.light);
  c.fillStyle = g; c.beginPath(); c.moveTo(-32, 0); c.bezierCurveTo(-26, -16, 10, -16, 30, -6); c.lineTo(34, 0); c.lineTo(30, 6); c.bezierCurveTo(10, 16, -26, 16, -32, 0); c.fill();
  poly(c, [26, -7, 40, -16, 44, -14, 44, 14, 40, 16, 26, 7], col.base);
  circ(c, 42, -12, 2.6, '#111'); circ(c, 42, 12, 2.6, '#111');
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(14 - i * 4, -6); c.lineTo(13 - i * 4, 5); c.stroke(); }
  poly(c, [-10, -10, -2, -30, 8, -10], col.dark);
  poly(c, [6, 8, -6, 24 + Math.sin(t * 5) * 2, -10, 8], col.dark);
  c.fillStyle = 'rgba(40,50,56,0.9)'; rr(c, -14, -11, 26, 8, 3); c.fill(); c.fillStyle = '#39d4ff'; c.fillRect(-10, -9, 4, 2); c.fillRect(0, -9, 4, 2);
  drawGun(c, 4, 10, aim, 'mini', flash);
}
function drawCreature(c, id, t, aim, flash, alt) {
  const ch = CHARS[id]; const flip = Math.cos(aim) < 0 && id !== 'krake';
  c.save(); if (flip) c.scale(-1, 1);
  const a = flip ? Math.PI - aim : aim;
  if (id === 'krake') drawOctopus(c, t, a, flash, ch.color, alt);
  else if (id === 'schwert') drawSwordfish(c, t, a, flash, ch.color);
  else drawHammerhead(c, t, a, flash, ch.color);
  c.restore();
}

// ---------- enemies ----------
function drawDiver(c, t, aim, v, o = {}) {
  const suit = v === 'heavy' ? '#474d42' : '#5b6652', helmet = '#3a3f35', dark = '#262a24';
  const kick = Math.sin(t * 7 + (o.seed || 0)) * 5;
  c.fillStyle = '#2b2f2b'; rr(c, -14, -14, 6, 20, 3); c.fill(); rr(c, -20, -12, 6, 18, 3); c.fill(); circ(c, -11, -15, 2, '#c2231f');
  if (v === 'jet') { const f = 12 + Math.random() * 10; const g = c.createLinearGradient(-20, 0, -20 - f, 0); g.addColorStop(0, 'rgba(255,200,80,0.9)'); g.addColorStop(1, 'rgba(255,60,0,0)'); poly(c, [-20, -6, -20 - f, 0, -20, 6], g); }
  c.strokeStyle = suit; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-2, 8); c.lineTo(-8, 22 + kick * 0.3); c.stroke(); c.beginPath(); c.moveTo(3, 8); c.lineTo(-2, 24 - kick * 0.3); c.stroke();
  poly(c, [-8, 22 + kick * 0.3, -22, 28 + kick, -6, 27 + kick * 0.3], '#111'); poly(c, [-2, 24 - kick * 0.3, -16, 32 - kick, 0, 29 - kick * 0.3], '#111');
  c.fillStyle = suit; rr(c, -9, -12, 18, 22, 5); c.fill();
  c.fillStyle = dark; c.fillRect(-9, -2, 18, 2.5);
  if (v === 'heavy') { c.fillStyle = '#363b33'; rr(c, -10, -13, 20, 10, 3); c.fill(); rr(c, -12, -14, 6, 6, 2); c.fill(); rr(c, 6, -14, 6, 6, 2); c.fill(); }
  c.fillStyle = '#8a1c1c'; c.fillRect(5, -11, 3, 3);
  ell(c, 1, -18, 7, 7.5, 0, '#1a1d1a');
  c.fillStyle = '#ff3b2f'; c.fillRect(2, -20, 6, 2.2); glow(c, 5, -19, 6, '#ff3b2f', 0.45);
  c.strokeStyle = '#2a2d2a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(4, -14); c.quadraticCurveTo(-4, -8, -12, -10); c.stroke();
  c.fillStyle = helmet; c.beginPath(); c.moveTo(9, -20); c.lineTo(10.5, -21.5); c.lineTo(8, -23); c.quadraticCurveTo(6, -30, 0, -31); c.quadraticCurveTo(-7, -30, -9, -24); c.quadraticCurveTo(-10, -21, -12, -18); c.lineTo(-8, -18); c.quadraticCurveTo(-4, -21, 2, -21); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.08)'; ell(c, -1, -28, 5, 2, 0); c.fill();
  c.save(); c.translate(3, -4); c.rotate(aim);
  c.fillStyle = '#161a1c'; rr(c, -8, -3, 22, 6, 1.5); c.fill(); c.fillRect(14, -1.5, 10, 3); c.fillRect(-3, 2, 4, 7);
  c.fillStyle = '#c2231f'; c.fillRect(0, -2, 5, 1.5);
  if (o.flash) glow(c, 25, 0, 9, '#ffb16b', o.flash);
  c.restore();
  if (v === 'heavy') { c.fillStyle = '#3f4642'; rr(c, 10, -22, 12, 32, 3); c.fill(); c.strokeStyle = '#1c1f1c'; c.lineWidth = 1.5; rr(c, 10, -22, 12, 32, 3); c.stroke(); drawBalkenkreuz(c, 16, -6, 4.5); }
  c.strokeStyle = suit; c.lineWidth = 5; c.beginPath(); c.moveTo(-6, -8); c.lineTo(2 + Math.cos(aim) * 8, -6 + Math.sin(aim) * 8); c.stroke();
}
function drawDrone(c, t, a) {
  c.save(); c.rotate(a);
  ell(c, 0, 0, 16, 6, 0, '#3b4240'); poly(c, [-10, 0, -18, -8, -14, 0, -18, 8], '#2a2f2d');
  circ(c, 8, 0, 3, '#ff3b2f'); glow(c, 8, 0, 8, '#ff3b2f', 0.6);
  c.strokeStyle = '#9aa5a8'; c.lineWidth = 1.5; const r = Math.sin(t * 30) * 7; c.beginPath(); c.moveTo(-17, -r); c.lineTo(-17, r); c.stroke();
  drawBalkenkreuz(c, -2, 0, 3);
  c.restore();
}
function drawTurret(c, t, a, mount) {
  c.save(); if (mount === 'ceil') c.rotate(Math.PI);
  const la = mount === 'ceil' ? a - Math.PI : a;
  c.fillStyle = '#2d3436'; rr(c, -16, 8, 32, 10, 2); c.fill();
  circ(c, 0, 4, 12, '#3d4548'); circ(c, 0, 4, 8, '#232829');
  c.save(); c.translate(0, 2); c.rotate(la); c.fillStyle = '#1b1f20'; rr(c, 0, -5, 26, 4, 1); c.fill(); rr(c, 0, 1, 26, 4, 1); c.fill(); c.fillStyle = '#c2231f'; c.fillRect(4, -1, 6, 2); c.restore();
  circ(c, 0, -4, 2, '#ff3b2f'); glow(c, 0, -4, 7, '#ff3b2f', 0.5 + 0.3 * Math.sin(t * 6));
  c.restore();
}
function drawMine(c, t) {
  circ(c, 0, 0, 11, '#2b2f2e'); c.strokeStyle = '#2b2f2e'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); c.stroke(); }
  const bl = Math.sin(t * 5) > 0; circ(c, 0, 0, 3, bl ? '#ff3b2f' : '#5a1a1a'); if (bl) glow(c, 0, 0, 10, '#ff3b2f', 0.6);
}

// ---------- scenery ----------
function drawWaterBackdrop(c, pal, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, pal.top); g.addColorStop(1, pal.bottom);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
function drawLightRays(c, t, camx, w, h, strength) {
  if (strength <= 0) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 190 - camx * 0.12 + Math.sin(t * 0.2 + i) * 30) % (w + 400) + w + 400) % (w + 400) - 200;
    const a = (0.05 + 0.03 * Math.sin(t * 0.6 + i * 2)) * strength;
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(170,230,255,${a})`); g.addColorStop(1, 'rgba(170,230,255,0)');
    poly(c, [x, 0, x + 70, 0, x + 260, h, x + 60, h], g);
  }
  c.restore();
}
function drawBanner(c, x, y, w, h, t) {
  const wave = Math.sin(t * 1.5 + x * 0.01) * 3;
  c.fillStyle = '#121313'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w + wave, y + h); c.lineTo(x + w / 2 + wave, y + h - 14); c.lineTo(x + wave, y + h); c.closePath(); c.fill();
  c.fillStyle = '#9b1c1c'; c.fillRect(x, y, w, 6); c.fillRect(x + 4, y + 10, 3, h - 30); c.fillRect(x + w - 7, y + 10, 3, h - 30);
  drawEmblem(c, x + w / 2 + wave * 0.4, y + h * 0.42, w * 0.3, { bg: '#1a1b1b', fg: '#e8e2d2' });
}
function drawWallPanel(c, x, y, w, h, seed, opts = {}) {
  const r = mulberry(seed);
  c.fillStyle = opts.col || '#2a3136'; c.fillRect(x, y, w, h);
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2;
  const cols = Math.max(1, Math.round(w / 140)), rows = Math.max(1, Math.round(h / 110));
  for (let i = 1; i < cols; i++) { c.beginPath(); c.moveTo(x + i * w / cols, y); c.lineTo(x + i * w / cols, y + h); c.stroke(); }
  for (let j = 1; j < rows; j++) { c.beginPath(); c.moveTo(x, y + j * h / rows); c.lineTo(x + w, y + j * h / rows); c.stroke(); }
  c.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < cols * rows * 0.7; i++) { const px = x + r() * w, py = y + r() * h; c.fillRect(px, py, 2 + r() * 40, 3); }
  c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < cols * rows * 3; i++) circ(c, x + r() * w, y + r() * h, 1.2, 'rgba(255,255,255,0.08)');
  if (opts.windows) {
    for (let j = 0; j < rows; j++) {
      const wy = y + j * h / rows + 22; const on = r() > 0.25;
      c.fillStyle = on ? (r() > 0.5 ? 'rgba(255,170,70,0.75)' : 'rgba(255,80,60,0.7)') : 'rgba(40,50,60,0.6)';
      c.fillRect(x + 16, wy, w - 32, 9);
      if (on) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,140,60,0.08)'; c.fillRect(x + 10, wy - 6, w - 20, 22); c.restore(); }
    }
  }
}
function drawHazardStripe(c, x, y, w, h) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = '#c9a227'; c.fillRect(x, y, w, h); c.fillStyle = '#151515';
  for (let i = -h; i < w + h; i += 18) poly(c, [x + i, y, x + i + 9, y, x + i + 9 - h, y + h, x + i - h, y + h], '#151515');
  c.restore();
}
function drawPillar(c, x, y, w, h) {
  const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#1f262a'); g.addColorStop(0.3, '#39434a'); g.addColorStop(1, '#161b1e');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(255,255,255,0.06)'; for (let yy = y + 10; yy < y + h; yy += 26) { circ(c, x + 5, yy, 1.5, 'rgba(255,255,255,0.15)'); circ(c, x + w - 5, yy, 1.5, 'rgba(255,255,255,0.15)'); }
  c.fillStyle = '#c2231f'; c.fillRect(x + w / 2 - 1.5, y + 8, 3, h - 16); glow(c, x + w / 2, y + h / 2, w * 1.2, '#c2231f', 0.12);
}
function drawLampCone(c, x, y, dir, len, a) {
  c.save(); c.globalCompositeOperation = 'lighter';
  const g = c.createLinearGradient(x, y, x, y + dir * len); g.addColorStop(0, `rgba(255,220,160,${a})`); g.addColorStop(1, 'rgba(255,220,160,0)');
  poly(c, [x - 6, y, x + 6, y, x + len * 0.55, y + dir * len, x - len * 0.55, y + dir * len], g);
  c.restore();
}
function drawKelp(c, x, baseY, h, t, seed) {
  c.strokeStyle = 'rgba(20,70,50,0.75)'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, baseY);
  for (let i = 1; i <= 6; i++) { const yy = baseY - i * h / 6; c.lineTo(x + Math.sin(t * 1.2 + i * 0.8 + seed) * (i * 3), yy); }
  c.stroke();
}
function drawRock(c, x, y, w, h, seed) {
  const r = mulberry(seed); c.fillStyle = `rgb(${20 + r() * 10 | 0},${34 + r() * 14 | 0},${40 + r() * 14 | 0})`;
  c.beginPath(); c.moveTo(x, y + h);
  const n = 7; for (let i = 0; i <= n; i++) { const px = x + i * w / n, py = y + h - Math.sin(i / n * Math.PI) * h * (0.7 + r() * 0.4); c.lineTo(px, py); }
  c.closePath(); c.fill();
}
function drawWreck(c, x, y, t) { // broken hull piece on the seabed
  c.fillStyle = '#20282c'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 60, y - 70, x + 150, y - 40); c.lineTo(x + 160, y); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + 20 + i * 30, y); c.lineTo(x + 30 + i * 30, y - 30 - i * 6); c.stroke(); }
  drawBalkenkreuz(c, x + 110, y - 22, 9);
}
function drawReactorColumn(c, x, y, w, h, t) {
  c.fillStyle = '#1b2226'; c.fillRect(x, y, w, h);
  const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(90,255,160,0.05)'); g.addColorStop(0.5, `rgba(90,255,160,${0.28 + 0.1 * Math.sin(t * 3)})`); g.addColorStop(1, 'rgba(90,255,160,0.05)');
  c.fillStyle = g; c.fillRect(x + 8, y + 12, w - 16, h - 24);
  c.fillStyle = '#2e373c'; for (let yy = y + 12; yy < y + h; yy += 40) c.fillRect(x, yy, w, 5);
  glow(c, x + w / 2, y + h / 2, w * 1.5, '#5aff9f', 0.1);
}

