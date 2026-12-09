/* Popo-Jijo 3D, the cinematic layer: sun rays and lens flare, rim light and molten veins on characters,
   flame and smoke textures for the particle pools. All drawn in code. */
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { Q, U } from './look.js';

/* ---------- rim light (a bright edge from the sun behind) and glowing cracks between scales ---------- */
export const RIM = { col: { value: new THREE.Color('#ffb070') }, amt: { value: 0.55 } };
export function rimify(m, o) {
  o = o || {};
  if (m.userData.rimFn && m.onBeforeCompile === m.userData.rimFn && !o.vein) return m;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  const vein = o.vein ? { col: { value: new THREE.Color(o.vein) }, amt: o.veinAmt || { value: 1 } } : null;
  m.userData.vein = vein;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.uRimCol = RIM.col; sh.uniforms.uRimAmt = RIM.amt; sh.uniforms.uRimK = { value: o.k == null ? 1 : o.k }; sh.uniforms.uTimeE = U.time;
    if (vein) { sh.uniforms.uVeinCol = vein.col; sh.uniforms.uVein = vein.amt; }
    if (o.hero) { sh.uniforms.uHRim = o.hero.uHRim; sh.uniforms.uHRimK = o.hero.uHRimK; sh.uniforms.uSunV = o.hero.uSunV; }
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRimCol; uniform float uRimAmt; uniform float uRimK; uniform float uTimeE;' + (vein ? ' uniform vec3 uVeinCol; uniform float uVein;' : '') + (o.hero ? ' uniform vec3 uHRim; uniform float uHRimK; uniform vec3 uSunV;' : ''))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float rimF = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    totalEmissiveRadiance += uRimCol * pow(rimF, 3.0) * uRimAmt * uRimK;${o.hero ? ' totalEmissiveRadiance += uHRim * uHRimK * pow(rimF, 2.4) * clamp(dot(normal, uSunV) * 0.7 + 0.35, 0.0, 1.0) * 0.6;' : ''} }
  ${vein ? `{ float crack = smoothstep(0.42, 0.12, tpDet3.b) * smoothstep(0.38, 0.62, texture2D(tpD, vTpPos.xy * 0.33 + vTpPos.zx * 0.21).r) * (0.55 + 0.45 * sin(uTimeE * 2.6 + vTpPos.x * 3.0 + vTpPos.z * 2.3));
    totalEmissiveRadiance += uVeinCol * crack * uVein; }` : ''}`);
  };
  m.userData.rimFn = m.onBeforeCompile;
  m.customProgramCacheKey = () => (prevKey ? prevKey.call(m) : '') + 'rim' + (vein ? 'v' : '') + (o.hero ? 'h' : '');
  m.needsUpdate = true;
  return m;
}

/* ---------- particle sprites: a ragged flame puff and a billowing smoke puff ---------- */
function puff(seed, n, hard) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, r = rnd() * 30 * (hard ? 0.8 : 1), px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r, rr = 18 + rnd() * 26;
    const g = x.createRadialGradient(px, py, 0, px, py, rr); const al = (hard ? 0.22 : 0.12) * (0.6 + rnd() * 0.6);
    g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(0.6, `rgba(255,255,255,${al * 0.45})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, rr, 0, 6.283); x.fill();
  }
  // round off the square edge
  x.globalCompositeOperation = 'destination-in'; const e = x.createRadialGradient(64, 64, 20, 64, 64, 64); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = e; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
let FT = null, ST = null;
export function flameTex() { return FT || (FT = puff(7, 26, true)); }
export function smokeTex() { return ST || (ST = puff(31, 34, false)); }

/* ---------- sun rays, lens flare and a sun streak (after the scene, before bloom) ---------- */
const RAY_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export class GodRaysPass extends Pass {
  constructor() {
    super();
    this.scale = 0.5; this.samples = 36;
    this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
    this.uni = { sun: { value: new THREE.Vector2(0.5, 0.8) }, vis: { value: 0 }, thr: { value: 1.0 }, density: { value: 0.9 }, decay: { value: 0.965 }, amt: { value: 0.6 }, tint: { value: new THREE.Color('#ffd2a0') }, aspect: { value: 1 }, flare: { value: 0.6 } };
    this.mkRay();
    this.comp = new THREE.ShaderMaterial({
      uniforms: Object.assign({ tDiffuse: { value: null }, tRays: { value: null } }, this.uni),
      vertexShader: RAY_V,
      fragmentShader: `uniform sampler2D tDiffuse, tRays; uniform vec2 sun; uniform float vis, amt, aspect, flare; uniform vec3 tint; varying vec2 vUv;
float disc(vec2 p, vec2 c, float r){ vec2 d = (p - c) * vec2(aspect, 1.0); return smoothstep(r, r * 0.55, length(d)); }
void main(){
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  vec3 rays = texture2D(tRays, vUv).rgb;
  c += rays * amt * tint * vis * (1.0 - 0.5 * clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)) - 0.6, 0.0, 1.0)); // Version 42.3: less glow on what is already bright, so the sun never washes the picture out
  // lens flare: ghosts along the line from the sun through the centre, and a wide streak
  vec2 ax = vec2(0.5) - sun; float f = vis * flare;
  if (f > 0.001) {
    c += tint * f * (disc(vUv, sun + ax * 0.7, 0.025) * 0.08 + disc(vUv, sun + ax * 1.3, 0.045) * 0.05 + disc(vUv, sun + ax * 1.7, 0.018) * 0.1);
    vec2 d = (vUv - sun) * vec2(aspect, 1.0);
    c += tint * f * exp(-abs(d.y) * 90.0) * exp(-abs(d.x) * 2.6) * 0.55;
    c += tint * f * exp(-length(d) * 12.0) * 0.2;
  }
  gl_FragColor = vec4(c, 1.0);
}`, depthTest: false, depthWrite: false
    });
    this.q1 = new FullScreenQuad(this.ray); this.q2 = new FullScreenQuad(this.comp);
  }
  mkRay() {
    if (this.ray) this.ray.dispose();
    this.ray = new THREE.ShaderMaterial({
      defines: { N: this.samples },
      uniforms: Object.assign({ tDiffuse: { value: null } }, this.uni),
      vertexShader: RAY_V,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 sun; uniform float thr, density, decay, aspect; varying vec2 vUv;
// Version 42.3: an even, sine-free scatter for where each ray starts. The old sine hash broke up on iPhone graphics chips.
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec2 d = (vUv - sun) * density / float(N);
  vec2 uv = vUv - d * ign(gl_FragCoord.xy); float il = 1.0; vec3 acc = vec3(0.0);
  for (int i = 0; i < N; i++) {
    uv -= d;
    vec3 c = min(texture2D(tDiffuse, uv).rgb, vec3(2.5)); /* Version 42.3: the sun's disc is far brighter than anything else; capped, a few rays that happen to hit it can't speckle the picture */ float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float near = exp(-length((uv - sun) * vec2(aspect, 1.0)) * 3.0);
    acc += c * (max(l - thr, 0.0) / max(l, 0.001)) * near * il;
    il *= decay;
  }
  gl_FragColor = vec4(min(acc / float(N) * 2.2, vec3(1.5)), 1.0);
}`, depthTest: false, depthWrite: false
    });
    if (this.q1) this.q1.material = this.ray;
  }
  setQuality(scale, samples) { this.scale = scale; if (samples !== this.samples) { this.samples = samples; this.mkRay(); } if (this.w) this.setSize(this.w, this.h); }
  setSize(w, h) { this.w = w; this.h = h; this.rt.setSize(Math.max(2, Math.round(w * this.scale)), Math.max(2, Math.round(h * this.scale))); this.uni.aspect.value = w / Math.max(1, h); }
  render(renderer, writeBuffer, readBuffer) {
    if (this.uni.vis.value > 0.002) {
      this.ray.uniforms.tDiffuse.value = readBuffer.texture;
      renderer.setRenderTarget(this.rt); this.q1.render(renderer);
    }
    this.comp.uniforms.tDiffuse.value = readBuffer.texture; this.comp.uniforms.tRays.value = this.rt.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.q2.render(renderer);
  }
  dispose() { this.rt.dispose(); this.ray.dispose(); this.comp.dispose(); this.q1.dispose(); this.q2.dispose(); }
}
const V3 = new THREE.Vector3();
// where the sun sits on screen, and how much of it shows (0 behind the camera or far off screen)
export function sunScreen(camera, dir, out) {
  V3.copy(dir).normalize().multiplyScalar(300).add(camera.position).project(camera);
  if (V3.z > 1 || V3.z < -1) { out.vis = 0; return out; }
  out.x = V3.x * 0.5 + 0.5; out.y = V3.y * 0.5 + 0.5;
  const off = Math.max(Math.abs(V3.x), Math.abs(V3.y));
  out.vis = THREE.MathUtils.clamp(1.6 - off, 0, 1); return out;
}
