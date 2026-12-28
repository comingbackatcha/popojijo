/* Popo-Jijo 3D: the realistic look. Physically based surfaces with generated textures,
   leaf-card foliage, wind, instanced grass, a sky with sun and clouds, water and lava,
   and the quality levels that keep phones smooth. All textures are generated for this game. */
import * as THREE from 'three';

export const PHONE = matchMedia('(pointer: coarse)').matches || /iPhone|iPad|Android/i.test(navigator.userAgent);

/* ---------- quality levels ---------- */
const LEVELS = {
  high: { name: 'High', dpr: 2, shadow: 2048, shadowBox: 16, msaa: 4, ao: true, normals: true, leafDens: 1, grass: 1.5, lights: 4, bloomRes: 0.5 },
  balanced: { name: 'Balanced', dpr: 1.5, shadow: 2048, shadowBox: 12, msaa: 2, ao: false, normals: true, leafDens: 0.75, grass: 1, lights: 3, bloomRes: 0.35 },
  fast: { name: 'Battery saver', dpr: 1.1, shadow: 1024, shadowBox: 9, msaa: 0, ao: false, normals: false, leafDens: 0.5, grass: 0.6, lights: 2, bloomRes: 0.25 }
};
const ORDER = ['high', 'balanced', 'fast'];
function pickLevel() {
  try { const s = localStorage.getItem('pj3d-gfx'); if (LEVELS[s]) return s; } catch (e) {}
  return PHONE ? 'balanced' : 'high';
}
export const Q = Object.assign({ id: pickLevel() }, LEVELS[pickLevel()]);
export function setLevel(id) { if (!LEVELS[id]) return; Object.assign(Q, LEVELS[id], { id }); try { localStorage.setItem('pj3d-gfx', id); } catch (e) {} }
export function nextLevel() { return ORDER[(ORDER.indexOf(Q.id) + 1) % ORDER.length]; }
export const LEVEL_NAMES = Object.fromEntries(ORDER.map(k => [k, LEVELS[k].name]));

/* ---------- shared time and textures ---------- */
export const U = { time: { value: 0 }, wind: { value: 1 }, pp: { value: new THREE.Vector4(0, 0, 0, 1.2) },
  // Version 32: a gust band rolling across the ground (direction x, z, how far along it the front is, strength)
  // and the last few places Popo pushed through, so a wake of bent grass springs back slowly behind
  gust: { value: new THREE.Vector4(1, 0, -999, 0) },
  // Version 42: cloud shadows drifting over the ground (wind x, z, how far they have drifted, strength)
  cs: { value: new THREE.Vector4(1, 0, 0, 0) }, tr: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, 0, 0, 1)) } /* Version 47.8: a longer wake */ };
const TL = new THREE.TextureLoader();
const TX = new Map();
export function tex(name, srgb, repeat) {
  const k = name + (srgb ? 's' : 'l');
  if (TX.has(k)) return TX.get(k);
  const t = TL.load('tex/' + name);
  t.wrapS = t.wrapT = repeat === false ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = PHONE ? 2 : 8;
  TX.set(k, t); return t;
}

/* ---------- surface types ---------- */
// scale = texture repeats per metre; det = how strongly the texture shades the colour; ns = bump strength
const SURF = {
  grass: { scale: 0.22, det: 0.8, ns: 0.6, rough: 0.95, varAmt: 0.5, tint: [1.18, 1.1, 0.55], tintAmt: 0.55 },
  dirt: { scale: 0.6, det: 0.75, ns: 0.8, rough: 0.95, varAmt: 0.35 },
  stone: { scale: 0.45, det: 0.85, ns: 1.0, rough: 0.85, varAmt: 0.25 },
  plaster: { scale: 0.35, det: 0.5, ns: 0.5, rough: 0.92, varAmt: 0.2, tint: [0.85, 0.8, 0.72], tintAmt: 0.35 },
  wood: { scale: 0.7, det: 0.8, ns: 0.7, rough: 0.75, varAmt: 0.2 },
  roof: { scale: 0.5, det: 0.75, ns: 0.8, rough: 0.6, varAmt: 0.25 },
  bark: { scale: 0.9, det: 0.9, ns: 1.0, rough: 0.95, varAmt: 0.2 },
  rock: { scale: 0.09, det: 0.9, ns: 1.0, rough: 0.9, varAmt: 0.5 },
  leafy: { scale: 0.8, det: 0.9, ns: 0.9, rough: 0.8, varAmt: 0.4 },
  paint: { scale: 0.5, det: 0.25, ns: 0.3, rough: 0.5, varAmt: 0.1 },
  metal: { scale: 1.2, det: 0.3, ns: 0.3, rough: 0.35, varAmt: 0.05, metal: 0.85 },
  scales: { scale: 2.2, det: 0.85, ns: 1.0, rough: 0.5, varAmt: 0.0 },
  // Chapter 2: wind-packed snow (plaster's grain, cooled and softened) and pale cloud
  snow: { tx: 'plaster', scale: 0.28, det: 0.4, ns: 0.6, rough: 0.62, varAmt: 0.3, tint: [0.9, 0.96, 1.08], tintAmt: 0.4 },
  cloud: { tx: 'plaster', scale: 0.05, det: 0.12, ns: 0.1, rough: 1.0, varAmt: 0.3, tint: [1.05, 0.95, 0.9], tintAmt: 0.5 },
  paper: { tx: 'plaster', scale: 0.9, det: 0.35, ns: 0.25, rough: 0.95, varAmt: 0.18, tint: [1.04, 1.0, 0.9], tintAmt: 0.3 },
  ink: { tx: 'plaster', scale: 0.6, det: 0.5, ns: 0.4, rough: 0.9, varAmt: 0.35 },
};
const TYPE_OF = {};
const put = (t, cs) => cs.split(' ').forEach(c => TYPE_OF[c] = t);
put('paper', '#efe6d2 #e4d9c0 #e9dcc0 #f2e8d2 #b8b2a8 #9a96a0');
put('ink', '#1c1a1e #2c2a30 #6a6670');
put('wood', '#8a5a3a #7a5638 #6b4a32 #4d3326 #3a2219 #3e2c2a #6b2a24 #5a2a28 #7a4a2a');
put('bark', '#5a3a2a #4b3a2e #4a3426');
put('roof', '#38475f #4a3a5f #2a3446 #1b2236 #46566f #3c4a60 #5a4a5f');
put('plaster', '#efe4cc #d8cfc0 #e9e2d0 #231c2a #2b2232 #3a2a2c #f2ead8');
put('stone', '#5c544c #6f6a66 #8a8f99 #7f848d #6c717c #bdb6a8 #a39b8c #5d6660 #2d2533 #4a3f55 #26202e #121626 #2a2a30 #3a3a44');
put('rock', '#3a2a2a #2a1e20 #4b3634 #2a1416 #2e1a1a #7a6f9a #6a6488 #2a1010');
put('grass', '#79a96a #6f9a62 #3f6b4f #2f5242');
put('dirt', '#cdb184 #d8c094 #7a6a4e');
put('leafy', '#b86f86 #2f6d4a #3a7d56 #1f4a3e #24574a #2c6656 #2f6b4a #377a55 #418a60 #1e4f45 #245a4d #2b6656 #2f6d5c #f6b6c8 #f1a1b9 #f8c6d3 #d98aa3');
put('metal', '#c9a13a #c9d2dc #d9a53a');
put('snow', '#eef2f7 #e4eaf2 #f4f7fb #dfe6ef #c6d0de');
put('cloud', '#f6f1f4 #ece6f0 #fbe9dc #5a5f7a #464a66');
put('rock', '#8d96a6 #7d7a8c #5f6274 #6f7686 #4a4e60 #9aa3b4 #3e4256');
put('wood', '#6a2a22 #9a3a2a');
// Chapter 3
put('rock', '#3a3a48 #34343f #2c2c36 #41414f #4a4a5a #3a3c4a #5a5a6a #6a6a7c #2a2440 #3a3256 #4a4060 #2a2240 #bcb8c8 #8a8698 #6a6678 #d8d4e0 #c4c0cc #141828');
put('stone', '#d8d4e2 #16233a');
put('cloud', '#cfd4e8 #e2e6f4 #c4c8de #b8bed6 #20264a #1a1f3c #2a2058 #201a48 #1e1a40 #161230');
put('grass', '#1c2a26 #1e2a24');
put('plaster', '#bdb4e0');
put('roof', '#3a2c6a #2a2a44');
export function surfType(color) { return TYPE_OF[String(color).toLowerCase()] || 'paint'; }

// Triplanar texturing on world position: works on merged scenery with any shape and no UVs to fix.
const TRI_V = `
varying vec3 vTpPos; varying vec3 vTpNrm;
#ifdef TP_LOCAL
varying vec3 vTpBX; varying vec3 vTpBY; varying vec3 vTpBZ;
#endif`;
const TRI_F = `
uniform vec4 uCS;
// Version 42.3: sine-free random numbers, which come out the same on iPhone graphics chips as everywhere else
float tpH2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tpH3(vec3 p){ vec3 q = fract(p * 0.1031); q += dot(q, q.zyx + 31.32); return fract((q.x + q.y) * q.z); }
uniform sampler2D tpD; uniform sampler2D tpN; uniform float tpScale; uniform float tpDet; uniform float tpNS; uniform float tpVar; uniform vec3 tpTint; uniform float tpTintAmt; uniform float tpRough;
varying vec3 vTpPos; varying vec3 vTpNrm;
#ifdef TP_LOCAL
varying vec3 vTpBX; varying vec3 vTpBY; varying vec3 vTpBZ;
#endif`;
function triplanar(m, type, local) {
  const s = SURF[type];
  if (local) m.defines = Object.assign(m.defines || {}, { TP_LOCAL: '' });
  m.userData.tp = type;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {
      tpD: { value: tex((s.tx || type) + '_d.jpg') }, tpN: { value: tex((s.tx || type) + '_n.jpg') }, tpScale: { value: s.scale }, tpDet: { value: s.det }, tpNS: { value: s.ns },
      tpVar: { value: s.varAmt }, tpTint: { value: new THREE.Vector3(...(s.tint || [1, 1, 1])) }, tpTintAmt: { value: s.tintAmt || 0 }, tpRough: { value: s.rough }, uCS: U.cs
    });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + TRI_V)
      .replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 tpw = vec4(transformed, 1.0); vec3 tpn = objectNormal;
    #ifdef USE_INSTANCING
      tpw = instanceMatrix * tpw; tpn = mat3(instanceMatrix) * tpn;
    #endif
    #ifdef TP_LOCAL
      vTpPos = tpw.xyz; vTpNrm = normalize(tpn); vTpBX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vTpBY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0)); vTpBZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
    #else
      vTpPos = (modelMatrix * tpw).xyz; vTpNrm = normalize(mat3(modelMatrix) * tpn);
    #endif
  }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + TRI_F)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 tpWN = normalize(vTpNrm); vec3 tpW = pow(abs(tpWN), vec3(4.0)); tpW /= (tpW.x + tpW.y + tpW.z);
  vec3 tpP = vTpPos * tpScale;
  vec3 tpDx = texture2D(tpD, tpP.zy).rgb, tpDy = texture2D(tpD, tpP.xz).rgb, tpDz = texture2D(tpD, tpP.xy).rgb;
  #ifdef TP_NORMALS
  if (tpW.y > 0.3) { vec2 tq = mat2(0.8, -0.6, 0.6, 0.8) * tpP.xz * 0.71 + vec2(0.31, 0.57); float tmx = smoothstep(0.3, 0.7, texture2D(tpD, vTpPos.xz * 0.037 + 0.71).g); tpDy = mix(tpDy, texture2D(tpD, tq).rgb, tmx * 0.75); }
  #endif
  vec3 tpDet3 = tpDx * tpW.x + tpDy * tpW.y + tpDz * tpW.z;
  float tpLow = texture2D(tpD, vTpPos.xz * 0.021 + 0.37).r * 0.6 + texture2D(tpD, vTpPos.zx * 0.0063).b * 0.4;
  float tpFar = smoothstep(16.0, 48.0, length(vViewPosition));
  float tpShade = mix(1.0, mix(tpDet3.r * 1.22 * (0.78 + 0.44 * tpDet3.b), 1.0, tpFar * 0.65), tpDet);
  #ifdef TP_SNOW
  { float sd = texture2D(tpD, vTpPos.xz * 0.041 + 0.13).r * 0.65 + texture2D(tpD, vTpPos.zx * 0.11 + 0.6).g * 0.35;
    diffuseColor.rgb *= mix(vec3(0.74, 0.8, 0.96), vec3(1.05, 1.04, 1.02), smoothstep(0.32, 0.68, sd)); }
  #endif
  diffuseColor.rgb *= tpShade * (1.0 + (tpLow - 0.5) * tpVar);
  { float pt = texture2D(tpD, vTpPos.zx * 0.013 + 0.19).g; diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.9, 0.94, 0.86), vec3(1.06, 1.03, 0.97), smoothstep(0.3, 0.7, pt)), tpW.y * tpVar * 1.4); }
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * tpTint, smoothstep(0.42, 0.7, tpLow) * tpTintAmt);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = clamp(mix(roughnessFactor, tpDet3.g, 0.7) , 0.04, 1.0);`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
  #ifndef TP_LOCAL
  if (uCS.w > 0.001) { vec2 cq = (vTpPos.xz - uCS.xy * uCS.z) * 0.016; vec2 ci = floor(cq), cf = fract(cq); cf = cf * cf * (3.0 - 2.0 * cf);
    float c00 = tpH2(ci), c10 = tpH2(ci + vec2(1.0, 0.0));
    float c01 = tpH2(ci + vec2(0.0, 1.0)), c11 = tpH2(ci + vec2(1.0, 1.0));
    float cn = mix(mix(c00, c10, cf.x), mix(c01, c11, cf.x), cf.y), csh = 1.0 - uCS.w * smoothstep(0.48, 0.72, cn);
    reflectedLight.directDiffuse *= csh; reflectedLight.directSpecular *= csh; }
  #endif`)
      .replace('#include <opaque_fragment>', `
  #ifdef TP_SNOW
  { vec3 sc = floor(vTpPos * 16.0); float sh = tpH3(sc + floor(cameraPosition * 3.0) * 0.37);
    float up = smoothstep(0.5, 0.9, normalize(vTpNrm).y), near = 1.0 - smoothstep(6.0, 26.0, length(vViewPosition));
    outgoingLight += vec3(0.95, 0.97, 1.0) * step(0.993, sh) * up * near * 1.6; }
  #endif
#include <opaque_fragment>`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  #ifdef TP_NORMALS
  { vec3 nx = texture2D(tpN, tpP.zy).xyz * 2.0 - 1.0, ny = texture2D(tpN, tpP.xz).xyz * 2.0 - 1.0, nz = texture2D(tpN, tpP.xy).xyz * 2.0 - 1.0;
    float tpNk = tpNS * (1.0 - 0.7 * smoothstep(14.0, 44.0, length(vViewPosition)));
    nx.xy *= tpNk; ny.xy *= tpNk; nz.xy *= tpNk;
    vec3 wn = tpWN * faceDirection;
    nx = vec3(nx.xy + wn.zy, abs(nx.z) * wn.x); ny = vec3(ny.xy + wn.xz, abs(ny.z) * wn.y); nz = vec3(nz.xy + wn.xy, abs(nz.z) * wn.z);
    vec3 wN = normalize(nx.zyx * tpW.x + ny.xzy * tpW.y + nz.xyz * tpW.z);
    #ifdef TP_LOCAL
      normal = normalize(mat3(vTpBX, vTpBY, vTpBZ) * wN);
    #else
      normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz);
    #endif
  }
  #endif`);
  };
  if (type === 'snow') m.defines = Object.assign(m.defines || {}, { TP_SNOW: '' });
  m.customProgramCacheKey = () => 'tp' + (Q.normals ? 1 : 0) + (local ? 'L' : '') + (type === 'snow' ? 'S' : '');
  if (Q.normals) m.defines = Object.assign(m.defines || {}, { TP_NORMALS: '' });
  return m;
}
const SM = new Map();
// give a character's own material a texture that moves with it (dragon scales)
export function skin(m, type, scale) { triplanar(m, type, true); const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { prev(sh, r); if (scale) sh.uniforms.tpScale.value = scale; }; m.roughness = SURF[type].rough; SKIN.push(m); return m; }
const SKIN = [];
export function setNormals(on) {
  for (const m of [...SM.values(), ...SKIN]) { if (on) m.defines = Object.assign(m.defines || {}, { TP_NORMALS: '' }); else if (m.defines) delete m.defines.TP_NORMALS; m.needsUpdate = true; }
}
// a physically based, textured material for a scenery colour (o.emissive makes it glow)
export function surfMat(color, o) {
  o = o || {};
  const type = o.type || surfType(color), k = color + '|' + type + '|' + (o.emissive || '');
  if (SM.has(k)) return SM.get(k);
  const s = SURF[type];
  const m = new THREE.MeshStandardMaterial({ color, roughness: s.rough, metalness: s.metal || 0 });
  if (o.emissive) { m.emissive.set(o.emissive); m.emissiveIntensity = 2.6; m.userData.glow = true; }
  triplanar(m, type); SM.set(k, m); return m;
}

/* ---------- wind ---------- */
function addWind(m, amp, mode) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uTime = U.time; sh.uniforms.uWind = U.wind; sh.uniforms.uPP = U.pp; sh.uniforms.uGust = U.gust; sh.uniforms.uTr = U.tr;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWind; uniform vec4 uPP; uniform vec4 uGust; uniform vec4 uTr[6]; varying float vGust;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec4 wp0 = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      wp0 = instanceMatrix * wp0;
    #endif
    wp0 = modelMatrix * wp0;
    float ph = uTime * 1.6 + wp0.x * 0.35 + wp0.z * 0.27;
    float g = sin(ph) * 0.6 + sin(ph * 2.3 + 1.7) * 0.3 + sin(uTime * 0.37 + wp0.x * 0.05) * 0.5;
    float k = ${mode === 'grass' ? 'position.y * position.y * 2.2' : '1.0'};
    transformed.x += g * ${amp.toFixed(3)} * k * uWind;
    transformed.z += sin(ph * 1.3 + 2.1) * ${(amp * 0.6).toFixed(3)} * k * uWind;
    // a gust: a soft band of wind sweeping across, leaning everything it passes along its way
    float gd = dot(wp0.xz, uGust.xy) - uGust.z, gb = exp(-gd * gd * 0.09) * uGust.w * (0.75 + 0.25 * sin(wp0.x * 1.7 + wp0.z * 1.3));
    vGust = gb * ${mode === 'grass' ? 'min(1.0, position.y * 3.0)' : '0.0'};
    { vec3 gw = vec3(uGust.x, ${mode === 'grass' ? '-0.35' : '0.0'}, uGust.y) * gb * ${mode === 'grass' ? '0.62' : (amp * 5).toFixed(3)} * k;
      #ifdef USE_INSTANCING
        gw = inverse(mat3(instanceMatrix)) * gw;
      #endif
      transformed += gw; }${mode === 'grass' ? `
    // grass parts around Popo's paws: pushed out and pressed down, springing back as Popo moves on
    vec2 dd = wp0.xz - uPP.xy; float dl = length(dd), pk = uPP.z * (1.0 - smoothstep(uPP.w * 0.35, uPP.w, dl)) * k;
    if (pk > 0.001) { vec3 wd = vec3(dd.x / max(dl, 0.05) * 0.42, -0.22, dd.y / max(dl, 0.05) * 0.42) * pk;
      #ifdef USE_INSTANCING
        wd = inverse(mat3(instanceMatrix)) * wd;
      #endif
      transformed += wd; }
    // the wake: grass Popo just ran through stays bent a moment before springing back
    for (int i = 0; i < 6; i++) { vec2 td = wp0.xz - uTr[i].xy; float tl = length(td), tk = uTr[i].z * (1.0 - smoothstep(uTr[i].w * 0.3, uTr[i].w, tl)) * k;
      if (tk > 0.001) { vec3 tw = vec3(td.x / max(tl, 0.05) * 0.3, -0.16, td.y / max(tl, 0.05) * 0.3) * tk;
        #ifdef USE_INSTANCING
          tw = inverse(mat3(instanceMatrix)) * tw;
        #endif
        transformed += tw; } }` : ''} }`);
    // where the gust leans the grass over, its paler undersides catch the light
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGust;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + vec3(0.05, 0.06, 0.03), clamp(vGust, 0.0, 1.0) * 0.55);');
  };
  const prevKey = m.customProgramCacheKey;
  m.customProgramCacheKey = () => (prevKey ? prevKey.call(m) : '') + 'w3' + mode;
  return m;
}

/* ---------- foliage: leaf cards around canopy volumes ---------- */
const LM = new Map();
export function leafMat(kind, color) {
  const k = kind + color;
  if (LM.has(k)) return LM.get(k);
  const m = new THREE.MeshStandardMaterial({
    color, map: tex('leaf_' + kind + '.png', true), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, metalness: 0,
    alphaToCoverage: Q.msaa > 0, envMapIntensity: 0.45
  });
  // light passing through leaves: a soft glow on the side away from the sun
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += diffuseColor.rgb * 0.06;`);
  };
  addWind(m, 0.045, 'leaf');
  LM.set(k, m); return m;
}
// fallen leaves and petals: the same leaf pictures, lying still on the ground
export function litterMat(kind, color) {
  const k = 'litter' + kind + color; if (LM.has(k)) return LM.get(k);
  const m = new THREE.MeshStandardMaterial({ color, map: tex('leaf_' + kind + '.png', true), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.88, metalness: 0, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  LM.set(k, m); return m;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4();
// cards: [{cx,cy,cz, x,y,z, size, rnd}] -> one merged geometry with soft "canopy" normals
export function leafGeometry(cards) {
  const n = cards.length, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = new Uint32Array(n * 6);
  const corners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  cards.forEach((c, i) => {
    if (c.q) _q.copy(c.q); else { _e.set(c.rx, c.ry, c.rz); _q.setFromEuler(_e); }
    _n.set(c.x - c.cx, (c.y - c.cy) * 0.8 + c.r * 0.35, c.z - c.cz).normalize();
    corners.forEach(([a, b], j) => {
      _v.set(a * c.size, b * c.size, 0).applyQuaternion(_q);
      pos.set([c.x + _v.x, c.y + _v.y, c.z + _v.z], i * 12 + j * 3);
      nor.set([_n.x, _n.y, _n.z], i * 12 + j * 3);
      uv.set([a + 0.5, b + 0.5], i * 8 + j * 2);
    });
    idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
  return g;
}

/* ---------- instanced grass ---------- */
let CLUMP = null;
function clumpGeo() {
  if (CLUMP) return CLUMP;
  const pos = [], col = [], idx = []; let v = 0; const R = mulberry(4);
  for (let b = 0; b < 7; b++) {
    const a = R() * Math.PI * 2, d = R() * 0.12, h = 0.28 + R() * 0.32, w = 0.035 + R() * 0.02, lean = 0.12 + R() * 0.25, la = R() * Math.PI * 2;
    const bx = Math.cos(a) * d, bz = Math.sin(a) * d, fa = R() * Math.PI;
    const segs = 3;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, ww = w * (1 - t * 0.92), y = h * t, off = lean * t * t;
      const cx = bx + Math.cos(la) * off, cz = bz + Math.sin(la) * off;
      pos.push(cx - Math.cos(fa) * ww, y, cz - Math.sin(fa) * ww, cx + Math.cos(fa) * ww, y, cz + Math.sin(fa) * ww);
      const c = 0.35 + 0.65 * t; col.push(c, c, c, c, c, c);
      if (s < segs) idx.push(v, v + 1, v + 3, v, v + 3, v + 2);
      v += 2;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx); CLUMP = g; return g;
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// pts: [x, z, color, scale]
export function grassMesh(pts) {
  const R = mulberry(9), list = [];
  for (const p of pts) { if (Q.grass < 1 && R() > Q.grass) continue; for (let k = 0; k < Q.grass; k++) { if (k >= 1 && R() > Q.grass - k) break; list.push([p[0] + (R() - 0.5) * 0.9 * k, p[1] + (R() - 0.5) * 0.9 * k, p[2], p[3]]); } }
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0, envMapIntensity: 0.7 });
  addWind(m, 0.11, 'grass');
  const mesh = new THREE.InstancedMesh(clumpGeo(), m, list.length);
  const c = new THREE.Color();
  list.forEach((p, i) => {
    const s = (0.55 + R() * 0.45) * (p[3] || 1);
    _q.setFromAxisAngle(_v.set(0, 1, 0), R() * Math.PI * 2);
    _m.compose(_n.set(p[0], 0, p[1]), _q, _v.set(s, s * (0.8 + R() * 0.5), s)); mesh.setMatrixAt(i, _m);
    c.set(p[2]).multiplyScalar(0.85 + R() * 0.35); mesh.setColorAt(i, c);
  });
  mesh.receiveShadow = true; mesh.frustumCulled = false;
  return mesh;
}

/* ---------- a ring of real mountains (replaces the cone backdrops) ---------- */
export function mountainRing(rIn, rOut, hMax, seed, peaks) {
  const R = mulberry(seed), A = 220, Rn = 22;
  const ph = Array.from({ length: 8 }, () => R() * 6.28);
  const pos = [], idx = [];
  for (let i = 0; i <= A; i++) {
    const a = i / A * Math.PI * 2;
    for (let j = 0; j <= Rn; j++) {
      const t = j / Rn, r = rIn + (rOut - rIn) * t;
      const ridge = 0.55 + 0.25 * Math.sin(a * (peaks || 5) + ph[0]) + 0.15 * Math.sin(a * 11 + ph[1]) + 0.08 * Math.sin(a * 23 + ph[2] + t * 3) + 0.05 * Math.sin(a * 47 + ph[3] + t * 9) + 0.035 * Math.sin(a * 97 + ph[4] + t * 17) + 0.02 * Math.sin(a * 151 + ph[5] - t * 23);
      const prof = Math.sin(Math.min(1, t * 1.25) * Math.PI) ** 0.8 * (t < 0.8 ? 1 : 1 - (t - 0.8) * 2);
      const y = hMax * Math.max(0, ridge) * prof + (j === 0 ? -2 : 0);
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      if (i < A && j < Rn) { const k = i * (Rn + 1) + j; idx.push(k, k + 1, k + Rn + 1, k + 1, k + Rn + 2, k + Rn + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* ---------- sky with sun, haze and drifting clouds ---------- */
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
      sunCol: { value: new THREE.Color() }, sunSize: { value: 0.0006 }, sunGlow: { value: 1 }, cloudCol: { value: new THREE.Color() }, cloudAmt: { value: 0.5 },
      noise: { value: tex('noise.jpg') }, time: U.time,
      storm: { value: 0 }, flash: { value: 0 }, eclipse: { value: 0 }, glowCol: { value: new THREE.Color('#ff5a1a') }, boltDir: { value: new THREE.Vector3(0, 0.3, -1) },
      starAmt: { value: 0 }, starLow: { value: 0 }, moonDir: { value: new THREE.Vector3(0, 0.1, 1) }, moonSize: { value: 0.08 }, moonLit: { value: 0 }, moonAmt: { value: 0 }, moonCol: { value: new THREE.Color('#dfe6ff') },
      seaAmt: { value: 0 }, seaCol: { value: new THREE.Color('#5a5aa0') }, hq: { value: 1 }
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `uniform vec3 top, mid, bot, sunCol, cloudCol, sunDir, glowCol, boltDir; uniform float sunSize, sunGlow, cloudAmt, time, storm, flash, eclipse; uniform sampler2D noise; varying vec3 vP;
uniform float starAmt, starLow, moonSize, moonLit, moonAmt, seaAmt, hq; uniform vec3 moonDir, moonCol, seaCol;
float hsh(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
// one layer of stars: a random point in some cells of a grid wrapped round the sky, each with its own colour and twinkle
vec3 starLayer(vec3 d, float sc, float thr, float sz){
  vec3 p = d * sc, id = floor(p), f = fract(p) - 0.5; float h = hsh(id);
  if (h < thr) return vec3(0.0);
  vec3 o = vec3(hsh(id + 7.1), hsh(id + 3.3), hsh(id + 1.7)) - 0.5; float r = length(f - o * 0.55);
  float b = exp(-r * r / (sz * sz)) * (0.35 + 0.65 * (h - thr) / (1.0 - thr));
  float tw = 0.65 + 0.35 * sin(time * (1.5 + 3.0 * o.x) + h * 40.0);
  vec3 tint = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.88, 0.72), fract(h * 13.7));
  return tint * b * tw;
}
void main(){
  vec3 d = normalize(vP); float h = d.y;
  vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h * 1.5, 0.0, 1.0), 0.65)) : mix(mid, bot, clamp(-h * 4.0, 0.0, 1.0));
  vec3 sd = normalize(sunDir); float s = max(dot(d, sd), 0.0);
  float ang = acos(clamp(dot(d, sd), -1.0, 1.0));
  float sunK = 1.0 - eclipse;
  c += sunCol * sunGlow * (pow(s, 6.0) * 0.35 + pow(s, 48.0) * 0.8);
  c += sunCol * smoothstep(1.0 - sunSize, 1.0 - sunSize * 0.5, s) * 12.0 * sunGlow * sunK;
  // a burning eclipse: a black disc ringed with fire, flares licking out of the corona
  float disk = 1.0 - smoothstep(0.066, 0.07, ang);
  if (eclipse > 0.0) {
    vec3 sx = normalize(cross(sd, vec3(0.0, 1.0, 0.0))), sy = cross(sx, sd); float th = atan(dot(d, sy), dot(d, sx));
    float fl = texture2D(noise, vec2(th * 0.32 + time * 0.01, time * 0.02)).r;
    float cor = exp(-max(ang - 0.068, 0.0) * (55.0 - fl * 30.0)) * (0.7 + 0.8 * fl);
    c += (sunCol * 1.6 + vec3(0.6, 0.15, 0.0)) * cor * 3.0 * eclipse;
  }
  // the night sky: stars, the river of stars across it, and the moon
  vec3 md = normalize(moonDir); float ma = acos(clamp(dot(d, md), -1.0, 1.0)); float mdisk = (1.0 - smoothstep(moonSize * 0.96, moonSize, ma)) * moonAmt;
  if (starAmt > 0.0) {
    float vis = mix(smoothstep(-0.03, 0.1, h), 1.0, starLow) * starAmt * (1.0 - mdisk);
    vec3 ax = normalize(vec3(0.42, 0.5, -0.76)); float bd = dot(d, ax);
    float nb = texture2D(noise, d.xy * 0.9 + 0.2).r * 0.5 + texture2D(noise, d.zy * 1.7 + 0.6).g * 0.5;
    float band = exp(-bd * bd * 30.0) * smoothstep(0.25, 0.75, nb);
    float lane = smoothstep(0.55, 0.8, texture2D(noise, d.xz * 2.3 + d.y).b) * exp(-bd * bd * 160.0);
    c += (mix(vec3(0.35, 0.38, 0.75), vec3(0.6, 0.45, 0.55), nb) * band * 0.16 * (1.0 - 0.45 * lane)) * vis;
    vec3 st = starLayer(d, 150.0, 0.93 - band * 0.04, 0.13) * 2.2 + starLayer(d, 330.0, 0.86 - band * 0.1, 0.16) * 0.9 * (0.4 + 1.6 * band);
    c += st * vis;
  }
  if (moonAmt > 0.0) {
    vec3 mx = normalize(cross(md, vec3(0.0, 1.0, 0.0))), my = cross(mx, md); vec2 mu = vec2(dot(d, mx), dot(d, my)) / sin(moonSize);
    float mar = texture2D(noise, mu * 0.28 + vec2(0.31, 0.17)).r, cra = texture2D(noise, mu * 0.9 + 0.5).g; float sph = sqrt(max(0.0, 1.0 - dot(mu, mu)));
    vec3 lit = moonCol * (0.55 + 0.45 * sph) * (0.82 + 0.35 * smoothstep(0.35, 0.7, mar) - 0.16 * smoothstep(0.6, 0.9, cra)) * 1.7;
    vec3 dark = moonCol * (0.025 + 0.03 * mar) * (0.4 + 0.6 * sph);
    c = mix(c, mix(dark, lit, moonLit), mdisk);
    float out_ = max(ma - moonSize, 0.0);
    // a lit moon throws a soft halo; a dark one burns a thin silver ring with pale streamers round its edge
    vec3 msx = normalize(cross(md, vec3(0.0, 1.0, 0.0))), msy = cross(msx, md); float th = atan(dot(d, msy), dot(d, msx));
    float fl = texture2D(noise, vec2(th * 0.32 + time * 0.006, time * 0.01)).r;
    float ring = exp(-out_ * (70.0 - fl * 40.0)) * (0.6 + 0.9 * fl);
    float halo = exp(-out_ * 7.0);
    c += moonCol * (halo * (0.12 + 0.35 * moonLit) + ring * (1.0 - moonLit) * 1.5) * moonAmt * (1.0 - mdisk / max(moonAmt, 0.001));
    // a full moon in thin air: a faint coloured corona close in, and the wide pale ice ring far out
    float cor2 = exp(-out_ * 16.0) * (0.55 + 0.45 * cos(out_ * 70.0));
    c += mix(vec3(1.0, 0.82, 0.7), vec3(0.75, 0.85, 1.0), smoothstep(0.0, 0.12, out_)) * cor2 * 0.07 * moonLit * moonAmt * (1.0 - mdisk);
    float iceX = (ma - 0.39) * 26.0; float ice = exp(-iceX * iceX) * smoothstep(-0.05, 0.1, h); // squared by hand: pow() of a negative number is not a number on iPhones
    c += mix(vec3(1.0, 0.72, 0.55), vec3(0.72, 0.82, 1.0), clamp((ma - 0.39) * 40.0 + 0.5, 0.0, 1.0)) * ice * 0.045 * moonLit * moonAmt * hq;
    // moonlight grazing the horizon under it
    c += moonCol * pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(md.x, 0.0, md.z))), 0.0), 6.0) * exp(-abs(h) * 9.0) * 0.16 * moonAmt;
  }
  // a sea of cloud far below the floating islands, lit from above by the moon
  if (seaAmt > 0.0 && h < 0.02) {
    vec2 uv = d.xz / (-h + 0.06) * 0.05;
    float n = texture2D(noise, uv + vec2(time * 0.0016, time * 0.0007)).r * 0.6 + texture2D(noise, uv * 2.4 - vec2(time * 0.0025, 0.0)).g * 0.3 + texture2D(noise, uv * 6.5).b * 0.1;
    float tops = smoothstep(0.3, 0.75, n);
    vec3 sea = mix(bot * 0.6, seaCol, tops);
    sea += moonCol * pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(md.x, 0.0, md.z))), 0.0), 5.0) * tops * 0.35 * moonAmt;
    float k = smoothstep(0.02, -0.1, h);
    c = mix(c, sea, seaAmt * mix(0.35, 1.0, k));
  }
  // a high thin layer: long streaks of ice cloud, drifting slower than the clouds below and catching the light first
  if (hq > 0.5 && h > 0.04 && cloudAmt > 0.0) {
    vec2 cu = d.xz / (h + 0.35) * 0.07; cu = vec2(cu.x * 0.32 + cu.y * 0.1, cu.y * 1.6);
    float ci = texture2D(noise, cu + vec2(time * 0.0009, 0.0)).g * 0.7 + texture2D(noise, cu * 3.1 + vec2(time * 0.0016, 0.3)).r * 0.3;
    ci = smoothstep(0.56, 0.86, ci) * smoothstep(0.04, 0.3, h) * clamp(0.25 + cloudAmt * 0.7, 0.0, 0.8) * (1.0 - 0.8 * storm);
    vec3 cic = cloudCol * 1.15 + sunCol * (pow(s, 4.0) * 0.9 + 0.15) * sunGlow + moonCol * pow(max(dot(d, md), 0.0), 3.0) * moonAmt * 0.5;
    c = mix(c, cic, ci * 0.42 * (1.0 - mdisk));
  }
  if (h > -0.02 && cloudAmt > 0.0) {
    vec2 uv = d.xz / (max(h, 0.0) + 0.12) * 0.12;
    // in a storm the clouds wheel round a dark eye straight overhead
    float rl = length(uv), ra = storm * (time * 0.018 + 0.55 / (rl + 0.22));
    uv = mat2(cos(ra), -sin(ra), sin(ra), cos(ra)) * uv;
    float n = texture2D(noise, uv + vec2(time * 0.0025, time * 0.001)).r * 0.62 + texture2D(noise, uv * 2.7 - vec2(time * 0.004, 0.0)).g * 0.28 + texture2D(noise, uv * 7.0).b * 0.1;
    float cl = smoothstep(0.62 - cloudAmt * 0.32, 0.86, n) * smoothstep(-0.02, 0.18, h);
    vec3 lit = cloudCol * (0.7 + 0.6 * n) + sunCol * pow(s, 3.0) * 0.6 * sunGlow;
    // underlit by the lava: the low clouds glow orange, the high ones stay ash-black
    lit += glowCol * storm * pow(1.0 - clamp(h * 2.2, 0.0, 1.0), 2.5) * (0.35 + 0.9 * n);
    lit += vec3(0.7, 0.72, 1.0) * flash * (0.1 + 1.3 * n * n) * (0.12 + 0.88 * pow(max(dot(d, normalize(boltDir)), 0.0), 6.0));
    lit += moonCol * pow(max(dot(d, md), 0.0), 4.0) * moonAmt * (0.25 + 0.6 * moonLit) * (0.4 + 0.8 * n);
    // silver linings: the thin edges of a cloud blaze where the sun or moon sits behind it
    float rim = clamp(cl * (1.0 - cl) * 4.0, 0.0, 1.0);
    lit += (sunCol * pow(s, 7.0) * 1.8 * sunGlow * (1.0 - eclipse) + moonCol * pow(max(dot(d, md), 0.0), 9.0) * moonAmt * (0.4 + 0.8 * moonLit)) * rim * (1.0 - 0.7 * storm);
    c = mix(c, lit, cl * (0.9 + 0.08 * storm) * (1.0 - 0.75 * mdisk));
  }
  c += vec3(0.25, 0.22, 0.3) * flash * 0.12;
  c = mix(c, vec3(0.012, 0.004, 0.0), disk * eclipse);
  gl_FragColor = vec4(c, 1.0);
}`
  });
}

/* ---------- water and lava ---------- */
export function waterMat(color) {
  const n = tex('water_n.jpg'); n.repeat.set(1, 1);
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.5), roughness: 0.04, metalness: 0.1, normalMap: n, normalScale: new THREE.Vector2(0.5, 0.5), transparent: true, opacity: 0.9, envMapIntensity: 1.6 });
  m.userData.flow = n; return m;
}
export function lavaMat() {
  const t = tex('lava.jpg', true); t.repeat.set(26, 26);
  const m = new THREE.MeshStandardMaterial({ color: '#140604', roughness: 0.85, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 2.4 });
  m.userData.flow = t; return m;
}

/* ---------- light shafts (soft beams through mist) ---------- */
let BEAM = null;
function beamTex() {
  if (BEAM) return BEAM;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 256);
  x.globalCompositeOperation = 'destination-in'; const v = x.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.25, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = v; x.fillRect(0, 0, 64, 256);
  BEAM = new THREE.CanvasTexture(c); return BEAM;
}
export function shaft(color, w, h, opacity) {
  const m = new THREE.MeshBasicMaterial({ map: beamTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  // a beam fades out up close and when seen edge-on, so it reads as a soft ray at a distance instead of a pale panel in front of the camera
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying float vBD; varying float vBF;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vBD = -mvPosition.z; vBF = abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));');
    sh.fragmentShader = 'varying float vBD; varying float vBF;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.a *= smoothstep(4.0, 13.0, vBD) * smoothstep(0.08, 0.45, vBF);');
  };
  m.customProgramCacheKey = () => 'beamfade';
  const g = new THREE.Group();
  for (let i = 0; i < 2; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.rotation.y = i * Math.PI / 2; g.add(p); }
  g.userData.m = m; return g;
}

/* ---------- colour grade, vignette and grain (after tone mapping) ---------- */
export const GradeShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, sat: { value: 1.12 }, contrast: { value: 1.08 }, warm: { value: new THREE.Vector3(1.06, 1.0, 0.92) }, cool: { value: new THREE.Vector3(0.92, 1.0, 1.08) }, vig: { value: 0.36 }, grain: { value: 0.03 }, ca: { value: 0.0012 }, flash: { value: 0 }, paper: { value: 0 }, aspect: { value: 1.6 }, speed: { value: 0 }, impact: { value: 0 }, heat: { value: 0 }, inkK: { value: 0 }, burstK: { value: 0 }, burstS: { value: 0 }, burstC: { value: new THREE.Vector2(0.5, 0.5) }, wK: { value: 0 }, wR: { value: 0 }, wG: { value: 0 }, wC: { value: new THREE.Vector2(0.5, 0.5) }, impG: { value: 0 }, lowK: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, sat, contrast, vig, grain, ca, flash, paper, aspect, speed, impact, heat, inkK, burstK, burstS, wK, wR, wG, impG, lowK; uniform vec2 burstC, wC; uniform vec3 warm, cool; varying vec2 vUv;

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } // Version 42.3: sine-free
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
void main(){
  vec2 uv = vUv;
  // Version 42: heat haze over lava, a slow wobble strongest low on screen where the ground is
  if (heat > 0.001) { float hm = heat * smoothstep(0.75, 0.05, vUv.y); uv += vec2(vnoise(vec2(vUv.x * 22.0, vUv.y * 9.0 - time * 1.7)) - 0.5, vnoise(vec2(vUv.x * 17.0 + 3.0, vUv.y * 11.0 - time * 2.3)) - 0.5) * 0.006 * hm; }
  vec2 d = uv - 0.5; float r2 = dot(d, d);
  vec3 c = vec3(texture2D(tDiffuse, uv - d * ca * r2 * 4.0).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv + d * ca * r2 * 4.0).b);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, sat);
  c = (c - 0.5) * contrast + 0.5;
  c *= mix(cool, warm, smoothstep(0.15, 0.75, l));
  c *= 1.0 - vig * smoothstep(0.08, 0.55, r2 * 1.6);
  c += (hash(vUv * 1000.0 + fract(time) * 37.0) - 0.5) * grain;
  if (paper > 0.001) {
    // Chapter 5's ink world: the picture sits on handmade paper, with long fibres, a warm cream and darker, inkier edges
    vec2 q = vec2(vUv.x * aspect, vUv.y);
    float fib = vnoise(q * vec2(260.0, 34.0)) * 0.5 + vnoise(q * vec2(40.0, 300.0)) * 0.3 + vnoise(q * 9.0) * 0.2;
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 cream = vec3(1.0, 0.955, 0.86);
    vec3 pc = c * mix(vec3(1.0), cream, 0.6) + (fib - 0.5) * 0.07;
    pc *= 1.0 - 0.16 * smoothstep(0.12, 0.5, r2 * 1.6) * (0.7 + 0.6 * vnoise(q * 3.0 + 2.0));
    pc = mix(pc, pc * pc * 1.15, 0.22 * (1.0 - lum));
    c = mix(c, pc, paper);
  }
  // Version 42: speed lines, ink streaks from the edges toward the middle while Popo-Jijo dashes
  if (speed > 0.001) {
    vec2 q = vec2(d.x * aspect, d.y); float ang = atan(q.y, q.x), rr = length(q);
    float ln = smoothstep(0.62, 0.95, vnoise(vec2(ang * 34.0, time * 9.0)) * vnoise(vec2(ang * 11.0 + 7.0, time * 5.0)) * 1.6);
    float edge = smoothstep(0.32, 0.78, rr);
    c = mix(c, vec3(1.0, 0.98, 0.94), ln * edge * speed * 0.55);
  }
  // Version 48.8: impact burst, ink speed lines bursting out of the point where a big blow lands
  if (burstK > 0.001) {
    vec2 q = vec2((vUv.x - burstC.x) * aspect, vUv.y - burstC.y); float ang = atan(q.y, q.x), rr = length(q);
    float ln = smoothstep(0.5, 0.9, vnoise(vec2(ang * 38.0 + burstS, burstS * 3.1)) * vnoise(vec2(ang * 12.0 + 7.0 + burstS, 1.3)) * 1.75);
    float band = smoothstep(0.06, 0.24, rr) * (1.0 - smoothstep(0.75 + burstK * 0.4, 1.35, rr));
    c = mix(c, vec3(1.0, 0.985, 0.95), ln * band * burstK * 0.8);
    c = mix(c, c * 0.72, (1.0 - ln) * band * burstK * 0.18);
  }
  c = mix(c, vec3(1.0, 0.97, 0.9), clamp(flash, 0.0, 1.0));
  // Version 48.8: the ink-brush final blow, the world drains to ink and handmade paper, the red seal its only colour
  if (inkK > 0.001) {
    float il = dot(c, vec3(0.299, 0.587, 0.114)); vec2 q = vec2(vUv.x * aspect, vUv.y);
    float fib = vnoise(q * vec2(260.0, 34.0)) * 0.5 + vnoise(q * vec2(40.0, 300.0)) * 0.3 + vnoise(q * 9.0) * 0.2;
    float wash = smoothstep(0.08, 0.62, il + (vnoise(q * 5.0 + 3.0) - 0.5) * 0.14);
    vec3 ic = mix(vec3(0.07, 0.055, 0.065), vec3(1.0, 0.955, 0.86) + (fib - 0.5) * 0.07, wash);
    ic *= 1.0 - 0.22 * smoothstep(0.1, 0.55, r2 * 1.6);
    c = mix(c, ic, clamp(inkK, 0.0, 1.0));
  }
  // Version 42: the impact frame, one held ink-on-paper beat as a finishing blow lands (fades, never flickers)
  if (impact > 0.001) {
    float il = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 ink = mix(vec3(0.07, 0.05, 0.06), mix(vec3(1.0, 0.95, 0.84), vec3(1.0, 0.78, 0.34), impG), smoothstep(0.34, 0.5, il)); // Version 51.7: gold for good timing
    c = mix(c, ink, clamp(impact, 0.0, 1.0) * 0.85);
  }
  // Version 51.3: colour comes back. After a boss falls the place goes grey for a breath, then a ring of colour spreads out
  // from where it fell, with a soft gold edge, and everything inside the ring is brighter and richer than before
  if (wK > 0.001) {
    vec2 q = vec2((vUv.x - wC.x) * aspect, vUv.y - wC.y); float rr = length(q);
    float inside = 1.0 - smoothstep(wR - 0.05, wR, rr), rdr = (rr - wR) / 0.03, rim = exp(-rdr * rdr) * step(0.001, wR); // squared by hand: pow() of a negative number is not a number on iPhones
    float wl = dot(c, vec3(0.2126, 0.7152, 0.0722));
    vec3 grey = mix(c, vec3(wl) * vec3(0.95, 0.96, 1.0), wG), rich = mix(vec3(wl), c, 1.28) * 1.04;
    c = mix(c, mix(grey, rich, inside), wK);
    c += vec3(1.0, 0.84, 0.5) * rim * 0.42 * wK;
  }
  // Version 51.7 test: the last heart. The edges of the world lose their colour and dim a little; the middle, where Popo is, stays clear
  if (lowK > 0.001) {
    vec2 dq = abs(vUv - 0.5) * 2.0; float ed = smoothstep(0.42, 1.05, max(dq.x, dq.y) * 0.55 + length(dq) * 0.45);
    float ll = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(c, vec3(ll) * vec3(0.9, 0.92, 0.98) * 0.82, clamp(lowK, 0.0, 1.0) * ed * 0.85);
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`
};
