// ---- 05_three.js ----
// ============================================================
//  3D layer: renderer, scene, materials, procedural textures, FX pools, world helpers
// ============================================================
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q1 = new THREE.Quaternion();

// ---------- procedural textures ----------
const TEX = {
  cache: {},
  make(key, w, h, fn, opts = {}) {
    if (this.cache[key]) return this.cache[key];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
    fn(c, w, h);
    const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 4;
    if (opts.repeat) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(opts.repeat[0], opts.repeat[1]); }
    if (!opts.linear) tx.encoding = THREE.sRGBEncoding;
    this.cache[key] = tx; return tx;
  },
  glow() { return this.make('glow', 64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, { linear: true }); },
  smoke() { return this.make('smoke', 64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(0.6, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, { linear: true }); },
  dot() { return this.make('dot', 32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }, { linear: true }); },
  ring() { return this.make('ring', 64, 64, (c) => { c.strokeStyle = 'rgba(255,255,255,1)'; c.lineWidth = 3; c.beginPath(); c.arc(32, 32, 26, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 7; c.stroke(); }, { linear: true }); },
  emblem() { return this.make('emblem', 256, 256, (c) => { drawEmblem(c, 128, 128, 120, { bg: '#101212', fg: '#e8e2d2' }); }); },
  banner() { return this.make('banner', 256, 512, (c, w, h) => { c.fillStyle = '#121313'; c.fillRect(0, 0, w, h); c.fillStyle = '#9b1c1c'; c.fillRect(0, 0, w, 22); c.fillRect(14, 36, 10, h - 100); c.fillRect(w - 24, 36, 10, h - 100); drawEmblem(c, w / 2, h * 0.42, 78, { bg: '#1a1b1b', fg: '#e8e2d2' }); c.fillStyle = '#9b1c1c'; c.fillRect(0, h - 40, w, 8); }); },
  balkenkreuz() { return this.make('bk', 128, 128, (c) => { drawBalkenkreuz(c, 64, 64, 56); }); },
  hazard() { return this.make('hazard', 128, 32, (c, w, h) => { drawHazardStripe(c, 0, 0, w, h); }, { repeat: [8, 1] }); },
  concrete() { return this.make('concrete', 256, 256, (c, w, h) => { drawWallPanel(c, 0, 0, w, h, 7, { col: '#59616a' }); }, { repeat: [2, 2] }); },
  concreteWindows() { return this.make('concreteW', 512, 256, (c, w, h) => { drawWallPanel(c, 0, 0, w, h, 11, { col: '#3a4249', windows: true }); }); },
  floorGrid() { return this.make('floor', 256, 256, (c, w, h) => { c.fillStyle = '#3d454b'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 40; i++) c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }, { repeat: [12, 12] }); },
  hull() { return this.make('hull', 256, 256, (c, w, h) => { c.fillStyle = '#2c3337'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < 6; i++) c.fillRect(0, i * 44, w, 3); c.fillStyle = 'rgba(255,255,255,0.08)'; for (let y = 10; y < h; y += 44) for (let x = 8; x < w; x += 24) c.fillRect(x, y, 3, 3); }, { repeat: [6, 2] }); },
  sand() { return this.make('sand', 256, 256, (c, w, h) => { c.fillStyle = '#5c6a63'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(${Math.random() > 0.5 ? '120,140,125' : '50,70,65'},0.35)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, { repeat: [40, 40] }); },
  sign(txt, color = '#e8e2d2', bg = 'rgba(20,24,26,0.92)', accent = '#c2231f') {
    return this.make('sign_' + txt + color, 512, 128, (c, w, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = accent; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10);
      text(c, txt, w / 2, h / 2 + 18, { font: FD(52), color, align: 'center' });
    });
  },
  textPlate(txt, font, color) { return this.make('tp_' + txt, 512, 128, (c, w, h) => { text(c, txt, w / 2, h / 2 + 16, { font: font || FD(44), color: color || '#e8e2d2', align: 'center' }); }); },
};
const MAT = {
  cache: {},
  std(key, opts) { if (!this.cache[key]) { const m = new THREE.MeshStandardMaterial(opts); if (opts.color !== undefined) m.color.convertSRGBToLinear(); if (opts.emissive !== undefined) m.emissive.convertSRGBToLinear(); this.cache[key] = m; } return this.cache[key]; },
  basic(key, opts) { if (!this.cache[key]) { const m = new THREE.MeshBasicMaterial(opts); if (opts.color !== undefined) m.color.convertSRGBToLinear(); this.cache[key] = m; } return this.cache[key]; },
  get steel() { return this.std('steel', { color: 0x66727a, metalness: 0.75, roughness: 0.42, normalMap: TEX.normalMap('nSteel', 5, 0.9, [3, 3]), normalScale: new THREE.Vector2(0.35, 0.35) }); },
  get darkSteel() { return this.std('darkSteel', { color: 0x232a2e, metalness: 0.8, roughness: 0.5, normalMap: TEX.normalMap('nSteel', 5, 0.9, [3, 3]), normalScale: new THREE.Vector2(0.3, 0.3) }); },
  get gunmetal() { return this.std('gunmetal', { color: 0x161a1c, metalness: 0.85, roughness: 0.4 }); },
  get concrete() { return addCaustics(this.std('concrete', { color: 0x8a949a, roughness: 0.95, metalness: 0.05, map: TEX.concrete(), normalMap: TEX.normalMap('nConcrete', 7, 1.4, [2, 2]), normalScale: new THREE.Vector2(0.7, 0.7) }), 0.18); },
  get concreteW() { return this.std('concreteW', { color: 0xaab2b8, roughness: 0.95, metalness: 0.05, map: TEX.concreteWindows(), emissive: 0xffa040, emissiveIntensity: 0.25, emissiveMap: TEX.concreteWindows() }); },
  get floor() { return addCaustics(this.std('floor', { color: 0x9aa4aa, roughness: 0.9, metalness: 0.2, map: TEX.floorGrid(), normalMap: TEX.normalMap('nFloor', 4, 1.0, [12, 12]), normalScale: new THREE.Vector2(0.5, 0.5) }), 0.3); },
  get hull() { return this.std('hull', { color: 0x9aa3a8, roughness: 0.6, metalness: 0.7, map: TEX.hull(), normalMap: TEX.normalMap('nHull', 6, 1.2, [6, 2]), normalScale: new THREE.Vector2(0.6, 0.6) }); },
  get rust() { return this.std('rust', { color: 0x6b3a24, roughness: 0.85, metalness: 0.3 }); },
  get rock() { return addCaustics(this.std('rock', { color: 0x4a5a5c, roughness: 0.95, metalness: 0, normalMap: TEX.normalMap('nRock', 8, 2.2, [2, 2]), normalScale: new THREE.Vector2(0.45, 0.45) }), 0.5); },
  get sand() { return addCaustics(this.std('sand', { color: 0x8d9a92, roughness: 1, metalness: 0, map: TEX.sand(), normalMap: TEX.normalMap('nSand', 9, 1.1, [40, 40]), normalScale: new THREE.Vector2(0.5, 0.5) }), 0.55); },
  get feldgrau() { return this.std('feldgrau', { color: 0x5b6652, roughness: 0.9, metalness: 0.05 }); },
  get feldgrauDark() { return this.std('feldgrauDark', { color: 0x474d42, roughness: 0.9, metalness: 0.05 }); },
  get helmet() { return this.std('helmet', { color: 0x3a3f35, roughness: 0.6, metalness: 0.3 }); },
  get black() { return this.std('black', { color: 0x111315, roughness: 0.7, metalness: 0.2 }); },
  get skin() { return this.std('skin', { color: 0xd9c9b0, roughness: 0.8 }); },
  get gold() { return this.std('gold', { color: 0xc9a227, roughness: 0.35, metalness: 0.9 }); },
  get coat() { return this.std('coat', { color: 0x3c4347, roughness: 0.95, side: THREE.DoubleSide }); },
  get neonRed() { return this.basic('neonRed', { color: 0xff2a1f }); },
  get neonCyan() { return this.basic('neonCyan', { color: 0x39d4ff }); },
  get neonAmber() { return this.basic('neonAmber', { color: 0xffb347 }); },
  get neonGreen() { return this.basic('neonGreen', { color: 0x5aff9f }); },
  get neonBlue() { return this.basic('neonBlue', { color: 0x4f8dff }); },
  get glass() { return this.std('glass', { color: 0x88ccff, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.35, side: THREE.DoubleSide }); },
  get emblemDecal() { return this.basic('emblemDecal', { map: TEX.emblem(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); },
  get bkDecal() { return this.basic('bkDecal', { map: TEX.balkenkreuz(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); },
  get banner() { return this.std('banner', { map: TEX.banner(), roughness: 0.95, side: THREE.DoubleSide }); },
  get hazard() { return this.basic('hazard', { map: TEX.hazard() }); },
  get kelp() { return this.std('kelp', { color: 0x1f6b45, roughness: 0.9, side: THREE.DoubleSide }); },
  creature(id, part) {
    const ch = CHARS[id]; const key = 'cr_' + id + part; const col = part === 'light' ? ch.color.light : part === 'dark' ? ch.color.dark : ch.color.base;
    return this.std(key, { color: new THREE.Color(col), roughness: 0.55, metalness: 0.05 });
  },
  additive(key, color) { if (!this.cache[key]) { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); m.color.convertSRGBToLinear(); this.cache[key] = m; } return this.cache[key]; },
  sprite(key, color, map, additive = true) { if (!this.cache[key]) { const m = new THREE.SpriteMaterial({ map, color, transparent: true, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, opacity: 1 }); m.color.convertSRGBToLinear(); this.cache[key] = m; } return this.cache[key]; },
};
// geometry cache
const GEO = {
  cache: {},
  get(key, fn) { if (!this.cache[key]) this.cache[key] = fn(); return this.cache[key]; },
  sphere(r = 1, w = 12, h = 8) { return this.get(`sph${r}_${w}_${h}`, () => new THREE.SphereGeometry(r, w, h)); },
  box(x = 1, y = 1, z = 1) { return this.get(`box${x}_${y}_${z}`, () => new THREE.BoxGeometry(x, y, z)); },
  cyl(rt = 1, rb = 1, h = 1, s = 12) { return this.get(`cyl${rt}_${rb}_${h}_${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s)); },
  cone(r = 1, h = 1, s = 10) { return this.get(`cone${r}_${h}_${s}`, () => new THREE.ConeGeometry(r, h, s)); },
  plane(w = 1, h = 1) { return this.get(`pl${w}_${h}`, () => new THREE.PlaneGeometry(w, h)); },
  torus(r = 1, tube = 0.2, rs = 8, ts = 16) { return this.get(`tor${r}_${tube}_${rs}_${ts}`, () => new THREE.TorusGeometry(r, tube, rs, ts)); },
};
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }

// ---------- renderer / scene ----------
const R3 = {
  renderer: null, scene: null, hemi: null, sun: null, sky: null, godRays: null, ambientPts: null, animated: [], statics: [],
  world: null, time: 0,
  init() {
    const q = QUALITY[G.settings.quality] || QUALITY.high;
    if (this.renderer) { this.renderer.dispose(); }
    try { this.renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: q.aa, powerPreference: 'high-performance', alpha: false }); }
    catch (e) { this.renderer = null; G.noWebGL = true; return; }
    const r = this.renderer;
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.2;
    r.shadowMap.enabled = q.shadows; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.autoClear = false;
    if (!this.scene) this.buildScene();
    Post.init(r); this.resize();
  },
  buildScene() {
    const s = this.scene = new THREE.Scene();
    s.fog = new THREE.FogExp2(0x062a3a, 0.018); s.background = new THREE.Color(0x062a3a);
    this.hemi = new THREE.HemisphereLight(0x9fd8ff, 0x0b2a30, 0.9); s.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xcfeeff, 1.2); this.sun.position.set(30, 80, 20); s.add(this.sun); s.add(this.sun.target);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.camera.near = 10; this.sun.shadow.camera.far = 220;
    const sc = this.sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; this.sun.shadow.bias = -0.0008;
    this.heroLight = new THREE.PointLight(0x9fd8ff, 0.6, 30); s.add(this.heroLight);
    // sky dome shader
    const skyMat = new THREE.ShaderMaterial({
      uniforms: { top: { value: new THREE.Color(0x1b6a8a) }, bottom: { value: new THREE.Color(0x02101a) } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vDir; void main(){ float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0); vec3 c = mix(bottom, top, pow(h, 1.6)); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}',
      side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: true
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 24, 14), skyMat); this.sky.renderOrder = -10; s.add(this.sky);
    // god rays
    this.godRays = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2 + i % 3 * 1.2, 170, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.016, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      cone.position.set((i - 3) * 22 + rnd(-6, 6), 60, rnd(-40, 40)); cone.rotation.z = rnd(-0.15, 0.15); cone.rotation.x = rnd(-0.1, 0.1); cone.userData.phase = rnd(TAU);
      this.godRays.add(cone);
    }
    s.add(this.godRays);
    // ambient drifting particles (plankton / silt)
    const N = 1600, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = rnd(-70, 70); pos[i * 3 + 1] = rnd(-50, 50); pos[i * 3 + 2] = rnd(-70, 70); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.ambientPts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.16, map: TEX.dot(), color: 0xbfe6ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    s.add(this.ambientPts);
    FX.init(s);
    this.worldGroup = new THREE.Group(); s.add(this.worldGroup);
    this.actorGroup = new THREE.Group(); s.add(this.actorGroup);
  },
  resize() {
    if (!this.renderer) return;
    const q = QUALITY[G.settings.quality] || QUALITY.high;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.dprMax));
    this.renderer.setSize(view.w, view.h, false);
    Post.enabled = !!q.post; if (Post.enabled) { const pr = this.renderer.getPixelRatio(); Post.setup(Math.floor(view.w * pr), Math.floor(view.h * pr)); } else Post.dispose();
  },
  setPalette(p) {
    this.scene.fog.color.setHex(p.fog).convertSRGBToLinear(); this.scene.fog.density = p.density; this.scene.background.setHex(p.fog).convertSRGBToLinear();
    this.sky.material.uniforms.top.value.setHex(p.skyTop).convertSRGBToLinear(); this.sky.material.uniforms.bottom.value.copy(this.scene.fog.color);
    this.hemi.color.setHex(p.hemiSky).convertSRGBToLinear(); this.hemi.groundColor.setHex(p.hemiGround).convertSRGBToLinear(); this.hemi.intensity = p.hemi;
    this.sun.color.setHex(p.sunColor).convertSRGBToLinear(); this.sun.intensity = p.sun;
    this.godRays.visible = p.rays > 0; this.godRays.children.forEach(c => c.material.opacity = 0.028 * p.rays);
    this.ambientPts.material.color.setHex(p.particleColor || 0xbfe6ff).convertSRGBToLinear();
    const tn = p.tint || [1, 1, 1]; Post.params.tint.set(tn[0], tn[1], tn[2]); Post.params.bloom = p.bloom ?? 0.7; CAUSTIC.uStrength.value = p.caustics ?? 1;
  },
  clearWorld() {
    const disposeDeep = (o) => { o.traverse(ch => { if (ch.geometry && !Object.values(GEO.cache).includes(ch.geometry)) ch.geometry.dispose(); }); };
    while (this.worldGroup.children.length) { const o = this.worldGroup.children[0]; disposeDeep(o); this.worldGroup.remove(o); }
    while (this.actorGroup.children.length) { const o = this.actorGroup.children[0]; disposeDeep(o); this.actorGroup.remove(o); }
    this.animated.length = 0; FX.reset();
    this.world = { bounds: { minX: -100, maxX: 100, minY: 2, maxY: 60, minZ: -100, maxZ: 100 }, obstacles: [], terrain: null, heightAt: () => -1e9, ceilAt: () => 1e9, spawns: {}, interior: false };
  },
  add(o) { this.worldGroup.add(o); return o; },
  addActor(o) { this.actorGroup.add(o); return o; },
  update(dt, camPos) {
    this.time += dt; CAUSTIC.uTime.value = this.time;
    this.sky.position.copy(camPos);
    this.godRays.position.set(camPos.x * 0.9, 0, camPos.z * 0.9); this.godRays.children.forEach((c, i) => { c.rotation.y = this.time * 0.05 + i; c.material.opacity = (0.012 + 0.007 * Math.sin(this.time * 0.4 + c.userData.phase)) * (this.godRays.visible ? 1 : 0) * (this.currentRays || 1); });
    // ambient particles wrap around camera
    const a = this.ambientPts.geometry.attributes.position, arr = a.array; const n = arr.length / 3;
    for (let i = 0; i < n; i++) {
      let x = arr[i * 3], y = arr[i * 3 + 1], z = arr[i * 3 + 2];
      y += dt * 0.25 * (0.5 + (i % 7) / 7); x += dt * 0.12 * Math.sin(this.time * 0.3 + i);
      const dx = x - camPos.x, dy = y - camPos.y, dz = z - camPos.z;
      if (dx > 70) x -= 140; else if (dx < -70) x += 140; if (dy > 50) y -= 100; else if (dy < -50) y += 100; if (dz > 70) z -= 140; else if (dz < -70) z += 140;
      arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
    }
    a.needsUpdate = true;
    for (const fn of this.animated) fn(dt, this.time);
    FX.update(dt);
    this.sun.position.set(camPos.x + 30, camPos.y + 80, camPos.z + 20); this.sun.target.position.set(camPos.x, camPos.y, camPos.z); this.sun.target.updateMatrixWorld();
  },
  renderViews(views) { // views: [{camera, x, y, w, h}] in CSS pixels (bottom-left origin)
    const r = this.renderer; if (!r) return;
    if (Post.enabled && Post.rt) { Post.render(views, r.getPixelRatio()); return; }
    r.setRenderTarget(null); r.setScissorTest(views.length > 1); r.clear();
    for (const v of views) {
      v.camera.aspect = v.w / v.h; v.camera.updateProjectionMatrix();
      r.setViewport(v.x, v.y, v.w, v.h); r.setScissor(v.x, v.y, v.w, v.h);
      r.render(this.scene, v.camera);
    }
    r.setScissorTest(false);
  }
};

// ---------- FX: sprites, smoke, debris, beams, bubbles, flashes ----------
const FX = {
  sprites: [], smokes: [], debris: [], beams: [], bubbles: null, bubbleData: [], flash: null, flashT: 0, inkBlobs: [], texts: [],
  init(scene) {
    this.scene = scene;
    const glowTex = TEX.glow(), smokeTex = TEX.smoke();
    this.spriteMats = {
      orange: MAT.sprite('sp_or', 0xffa040, glowTex), white: MAT.sprite('sp_wh', 0xfff2d8, glowTex), cyan: MAT.sprite('sp_cy', 0x4fe3ff, glowTex), red: MAT.sprite('sp_rd', 0xff3b2f, glowTex),
      green: MAT.sprite('sp_gr', 0x8dff6a, glowTex), yellow: MAT.sprite('sp_ye', 0xffd27a, glowTex), pink: MAT.sprite('sp_pk', 0xff6ad5, glowTex), blue: MAT.sprite('sp_bl', 0x4f8dff, glowTex),
      smoke: MAT.sprite('sp_sm', 0x0c0f14, smokeTex, false), ink: MAT.sprite('sp_ink', 0x0a0820, smokeTex, false),
    };
    for (let i = 0; i < 360; i++) { const sp = new THREE.Sprite(this.spriteMats.orange); sp.visible = false; sp.userData = { life: 0 }; scene.add(sp); this.sprites.push(sp); }
    for (let i = 0; i < 120; i++) { const sp = new THREE.Sprite(this.spriteMats.smoke); sp.visible = false; sp.userData = { life: 0 }; scene.add(sp); this.smokes.push(sp); }
    const debMat = MAT.darkSteel;
    for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(GEO.box(0.4, 0.25, 0.3), debMat); m.visible = false; m.userData = { life: 0 }; scene.add(m); this.debris.push(m); }
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(GEO.cyl(1, 1, 1, 8), MAT.additive('beam_' + i, 0xffffff).clone()); m.visible = false; m.userData = { life: 0 }; scene.add(m); this.beams.push(m); }
    const N = 500, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3 + 1] = -9999; this.bubbleData.push({ life: 0 }); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.bubbles = new THREE.Points(bg, new THREE.PointsMaterial({ size: 0.35, map: TEX.ring(), color: 0xcfefff, transparent: true, opacity: 0.7, depthWrite: false, sizeAttenuation: true })); scene.add(this.bubbles);
    this.flash = new THREE.PointLight(0xffb060, 0, 60); scene.add(this.flash);
    this.flash2 = new THREE.PointLight(0xff5030, 0, 40); scene.add(this.flash2);
  },
  reset() { for (const s of this.sprites) s.visible = false; for (const s of this.smokes) s.visible = false; for (const d of this.debris) d.visible = false; for (const b of this.beams) b.visible = false; this.flash.intensity = 0; this.flash2.intensity = 0; },
  sprite(pos, vel, life, size, color, grow = 0, drag = 2) {
    let s = null; for (const c of this.sprites) if (!c.visible) { s = c; break; }
    if (!s) s = this.sprites[Math.floor(Math.random() * this.sprites.length)];
    s.visible = true; s.material = this.spriteMats[color] || this.spriteMats.orange; s.position.copy(pos); s.scale.setScalar(size);
    s.userData = { life, max: life, vel: vel.clone(), size, grow, drag }; return s;
  },
  smoke(pos, vel, life, size, ink = false) {
    let s = null; for (const c of this.smokes) if (!c.visible) { s = c; break; }
    if (!s) return;
    s.visible = true; s.material = ink ? this.spriteMats.ink : this.spriteMats.smoke; s.position.copy(pos); s.scale.setScalar(size);
    s.userData = { life, max: life, vel: vel.clone(), size, grow: ink ? 0.3 : 1.2, drag: 1.5 };
  },
  debrisAt(pos, n, speed) {
    for (let i = 0; i < n; i++) { let d = null; for (const c of this.debris) if (!c.visible) { d = c; break; } if (!d) return; d.visible = true; d.position.copy(pos); d.userData = { life: rnd(1.2, 2.4), vel: V3(rnd(-1, 1), rnd(0.2, 1.2), rnd(-1, 1)).normalize().multiplyScalar(speed * rnd(0.5, 1)), rot: V3(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)) }; d.scale.setScalar(rnd(0.6, 1.6)); }
  },
  beam(from, to, radius, color, life, opacity = 0.7) {
    let b = null; for (const c of this.beams) if (!c.visible) { b = c; break; }
    if (!b) b = this.beams[0];
    b.visible = true; b.material.color.setHex(color); b.material.opacity = opacity;
    const d = _v1.subVectors(to, from), len = d.length();
    b.position.copy(from).addScaledVector(d, 0.5); b.scale.set(radius, len, radius);
    b.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
    b.userData = { life, max: life, opacity }; return b;
  },
  bubble(pos, n = 1, speed = 1) {
    const arr = this.bubbles.geometry.attributes.position.array;
    for (let k = 0; k < n; k++) {
      let idx = -1; for (let i = 0; i < this.bubbleData.length; i++) if (this.bubbleData[i].life <= 0) { idx = i; break; }
      if (idx < 0) return;
      this.bubbleData[idx] = { life: rnd(1.5, 3.5), vx: rnd(-0.3, 0.3), vy: rnd(1.2, 2.4) * speed, vz: rnd(-0.3, 0.3), ph: rnd(TAU) };
      arr[idx * 3] = pos.x + rnd(-0.3, 0.3); arr[idx * 3 + 1] = pos.y + rnd(-0.3, 0.3); arr[idx * 3 + 2] = pos.z + rnd(-0.3, 0.3);
    }
    this.bubbles.geometry.attributes.position.needsUpdate = true;
  },
  light(pos, intensity, color = 0xffb060) { this.flash.position.copy(pos); this.flash.color.setHex(color); this.flash.intensity = Math.max(this.flash.intensity, intensity); },
  explode(pos, size = 1, kind = 'orange', quiet = false) {
    const n = Math.round(10 * size * (QUALITY[G.settings.quality] || QUALITY.high).particles);
    for (let i = 0; i < n; i++) { const v = V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(4, 14) * size); this.sprite(pos, v, rnd(0.35, 0.8), rnd(0.6, 1.6) * size, i % 4 === 0 ? 'white' : kind, -0.6, 3); }
    this.sprite(pos, V3(), 0.22, 6 * size, 'white', 12, 0);
    for (let i = 0; i < Math.round(4 * size); i++) this.smoke(pos.clone().add(V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(size)), V3(rnd(-1, 1), rnd(0.5, 1.5), rnd(-1, 1)), rnd(1, 2), 1.6 * size);
    this.debrisAt(pos, Math.round(3 * size), 8 * size);
    this.bubble(pos, Math.round(6 * size), 1.2);
    this.light(pos, 3 * size, kind === 'cyan' ? 0x4fe3ff : kind === 'red' ? 0xff4030 : 0xffb060);
    if (!quiet) { Sound.play(size >= 2.5 ? 'explode_big' : 'explode', pos); shakeNear(pos, 3 * size); }
  },
  update(dt) {
    for (const s of this.sprites) { if (!s.visible) continue; const u = s.userData; u.life -= dt; if (u.life <= 0) { s.visible = false; continue; } s.position.addScaledVector(u.vel, dt); u.vel.multiplyScalar(Math.max(0, 1 - u.drag * dt)); const k = u.life / u.max; s.scale.setScalar(Math.max(0.01, u.size * (0.3 + 0.7 * k) + u.grow * (1 - k))); s.material.opacity = 1; }
    for (const s of this.smokes) { if (!s.visible) continue; const u = s.userData; u.life -= dt; if (u.life <= 0) { s.visible = false; continue; } s.position.addScaledVector(u.vel, dt); const k = u.life / u.max; s.scale.setScalar(u.size * (1 + u.grow * (1 - k))); }
    for (const d of this.debris) { if (!d.visible) continue; const u = d.userData; u.life -= dt; if (u.life <= 0) { d.visible = false; continue; } u.vel.y -= 6 * dt; u.vel.multiplyScalar(1 - 1.2 * dt); d.position.addScaledVector(u.vel, dt); d.rotation.x += u.rot.x * dt; d.rotation.y += u.rot.y * dt; }
    for (const b of this.beams) { if (!b.visible) continue; const u = b.userData; u.life -= dt; if (u.life <= 0) { b.visible = false; continue; } b.material.opacity = u.opacity * (u.life / u.max); }
    const arr = this.bubbles.geometry.attributes.position.array; let any = false;
    for (let i = 0; i < this.bubbleData.length; i++) { const b = this.bubbleData[i]; if (b.life <= 0) continue; any = true; b.life -= dt; if (b.life <= 0) { arr[i * 3 + 1] = -9999; continue; } arr[i * 3] += (b.vx + Math.sin(R3.time * 3 + b.ph) * 0.4) * dt; arr[i * 3 + 1] += b.vy * dt; arr[i * 3 + 2] += b.vz * dt; }
    if (any) this.bubbles.geometry.attributes.position.needsUpdate = true;
    this.flash.intensity = Math.max(0, this.flash.intensity - dt * 9); this.flash2.intensity = Math.max(0, this.flash2.intensity - dt * 6);
  }
};
function shakeNear(pos, amount) {
  for (const p of G.players) { if (!p) continue; const d = p.pos.distanceTo(pos); const k = clamp(1 - d / 60, 0, 1); p.shake = Math.max(p.shake || 0, amount * k); }
}

// ---------- world building helpers ----------
const WB = {
  noise2(x, z, seed = 0) { // cheap layered value noise
    const s = (x, z) => { const n = Math.sin(x * 127.1 + z * 311.7 + seed * 13.7) * 43758.5453; return n - Math.floor(n); };
    let v = 0, amp = 1, f = 1;
    for (let i = 0; i < 4; i++) { const xi = Math.floor(x * f), zi = Math.floor(z * f), fx = x * f - xi, fz = z * f - zi; const a = s(xi, zi), b = s(xi + 1, zi), c = s(xi, zi + 1), d = s(xi + 1, zi + 1); const u = fx * fx * (3 - 2 * fx), w = fz * fz * (3 - 2 * fz); v += amp * (lerp(lerp(a, b, u), lerp(c, d, u), w) - 0.5); amp *= 0.5; f *= 2.1; }
    return v;
  },
  terrain(size, segs, fn, colorFn) {
    const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, colors = new Float32Array(pos.count * 3), col = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = fn(x, z); pos.setY(i, h); colorFn(x, z, h, col); col.convertSRGBToLinear(); colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, addCaustics(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, map: TEX.sand(), normalMap: TEX.normalMap('nSand', 9, 1.1, [40, 40]), normalScale: new THREE.Vector2(0.6, 0.6) }), 0.6)); m.receiveShadow = true;
    R3.add(m); R3.world.terrain = m; R3.world.heightAt = fn; return m;
  },
  obstacleCyl(x, z, r, y0 = -1e9, y1 = 1e9) { R3.world.obstacles.push({ type: 'cyl', x, z, r, y0, y1 }); },
  obstacleBox(min, max) { R3.world.obstacles.push({ type: 'box', min, max }); },
  obstacleSphere(pos, r) { R3.world.obstacles.push({ type: 'sphere', pos: pos.clone(), r }); },
  resolve(pos, radius, vel) { // push a sphere out of world geometry; returns true if collided
    const w = R3.world, b = w.bounds; let hit = false;
    if (pos.x < b.minX + radius) { pos.x = b.minX + radius; hit = true; } if (pos.x > b.maxX - radius) { pos.x = b.maxX - radius; hit = true; }
    if (pos.z < b.minZ + radius) { pos.z = b.minZ + radius; hit = true; } if (pos.z > b.maxZ - radius) { pos.z = b.maxZ - radius; hit = true; }
    if (pos.y > b.maxY - radius) { pos.y = b.maxY - radius; hit = true; } if (pos.y < b.minY + radius) { pos.y = b.minY + radius; hit = true; }
    if (w.cyl) { const dx = pos.x - w.cyl.x, dz = pos.z - w.cyl.z, d = Math.hypot(dx, dz), m = w.cyl.r - radius; if (d > m) { pos.x = w.cyl.x + dx / d * m; pos.z = w.cyl.z + dz / d * m; hit = true; } }
    const h = w.heightAt(pos.x, pos.z); if (pos.y < h + radius) { pos.y = h + radius; hit = true; if (vel && vel.y < 0) vel.y = 0; }
    const c = w.ceilAt(pos.x, pos.z); if (pos.y > c - radius) { pos.y = c - radius; hit = true; if (vel && vel.y > 0) vel.y = 0; }
    for (const o of w.obstacles) {
      if (o.type === 'cyl') { if (pos.y < o.y0 || pos.y > o.y1) continue; const dx = pos.x - o.x, dz = pos.z - o.z, d = Math.hypot(dx, dz), m = o.r + radius; if (d < m) { const k = d > 1e-4 ? m / d : 1; pos.x = o.x + dx * k; pos.z = o.z + dz * k; hit = true; } }
      else if (o.type === 'sphere') { const d = pos.distanceTo(o.pos), m = o.r + radius; if (d < m) { _v1.subVectors(pos, o.pos).normalize(); pos.copy(o.pos).addScaledVector(_v1, m); hit = true; } }
      else if (o.type === 'box') {
        const cx = clamp(pos.x, o.min.x, o.max.x), cy = clamp(pos.y, o.min.y, o.max.y), cz = clamp(pos.z, o.min.z, o.max.z);
        const dx = pos.x - cx, dy = pos.y - cy, dz = pos.z - cz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < radius * radius) {
          if (d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = cx + dx / d * radius; pos.y = cy + dy / d * radius; pos.z = cz + dz / d * radius; }
          else { // inside: push out along smallest penetration axis
            const px = Math.min(pos.x - o.min.x, o.max.x - pos.x), py = Math.min(pos.y - o.min.y, o.max.y - pos.y), pz = Math.min(pos.z - o.min.z, o.max.z - pos.z);
            if (px <= py && px <= pz) pos.x = pos.x - o.min.x < o.max.x - pos.x ? o.min.x - radius : o.max.x + radius;
            else if (py <= pz) pos.y = pos.y - o.min.y < o.max.y - pos.y ? o.min.y - radius : o.max.y + radius;
            else pos.z = pos.z - o.min.z < o.max.z - pos.z ? o.min.z - radius : o.max.z + radius;
          }
          hit = true;
        }
      }
    }
    return hit;
  },
  // line-of-sight-ish test for bullets: returns true if the segment hits world geometry (coarse)
  segmentBlocked(a, b) {
    const w = R3.world; const steps = Math.ceil(a.distanceTo(b) / 1.5);
    for (let i = 1; i <= steps; i++) {
      const p = _v2.lerpVectors(a, b, i / steps);
      if (p.y < w.heightAt(p.x, p.z) || p.y > w.ceilAt(p.x, p.z)) return p.clone();
      if (w.cyl && Math.hypot(p.x - w.cyl.x, p.z - w.cyl.z) > w.cyl.r) return p.clone();
      const bb = w.bounds; if (p.x < bb.minX - 2 || p.x > bb.maxX + 2 || p.z < bb.minZ - 2 || p.z > bb.maxZ + 2) return p.clone();
      for (const o of w.obstacles) {
        if (o.type === 'cyl') { if (p.y >= o.y0 && p.y <= o.y1 && Math.hypot(p.x - o.x, p.z - o.z) < o.r) return p.clone(); }
        else if (o.type === 'sphere') { if (p.distanceTo(o.pos) < o.r) return p.clone(); }
        else if (p.x > o.min.x && p.x < o.max.x && p.y > o.min.y && p.y < o.max.y && p.z > o.min.z && p.z < o.max.z) return p.clone();
      }
    }
    return null;
  },
  // ---- props ----
  rock(x, y, z, s, seed = 1) {
    const geo = new THREE.IcosahedronGeometry(1, 3); const p = geo.attributes.position; const r = mulberry(seed * 977 + 1);
    const sx = 0.8 + r() * 0.5, sy = 0.55 + r() * 0.4, sz = 0.8 + r() * 0.5, o1 = r() * 10, o2 = r() * 10;
    for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i); const n = 1 + 0.22 * WB.noise2(vx * 1.6 + o1, vz * 1.6 + o2 + vy * 1.3) + 0.08 * WB.noise2(vx * 4 + o2, vy * 4 + o1); p.setXYZ(i, vx * sx * n, vy * sy * n, vz * sz * n); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, MAT.rock); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = r() * TAU; m.castShadow = true; m.receiveShadow = true;
    R3.add(m); WB.obstacleSphere(V3(x, y, z), s * 0.85); return m;
  },
  coral(x, y, z, s = 1) {
    const g = new THREE.Group(); const cols = [MAT.neonCyan, MAT.neonAmber, MAT.std('coralPink', { color: 0xff6a9a, emissive: 0xff2060, emissiveIntensity: 0.6, roughness: 0.8 }), MAT.std('coralGreen', { color: 0x7dffb0, emissive: 0x20c060, emissiveIntensity: 0.5, roughness: 0.8 })];
    for (let i = 0; i < 5; i++) { const h = rnd(0.6, 1.8) * s; const m = new THREE.Mesh(GEO.cone(0.18 * s, h, 6), pick(cols)); m.position.set(x + rnd(-0.8, 0.8) * s, y + h / 2, z + rnd(-0.8, 0.8) * s); m.rotation.z = rnd(-0.3, 0.3); g.add(m); }
    const sp = new THREE.Mesh(GEO.sphere(0.5, 8, 6), pick(cols)); sp.position.set(x, y + 0.4 * s, z); sp.scale.set(s, 0.6 * s, s); g.add(sp);
    R3.add(g); return g;
  },
  kelp(x, y, z, h = 6, n = 4) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    for (let i = 0; i < n; i++) { const st = new THREE.Mesh(new THREE.PlaneGeometry(0.5, h, 1, 6), MAT.kelp); st.geometry.translate(0, h / 2, 0); st.position.set(rnd(-0.8, 0.8), 0, rnd(-0.8, 0.8)); st.rotation.y = rnd(TAU); st.userData.ph = rnd(TAU); g.add(st); }
    R3.add(g); R3.animated.push((dt, tm) => { for (const st of g.children) { st.rotation.z = Math.sin(tm * 0.8 + st.userData.ph) * 0.18; st.rotation.x = Math.sin(tm * 0.6 + st.userData.ph * 2) * 0.1; } }); return g;
  },
  pillar(x, y0, z, h, r = 1.6, neon = true) {
    const g = new THREE.Group();
    g.add(mesh(GEO.cyl(r, r * 1.1, h, 10), MAT.darkSteel, x, y0 + h / 2, z));
    g.add(mesh(GEO.cyl(r * 1.4, r * 1.4, 0.8, 10), MAT.steel, x, y0 + 0.4, z)); g.add(mesh(GEO.cyl(r * 1.4, r * 1.4, 0.8, 10), MAT.steel, x, y0 + h - 0.4, z));
    if (neon) { const n = mesh(GEO.box(0.12, h * 0.8, 0.12), MAT.neonRed, x + r, y0 + h / 2, z); g.add(n); const n2 = n.clone(); n2.position.x = x - r; g.add(n2); }
    g.children.forEach(c => { c.castShadow = true; c.receiveShadow = true; });
    R3.add(g); WB.obstacleCyl(x, z, r, y0, y0 + h); return g;
  },
  box(x, y, z, w, h, d, mat, solid = true) {
    const m = mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z); m.castShadow = true; m.receiveShadow = true; R3.add(m);
    if (solid) WB.obstacleBox(V3(x - w / 2, y - h / 2, z - d / 2), V3(x + w / 2, y + h / 2, z + d / 2)); return m;
  },
  neon(x, y, z, w, h, d, mat, rotY = 0) { const m = mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z); m.rotation.y = rotY; R3.add(m); return m; },
  decal(mat, x, y, z, size, rotY, rotX = 0) { const m = mesh(GEO.plane(1, 1), mat, x, y, z); m.scale.set(size, size, 1); m.rotation.set(rotX, rotY, 0); R3.add(m); return m; },
  banner(x, y, z, rotY, w = 3, h = 7) { const m = mesh(GEO.plane(1, 1), MAT.banner, x, y, z); m.scale.set(w, h, 1); m.rotation.y = rotY; m.userData.ph = rnd(TAU); R3.add(m); R3.animated.push((dt, tm) => { m.rotation.y = rotY + Math.sin(tm * 1.1 + m.userData.ph) * 0.04; }); return m; },
  sign(txt, x, y, z, rotY, w = 8, color) { const m = mesh(GEO.plane(1, 1), new THREE.MeshBasicMaterial({ map: TEX.sign(txt, color), transparent: true }), x, y, z); m.scale.set(w, w / 4, 1); m.rotation.y = rotY; R3.add(m); return m; },
  coneMat(color) {
    const key = 'cone' + color; if (MAT.cache[key]) return MAT.cache[key];
    const c = new THREE.Color(color).convertSRGBToLinear();
    const m = new THREE.ShaderMaterial({ uniforms: { uCol: { value: c } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uCol; varying vec2 vUv; void main(){ float k = pow(vUv.y, 1.6) * 0.16; float edge = 1.0 - abs(fract(vUv.x * 2.0) * 2.0 - 1.0); gl_FragColor = vec4(uCol * k * (0.6 + 0.4 * edge), 1.0); }' });
    MAT.cache[key] = m; return m;
  },
  lamp(x, y, z, color = 0xffd9a0, down = true, intensity = 0.9) {
    const g = new THREE.Group();
    g.add(mesh(GEO.cyl(0.6, 0.8, 0.3, 10), MAT.darkSteel, x, y, z));
    g.add(mesh(GEO.cyl(0.45, 0.45, 0.1, 10), MAT.basic('lampDisc' + color, { color }), x, y - 0.18, z));
    const cone = new THREE.Mesh(GEO.get('lampCone', () => new THREE.ConeGeometry(5, 14, 14, 1, true)), WB.coneMat(color));
    cone.position.set(x, y - 7, z); if (!down) cone.rotation.x = Math.PI; g.add(cone);
    R3.world.lights = R3.world.lights || 0;
    if (intensity > 0 && R3.world.lights < 10) { const l = new THREE.PointLight(color, intensity * 1.5, 36); l.color.convertSRGBToLinear(); l.position.set(x, y - 1.5, z); g.add(l); R3.world.lights++; }
    R3.add(g); return g;
  },
  wreck(x, y, z, rotY, s = 1) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; g.scale.setScalar(s);
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 40, 14, 1, false, 0, Math.PI), MAT.hull); hull.rotation.z = Math.PI / 2; hull.rotation.y = Math.PI / 2; hull.position.y = 2; hull.rotation.x = 0.4; g.add(hull);
    const deck = mesh(new THREE.BoxGeometry(40, 0.6, 9), MAT.rust, 0, 4.5, 0); deck.rotation.z = 0.05; g.add(deck);
    const bridge = mesh(new THREE.BoxGeometry(8, 5, 7), MAT.hull, 6, 7, 0); g.add(bridge);
    const mast = mesh(GEO.cyl(0.3, 0.4, 16, 8), MAT.darkSteel, -8, 12, 0); mast.rotation.z = 0.2; g.add(mast);
    const gun = mesh(GEO.cyl(0.35, 0.5, 9, 8), MAT.gunmetal, 14, 6, 0); gun.rotation.z = Math.PI / 2 - 0.2; g.add(gun);
    const bk = mesh(GEO.plane(1, 1), MAT.bkDecal, 0, 2.5, 5.2); bk.scale.set(4, 4, 1); g.add(bk);
    g.children.forEach(c => { c.castShadow = true; c.receiveShadow = true; });
    R3.add(g);
    const c = Math.cos(rotY), sn = Math.sin(rotY); for (let i = -3; i <= 3; i++) { const lx = i * 6 * s; WB.obstacleSphere(V3(x + lx * c, y + 2 * s, z - lx * sn), 5.2 * s); }
    return g;
  },
  gate(x, y, z, rotY, w = 24, h = 20) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY;
    const left = mesh(new THREE.BoxGeometry(w / 2, h, 1.5), MAT.steel, -w / 4, h / 2, 0), right = mesh(new THREE.BoxGeometry(w / 2, h, 1.5), MAT.steel, w / 4, h / 2, 0);
    const stripeL = mesh(new THREE.BoxGeometry(w / 2 - 1, 1.2, 0.2), MAT.hazard, -w / 4, h / 2, 0.9), stripeR = stripeL.clone(); stripeR.position.x = w / 4;
    const bk = mesh(GEO.plane(1, 1), MAT.bkDecal, 0, h * 0.62, 0.9); bk.scale.set(6, 6, 1);
    const emb = mesh(GEO.plane(1, 1), MAT.emblemDecal, w / 4, h * 0.3, 0.9); emb.scale.set(4, 4, 1);
    const frame = mesh(new THREE.BoxGeometry(w + 4, 2.5, 3), MAT.darkSteel, 0, h + 1.2, 0);
    g.add(left, right, stripeL, stripeR, bk, emb, frame); g.children.forEach(c => { c.castShadow = true; c.receiveShadow = true; });
    R3.add(g);
    const obs = { type: 'box', min: V3(), max: V3() }; const refresh = () => { const c = Math.abs(Math.cos(rotY)), s = Math.abs(Math.sin(rotY)); const hw = w / 2 * c + 1 * s, hd = w / 2 * s + 1 * c; obs.min.set(x - hw, y, z - hd); obs.max.set(x + hw, y + h, z + hd); }; refresh(); R3.world.obstacles.push(obs);
    const gate = { group: g, open: false, k: 0, opening: false, openGate() { this.opening = true; Sound.play('crumble', V3(x, y, z)); } };
    R3.animated.push((dt) => { if (!gate.opening || gate.k >= 1) return; gate.k = Math.min(1, gate.k + dt / 3); left.position.x = -w / 4 - gate.k * w / 2; right.position.x = w / 4 + gate.k * w / 2; stripeL.position.x = left.position.x; stripeR.position.x = right.position.x; bk.visible = gate.k < 0.3; emb.visible = gate.k < 0.3; if (gate.k >= 1) { gate.open = true; const i = R3.world.obstacles.indexOf(obs); if (i >= 0) R3.world.obstacles.splice(i, 1); } });
    return gate;
  },
  fortressExterior(x, y, z, rotY) { // massive silhouette for the reef mission horizon
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY;
    const blocks = [[0, 30, 0, 120, 60, 60], [-70, 20, 10, 50, 40, 40], [75, 24, 6, 60, 48, 46], [0, 72, 0, 50, 24, 40]];
    for (const b of blocks) { const m = mesh(new THREE.BoxGeometry(b[3], b[4], b[5]), MAT.concreteW, b[0], b[1], b[2]); g.add(m); }
    g.add(mesh(new THREE.SphereGeometry(18, 16, 10, 0, TAU, 0, Math.PI / 2), MAT.steel, 0, 84, 0));
    g.add(mesh(GEO.cyl(0.6, 1, 40, 8), MAT.darkSteel, 0, 120, 0));
    const beacon = mesh(GEO.sphere(1.6, 8, 6), MAT.neonRed, 0, 141, 0); g.add(beacon);
    for (let i = 0; i < 3; i++) { const bn = mesh(GEO.plane(1, 1), MAT.banner, -40 + i * 40, 36, 31); bn.scale.set(10, 26, 1); g.add(bn); }
    const bk = mesh(GEO.plane(1, 1), MAT.bkDecal, 60, 40, 30); bk.scale.set(16, 16, 1); g.add(bk);
    for (let i = 0; i < 6; i++) { const n = mesh(new THREE.BoxGeometry(110, 0.5, 0.5), MAT.neonRed, 0, 8 + i * 9, 30.3); g.add(n); }
    // searchlights
    for (let i = 0; i < 2; i++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(14, 120, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); cone.position.set(-30 + i * 60, 62, 30); cone.geometry.translate(0, -60, 0); cone.userData.i = i; g.add(cone); R3.animated.push((dt, tm) => { cone.rotation.z = Math.sin(tm * 0.3 + i * 2) * 0.6; cone.rotation.x = -0.9 + Math.sin(tm * 0.2 + i) * 0.3; }); }
    R3.animated.push((dt, tm) => { beacon.visible = Math.sin(tm * 3) > 0; });
    R3.add(g); return g;
  },
  interiorShell(cx, cz, w, h, d, opts = {}) { // box room: floor, ceiling, 4 walls
    const w2 = w / 2, d2 = d / 2;
    const floor = mesh(new THREE.PlaneGeometry(w, d), opts.floorMat || MAT.floor, cx, 0, cz); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; R3.add(floor);
    const ceil = mesh(new THREE.PlaneGeometry(w, d), MAT.darkSteel, cx, h, cz); ceil.rotation.x = Math.PI / 2; R3.add(ceil);
    const wallMat = opts.wallMat || MAT.concrete;
    const walls = [[cx, h / 2, cz - d2, w, h, 0], [cx, h / 2, cz + d2, w, h, Math.PI], [cx - w2, h / 2, cz, d, h, Math.PI / 2], [cx + w2, h / 2, cz, d, h, -Math.PI / 2]];
    for (const wl of walls) { const m = mesh(new THREE.PlaneGeometry(wl[3], wl[4]), wallMat, wl[0], wl[1], wl[2]); m.rotation.y = wl[5]; m.receiveShadow = true; R3.add(m); }
    R3.world.bounds = { minX: cx - w2 + 1, maxX: cx + w2 - 1, minY: 1, maxY: h - 1, minZ: cz - d2 + 1, maxZ: cz + d2 - 1 };
    R3.world.heightAt = () => 0; R3.world.ceilAt = () => h; R3.world.interior = true;
    // ceiling beams
    for (let x = cx - w2 + 10; x < cx + w2; x += 20) { const b = mesh(new THREE.BoxGeometry(1.2, 1.6, d), MAT.darkSteel, x, h - 0.8, cz); R3.add(b); }
    for (let z = cz - d2 + 10; z < cz + d2; z += 20) { const b = mesh(new THREE.BoxGeometry(w, 1.6, 1.2), MAT.darkSteel, cx, h - 0.8, z); R3.add(b); }
  }
};

