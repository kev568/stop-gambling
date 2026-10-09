// ---- 06_models.js ----
// ============================================================
//  Procedural 3D models: fighters, Legion units, bosses, pickups, mission targets
//  All models face +Z. Each returns a THREE.Group with anim(dt, time, state).
// ============================================================
function lathe(pts, segs = 16) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), segs); }
function shadowed(g) { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } }); return g; }
const HELMET_PROFILE = [[0, 0.33], [0.14, 0.32], [0.24, 0.27], [0.3, 0.18], [0.31, 0.06], [0.33, 0.0], [0.4, -0.06], [0.42, -0.1], [0.36, -0.1], [0.3, -0.04]];
function helmetGeo(scale = 1) { return GEO.get('helmet' + scale, () => lathe(HELMET_PROFILE.map(p => [p[0] * scale, p[1] * scale]), 18)); }

// ---------- gun builders ----------
function buildGun(kind, color = 0x39d4ff) {
  const g = new THREE.Group(); const em = MAT.std('gunGlow' + color, { color, emissive: color, emissiveIntensity: 1.2 });
  if (kind === 'plasma') { g.add(mesh(GEO.box(0.3, 0.3, 1.0), MAT.gunmetal, 0, 0, 0)); g.add(mesh(GEO.cyl(0.07, 0.07, 0.5, 8), MAT.darkSteel, 0, 0, 0.7).rotateX(Math.PI / 2)); g.add(mesh(GEO.box(0.12, 0.06, 0.4), em, 0, 0.17, -0.1)); g.add(mesh(GEO.sphere(0.07, 6, 4), em, 0, 0, 0.96)); g.userData.muzzle = V3(0, 0, 1.0); }
  else if (kind === 'rail') { g.add(mesh(GEO.box(0.32, 0.36, 1.4), MAT.gunmetal, 0, 0, -0.1)); g.add(mesh(GEO.cyl(0.08, 0.08, 1.2, 8), MAT.darkSteel, 0, 0, 1.0).rotateX(Math.PI / 2)); for (let i = 0; i < 3; i++) g.add(mesh(GEO.torus(0.2, 0.04, 6, 12), em, 0, 0, 0.6 + i * 0.3)); g.userData.muzzle = V3(0, 0, 1.6); }
  else if (kind === 'mini') { g.add(mesh(GEO.box(0.5, 0.5, 1.1), MAT.gunmetal, 0, 0, -0.2)); const barrels = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; barrels.add(mesh(GEO.cyl(0.05, 0.05, 1.4, 6), MAT.darkSteel, Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.9).rotateX(Math.PI / 2)); } g.add(barrels); g.userData.barrels = barrels; g.add(mesh(GEO.box(0.14, 0.08, 0.5), em, 0, 0.3, -0.2)); g.add(mesh(GEO.box(0.4, 0.3, 0.4), MAT.steel, 0, -0.4, -0.2)); g.userData.muzzle = V3(0, 0, 1.6); }
  else if (kind === 'rifle') { const red = MAT.std('rifleRed', { color: 0xc2231f, emissive: 0xc2231f, emissiveIntensity: 0.9 }); g.add(mesh(GEO.box(0.12, 0.16, 0.9), MAT.gunmetal, 0, 0, 0.1)); g.add(mesh(GEO.cyl(0.03, 0.03, 0.5, 6), MAT.darkSteel, 0, 0.02, 0.75).rotateX(Math.PI / 2)); g.add(mesh(GEO.box(0.08, 0.3, 0.1), MAT.gunmetal, 0, -0.2, 0.05)); g.add(mesh(GEO.box(0.05, 0.03, 0.3), red, 0, 0.1, 0.2)); g.userData.muzzle = V3(0, 0.02, 1.0); }
  else if (kind === 'cannon') { g.add(mesh(GEO.box(1.0, 1.0, 3.2), MAT.gunmetal, 0, 0, 0.4)); g.add(mesh(GEO.cyl(0.26, 0.26, 1.6, 10), MAT.darkSteel, 0, 0, 2.6).rotateX(Math.PI / 2)); g.add(mesh(GEO.box(0.3, 0.1, 1.6), MAT.std('rifleRed', { color: 0xc2231f, emissive: 0xc2231f, emissiveIntensity: 0.9 }), 0, 0.52, 0.6)); g.userData.muzzle = V3(0, 0, 3.4); }
  const mz = new THREE.Object3D(); mz.position.copy(g.userData.muzzle); g.add(mz); g.userData.muzzleObj = mz;
  const flash = new THREE.Sprite(FX.spriteMats[kind === 'rifle' || kind === 'cannon' ? 'orange' : 'cyan']); flash.position.copy(g.userData.muzzle); flash.scale.setScalar(kind === 'cannon' ? 3 : 1.4); flash.visible = false; g.add(flash); g.userData.flash = flash;
  return g;
}
function setFlash(gun, k) { if (gun && gun.userData.flash) { gun.userData.flash.visible = k > 0.05; gun.userData.flash.scale.setScalar((gun.userData.flashSize || 1.4) * (0.6 + k)); } }

// ---------- fighters ----------
function buildOctopus() {
  const g = new THREE.Group(); const base = MAT.creature('krake', 'base'), dark = MAT.creature('krake', 'dark'), light = MAT.creature('krake', 'light');
  const body = new THREE.Group(); g.add(body); g.userData.body = body;
  const head = mesh(GEO.sphere(1, 18, 14), base, 0, 0.75, -0.1); head.scale.set(1.05, 1.3, 1.1); body.add(head);
  const visor = mesh(GEO.box(1.7, 0.3, 0.3), MAT.std('visor', { color: 0x10242e, roughness: 0.3, metalness: 0.6 }), 0, 0.95, 0.9); body.add(visor);
  const cy = MAT.std('cyanGlow', { color: 0x39d4ff, emissive: 0x39d4ff, emissiveIntensity: 1.3 });
  body.add(mesh(GEO.box(0.45, 0.08, 0.05), cy, -0.5, 0.95, 1.07)); body.add(mesh(GEO.box(0.3, 0.08, 0.05), cy, 0.55, 0.95, 1.07));
  for (const sx of [-1, 1]) { const eye = mesh(GEO.sphere(0.28, 10, 8), MAT.std('eyeW', { color: 0xf3efe4, roughness: 0.4 }), sx * 0.46, 0.55, 0.85); body.add(eye); const pupil = mesh(GEO.sphere(0.14, 8, 6), MAT.black, sx * 0.46, 0.55, 1.08); body.add(pupil); const brow = mesh(GEO.box(0.5, 0.09, 0.1), dark, sx * 0.5, 0.88, 0.95); brow.rotation.z = sx * -0.35; body.add(brow); }
  // tentacles
  const arms = []; const skirt = mesh(GEO.torus(0.72, 0.3, 8, 18), dark, 0, -0.1, -0.05); skirt.rotation.x = Math.PI / 2; body.add(skirt);
  for (let i = 0; i < 8; i++) {
    const segs = []; const a = (i / 8) * TAU + Math.PI / 8;
    for (let s = 0; s < 10; s++) { const r = 0.3 - s * 0.02; const m = mesh(GEO.sphere(1, 8, 6), s % 3 === 2 ? dark : base); m.scale.setScalar(r); body.add(m); segs.push(m); if (s % 2 === 1) { const sucker = mesh(GEO.sphere(1, 6, 4), light); sucker.scale.setScalar(r * 0.4); body.add(sucker); segs[s].userData.sucker = sucker; } }
    arms.push({ a, segs, ph: rnd(TAU) });
  }
  // guns on an aiming pivot
  const pivot = new THREE.Group(); pivot.position.set(0, 0.35, 0.3); body.add(pivot); g.userData.pivot = pivot;
  const gl = buildGun('plasma'), gr = buildGun('plasma'); gl.position.set(-0.85, -0.1, 0.4); gr.position.set(0.85, -0.1, 0.4); pivot.add(gl, gr); g.userData.guns = [gl, gr];
  shadowed(g);
  g.anim = (dt, tm, st) => {
    const sp = st.speed || 0, mv = st.moveDir || _v3.set(0, 0, 0);
    for (const arm of arms) {
      const ca = Math.cos(arm.a), sa = Math.sin(arm.a); const bx = ca * 0.62, bz = sa * 0.62; let x = bx, y = -0.1, z = bz;
      let dirX = ca * 0.9, dirY = -0.5, dirZ = sa * 0.9; const len = 0.3;
      const trail = clamp(sp / 14, 0, 1); const curl = 0.9 + 0.3 * Math.sin(tm * 1.3 + arm.ph);
      for (let s = 0; s < 10; s++) {
        const seg = arm.segs[s]; seg.position.set(x, y, z);
        if (seg.userData.sucker) seg.userData.sucker.position.set(x - ca * seg.scale.x * 0.5, y - seg.scale.x * 0.6, z - sa * seg.scale.x * 0.5);
        const wob = Math.sin(tm * 4 + arm.ph + s * 0.75) * 0.3 * (1 - trail * 0.5);
        dirX += Math.cos(arm.a + Math.PI / 2) * wob * 0.4 - mv.x * trail * 0.45 - ca * 0.08 * curl; dirZ += Math.sin(arm.a + Math.PI / 2) * wob * 0.4 - mv.z * trail * 0.45 - sa * 0.08 * curl;
        dirY += -0.22 * curl + Math.sin(tm * 3 + arm.ph + s) * 0.12 - mv.y * trail * 0.3 + (s > 6 ? 0.18 : 0);
        const n = Math.hypot(dirX, dirY, dirZ) || 1; x += dirX / n * len; y += dirY / n * len; z += dirZ / n * len;
      }
    }
    head.position.y = 0.75 + Math.sin(tm * 2) * 0.04;
    setFlash(gl, st.alt === 0 ? st.flash : 0); setFlash(gr, st.alt === 1 ? st.flash : 0);
  };
  g.userData.radius = 1.3; return g;
}
function buildSwordfish() {
  const g = new THREE.Group(); const base = MAT.creature('schwert', 'base'), dark = MAT.creature('schwert', 'dark'), light = MAT.creature('schwert', 'light');
  const body = new THREE.Group(); g.add(body); g.userData.body = body;
  const b = mesh(GEO.sphere(1, 16, 12), base, 0, 0, 0); b.scale.set(0.5, 0.65, 2.4); body.add(b);
  const belly = mesh(GEO.sphere(1, 16, 12), light, 0, -0.12, 0); belly.scale.set(0.46, 0.5, 2.2); body.add(belly);
  const sword = mesh(GEO.cone(0.09, 2.6, 8), MAT.std('sword', { color: 0xdfe6ea, metalness: 0.6, roughness: 0.3 }), 0, 0.05, 3.6); sword.rotation.x = Math.PI / 2; body.add(sword);
  const fin = mesh(GEO.box(0.08, 1.4, 1.6), dark, 0, 0.95, -0.3); fin.geometry = new THREE.BoxGeometry(0.08, 1.4, 1.6); body.add(fin);
  const tail = new THREE.Group(); tail.position.set(0, 0, -2.4); body.add(tail); const tf = mesh(GEO.box(0.08, 1.6, 0.9), dark, 0, 0, -0.5); tail.add(tf);
  for (const sx of [-1, 1]) { const pf = mesh(GEO.box(0.06, 0.3, 1.0), dark, sx * 0.5, -0.2, 0.4); pf.rotation.z = sx * 0.6; pf.rotation.y = sx * -0.3; body.add(pf); const eye = mesh(GEO.sphere(0.12, 8, 6), MAT.black, sx * 0.3, 0.15, 1.9); body.add(eye); }
  const pivot = new THREE.Group(); pivot.position.set(0, 0.85, 0.3); body.add(pivot); g.userData.pivot = pivot;
  const gun = buildGun('rail'); pivot.add(gun); g.userData.guns = [gun];
  for (const z of [-0.6, 0.8]) { const strap = mesh(GEO.torus(0.62, 0.05, 6, 16), MAT.gunmetal, 0, 0, z); body.add(strap); }
  shadowed(g);
  g.anim = (dt, tm, st) => { const sp = st.speed || 0; tail.rotation.y = Math.sin(tm * (6 + sp * 0.6)) * 0.45; fin.rotation.x = Math.sin(tm * 2) * 0.05; setFlash(gun, st.flash); };
  g.userData.radius = 1.4; return g;
}
function buildHammerhead() {
  const g = new THREE.Group(); const base = MAT.creature('hammer', 'base'), dark = MAT.creature('hammer', 'dark'), light = MAT.creature('hammer', 'light');
  const body = new THREE.Group(); g.add(body); g.userData.body = body;
  const b = mesh(GEO.sphere(1, 16, 12), base, 0, 0, 0); b.scale.set(0.85, 0.8, 2.9); body.add(b);
  const belly = mesh(GEO.sphere(1, 16, 12), light, 0, -0.2, 0.1); belly.scale.set(0.8, 0.6, 2.7); body.add(belly);
  const head = mesh(GEO.box(2.6, 0.4, 0.9), base, 0, 0.1, 2.75); body.add(head);
  for (const sx of [-1, 1]) { body.add(mesh(GEO.sphere(0.14, 8, 6), MAT.black, sx * 1.25, 0.1, 3.0)); const pf = mesh(GEO.box(0.08, 0.3, 1.4), dark, sx * 0.9, -0.4, 0.6); pf.rotation.z = sx * 0.9; body.add(pf); }
  const dorsal = mesh(GEO.cone(0.5, 1.6, 4), dark, 0, 1.3, -0.3); dorsal.scale.set(0.3, 1, 1); body.add(dorsal);
  const tail = new THREE.Group(); tail.position.set(0, 0, -2.8); body.add(tail); tail.add(mesh(GEO.box(0.1, 1.8, 1.0), dark, 0, 0.2, -0.6));
  for (let i = 0; i < 3; i++) { const plate = mesh(GEO.box(1.0, 0.12, 0.7), MAT.steel, 0, 0.78 - i * 0.04, 0.8 - i * 0.9); body.add(plate); }
  body.add(mesh(GEO.box(0.3, 0.06, 0.08), MAT.std('cyanGlow', { color: 0x39d4ff, emissive: 0x39d4ff, emissiveIntensity: 1.3 }), -0.3, 0.86, 0.8)); body.add(mesh(GEO.box(0.3, 0.06, 0.08), MAT.std('cyanGlow', { color: 0x39d4ff, emissive: 0x39d4ff, emissiveIntensity: 1.3 }), 0.3, 0.86, 0.8));
  const pivot = new THREE.Group(); pivot.position.set(0, -0.95, 0.9); body.add(pivot); g.userData.pivot = pivot;
  const gun = buildGun('mini'); gun.userData.flashSize = 1.8; pivot.add(gun); g.userData.guns = [gun];
  shadowed(g);
  g.anim = (dt, tm, st) => { const sp = st.speed || 0; tail.rotation.y = Math.sin(tm * (4.5 + sp * 0.5)) * 0.4; if (st.firing && gun.userData.barrels) gun.userData.barrels.rotation.z += dt * 30; setFlash(gun, st.flash); };
  g.userData.radius = 1.7; return g;
}
function buildFighter(id) { return id === 'krake' ? buildOctopus() : id === 'schwert' ? buildSwordfish() : buildHammerhead(); }

// ---------- Legion units ----------
function buildDiver(variant = 'diver') {
  const g = new THREE.Group(); const suit = variant === 'heavy' ? MAT.feldgrauDark : MAT.feldgrau; const s = variant === 'heavy' ? 1.2 : 1;
  const body = new THREE.Group(); g.add(body); g.userData.body = body; body.scale.setScalar(s);
  body.add(mesh(GEO.cyl(0.3, 0.26, 0.85, 10), suit, 0, 0.35, 0)); body.add(mesh(GEO.sphere(0.3, 10, 8), suit, 0, 0.78, 0));
  body.add(mesh(GEO.box(0.62, 0.08, 0.5), MAT.black, 0, 0.0, 0)); // belt
  const head = new THREE.Group(); head.position.set(0, 1.12, 0); body.add(head);
  head.add(mesh(GEO.sphere(0.22, 10, 8), MAT.black, 0, 0, 0));
  head.add(mesh(GEO.box(0.26, 0.06, 0.05), MAT.std('visorRed', { color: 0xff3b2f, emissive: 0xff3b2f, emissiveIntensity: 1.6 }), 0, 0.02, 0.21));
  const helm = new THREE.Mesh(helmetGeo(1), MAT.helmet); helm.position.y = 0.05; head.add(helm);
  // tanks
  body.add(mesh(GEO.cyl(0.11, 0.11, 0.7, 8), MAT.darkSteel, -0.13, 0.5, -0.33)); body.add(mesh(GEO.cyl(0.11, 0.11, 0.7, 8), MAT.darkSteel, 0.13, 0.5, -0.33));
  body.add(mesh(GEO.sphere(0.04, 6, 4), MAT.neonRed, 0, 0.9, -0.33));
  // legs & fins
  const legs = []; for (const sx of [-1, 1]) { const leg = new THREE.Group(); leg.position.set(sx * 0.14, -0.05, 0); body.add(leg); leg.add(mesh(GEO.box(0.18, 0.75, 0.2), suit, 0, -0.38, 0)); const fin = mesh(GEO.box(0.22, 0.04, 0.7), MAT.black, 0, -0.78, 0.2); leg.add(fin); legs.push(leg); }
  // arms + rifle pivot
  const pivot = new THREE.Group(); pivot.position.set(0.1, 0.62, 0.2); body.add(pivot); g.userData.pivot = pivot;
  const gun = buildGun('rifle'); gun.position.set(0, -0.1, 0.25); pivot.add(gun); g.userData.guns = [gun];
  pivot.add(mesh(GEO.box(0.14, 0.14, 0.5), suit, -0.2, -0.1, 0.1)); pivot.add(mesh(GEO.box(0.14, 0.14, 0.5), suit, 0.18, -0.15, 0.35));
  if (variant === 'heavy') {
    body.add(mesh(GEO.box(0.8, 0.22, 0.6), MAT.steel, 0, 0.82, 0)); for (const sx of [-1, 1]) body.add(mesh(GEO.box(0.26, 0.2, 0.3), MAT.steel, sx * 0.42, 0.8, 0));
    const shield = new THREE.Group(); shield.position.set(-0.45, 0.4, 0.45); body.add(shield);
    shield.add(mesh(GEO.box(0.7, 1.3, 0.08), MAT.std('shieldMat', { color: 0x3f4642, metalness: 0.6, roughness: 0.5 }), 0, 0, 0));
    const bk = mesh(GEO.plane(1, 1), MAT.bkDecal, 0, 0.1, 0.05); bk.scale.set(0.45, 0.45, 1); shield.add(bk); g.userData.shield = shield;
  }
  if (variant === 'jet') { const pack = mesh(GEO.box(0.5, 0.6, 0.3), MAT.steel, 0, 0.5, -0.5); body.add(pack); const flame = mesh(GEO.cone(0.14, 0.8, 8), MAT.std('flame', { color: 0xffb060, emissive: 0xff8020, emissiveIntensity: 2, transparent: true, opacity: 0.85 }), 0, 0.3, -0.75); flame.rotation.x = Math.PI / 2; body.add(flame); g.userData.flame = flame; }
  shadowed(g);
  g.anim = (dt, tm, st) => { const k = Math.sin(tm * 6 + (st.seed || 0)); legs[0].rotation.x = k * 0.5; legs[1].rotation.x = -k * 0.5; body.rotation.x = clamp((st.speed || 0) * 0.04, 0, 0.5); setFlash(gun, st.flash); if (g.userData.flame) g.userData.flame.scale.set(1, rnd(0.7, 1.4), 1); };
  g.userData.radius = 0.9 * s; return g;
}
function buildDrone() {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body); g.userData.body = body;
  body.add(mesh(GEO.cyl(0.3, 0.3, 1.4, 10), MAT.steel, 0, 0, 0).rotateX(Math.PI / 2)); body.add(mesh(GEO.sphere(0.3, 10, 8), MAT.steel, 0, 0, 0.7)); body.add(mesh(GEO.cone(0.3, 0.6, 10), MAT.darkSteel, 0, 0, -0.95).rotateX(-Math.PI / 2));
  for (let i = 0; i < 4; i++) { const f = mesh(GEO.box(0.06, 0.5, 0.4), MAT.darkSteel, 0, 0, -0.7); f.rotation.z = i * Math.PI / 2 + Math.PI / 4; f.translateY(0.35); body.add(f); }
  body.add(mesh(GEO.sphere(0.13, 8, 6), MAT.std('visorRed', { color: 0xff3b2f, emissive: 0xff3b2f, emissiveIntensity: 1.6 }), 0, 0, 0.98));
  const prop = new THREE.Group(); prop.position.set(0, 0, -1.3); body.add(prop); prop.add(mesh(GEO.box(0.08, 0.9, 0.03), MAT.steel)); prop.add(mesh(GEO.box(0.9, 0.08, 0.03), MAT.steel));
  const bk = mesh(GEO.plane(1, 1), MAT.bkDecal, 0.31, 0, 0); bk.scale.set(0.35, 0.35, 1); bk.rotation.y = Math.PI / 2; body.add(bk);
  shadowed(g); g.anim = (dt) => { prop.rotation.z += dt * 30; }; g.userData.radius = 0.8; return g;
}
function buildTurret() {
  const g = new THREE.Group(); g.add(mesh(GEO.cyl(0.9, 1.1, 0.4, 12), MAT.darkSteel, 0, 0.2, 0));
  const yaw = new THREE.Group(); yaw.position.y = 0.5; g.add(yaw); yaw.add(mesh(GEO.sphere(0.6, 12, 8), MAT.steel));
  const pitch = new THREE.Group(); pitch.position.y = 0.2; yaw.add(pitch);
  for (const sx of [-1, 1]) pitch.add(mesh(GEO.cyl(0.08, 0.08, 1.8, 8), MAT.gunmetal, sx * 0.22, 0, 0.9).rotateX(Math.PI / 2));
  pitch.add(mesh(GEO.box(0.7, 0.35, 0.8), MAT.gunmetal, 0, 0, 0.2));
  const eye = mesh(GEO.sphere(0.1, 8, 6), MAT.std('visorRed', { color: 0xff3b2f, emissive: 0xff3b2f, emissiveIntensity: 1.6 }), 0, 0.35, 0.5); pitch.add(eye);
  const gun = new THREE.Group(); gun.position.set(0, 0, 0); pitch.add(gun); const mz = new THREE.Object3D(); mz.position.set(0, 0, 1.8); gun.add(mz); gun.userData.muzzleObj = mz;
  const flash = new THREE.Sprite(FX.spriteMats.orange); flash.position.copy(mz.position); flash.scale.setScalar(1.6); flash.visible = false; gun.add(flash); gun.userData.flash = flash;
  g.userData.yaw = yaw; g.userData.pitch = pitch; g.userData.guns = [gun];
  shadowed(g); g.anim = (dt, tm, st) => { setFlash(gun, st.flash); eye.visible = Math.sin(tm * 6) > -0.3; }; g.userData.radius = 1.2; return g;
}
function buildMine(chainLen = 0) {
  const g = new THREE.Group(); g.add(mesh(GEO.sphere(0.6, 12, 8), MAT.darkSteel));
  for (let i = 0; i < 10; i++) { const s = mesh(GEO.cone(0.08, 0.4, 6), MAT.darkSteel); const dir = V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); s.position.copy(dir).multiplyScalar(0.72); s.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); g.add(s); }
  const light = mesh(GEO.sphere(0.14, 8, 6), MAT.neonRed, 0, 0.5, 0.4); g.add(light);
  if (chainLen > 0) { const ch = mesh(GEO.cyl(0.04, 0.04, chainLen, 6), MAT.black, 0, -chainLen / 2 - 0.5, 0); g.add(ch); }
  shadowed(g); g.anim = (dt, tm) => { light.visible = Math.sin(tm * 5) > 0; }; g.userData.radius = 0.8; return g;
}

// ---------- bosses ----------
function buildUboat(staticProp = false) {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body); g.userData.body = body;
  const hull = mesh(GEO.cyl(3, 3, 30, 18), MAT.hull, 0, 0, 0); hull.rotation.x = Math.PI / 2; body.add(hull);
  body.add(mesh(GEO.cone(3, 7, 18), MAT.hull, 0, 0, 18.5).rotateX(Math.PI / 2)); body.add(mesh(GEO.cone(3, 6, 18), MAT.hull, 0, 0, -18).rotateX(-Math.PI / 2));
  const tower = mesh(GEO.box(4.2, 4.5, 8), MAT.steel, 0, 4.4, 1); body.add(tower);
  body.add(mesh(GEO.cyl(0.18, 0.18, 3, 8), MAT.darkSteel, -0.8, 8, 0)); body.add(mesh(GEO.cyl(0.1, 0.1, 2.4, 6), MAT.darkSteel, 0.9, 7.6, -1.5));
  body.add(mesh(GEO.box(3.6, 0.5, 0.2), MAT.neonAmber, 0, 5.6, 5.05));
  const bk = mesh(GEO.plane(1, 1), MAT.bkDecal, 2.15, 4.8, 2.5); bk.scale.set(2.2, 2.2, 1); bk.rotation.y = Math.PI / 2; body.add(bk);
  const bk2 = bk.clone(); bk2.position.x = -2.15; bk2.rotation.y = -Math.PI / 2; body.add(bk2);
  const emb = mesh(GEO.plane(1, 1), MAT.emblemDecal, 2.15, 4.6, -1.3); emb.scale.set(1.8, 1.8, 1); emb.rotation.y = Math.PI / 2; body.add(emb);
  const plate = mesh(GEO.plane(1, 1), new THREE.MeshBasicMaterial({ map: TEX.textPlate('U-7', FD(90)), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), 3.05, 0.8, 9); plate.scale.set(5, 1.25, 1); plate.rotation.y = Math.PI / 2; body.add(plate);
  const plate2 = plate.clone(); plate2.position.x = -3.05; plate2.rotation.y = -Math.PI / 2; body.add(plate2);
  for (const sx of [-1, 1]) body.add(mesh(GEO.box(0.3, 0.3, 26), MAT.neonRed, sx * 3.08, -0.4, 0));
  for (const sy of [-1, 1]) { body.add(mesh(GEO.cyl(0.5, 0.5, 0.6, 10), MAT.black, 0.9 * sy, 0.9, 21.5).rotateX(Math.PI / 2)); body.add(mesh(GEO.sphere(0.2, 6, 4), MAT.neonRed, 0.9 * sy, 0.9, 21.7)); }
  const prop = new THREE.Group(); prop.position.set(0, 0, -21.5); body.add(prop); for (let i = 0; i < 3; i++) { const bl = mesh(GEO.box(0.3, 2.6, 0.12), MAT.steel, 0, 1.3, 0); const h = new THREE.Group(); h.rotation.z = i * TAU / 3; h.add(bl); prop.add(h); }
  body.add(mesh(GEO.box(0.3, 5, 3), MAT.darkSteel, 0, 0, -19.5));
  const gunYaw = new THREE.Group(); gunYaw.position.set(0, 6.9, 3.5); body.add(gunYaw); const gunPitch = new THREE.Group(); gunYaw.add(gunPitch);
  gunPitch.add(mesh(GEO.box(0.9, 0.7, 1.4), MAT.gunmetal, 0, 0, 0)); gunPitch.add(mesh(GEO.cyl(0.14, 0.14, 2.6, 8), MAT.gunmetal, 0, 0.1, 1.6).rotateX(Math.PI / 2));
  const mz = new THREE.Object3D(); mz.position.set(0, 0.1, 3); gunPitch.add(mz); gunPitch.userData.muzzleObj = mz;
  const flash = new THREE.Sprite(FX.spriteMats.orange); flash.position.copy(mz.position); flash.scale.setScalar(2.4); flash.visible = false; gunPitch.add(flash); gunPitch.userData.flash = flash;
  g.userData.gunYaw = gunYaw; g.userData.gunPitch = gunPitch; g.userData.guns = [gunPitch];
  g.userData.hitNodes = [{ obj: body, off: V3(0, 0, 12), r: 4.2 }, { obj: body, off: V3(0, 0, 4), r: 4.2 }, { obj: body, off: V3(0, 0, -4), r: 4.2 }, { obj: body, off: V3(0, 0, -12), r: 4.2 }, { obj: body, off: V3(0, 4.4, 1), r: 3.4, weak: true }];
  g.userData.tubes = [V3(0.9, 0.9, 22), V3(-0.9, 0.9, 22)]; g.userData.hatch = V3(0, 3, -4);
  shadowed(g); g.anim = (dt, tm, st) => { prop.rotation.z += dt * (staticProp ? 0 : 12); setFlash(gunPitch, st ? st.flash : 0); }; g.userData.radius = 5; return g;
}
function buildStahlkrake() {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body); g.userData.body = body;
  const dome = mesh(GEO.sphere(5, 24, 18), MAT.steel, 0, 0, 0); body.add(dome);
  body.add(mesh(GEO.torus(5.05, 0.18, 8, 36), MAT.darkSteel, 0, 0, 0).rotateX(Math.PI / 2));
  body.add(mesh(GEO.torus(3.6, 0.15, 8, 36), MAT.darkSteel, 0, 3.4, 0).rotateX(Math.PI / 2));
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; body.add(mesh(GEO.sphere(0.18, 6, 4), MAT.darkSteel, Math.cos(a) * 5, 0.6, Math.sin(a) * 5)); }
  const eye = mesh(GEO.sphere(1.5, 16, 12), MAT.std('krakeEye', { color: 0xc2231f, emissive: 0xff2a1f, emissiveIntensity: 1.6 }), 0, -0.8, 4.4); body.add(eye); g.userData.eye = eye;
  body.add(mesh(GEO.sphere(0.6, 10, 8), MAT.std('eyeCore', { color: 0xffffff, emissive: 0xffd0c0, emissiveIntensity: 2 }), 0, -0.8, 5.6));
  const bk = mesh(GEO.plane(1, 1), MAT.bkDecal, -3.2, 2.2, 3.4); bk.scale.set(2.4, 2.4, 1); bk.lookAt(V3(-6.4, 4.4, 6.8)); body.add(bk);
  const emb = mesh(GEO.plane(1, 1), MAT.emblemDecal, 3.2, 2.2, 3.4); emb.scale.set(2.6, 2.6, 1); emb.lookAt(V3(6.4, 4.4, 6.8)); body.add(emb);
  const tents = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + Math.PI / 6; const segs = [];
    for (let s = 0; s < 12; s++) { const r = 1.05 - s * 0.065; const m = mesh(GEO.sphere(1, 10, 8), s % 2 ? MAT.darkSteel : MAT.steel); m.scale.setScalar(r); body.add(m); segs.push(m); if (s % 3 === 0) { const j = mesh(GEO.torus(1, 0.12, 6, 12), MAT.std('krakeJoint', { color: 0x8a1c1c, emissive: 0x8a1c1c, emissiveIntensity: 0.5 })); j.scale.setScalar(r); body.add(j); m.userData.joint = j; } }
    const tip = mesh(GEO.sphere(0.5, 10, 8), MAT.std('krakeEye', { color: 0xc2231f, emissive: 0xff2a1f, emissiveIntensity: 1.6 })); body.add(tip);
    tents.push({ a, segs, tip, ph: rnd(TAU), aimK: 0, slamK: 0, target: null });
  }
  g.userData.tents = tents;
  g.userData.hitNodes = [{ obj: body, off: V3(0, 0, 0), r: 5.2 }, { obj: body, off: V3(0, -0.8, 4.6), r: 1.8, weak: true }];
  shadowed(g);
  g.anim = (dt, tm, st) => {
    for (const tn of tents) {
      let x = Math.cos(tn.a) * 3.6, y = -2.2, z = Math.sin(tn.a) * 3.6; let dx = Math.cos(tn.a) * 0.7, dy = -0.7, dz = Math.sin(tn.a) * 0.7;
      const tgt = tn.target; // local-space target for aimed/slam tentacles
      for (let s = 0; s < 12; s++) {
        const seg = tn.segs[s]; seg.position.set(x, y, z); if (seg.userData.joint) { seg.userData.joint.position.set(x, y, z); seg.userData.joint.lookAt(x + dx, y + dy, z + dz); }
        const wob = Math.sin(tm * 2 + tn.ph + s * 0.6) * 0.3;
        if (tgt && tn.aimK > 0) { const k = tn.aimK * 0.6; dx += (tgt.x - x) * k * 0.2; dy += (tgt.y - y) * k * 0.2; dz += (tgt.z - z) * k * 0.2; }
        else { dx += Math.cos(tn.a + Math.PI / 2) * wob * 0.3; dz += Math.sin(tn.a + Math.PI / 2) * wob * 0.3; dy += -0.12 + Math.sin(tm * 1.5 + tn.ph + s) * 0.12; }
        const n = Math.hypot(dx, dy, dz) || 1; const len = 1.55 * (1 + tn.slamK * 0.7); x += dx / n * len; y += dy / n * len; z += dz / n * len;
      }
      tn.tip.position.set(x, y, z); tn.tip.scale.setScalar(tn.aimK > 0 ? 1.4 : 1);
    }
    eye.material.emissiveIntensity = 1.2 + Math.sin(tm * 4) * 0.5;
  };
  g.userData.radius = 6; return g;
}
function buildAdmiral() {
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body); g.userData.body = body;
  const legs = [];
  for (const sx of [-1, 1]) { const leg = new THREE.Group(); leg.position.set(sx * 1.1, 0, 0); body.add(leg); leg.add(mesh(GEO.box(1.1, 3.2, 1.2), MAT.darkSteel, 0, -1.8, 0)); leg.add(mesh(GEO.box(1.4, 0.7, 1.9), MAT.gunmetal, 0, -3.6, 0.2)); const thr = mesh(GEO.cone(0.5, 1.6, 10), MAT.std('flame', { color: 0xffb060, emissive: 0xff8020, emissiveIntensity: 2, transparent: true, opacity: 0.85 }), 0, -4.6, 0); thr.rotation.x = Math.PI; thr.visible = false; leg.add(thr); leg.userData.thr = thr; legs.push(leg); }
  const torso = mesh(GEO.box(3.6, 3.8, 2.4), MAT.steel, 0, 2.1, 0); body.add(torso);
  body.add(mesh(GEO.box(3.7, 0.3, 2.5), MAT.gunmetal, 0, 1.0, 0));
  const emb = mesh(GEO.plane(1, 1), MAT.emblemDecal, 0, 2.6, 1.22); emb.scale.set(1.5, 1.5, 1); body.add(emb);
  const bk = mesh(GEO.plane(1, 1), MAT.bkDecal, 0, 1.5, 1.22); bk.scale.set(0.9, 0.9, 1); body.add(bk);
  for (const sx of [-1, 1]) { body.add(mesh(GEO.box(1.8, 1.1, 1.8), MAT.steel, sx * 2.5, 3.9, 0)); body.add(mesh(GEO.box(1.8, 0.14, 1.8), MAT.gold, sx * 2.5, 4.52, 0)); for (let i = 0; i < 2; i++) { body.add(mesh(GEO.cyl(0.26, 0.26, 1.2, 8), MAT.black, sx * 2.5 + (i - 0.5) * 0.7, 4.1, 0.9).rotateX(Math.PI / 2)); body.add(mesh(GEO.sphere(0.1, 6, 4), MAT.neonRed, sx * 2.5 + (i - 0.5) * 0.7, 4.1, 1.52)); } }
  const pivot = new THREE.Group(); pivot.position.set(2.6, 2.6, 0.6); body.add(pivot); g.userData.pivot = pivot;
  const gun = buildGun('cannon'); gun.userData.flashSize = 3; pivot.add(gun); g.userData.guns = [gun];
  body.add(mesh(GEO.box(1.0, 2.6, 1.0), MAT.darkSteel, -2.6, 2.0, 0.3));
  const neck = new THREE.Group(); neck.position.set(0, 4.6, 0.2); body.add(neck); g.userData.neck = neck;
  neck.add(mesh(GEO.sphere(0.62, 12, 10), MAT.skin, 0, 0.55, 0.1));
  const mono = mesh(GEO.cyl(0.14, 0.14, 0.04, 10), MAT.std('cyanGlow', { color: 0x39d4ff, emissive: 0x39d4ff, emissiveIntensity: 1.3 }), -0.22, 0.62, 0.66); mono.rotation.x = Math.PI / 2; neck.add(mono);
  neck.add(mesh(GEO.torus(0.16, 0.025, 6, 12), MAT.gold, -0.22, 0.62, 0.66));
  neck.add(mesh(GEO.box(0.3, 0.05, 0.1), MAT.std('mouth', { color: 0x5a3a2a }), 0.05, 0.3, 0.65));
  const helm = new THREE.Mesh(helmetGeo(2.4), MAT.helmet); helm.position.y = 0.95; neck.add(helm);
  const dome = mesh(GEO.sphere(1.0, 14, 10), MAT.glass, 0, 0.6, 0.1); neck.add(dome);
  const cape = mesh(new THREE.PlaneGeometry(3.6, 5.5, 1, 4), MAT.coat, 0, 1.6, -1.4); cape.rotation.x = 0.12; body.add(cape);
  g.userData.hitNodes = [{ obj: body, off: V3(0, 2.1, 0), r: 2.6 }, { obj: neck, off: V3(0, 0.6, 0.1), r: 1.2, weak: true }];
  g.userData.legs = legs;
  shadowed(g);
  g.anim = (dt, tm, st) => { const walk = st.walking ? Math.sin(tm * 5) : 0; legs[0].rotation.x = walk * 0.35; legs[1].rotation.x = -walk * 0.35; for (const l of legs) { l.userData.thr.visible = !!st.thrusters; l.userData.thr.scale.set(1, rnd(0.8, 1.3), 1); } cape.rotation.x = 0.12 + Math.sin(tm * 1.5) * 0.08 + (st.speed || 0) * 0.01; setFlash(gun, st.flash); };
  g.userData.radius = 4; return g;
}

// ---------- pickups & targets ----------
function buildPickup(kind) {
  const g = new THREE.Group(); const col = { hp: 0x39d4ff, spread: 0x8dff6a, hyper: 0xff6ad5, rocket: 0xff9f43, shield: 0xb8f2ff, score: 0xffd27a }[kind] || 0xffffff;
  const em = MAT.std('pk_' + kind, { color: col, emissive: col, emissiveIntensity: 0.9 });
  if (kind === 'hp') { g.add(mesh(GEO.cyl(0.3, 0.3, 1.1, 10), MAT.std('o2', { color: 0xdfe7ea, roughness: 0.4, metalness: 0.4 }))); g.add(mesh(GEO.cyl(0.32, 0.32, 0.3, 10), em)); g.add(mesh(GEO.cyl(0.1, 0.1, 0.25, 8), MAT.darkSteel, 0, 0.65, 0)); }
  else if (kind === 'score') { g.add(mesh(GEO.box(1.0, 0.7, 0.7), MAT.std('crate', { color: 0x4a3a1c, roughness: 0.9 }))); g.add(mesh(GEO.box(1.02, 0.12, 0.72), em, 0, 0.1, 0)); g.add(mesh(GEO.box(0.2, 0.72, 0.72), em)); }
  else if (kind === 'shield') { g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.8, transparent: true, opacity: 0.55 }))); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), new THREE.MeshBasicMaterial({ color: col, wireframe: true }))); }
  else { g.add(mesh(GEO.box(1.0, 0.8, 0.8), MAT.std('crateW', { color: 0x263036, roughness: 0.6, metalness: 0.5 }))); const letter = kind === 'spread' ? 'S' : kind === 'hyper' ? 'H' : 'R'; const pl = mesh(GEO.plane(1, 1), new THREE.MeshBasicMaterial({ map: TEX.textPlate(letter, FD(96), '#' + col.toString(16).padStart(6, '0')), transparent: true }), 0, 0, 0.41); pl.scale.set(0.7, 0.7, 1); g.add(pl); const pl2 = pl.clone(); pl2.position.z = -0.41; pl2.rotation.y = Math.PI; g.add(pl2); g.add(mesh(GEO.box(1.04, 0.1, 0.84), em, 0, 0.3, 0)); }
  const glow = new THREE.Sprite(FX.spriteMats[kind === 'hp' ? 'cyan' : kind === 'spread' ? 'green' : kind === 'hyper' ? 'pink' : kind === 'rocket' ? 'orange' : kind === 'shield' ? 'blue' : 'yellow']); glow.scale.setScalar(3); g.add(glow);
  g.anim = (dt, tm) => { g.rotation.y += dt * 1.2; g.position.y += Math.sin(tm * 2) * 0.004; glow.scale.setScalar(2.6 + Math.sin(tm * 5) * 0.4); };
  return g;
}
function buildTarget(kind) { // mission objective props
  const g = new THREE.Group(); const blue = MAT.std('tgtBlue', { color: 0x4f8dff, emissive: 0x4f8dff, emissiveIntensity: 1.2 }), red = MAT.std('visorRed', { color: 0xff3b2f, emissive: 0xff3b2f, emissiveIntensity: 1.6 });
  if (kind === 'buoy') { g.add(mesh(GEO.sphere(1.6, 14, 10), MAT.steel)); g.add(mesh(GEO.cyl(0.08, 0.08, 3, 6), MAT.darkSteel, 0, 2.8, 0)); const lamp = mesh(GEO.sphere(0.35, 8, 6), red, 0, 4.4, 0); g.add(lamp); g.userData.lamp = lamp; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; g.add(mesh(GEO.box(0.3, 1.2, 0.08), MAT.darkSteel, Math.cos(a) * 1.5, 0.2, Math.sin(a) * 1.5).rotateY(-a)); } const ring = new THREE.Mesh(GEO.torus(2, 0.05, 6, 32), MAT.additive('sonarRing', 0x4fe3ff)); ring.rotation.x = Math.PI / 2; g.add(ring); g.userData.ring = ring; g.userData.radius = 2; g.userData.hp = 160; }
  else if (kind === 'depot') { g.add(mesh(GEO.box(4, 2.4, 2.6), MAT.std('depot', { color: 0x3a4a3a, roughness: 0.8 }), 0, 1.2, 0)); g.add(mesh(GEO.box(4.1, 0.25, 2.7), MAT.hazard, 0, 0.3, 0)); for (let i = 0; i < 3; i++) g.add(mesh(GEO.cyl(0.5, 0.5, 2.2, 10), MAT.rust, -1.3 + i * 1.3, 3.4, 0)); const lamp = mesh(GEO.box(3.4, 0.25, 0.25), blue, 0, 2.5, 1.35); g.add(lamp); g.userData.lamp = lamp; const bk = mesh(GEO.plane(1, 1), MAT.bkDecal, 0, 1.4, 1.32); bk.scale.set(1.4, 1.4, 1); g.add(bk); g.userData.radius = 2.8; g.userData.hp = 260; }
  else if (kind === 'generator') { g.add(mesh(GEO.cyl(1.4, 1.6, 3.6, 12), MAT.steel, 0, 1.8, 0)); g.add(mesh(GEO.cyl(1.0, 1.0, 1.0, 12), blue, 0, 3.6, 0)); for (let i = 0; i < 3; i++) g.add(mesh(GEO.torus(1.5, 0.08, 6, 20), MAT.darkSteel, 0, 0.9 + i * 1, 0).rotateX(Math.PI / 2)); const core = mesh(GEO.sphere(0.6, 10, 8), MAT.std('genCore', { color: 0xffffff, emissive: 0x9fd8ff, emissiveIntensity: 2 }), 0, 4.5, 0); g.add(core); g.userData.lamp = core; g.userData.radius = 2.2; g.userData.hp = 240; }
  else if (kind === 'valve') { g.add(mesh(GEO.cyl(0.6, 0.6, 2.4, 10), MAT.rust, 0, 0, 0).rotateZ(Math.PI / 2)); const wheel = mesh(GEO.torus(1.0, 0.12, 8, 20), red, 0, 0, 0.9); g.add(wheel); for (let i = 0; i < 4; i++) wheel.add(mesh(GEO.box(0.1, 2.0, 0.1), MAT.darkSteel).rotateZ(i * Math.PI / 4)); g.userData.lamp = wheel; g.userData.spin = wheel; g.add(mesh(GEO.box(0.5, 0.5, 0.5), red, 1.6, 1.2, 0)); g.userData.radius = 1.6; g.userData.hp = 200; }
  else if (kind === 'antenna') { g.add(mesh(GEO.box(3, 1.2, 3), MAT.darkSteel, 0, 0.6, 0)); g.add(mesh(GEO.cyl(0.25, 0.4, 9, 8), MAT.steel, 0, 5.6, 0)); const dish = mesh(new THREE.SphereGeometry(2.2, 14, 8, 0, TAU, 0, Math.PI / 2.6), MAT.steel, 0, 9.5, 0); dish.rotation.x = -Math.PI / 2 + 0.5; g.add(dish); g.add(mesh(GEO.cyl(0.08, 0.08, 2.5, 6), MAT.darkSteel, 0, 11, 0.9)); const lamp = mesh(GEO.sphere(0.3, 8, 6), red, 0, 12.4, 0.9); g.add(lamp); g.userData.lamp = lamp; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.add(mesh(GEO.cyl(0.05, 0.05, 10, 4), MAT.black, Math.cos(a) * 1.4, 5.2, Math.sin(a) * 1.4).rotateZ(Math.cos(a) * 0.12).rotateX(-Math.sin(a) * 0.12)); } g.userData.radius = 2.4; g.userData.hp = 200; g.userData.hitY = 6; }
  else if (kind === 'rack') { g.add(mesh(GEO.box(4.4, 3.2, 1.2), MAT.darkSteel, 0, 1.6, 0)); for (let row = 0; row < 2; row++) for (let i = 0; i < 3; i++) { const tp = mesh(GEO.cyl(0.3, 0.3, 3.6, 10), MAT.std('torpShell', { color: 0x6b7378, metalness: 0.7, roughness: 0.35 }), -1.4 + i * 1.4, 0.9 + row * 1.4, 0); tp.rotation.x = Math.PI / 2; g.add(tp); g.add(mesh(GEO.cone(0.3, 0.6, 10), MAT.rust, -1.4 + i * 1.4, 0.9 + row * 1.4, 2.1).rotateX(Math.PI / 2)); } g.add(mesh(GEO.box(4.5, 0.2, 1.3), MAT.hazard, 0, 3.3, 0)); const lamp = mesh(GEO.box(0.3, 0.3, 0.3), red, 2.0, 3.0, 0.7); g.add(lamp); g.userData.lamp = lamp; g.userData.radius = 2.6; g.userData.hp = 120; }
  else if (kind === 'server') { g.add(mesh(GEO.box(1.6, 4.2, 1.6), MAT.darkSteel, 0, 2.1, 0)); for (let i = 0; i < 8; i++) g.add(mesh(GEO.box(1.3, 0.12, 0.1), i % 3 === 0 ? MAT.neonGreen : blue, 0, 0.5 + i * 0.45, 0.82)); g.add(mesh(GEO.box(1.7, 0.3, 1.7), MAT.steel, 0, 4.3, 0)); const lamp = mesh(GEO.sphere(0.2, 8, 6), red, 0.5, 4.6, 0.5); g.add(lamp); g.userData.lamp = lamp; g.userData.radius = 1.8; g.userData.hp = 180; }
  else if (kind === 'clamp') { g.add(mesh(GEO.box(1.6, 5, 1.6), MAT.darkSteel, 0, 0, 0)); g.add(mesh(GEO.box(2.4, 1.0, 2.4), MAT.steel, 0, 2.6, 0)); g.add(mesh(GEO.box(2.4, 1.0, 2.4), MAT.steel, 0, -2.6, 0)); const l = mesh(GEO.box(0.5, 3, 0.5), MAT.std('clampGlow', { color: 0x5aff9f, emissive: 0x5aff9f, emissiveIntensity: 1.5 }), 0, 0, 0.9); g.add(l); g.userData.lamp = l; g.userData.radius = 2.4; g.userData.hp = 300; }
  g.userData.kind = kind; shadowed(g);
  g.anim = (dt, tm) => { if (g.userData.ring) { const k = (tm * 0.5) % 1; g.userData.ring.scale.setScalar(1 + k * 6); g.userData.ring.material.opacity = (1 - k) * 0.6; } if (g.userData.spin) g.userData.spin.rotation.z += dt * 0.8; if (g.userData.lamp && kind === 'buoy') g.userData.lamp.visible = Math.sin(tm * 4) > 0; };
  return g;
}

