/* Popo-Jijo 3D: real mist. A layer of ground fog that drifts and curls, thickest in the hollows and thinning with
   height, lit by the sun (or the moon) through the scene's own shadows, so light shafts fall where the canopy or the
   cliffs let light through and the trees cast blue shadow through the haze. Marched at half resolution and joined
   back to the picture along the edges of things, so a near trunk stays crisp in front of the mist behind it. */
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const MARCH = (steps, oct) => `#include <packing>
uniform sampler2D tDepth, tShadow;
uniform mat4 projInv, viewInv, shadowMat;
uniform vec3 camPos, sunDir, sunCol, fogCol, wind, pp;
uniform float dens, falloff, baseY, time, maxDist, g, amb, outLit, noiseAmt, noiseScale, shadowOn, ext, partR, frame, nGap, shaftK;
uniform vec3 gaps[16];
uniform vec2 res;
varying vec2 vUv;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = vn(p) * 0.62; p = p * 2.07 + vec3(5.2, 1.3, 7.7); a += vn(p) * 0.28;
${oct > 2 ? '  p = p * 2.11 + vec3(1.7, 9.2, 3.1); a += vn(p) * 0.1;' : '  a += 0.05;'}
  return a; }
float density(vec3 p){
  float h = max(p.y - baseY, -1.0);
  float d = dens * exp(-h * falloff);
  // slow rolling banks: the noise drifts with the wind and churns on itself
  vec3 q = p * noiseScale + wind * time; q.y *= 1.8;
  float n = fbm(q + vec3(0.0, time * 0.04, 0.0));
  d *= mix(1.0, smoothstep(0.18, 0.85, n) * 1.9, noiseAmt);
  // the mist parts a little around Popo-Jijo's paws
  float r = length(p.xz - pp.xz); d *= mix(0.45, 1.0, smoothstep(0.4, partR, r) + smoothstep(0.6, 2.2, p.y - pp.y));
  return d;
}
// how much sun reaches a point: gaps in a canopy let shafts through (traced back along the light to the ground),
// and the real shadow map adds the shadows of trunks and rocks close to Popo-Jijo
float gapAt(vec3 p){
  if (nGap < 0.5) return 0.0;
  vec2 foot = p.xz - sunDir.xz * (p.y / max(sunDir.y, 0.2)); float m = 0.0;
  for (int i = 0; i < 16; i++) { if (float(i) >= nGap) break; vec3 q = gaps[i]; m = max(m, 1.0 - smoothstep(q.z * 0.45, q.z, length(foot - q.xy))); }
  return m;
}
float sunLit(vec3 p, float m){
  float lit = nGap > 0.5 ? mix(outLit, 1.0, m) : outLit;
  if (shadowOn < 0.5) return lit;
  vec4 s = shadowMat * vec4(p, 1.0);
  vec2 e2 = min(s.xy, 1.0 - s.xy); float e = min(e2.x, e2.y);
  if (e <= 0.0 || s.z >= 1.0) return lit;
  float d = unpackRGBAToDepth(texture2D(tShadow, s.xy));
  return lit * mix(1.0, step(s.z - 0.003, d), smoothstep(0.0, 0.15, e));
}
void main(){
  float z = texture2D(tDepth, vUv).x;
  vec4 vp = projInv * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vp /= vp.w;
  vec3 wp = (viewInv * vp).xyz, rd = wp - camPos; float dist = length(rd); rd /= dist;
  if (z >= 0.99999) dist = maxDist;
  float L = min(dist, maxDist), dt = L / ${steps}.0;
  // a different start in every pixel and every frame, so the steps blend into a smooth haze instead of bands
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + frame * 0.61803);
  float c = dot(rd, sunDir), g2 = g * g;
  float ph = mix(1.0, (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * c, 1.5), 0.75);
  vec3 S = vec3(0.0); float T = 1.0;
  for (int i = 0; i < ${steps}; i++) {
    float t = (float(i) + j) * dt; vec3 p = camPos + rd * t;
    float m = gapAt(p), d = density(p) * (1.0 + shaftK * m);
    if (d > 0.0005) {
      vec3 li = sunCol * (ph * sunLit(p, m)) + fogCol * amb;
      float a = exp(-d * ext * dt);
      S += T * li * (1.0 - a) / ext; T *= a;
    }
  }
  gl_FragColor = vec4(S, T);
}`;

const JOIN = `#include <packing>
uniform sampler2D tDiffuse, tVol, tDepth; uniform vec2 vres; uniform float near, far, amt;
varying vec2 vUv;
float vz(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
void main(){
  vec4 c = texture2D(tDiffuse, vUv);
  float z0 = vz(vUv);
  vec2 p = vUv * vres - 0.5, f = fract(p), b = (floor(p) + 0.5) / vres;
  vec4 acc = vec4(0.0); float ws = 0.0, best = 1e9; vec4 near0 = vec4(0.0, 0.0, 0.0, 1.0);
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(float(i - (i / 2) * 2), float(i / 2)), uv = b + o / vres;
    float zi = vz(uv), dz = abs(zi - z0);
    float w = mix(1.0 - f.x, f.x, o.x) * mix(1.0 - f.y, f.y, o.y) * exp(-dz / (z0 * 0.035 + 0.04));
    vec4 v = texture2D(tVol, uv); acc += v * w; ws += w;
    if (dz < best) { best = dz; near0 = v; }
  }
  vec4 v = ws > 1e-4 ? acc / ws : near0;
  v = mix(vec4(0.0, 0.0, 0.0, 1.0), v, amt);
  gl_FragColor = vec4(c.rgb * v.a + v.rgb, c.a);
}`;

export class MistPass extends Pass {
  constructor(camera, light) {
    super();
    this.camera = camera; this.light = light; this.scale = 0.5; this.steps = 20; this.oct = 3; this.frame = 0; this.amt = 1;
    this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
    this.uni = {
      tDepth: { value: null }, tShadow: { value: null }, projInv: { value: new THREE.Matrix4() }, viewInv: { value: new THREE.Matrix4() }, shadowMat: { value: new THREE.Matrix4() },
      camPos: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 0.9, 0.7) }, fogCol: { value: new THREE.Color(0.6, 0.7, 0.7) },
      wind: { value: new THREE.Vector3(0.05, 0, 0.02) }, pp: { value: new THREE.Vector3() },
      dens: { value: 0.05 }, falloff: { value: 0.5 }, baseY: { value: 0 }, time: { value: 0 }, maxDist: { value: 48 }, g: { value: 0.55 }, amb: { value: 0.6 }, outLit: { value: 0.3 },
      noiseAmt: { value: 0.8 }, noiseScale: { value: 0.09 }, shadowOn: { value: 1 }, ext: { value: 1 }, partR: { value: 1.6 }, frame: { value: 0 }, nGap: { value: 0 }, shaftK: { value: 0 }, gaps: { value: Array.from({ length: 16 }, () => new THREE.Vector3()) }, res: { value: new THREE.Vector2(2, 2) }
    };
    this.mk();
    this.join = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tVol: { value: this.rt.texture }, tDepth: { value: null }, vres: { value: new THREE.Vector2(2, 2) }, near: { value: 0.1 }, far: { value: 500 }, amt: { value: 1 } },
      vertexShader: V, fragmentShader: JOIN, depthTest: false, depthWrite: false });
    this.q1 = new FullScreenQuad(this.march); this.q2 = new FullScreenQuad(this.join);
    this.enabled = false; this.needsSwap = true;
  }
  mk() {
    if (this.march) this.march.dispose();
    this.march = new THREE.ShaderMaterial({ uniforms: this.uni, vertexShader: V, fragmentShader: MARCH(this.steps, this.oct), depthTest: false, depthWrite: false });
    if (this.q1) this.q1.material = this.march;
  }
  setQuality(scale, steps, oct) { this.scale = scale; if (steps !== this.steps || oct !== this.oct) { this.steps = steps; this.oct = oct; this.mk(); } this.size = null; }
  // a look: { dens, falloff, baseY, col, amb, outLit, g, noise, scale, wind:[x,z], maxDist, sun: strength }
  setLook(o) {
    const u = this.uni;
    this.enabled = !!o && this.ok !== false; this.look = o; if (!o) return;
    u.dens.value = o.dens; u.falloff.value = o.falloff; u.baseY.value = o.baseY || 0; u.fogCol.value.set(o.col); u.amb.value = o.amb; u.outLit.value = o.outLit;
    u.g.value = o.g == null ? 0.55 : o.g; u.noiseAmt.value = o.noise == null ? 0.8 : o.noise; u.noiseScale.value = o.scale || 0.09; u.maxDist.value = o.maxDist || 48;
    u.wind.value.set(o.wind ? o.wind[0] : 0.05, 0.004, o.wind ? o.wind[1] : 0.02); u.partR.value = o.partR || 1.6; this.useShadow = o.shadow !== false; u.shaftK.value = o.shaftK || 0; this.sunK = o.sun == null ? 1 : o.sun;
  }
  // canopy gaps for light shafts: [[x, z, radius], ...] (none: the sky is open)
  setGaps(list) { const u = this.uni; list = (list || []).slice(0, 16); u.nGap.value = list.length; list.forEach((q, i) => u.gaps.value[i].set(q[0], q[1], q[2])); }
  setSize(w, h) { this.W = w; this.H = h; this.size = null; }
  render(renderer, writeBuffer, readBuffer, dt) {
    const dtx = readBuffer.depthTexture;
    if (!dtx) { const ju = this.join.uniforms; ju.tDiffuse.value = readBuffer.texture; ju.amt.value = 0; renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.q2.render(renderer); return; }
    const W = Math.max(2, Math.round(readBuffer.width * this.scale)), H = Math.max(2, Math.round(readBuffer.height * this.scale));
    if (this.size !== W + 'x' + H) { this.rt.setSize(W, H); this.uni.res.value.set(W, H); this.join.uniforms.vres.value.set(W, H); this.size = W + 'x' + H; }
    const u = this.uni, cam = this.camera, L = this.light;
    u.tDepth.value = dtx; u.projInv.value.copy(cam.projectionMatrixInverse); u.viewInv.value.copy(cam.matrixWorld); cam.getWorldPosition(u.camPos.value);
    u.time.value += Math.min(0.1, dt || 0.016); u.frame.value = (u.frame.value + 1) % 64;
    u.sunDir.value.copy(L.position).sub(L.target.position).normalize();
    u.sunCol.value.copy(L.color).multiplyScalar(L.intensity * 0.09 * (this.sunK || 1));
    const sm = L.shadow && L.shadow.map; u.shadowOn.value = sm && L.castShadow && this.useShadow ? 1 : 0; if (sm) { u.tShadow.value = sm.texture; u.shadowMat.value.copy(L.shadow.matrix); }
    const ju = this.join.uniforms; ju.tDiffuse.value = readBuffer.texture; ju.tDepth.value = dtx; ju.near.value = cam.near; ju.far.value = cam.far; ju.amt.value = this.amt;
    renderer.setRenderTarget(this.rt); this.q1.render(renderer);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.q2.render(renderer);
  }
  dispose() { this.rt.dispose(); this.march.dispose(); this.join.dispose(); }
}
