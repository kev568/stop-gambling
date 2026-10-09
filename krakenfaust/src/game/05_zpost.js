// ---- 05_zpost.js ----
// ============================================================
//  Post-processing (bloom, underwater refraction, chromatic aberration, vignette, grain, grading)
//  + caustics injection and procedural normal maps
// ============================================================
const CAUSTIC = { uTime: { value: 0 }, uStrength: { value: 0.45 } };
// Adds animated light caustics to a MeshStandardMaterial (world-space XZ pattern, fades with depth below the fog "surface").
function addCaustics(mat, strength = 0.45) {
  mat.userData.caustic = strength;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = CAUSTIC.uTime; sh.uniforms.uCaus = { value: strength };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uCaus; varying vec3 vWP;\nfloat kfCaus(vec2 p, float t){ float c = sin(p.x * 1.3 + t * 1.1) * sin(p.y * 1.7 - t * 0.9) + sin((p.x + p.y) * 1.1 - t * 1.3) * sin((p.x - p.y) * 0.9 + t * 0.7); return pow(clamp(abs(c) * 0.62, 0.0, 1.0), 3.0); }')
      .replace('#include <tonemapping_fragment>', 'float kfK = kfCaus(vWP.xz * 0.33, uTime) + 0.55 * kfCaus(vWP.xz * 0.71 + 3.1, uTime * 1.37);\nfloat kfDepth = clamp(1.0 - (60.0 - vWP.y) / 90.0, 0.25, 1.0);\ngl_FragColor.rgb += vec3(0.45, 0.8, 1.0) * kfK * uCaus * kfDepth;\n#include <tonemapping_fragment>');
  };
  mat.customProgramCacheKey = () => 'caustic';
  mat.needsUpdate = true; return mat;
}
TEX.normalMap = function (key, cells = 6, strength = 1.6, repeat = [2, 2]) {
  return this.make(key, 256, 256, (c, w, h) => {
    const H = new Float32Array(w * h); const r = mulberry(key.length * 31 + cells);
    const waves = []; for (let i = 0; i < 7; i++) waves.push([Math.round(r() * cells) + 1, Math.round(r() * cells) + 1, r() * TAU, 0.5 + r() * 0.8]);
    const bumps = []; for (let i = 0; i < 40; i++) bumps.push([r() * w, r() * h, 6 + r() * 14, (r() - 0.5) * 2]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 0; for (const wv of waves) v += Math.sin(TAU * (wv[0] * x / w) + wv[2]) * Math.cos(TAU * (wv[1] * y / h) + wv[2] * 0.7) * wv[3];
      for (const b of bumps) { let dx = x - b[0], dy = y - b[1]; dx -= Math.round(dx / w) * w; dy -= Math.round(dy / h) * h; const d2 = dx * dx + dy * dy; if (d2 < b[2] * b[2]) v += b[3] * (1 - d2 / (b[2] * b[2])) * 2; }
      H[y * w + x] = v;
    }
    const img = c.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = H[y * w + ((x - 1 + w) % w)], rr2 = H[y * w + ((x + 1) % w)], u = H[((y - 1 + h) % h) * w + x], dn = H[((y + 1) % h) * w + x];
      let nx = -(rr2 - l) * strength, ny = -(dn - u) * strength, nz = 1; const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const i = (y * w + x) * 4; d[i] = 128 + nx * 127; d[i + 1] = 128 + ny * 127; d[i + 2] = 128 + nz * 127; d[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }, { repeat, linear: true });
};
const Post = {
  enabled: false, rt: null, rtHalf: null, rtQa: null, rtQb: null, w: 0, h: 0, params: { bloom: 0.7, distort: 0.0022, vignette: 0.42, grain: 0.03, aberr: 0.0012, tint: new THREE.Vector3(1, 1, 1) },
  init(renderer) {
    this.renderer = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene();
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    this.bright = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uThreshold: { value: 0.62 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D tDiffuse; uniform float uThreshold; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114)); float k = smoothstep(uThreshold, uThreshold + 0.3, l); gl_FragColor = vec4(c * k, 1.0); }', depthTest: false, depthWrite: false });
    this.blur = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2(1, 0) } }, vertexShader: vs, fragmentShader: 'uniform sampler2D tDiffuse; uniform vec2 uDir; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb * 0.227; c += (texture2D(tDiffuse, vUv + uDir * 1.0).rgb + texture2D(tDiffuse, vUv - uDir * 1.0).rgb) * 0.194; c += (texture2D(tDiffuse, vUv + uDir * 2.0).rgb + texture2D(tDiffuse, vUv - uDir * 2.0).rgb) * 0.121; c += (texture2D(tDiffuse, vUv + uDir * 3.0).rgb + texture2D(tDiffuse, vUv - uDir * 3.0).rgb) * 0.054; c += (texture2D(tDiffuse, vUv + uDir * 4.0).rgb + texture2D(tDiffuse, vUv - uDir * 4.0).rgb) * 0.016; gl_FragColor = vec4(c, 1.0); }', depthTest: false, depthWrite: false });
    this.comp = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tBloom: { value: null }, uTime: { value: 0 }, uBloom: { value: 0.7 }, uDistort: { value: 0.0022 }, uVignette: { value: 0.42 }, uGrain: { value: 0.03 }, uAberr: { value: 0.0012 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uHurt: { value: 0 } },
      vertexShader: vs,
      fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tBloom; uniform float uTime, uBloom, uDistort, uVignette, uGrain, uAberr, uHurt; uniform vec3 uTint; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv + vec2(sin(vUv.y * 19.0 + uTime * 1.4), cos(vUv.x * 17.0 + uTime * 1.1)) * uDistort;
        vec2 d = (uv - 0.5) * (uAberr + uHurt * 0.01);
        vec3 c; c.r = texture2D(tDiffuse, uv + d).r; c.g = texture2D(tDiffuse, uv).g; c.b = texture2D(tDiffuse, uv - d).b;
        c += texture2D(tBloom, uv).rgb * uBloom;
        c *= uTint;
        float vig = smoothstep(1.05, 0.3, length((vUv - 0.5) * vec2(1.0, 0.8)));
        c *= mix(1.0 - uVignette, 1.0, vig);
        c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * vec3(1.0, 0.3, 0.25), uHurt * 0.5);
        c += (hash(vUv * (60.0 + mod(uTime, 10.0))) - 0.5) * uGrain;
        gl_FragColor = vec4(c, 1.0);
      }`, depthTest: false, depthWrite: false
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.comp); this.quad.frustumCulled = false; this.scene.add(this.quad);
  },
  setup(w, h) {
    const r = this.renderer; this.dispose();
    const opts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding, depthBuffer: true, stencilBuffer: false };
    const q = QUALITY[G.settings.quality] || QUALITY.high;
    if (r.capabilities.isWebGL2 && q.aa && THREE.WebGLMultisampleRenderTarget) { this.rt = new THREE.WebGLMultisampleRenderTarget(w, h, opts); this.rt.samples = 4; }
    else this.rt = new THREE.WebGLRenderTarget(w, h, opts);
    const lo = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false };
    this.rtHalf = new THREE.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), lo);
    this.rtQa = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), lo); this.rtQb = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), lo);
    this.w = w; this.h = h;
  },
  dispose() { for (const k of ['rt', 'rtHalf', 'rtQa', 'rtQb']) if (this[k]) { this[k].dispose(); this[k] = null; } },
  pass(mat, target, tex) { mat.uniforms.tDiffuse.value = tex; this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.clear(); this.renderer.render(this.scene, this.cam); },
  render(views, pr) {
    const r = this.renderer, rt = this.rt;
    r.setRenderTarget(rt); r.clear();
    rt.scissorTest = views.length > 1;
    for (const v of views) {
      v.camera.aspect = v.w / v.h; v.camera.updateProjectionMatrix();
      rt.viewport.set(Math.floor(v.x * pr), Math.floor(v.y * pr), Math.floor(v.w * pr), Math.floor(v.h * pr)); rt.scissor.copy(rt.viewport);
      r.setRenderTarget(rt); r.render(R3.scene, v.camera);
    }
    rt.viewport.set(0, 0, this.w, this.h); rt.scissor.copy(rt.viewport); rt.scissorTest = false;
    this.pass(this.bright, this.rtHalf, rt.texture);
    this.blur.uniforms.uDir.value.set(1.4 / this.rtQa.width, 0); this.pass(this.blur, this.rtQa, this.rtHalf.texture);
    this.blur.uniforms.uDir.value.set(0, 1.4 / this.rtQa.height); this.pass(this.blur, this.rtQb, this.rtQa.texture);
    const u = this.comp.uniforms; u.tBloom.value = this.rtQb.texture; u.uTime.value = R3.time; u.uBloom.value = this.params.bloom; u.uDistort.value = this.params.distort; u.uVignette.value = this.params.vignette; u.uGrain.value = this.params.grain; u.uAberr.value = this.params.aberr; u.uTint.value.copy(this.params.tint);
    const p0 = G.players[0]; u.uHurt.value = p0 && G.state === 'play' ? clamp(p0.hitT, 0, 1) * 0.4 + (p0.hp / p0.hpMax < 0.3 && !p0.dead ? 0.2 : 0) : 0;
    this.comp.uniforms.tDiffuse.value = rt.texture; this.quad.material = this.comp;
    r.setRenderTarget(null); r.setViewport(0, 0, view.w, view.h); r.clear(); r.render(this.scene, this.cam);
  }
};

