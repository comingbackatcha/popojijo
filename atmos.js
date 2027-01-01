/* Popo-Jijo 3D, Version 51.8 test: depth and soft shading, in one cheap full-screen pass (52.0: plus a sunrise sweep for the boss-win films).
   1. Soft contact shading: creases, corners and the ground right under a character darken a little, read from the depth
      of the picture alone (8 taps). Used where the heavier ambient occlusion is off: on Balanced, and on phones.
   2. A low layer of mist that pools in the distance below Popo's level, so valleys and far ground sink into the air
      while peaks stay clear. It starts well beyond Popo, so the ground ahead of him is never covered.
   3. Air toward the sun glows warm far away (aerial perspective), so distance reads at a glance on a small screen.
   The scene's depth comes from DepthTap, a pass that does no drawing and only notes the depth of the scene render. */
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const F = `#include <packing>
uniform sampler2D tDiffuse, tDepth;
uniform mat4 projInv, viewInv;
uniform vec3 camPos, sunDir, sunCol, mistCol;
uniform vec2 res;
uniform float near, far, projS, aoK, mistK, mistY, mistFall, mistNear, sunK, airK, wipeK, wipeAt, wipeRad;
uniform vec2 wipeDir, wipeC;
uniform vec3 wipeLit, wipeDark, wipeEdge;
varying vec2 vUv;
float vz(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
void main(){
  vec4 c = texture2D(tDiffuse, vUv);
  float d0 = texture2D(tDepth, vUv).x;
  if (d0 >= 0.99999) { gl_FragColor = c; return; } // the sky keeps its own colour
  float z0 = -perspectiveDepthToViewZ(d0, near, far);
  vec3 col = c.rgb;
  // 1. soft contact shading: for each pair of opposite taps, where would a flat surface through them lie at this pixel?
  //    (1/depth runs straight across a flat surface on screen.) A pixel set back behind that surface sits in a crease, a
  //    corner, or the ground right under something, and darkens a little. A tap far in front (another object) is ignored,
  //    so nothing gets a dark outline.
  if (aoK > 0.001 && z0 < 34.0) {
    float r = clamp(0.3 * projS / z0, 3.0, 24.0), occ = 0.0, wsum = 0.0;
    float rng = 0.32 + z0 * 0.015;
    for (int i = 0; i < 4; i++) {
      float a = float(i) * 0.785398 + 0.2;
      vec2 o = vec2(cos(a), sin(a)) * r / res;
      float z1 = vz(vUv + o), z2 = vz(vUv - o);
      float ok = (1.0 - smoothstep(rng * 0.8, rng * 1.4, abs(z1 - z0))) * (1.0 - smoothstep(rng * 0.8, rng * 1.4, abs(z2 - z0)));
      float zp = 2.0 / (1.0 / max(z1, 0.01) + 1.0 / max(z2, 0.01));
      occ += ok * clamp((z0 - zp) / (rng * 0.3), 0.0, 1.0); wsum += 1.0;
    }
    occ = occ / max(wsum, 1.0);
    float fade = 1.0 - smoothstep(22.0, 34.0, z0);
    col *= 1.0 - clamp(occ, 0.0, 1.0) * aoK * fade;
  }
  // world position of this pixel
  vec4 vp = projInv * vec4(vUv * 2.0 - 1.0, d0 * 2.0 - 1.0, 1.0); vp /= vp.w;
  vec3 wp = (viewInv * vp).xyz; vec3 rd = wp - camPos; float dist = length(rd); rd /= max(dist, 1e-3);
  // 2. mist lying low in the distance: thickest near the ground below and level with Popo, thinning with height, so far
  //    ground sinks into the air while trees, roofs and peaks stand out of it. It starts well beyond Popo.
  if (mistK > 0.001) {
    float layer = exp(-max(wp.y - (mistY - 0.5), 0.0) * mistFall);
    float reach = smoothstep(mistNear, mistNear * 2.2, dist) * (1.0 - exp(-max(dist - mistNear, 0.0) * 0.05));
    float m = clamp(layer * reach * mistK, 0.0, 0.55);
    col = mix(col, mistCol, m);
  }
  // 3. warm air toward the sun, far away
  if (sunK > 0.001) {
    float s = max(dot(rd, sunDir), 0.0); float s2 = s * s, s4 = s2 * s2, s8 = s4 * s4;
    float far0 = 1.0 - exp(-max(dist - 12.0, 0.0) * airK);
    col += sunCol * (s8 * 0.85 + s2 * 0.15) * far0 * sunK;
  }
  // 4. (Dec 31) a sunrise sweeping over the ground for the boss-win films: ground the light has not reached yet stays in the
  //    cool blue before dawn, ground it has reached is warm, with a soft bright edge where the light is arriving
  if (wipeK > 0.001) {
    // a straight front moving along wipeDir, or (wipeRad 1) a ring spreading out from wipeC
    float f = wipeRad > 0.5 ? wipeAt - length(wp.xz - wipeC) : dot(wp.xz, wipeDir) - wipeAt;
    float lit = smoothstep(-4.0, 4.0, f), band = clamp(1.0 - abs(f) / 5.0, 0.0, 1.0);
    vec3 w = mix(col * wipeDark, col * wipeLit + wipeEdge * band, lit);
    col = mix(col, w, wipeK);
  }
  gl_FragColor = vec4(col, c.a);
}`;

export class DepthTap extends Pass {
  constructor() { super(); this.needsSwap = false; this.depth = null; }
  render(renderer, writeBuffer, readBuffer) { this.depth = readBuffer.depthTexture || null; }
}

export class AtmosPass extends Pass {
  constructor(camera, light, tap) {
    super();
    this.camera = camera; this.light = light; this.tap = tap; this.needsSwap = true;
    this.uni = {
      tDiffuse: { value: null }, tDepth: { value: null }, projInv: { value: new THREE.Matrix4() }, viewInv: { value: new THREE.Matrix4() },
      camPos: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 0.8, 0.6) }, mistCol: { value: new THREE.Color(0.7, 0.75, 0.8) },
      res: { value: new THREE.Vector2(2, 2) }, near: { value: 0.1 }, far: { value: 500 }, projS: { value: 600 },
      aoK: { value: 0 }, mistK: { value: 0 }, mistY: { value: 0 }, mistFall: { value: 0.55 }, mistNear: { value: 12 }, sunK: { value: 0 }, airK: { value: 0.02 }, wipeK: { value: 0 }, wipeAt: { value: 0 }, wipeRad: { value: 0 }, wipeDir: { value: new THREE.Vector2(1, 0) }, wipeC: { value: new THREE.Vector2() }, wipeLit: { value: new THREE.Vector3(1.1, 1.0, 0.88) }, wipeDark: { value: new THREE.Vector3(0.42, 0.48, 0.66) }, wipeEdge: { value: new THREE.Vector3(0.16, 0.1, 0.03) }
    };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.uni, vertexShader: V, fragmentShader: F, depthTest: false, depthWrite: false });
    this.q = new FullScreenQuad(this.mat);
    this.ao = 0; this.mist = 0; this.sun = 0; this.wipe = 0; this.enabled = false;
  }
  setSize(w, h) { this.uni.res.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.uni, cam = this.camera, dtx = this.tap && this.tap.depth;
    u.tDiffuse.value = readBuffer.texture;
    if (!dtx) { u.aoK.value = u.mistK.value = u.sunK.value = u.wipeK.value = 0; u.tDepth.value = null; }
    else {
      u.tDepth.value = dtx; u.aoK.value = this.ao; u.mistK.value = this.mist; u.sunK.value = this.sun; u.wipeK.value = this.wipe || 0;
      u.projInv.value.copy(cam.projectionMatrixInverse); u.viewInv.value.copy(cam.matrixWorld); cam.getWorldPosition(u.camPos.value);
      u.near.value = cam.near; u.far.value = cam.far; u.res.value.set(readBuffer.width, readBuffer.height);
      u.projS.value = readBuffer.height / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
      const L = this.light; u.sunDir.value.copy(L.position).sub(L.target.position).normalize();
    }
    if (!dtx && !(this.ao || this.mist || this.sun)) { /* nothing to add */ }
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.q.render(renderer);
  }
  dispose() { this.mat.dispose(); this.q.dispose(); }
}
