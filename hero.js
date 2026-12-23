/* Popo-Jijo, built to match his reference art: a small, very fluffy cream Pomapoo puppy with a big round head,
   a short muzzle, floppy ears with tan tips, big glossy dark eyes, a wide black headband tied at the side with long tails,
   a black leather collar with silver star spikes and a round paw-print medallion, a black wrap gi, a red knotted sash,
   a katana on his back and a fluffy tail that curls up. Fur is drawn with shells: stacked copies of each furry part,
   each a little further out, with strands cut out by a noise texture, so the silhouette is soft and fluffy. */
import * as THREE from 'three';

const PHONE = matchMedia('(pointer:coarse)').matches;
const SHELLS = PHONE ? 10 : 16;

/* strand texture: fur grows in tufts. Each tuft is a soft cone of fine strands (taller in the middle, so the shells
   shrink to a point), with a little colour variation per tuft. Mipmapped, so at a distance it averages into soft fluff
   instead of sparkling like sandpaper. r = strand height, g = tuft tint, b = fine strand noise. */
let STRAND = null;
function strandTex() {
  if (STRAND) return STRAND;
  const n = 256, C = 16, cs = n / C, d = new Uint8Array(n * n * 4);
  let s = 1234567; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cx = [], cy = [], ch = [], ct = [], cr = [];
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { cx.push((i + 0.15 + rnd() * 0.7) * cs); cy.push((j + 0.15 + rnd() * 0.7) * cs); ch.push(0.72 + rnd() * 0.28); ct.push(rnd()); cr.push(cs * (0.72 + rnd() * 0.35)); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const gi = Math.floor(x / cs), gj = Math.floor(y / cs); let best = 0, tint = 0.5;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = (gi + di + C) % C, jj = (gj + dj + C) % C, k = jj * C + ii;
      let dx = x - cx[k], dy = y - cy[k]; if (dx > n / 2) dx -= n; if (dx < -n / 2) dx += n; if (dy > n / 2) dy -= n; if (dy < -n / 2) dy += n;
      const r = Math.hypot(dx, dy) / cr[k]; if (r >= 1) continue;
      const v = ch[k] * Math.pow(1 - r, 0.8); if (v > best) { best = v; tint = ct[k]; }
    }
    const fine = rnd(), o = (y * n + x) * 4;
    d[o] = Math.min(255, best * (0.7 + 0.3 * Math.sqrt(fine)) * 255); d[o + 1] = tint * 255; d[o + 2] = fine * 255; d[o + 3] = 255;
  }
  STRAND = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); STRAND.wrapS = STRAND.wrapT = THREE.RepeatWrapping;
  STRAND.magFilter = THREE.LinearFilter; STRAND.minFilter = THREE.LinearMipmapLinearFilter; STRAND.generateMipmaps = true; STRAND.anisotropy = 4; STRAND.needsUpdate = true; return STRAND;
}
// moonlight on the fur at night: a soft fill so Popo never sinks into the dark, and a cool rim round the outline
// how the ears hang: each ear leaf is turned to lie along the side of the head (EAR_YAW), then hinged at its root so it hangs
// down and a little out from straight up (EAR_REST, radians). The hinge swings sideways and forward and back on the move.
export const EAR_REST = 2.25, EAR_YAW = 1.35;
export const FURNIGHT = { uFill: { value: 0 }, uNRim: { value: new THREE.Color('#9fb4ff') }, uNRimK: { value: 0 }, uWet: { value: 0 },
  // Version 42: Popo-Jijo's own rim light, a kicker from the sun (or moon) side that outlines his fur in every shot
  uHRim: { value: new THREE.Color('#ffe6c0') }, uHRimK: { value: 0 }, uSunV: { value: new THREE.Vector3(0, 1, 0) },
  /* Version 47.8: how hard the breeze ruffles the fur (0 still air, about 1 in a gust) */ uBlow: { value: 0 } };
const TUFT = 0.2; // tufts per strand-density unit: the old density counted single strands

/* one fur shell material: MeshStandardMaterial with the shell offset, strand cut-out, root shadow and a soft rim of light */
function furMat(o, k, n) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, metalness: 0, vertexColors: true, envMapIntensity: 0.35 });
  const sh = k / (n - 1);
  m.userData.fur = { uShell: { value: sh }, uLen: { value: o.len }, uDroop: { value: o.droop || 0.02 }, uDens: { value: new THREE.Vector2(Math.max(2, Math.round(o.dens[0] * TUFT)), Math.max(1.5, Math.round(o.dens[1] * TUFT * 2) / 2)) },
    uTex: { value: strandTex() }, uRim: { value: new THREE.Color(o.rim || '#fff1d6') }, uWind: { value: 0 } };
  if (o.bend) m.userData.fur.uBend = o.bend;
  m.onBeforeCompile = sp => {
    Object.assign(sp.uniforms, m.userData.fur, FURNIGHT);
    const B = !!o.bend;
    // all the outer shells of a part draw in one call: each copy reads its shell from aShell
    sp.vertexShader = 'attribute float aFurLen; uniform float uShell; uniform float uLen; uniform float uDroop; uniform float uWind; uniform float uWet; uniform float uBlow; varying vec2 vFurUv; varying float vShell;\n#ifdef USE_INSTANCING\nattribute float aShell;\n#endif\n' + (B ? 'uniform vec3 uBend;\n' : '') + sp.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float fShell = uShell;
        #ifdef USE_INSTANCING
          fShell = aShell;
        #endif
        vShell = fShell;
        vFurUv = uv;
        vec3 fN = normal;
        ${B ? `// the soft tip of an ear bends on its own above the fold: x folds it forward and back, y swings it sideways
        float bw = smoothstep(uBend.z, uBend.z + 0.13, position.y);
        float ba = uBend.x * bw, bs = uBend.y * bw;
        vec2 dyz = vec2(transformed.y - uBend.z, transformed.z);
        transformed.y = uBend.z + dyz.x * cos(ba) - dyz.y * sin(ba); transformed.z = dyz.x * sin(ba) + dyz.y * cos(ba);
        fN = vec3(fN.x, fN.y * cos(ba) - fN.z * sin(ba), fN.y * sin(ba) + fN.z * cos(ba));
        float dy2 = transformed.y - uBend.z, bx = transformed.x;
        transformed.x = bx * cos(bs) - dy2 * sin(bs); transformed.y = uBend.z + bx * sin(bs) + dy2 * cos(bs);
        fN = vec3(fN.x * cos(bs) - fN.y * sin(bs), fN.x * sin(bs) + fN.y * cos(bs), fN.z);` : ''}
        // wet fur lies flat and hangs: shorter shells, more droop
        transformed += fN * uLen * aFurLen * fShell * (1.0 - 0.42 * uWet);
        transformed.y -= uDroop * aFurLen * fShell * fShell * (1.0 + 1.6 * uWet);
        transformed.x += sin(uWind + position.y * 9.0) * 0.006 * fShell * fShell * (1.0 - 0.7 * uWet);
        // Version 47.8: the breeze ruffles the fur in soft travelling waves, harder in a gust
        { float fw = fShell * fShell * (1.0 - 0.7 * uWet) * uBlow;
          transformed.x += sin(uWind * 1.9 + position.y * 14.0 + position.z * 11.0) * 0.011 * fw;
          transformed.z += sin(uWind * 1.45 + position.x * 12.0 + position.y * 6.0) * 0.007 * fw; }`);
    sp.fragmentShader = 'uniform vec2 uDens; uniform sampler2D uTex; uniform vec3 uRim; uniform float uFill; uniform vec3 uNRim; uniform float uNRimK; uniform float uWet; uniform vec3 uHRim; uniform float uHRimK; uniform vec3 uSunV; varying vec2 vFurUv; varying float vShell;\n' + sp.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        // strands lean as they grow, so the tufts look combed down and back; wet, they clump into fewer, thicker points
        vec4 st = texture2D(uTex, vFurUv * uDens * (1.0 - 0.45 * uWet) + vec2(0.0, 0.045) * vShell);
        if (vShell > 0.0 && st.r < vShell * (0.9 + 0.25 * uWet) + 0.06) discard;
        float ao = mix(0.66, 1.04, pow(vShell, 0.7));
        diffuseColor.rgb *= ao * (0.86 + 0.28 * st.g) * (0.94 + 0.12 * st.b);
        // sun-bleached tips
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.1 + 0.035, smoothstep(0.55, 1.0, vShell) * (1.0 - uWet));
        // soaked fur goes darker and richer
        diffuseColor.rgb *= mix(1.0, 0.6, uWet);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.32, uWet);`)
      .replace('#include <opaque_fragment>', `float rimF = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
        outgoingLight += uRim * rimF * (0.12 + 0.45 * vShell) * diffuseColor.rgb * (1.0 + 0.8 * uWet);
        outgoingLight += diffuseColor.rgb * uFill * (0.55 + 0.45 * vShell) + uNRim * uNRimK * pow(rimF, 0.7) * (0.35 + 0.9 * vShell) * (0.35 + 0.65 * diffuseColor.rgb);
        { float side = clamp(dot(normal, uSunV) * 0.7 + 0.35, 0.0, 1.0); outgoingLight += uHRim * uHRimK * pow(rimF, 0.75) * side * (0.2 + 0.8 * vShell) * (0.5 + 0.5 * diffuseColor.rgb); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => o.bend ? 'furB' : 'fur';
  return m;
}

/* a furry part: the base mesh plus its shells, all sharing one geometry */
function furry(geo, colorFn, o) {
  const pos = geo.attributes.position, uv = geo.attributes.uv, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { colorFn(c, pos.getX(i), pos.getY(i), pos.getZ(i), uv.getX(i), uv.getY(i)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const fl = new Float32Array(pos.count); for (let i = 0; i < pos.count; i++) fl[i] = o.lenFn ? o.lenFn(pos.getX(i), pos.getY(i), pos.getZ(i)) : 1;
  geo.setAttribute('aFurLen', new THREE.BufferAttribute(fl, 1));
  const g = new THREE.Group(), n = o.shells || SHELLS, mats = [];
  // the skin itself, then every outer shell in a single instanced draw (was one draw per shell)
  const m0 = furMat(o, 0, n); mats.push(m0); const base = new THREE.Mesh(geo, m0); base.renderOrder = 2; g.add(base);
  const m1 = furMat(o, 1, n); mats.push(m1); const sh = new Float32Array(n - 1); for (let k = 1; k < n; k++) sh[k - 1] = k / (n - 1);
  const ig = geo.clone(); ig.setAttribute('aShell', new THREE.InstancedBufferAttribute(sh, 1));
  const shells = new THREE.InstancedMesh(ig, m1, n - 1); shells.renderOrder = 3; shells.userData.noAO = true; shells.userData.shells = true; shells.frustumCulled = false; g.add(shells);
  g.userData.furMats = mats; return g;
}
const WHITE = new THREE.Color('#fbf6ee'), CARAMEL = new THREE.Color('#c09468'), RUST = new THREE.Color('#93633c'), TANL = new THREE.Color('#cf9d6c'), APRICOT = new THREE.Color('#e8c49a'), BEARD = new THREE.Color('#77695c');
// a fixed per-point random, so scruffy fur stays the same strand to strand every load
const hn = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
const CREAM = new THREE.Color('#f1ddbd'), CREAM2 = new THREE.Color('#fbf3e6'), TAN = new THREE.Color('#bf8857'), TAN2 = new THREE.Color('#a86a36'), HONEY = new THREE.Color('#e2c094');
function std(color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0 }, o || {})); }
/* woven cloth: a soft sheen at grazing angles, like brushed cotton */
function cloth(color, map, sheen) { return new THREE.MeshPhysicalMaterial({ color, map: map || null, roughness: 0.82, metalness: 0, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.45 }); }
/* a garment turned on a lathe from a side profile [radius, height], with soft folds pushed in and out round the body */
function garment(prof, seg, folds) {
  if (prof[0][1] > prof[prof.length - 1][1]) prof = prof.slice().reverse();
  const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg); const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z) || 1e-6, a = Math.atan2(z, x);
    const k = folds ? folds(a, y) : 0; P.setX(i, x * (1 + k)); P.setZ(i, z * (1 + k)); }
  g.computeVertexNormals(); return g;
}
function phys(color, o) { return new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.25, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 }, o || {})); }
function mesh(geo, m, x, y, z, sx, sy, sz, rx, ry, rz) {
  const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.scale.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz);
  o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = true; return o;
}
/* a four-pointed throwing star, the collar spikes in the art */
function starGeo() {
  const s = new THREE.Shape(), R = 1, r = 0.32;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 1 });
}
/* the paw-print medallion: a silver disc with a raised paw */
function medallionTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(54, 50, 6, 64, 64, 64); g.addColorStop(0, '#f4f7fa'); g.addColorStop(0.7, '#aeb8c4'); g.addColorStop(1, '#6d7682');
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill();
  x.strokeStyle = '#3d434c'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke();
  x.fillStyle = '#2a2e35';
  x.beginPath(); x.ellipse(64, 78, 21, 17, 0, 0, 7); x.fill();
  [[38, 52, 9, 11, -0.3], [54, 38, 9, 12, -0.1], [74, 38, 9, 12, 0.1], [90, 52, 9, 11, 0.3]].forEach(([a, b, rx, ry, r]) => { x.beginPath(); x.ellipse(a, b, rx, ry, r, 0, 7); x.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* woven look for the gi and the katana's handle wrap */
function clothTex(base, line, step) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 64, 64); x.globalAlpha = 0.18; x.strokeStyle = line;
  for (let i = 0; i < 64; i += step) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function wrapTex() {
  const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#e9dfcb'; x.fillRect(0, 0, 32, 64); x.fillStyle = '#111';
  for (let i = -1; i < 5; i++) { x.beginPath(); x.moveTo(0, i * 16); x.lineTo(16, i * 16 + 8); x.lineTo(32, i * 16); x.lineTo(32, i * 16 + 6); x.lineTo(16, i * 16 + 14); x.lineTo(0, i * 16 + 6); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* Version 48: Tora-Sen as a playable hero (Chapter 17). The same rig as Popo-Jijo, so every move and pose works, but with
   orange striped fur, a pale tiger mask with eye holes, upright pointed ears, a slate-blue gi and Sen's half of the medallion. */
const TORA_O = new THREE.Color('#e8862e'), TORA_P = new THREE.Color('#f6ead6'), TORA_S = new THREE.Color('#2a2024');
function toraTint(f) { return (c, x, y, z, u, v) => { f(c, x, y, z, u, v); const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  const pale = THREE.MathUtils.smoothstep(l, 0.9, 0.975) * 0.85; const o = TORA_O.clone().multiplyScalar(0.82 + 0.26 * l); o.lerp(TORA_P, pale);
  const st = Math.sin(y * 34 + Math.sin(x * 11 + z * 7) * 1.6 + Math.abs(x) * 6); const k = THREE.MathUtils.smoothstep(st, 0.62, 0.8) * (1 - pale) * 0.85;
  c.copy(o).lerp(TORA_S, k); }; }
/* Version 48.2: Master Jijo, built to Sean's own character sheet (sources/refs/master-jijo-sheet-from-sean.png). Same rig as Popo,
   so every move and pose still works, but an elder: paler, silvered honey-and-cream fur, long feathered ears, bushy white brows and
   a long white beard, kind brown eyes, a dark brown headband, a patched oatmeal haori over a charcoal gi and baggy charcoal trousers,
   a maroon sash knotted at the front, a bronze paw medallion on a bead cord, a big curled cream tail, a slight stoop, and a bamboo
   staff with a bronze paw head and a red tassel. Young Jijo (the pup in the memories) has the same fur and ears, a too-big headband,
   no beard and no stoop. */
const JIJO_W = new THREE.Color('#f3f1ec'), JIJO_SILVER = new THREE.Color('#f2ebe0');
function jijoTint(f) { return (c, x, y, z, u, v) => { f(c, x, y, z, u, v); c.lerp(JIJO_SILVER, 0.0); }; }
const JIJO_TAN = new THREE.Color('#b97f49'), JIJO_TAN2 = new THREE.Color('#d9a86e');
/* Jijo's head is honey-tan on the crown, the sides and behind, with a cream face and a white muzzle, like the sheet */
function jijoHead(c, x, y, z) { const top = THREE.MathUtils.smoothstep(y - z * 0.9, -0.2, 0.05), side = THREE.MathUtils.smoothstep(Math.abs(x) - z * 0.55, 0.08, 0.24); c.lerp(JIJO_TAN, Math.min(0.85, top * 0.9 + side * 0.65)); if (z > 0.1) { const ring = 1 - THREE.MathUtils.smoothstep(Math.hypot(Math.abs(x) - 0.15, (y - 0.04) * 1.2), 0.05, 0.15); c.lerp(JIJO_TAN2, ring * 0.6); } } // the same honey and cream as Popo, silvered with age
function patchTex() { // oatmeal cloth, with darker and lighter patches sewn on in big stitches
  const W = 128, c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d');
  x.fillStyle = '#d8c9ab'; x.fillRect(0, 0, W, W); x.globalAlpha = 0.16; x.strokeStyle = '#8a7a5e';
  for (let i = 0; i < W; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, W); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
  x.globalAlpha = 1;
  for (const [px, py, pw, ph, col] of [[8, 14, 38, 30, '#c8b794'], [70, 60, 44, 34, '#e3d6bc'], [24, 84, 30, 28, '#bfae8c'], [88, 8, 26, 24, '#cdbd9c']]) {
    x.fillStyle = col; x.fillRect(px, py, pw, ph); x.strokeStyle = '#5a4a36'; x.lineWidth = 1.6; x.setLineDash([4, 3]); x.strokeRect(px + 2, py + 2, pw - 4, ph - 4); x.setLineDash([]); }
  x.strokeStyle = '#6a5a44'; x.lineWidth = 1.4; for (let i = 0; i < 6; i++) { const yy = 50 + i * 2; x.beginPath(); x.moveTo(52 + i * 3, yy); x.lineTo(58 + i * 3, yy + 5); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function toraMaskTex() {
  const W = 256, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fbf5ea'); g.addColorStop(1, '#ece0cc'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#2a2024';
  // three brow stripes and two sweeping stripes on each cheek, like the tiger mask in the story art
  for (const [cx, w, r] of [[W / 2 - 22, 12, 0.28], [W / 2, 13, 0], [W / 2 + 22, 12, -0.28]]) { x.save(); x.translate(cx, 6); x.rotate(r); x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(w / 2, 0); x.lineTo(1.5, 42); x.lineTo(-1.5, 42); x.fill(); x.restore(); }
  for (const s of [-1, 1]) for (const [yy, len] of [[62, 54], [86, 46]]) { x.save(); x.translate(W / 2 + s * 118, yy); x.scale(s, 1); x.beginPath(); x.moveTo(0, -7); x.quadraticCurveTo(-len * 0.6, -2, -len, 4); x.quadraticCurveTo(-len * 0.6, 4, 0, 7); x.fill(); x.restore(); }
  x.strokeStyle = '#b8322a'; x.lineWidth = 3; x.beginPath(); x.moveTo(8, H - 3); x.lineTo(W - 8, H - 3); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, c, x };
}
export function makeHero(opt) {
  const tora = !!(opt && opt.tora), jijo = !!(opt && opt.jijo), young = jijo && !!(opt && opt.young), old = jijo && !young;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const giTex = tora ? clothTex('#2f4058', '#7a96b8', 4) : jijo ? (young ? clothTex('#d8c9ab', '#8a7a5e', 3) : patchTex()) : clothTex('#23252f', '#5a5e70', 4);
  const M = {
    gi: cloth('#ffffff', giTex, '#6a7088'), gi2: cloth('#34363f', null, '#8a90a8'), pants: cloth('#9a9ca6', giTex, '#5a6074'), lining: std('#0b0b0e', { roughness: 0.95, side: THREE.DoubleSide }),
    sash: cloth('#b8231f', null, '#ff8a70'), sash2: cloth('#8e1714', null, '#e0604a'),
    band: std('#101014', { roughness: 0.6, metalness: 0, envMapIntensity: 0.4 }), leather: std('#141416', { roughness: 0.32, metalness: 0.2 }),
    silver: std('#d7dde4', { roughness: 0.22, metalness: 1 }), eye: phys('#0e0806', { roughness: 0.08 }), iris: phys('#1d110a', { roughness: 0.12 }), lid: std('#2a1810', { roughness: 0.7 }),
    nose: phys('#0f0c0c', { roughness: 0.4, clearcoat: 0.5 }), tongue: std('#c96a6a'), medal: std('#ffffff', { map: medallionTex(), roughness: 0.25, metalness: 0.85 }),
    scab: std('#141418', { roughness: 0.3, metalness: 0.3 }), grip: std('#ffffff', { map: wrapTex(), roughness: 0.8 }), gold: std('#c9a24a', { roughness: 0.3, metalness: 1 }),
    glint: new THREE.MeshBasicMaterial({ color: '#ffffff' })
  };
  if (jijo) { M.gi.sheenColor.set('#fff2d8'); M.gi2.color.set('#2c2a28'); M.gi2.sheenColor.set('#6a665e'); M.pants = cloth('#ffffff', clothTex('#33312e', '#5c5850', 4), '#6a665e'); M.sash.color.set('#6a1a20'); M.sash.sheenColor.set('#8a3a3a'); M.sash2.color.set('#521318'); M.sash2.sheenColor.set('#7a3030'); M.iris.color.set('#4a2a14'); M.band.color.set('#3b2b20'); M.band.roughness = 0.75;
    M.medal = std('#d49a58', { map: medallionTex(), roughness: 0.35, metalness: 0.85 }); M.bead = std('#6a3a22', { roughness: 0.5 }); M.gold.color.set('#b47a3e'); }
  if (tora) { M.iris.color.set('#b0701c'); M.lid.color.set('#3a2a1c'); M.gi2.color.set('#1c2230'); M.pants.color.set('#c8ccd4'); M.band.color.set('#b8322a'); }
  const fur = [];
  const furPart = (geo, cf, o) => { const f = furry(geo, tora ? toraTint(cf) : jijo ? jijoTint(cf) : cf, o); fur.push(...f.userData.furMats); return f; };
  const whitePart = (geo, o) => { const f = furry(geo, (c, x, y, z) => c.copy(JIJO_W).multiplyScalar(0.93 + 0.07 * hn(x, y, z)), o); fur.push(...f.userData.furMats); return f; };
  const creamFn = (c, x, y, z) => { c.copy(CREAM).lerp(CREAM2, THREE.MathUtils.clamp(0.5 + z * 1.4 - y * 0.6, 0, 1)); };
  const bodyFn = (c, x, y, z) => { creamFn(c, x, y, z); c.lerp(APRICOT, 0.45 + 0.2 * hn(x, y, z)); if (jijo) c.lerp(JIJO_TAN2, 0.55); };

  // ---------- legs: dark gi trousers ending in fluffy cream paws ----------
  const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-0.11, 0.24, 0); legR.position.set(0.11, 0.24, 0);
  for (const l of [legL, legR]) {
    l.add(mesh(new THREE.CylinderGeometry(jijo ? 0.115 : 0.1, 0.085, 0.2, 14), M.pants, 0, -0.06, 0));
    const paw = furPart(new THREE.SphereGeometry(0.085, 16, 12), bodyFn, { len: 0.035, dens: [10, 8], droop: 0.004, shells: 8 }); paw.position.set(0, -0.18, 0.035); paw.scale.set(1, 0.72, 1.3); l.add(paw);
    body.add(l);
  }
  // ---------- torso: black wrap gi with a crossed collar, cream chest fluff in the V ----------
  const torso = new THREE.Group(); torso.position.y = 0.43; body.add(torso);
  // the jacket: rounded over the chest, drawn in at the sash, with soft creases
  const S0 = THREE.MathUtils.smoothstep;
  torso.add(mesh(garment([[0.001, 0.24], [0.1, 0.235], [0.2, 0.17], [0.25, 0.07], [0.255, -0.02], [0.24, -0.08], [0.245, -0.12]], 40,
    (a, y) => 0.018 * Math.sin(a * 5 + y * 9) * S0(-y, -0.1, 0.12) + 0.012 * Math.sin(a * 11)), M.gi, 0, 0, 0, 1.04, 1, 0.9));
  // the hakama: wide pleated trousers that flare out to the hem
  const hak = old ? mesh(garment([[0.24, -0.09], [0.27, -0.2], [0.3, -0.34], [0.31, -0.46], [0.3, -0.52], [0.0, -0.52]], 48, /* baggy charcoal trousers, gathered at the ankle */
    (a, y) => 0.05 * Math.pow(Math.abs(Math.sin(a * 5)), 0.6) * S0(-y, 0.12, 0.5)), M.pants, 0, 0, 0, 1.04, 1, 0.9)
    : mesh(garment([[0.235, -0.09], [0.258, -0.16], [0.285, -0.26], [0.3, -0.33], [0.0, -0.33]], 48,
    (a, y) => 0.07 * Math.pow(Math.abs(Math.sin(a * 6)), 0.6) * S0(-y, 0.12, 0.33) - 0.03), M.pants, 0, 0, 0, 1.04, 1, 0.9);
  torso.add(hak);
  if (jijo) { // the patched haori hangs open over the trousers to the knee, wider than the gi
    const hb = old ? -0.42 : -0.22; torso.add(mesh(garment(old ? [[0.262, -0.07], [0.29, -0.15], [0.345, -0.3], [0.372, hb]] : [[0.262, -0.07], [0.285, -0.14], [0.322, hb]], 48, (a, y) => 0.025 * Math.sin(a * 6 + y * 5)), M.gi, 0, 0, 0, 1.06, 1, 0.94));
    if (old) torso.add(mesh(new THREE.BoxGeometry(0.13, 0.37, 0.02), M.gi2, 0, -0.245, 0.345, 1, 1, 1, -0.17)); /* the robe hangs open at the front over the dark gi */
    M.gi.side = THREE.DoubleSide; }
  const chest = furPart(new THREE.SphereGeometry(0.1, 16, 12), bodyFn, { len: 0.03, dens: [9, 9], droop: 0.006, shells: 8 }); chest.position.set(0, 0.11, 0.17); chest.scale.set(1, 1.15, 0.7); if (!jijo) torso.add(chest); else torso.add(mesh(new THREE.SphereGeometry(0.1, 16, 12), M.gi2, 0, 0.11, 0.17, 1, 1.15, 0.7)); /* Jijo: the dark inner gi shows in the V */
  // crossed lapels
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.11, 0.2, 0.1), new THREE.Vector3(s * 0.07, 0.14, 0.2), new THREE.Vector3(-s * 0.02, 0.02, 0.235), new THREE.Vector3(-s * 0.1, -0.06, 0.215)]);
    const lp = new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.022, 6, false), M.gi2); lp.scale.set(1.04, 1, 0.9); lp.castShadow = true; torso.add(lp); }
  // red sash with a side knot and two hanging tails
  torso.add(mesh(garment(jijo ? [[0.258, -0.015], [0.272, -0.05], [0.272, -0.11], [0.258, -0.145]] : [[0.252, -0.035], [0.262, -0.06], [0.262, -0.09], [0.252, -0.115]], 40, (a, y) => 0.01 * Math.sin(a * 9)), M.sash, 0, 0, 0, 1.04, 1, 0.9)); /* Jijo's sash is wider */
  const knot = new THREE.Group(); knot.position.set(0.18, -0.08, 0.165); if (jijo) knot.position.set(0.05, -0.08, 0.245); torso.add(knot); /* Jijo ties his sash at the front */
  knot.add(mesh(new THREE.SphereGeometry(0.045, 12, 8), M.sash2, 0, 0, 0, 1.2, 1, 0.8));
  const sashT1 = mesh(new THREE.BoxGeometry(0.06, 0.22, 0.018), M.sash, -0.015, -0.11, 0.01, 1, 1, 1, 0.1, 0, 0.12);
  const sashT2 = mesh(new THREE.BoxGeometry(0.055, 0.18, 0.018), M.sash2, 0.035, -0.09, 0.0, 1, 1, 1, 0.15, 0, -0.3);
  knot.add(sashT1, sashT2); if (old) { knot.scale.set(1.3, 1.6, 1.2); knot.position.z = 0.27; } /* long hanging ends, like the sheet */
  // ---------- arms: gi sleeves and cream paws ----------
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-0.26, 0.08, 0); armR.position.set(0.26, 0.08, 0);
  for (const [a, s] of [[armL, -1], [armR, 1]]) {
    const sl = garment([[0.03, 0.06], [0.075, 0.035], [0.095, -0.02], [0.105, -0.1], [0.11, -0.19]], 24, (a, y) => 0.05 * Math.sin(a * 4 + 1) * S0(-y, 0, 0.19));
    const W = old ? 1.3 : 1; /* the elder's haori has wide sleeves */ a.add(mesh(sl, M.gi, s * 0.03, 0, 0, W, 1, 0.92 * W, 0, 0, s * 0.3)); a.add(mesh(new THREE.TorusGeometry(0.108, 0.012, 6, 24), M.gi2, s * 0.03 + s * 0.057, -0.183, 0, W, W, 0.92, Math.PI / 2, 0, s * 0.3)); a.add(mesh(new THREE.CircleGeometry(0.1, 16), M.lining, s * 0.03 + s * 0.055, -0.175, 0, W, W, 0.9, Math.PI / 2, 0, s * 0.3));
    const hand = furPart(new THREE.SphereGeometry(0.068, 14, 10), bodyFn, { len: 0.03, dens: [9, 8], droop: 0.004, shells: 8 }); hand.position.set(s * 0.065, -0.2, 0.02); a.add(hand);
    torso.add(a);
  }
  // ---------- katana on the back: black scabbard, gold guard, diamond-wrapped handle over the shoulder ----------
  const kat = new THREE.Group(); kat.position.set(0, 0.05, -0.22); kat.rotation.z = -0.8; if (!jijo) torso.add(kat);
  kat.add(mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.62, 10), M.scab, 0, -0.08, 0));
  kat.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.018, 16), M.gold, 0, 0.24, 0));
  kat.add(mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 10), M.grip, 0, 0.35, 0));
  kat.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 10), M.gold, 0, 0.455, 0));
  // ---------- tail: a fluffy plume that curls up over the back ----------
  const tail = new THREE.Group(); tail.position.set(0, 0.32, -0.2); body.add(tail);
  const curve = tora ? new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.12, -0.2), new THREE.Vector3(0.05, -0.1, -0.42), new THREE.Vector3(0.08, 0.08, -0.56), new THREE.Vector3(0.06, 0.2, -0.5)]) : new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.1, -0.1), new THREE.Vector3(0, 0.24, -0.1), new THREE.Vector3(0, 0.3, 0.02)]);
  const tg = new THREE.TubeGeometry(curve, tora ? 28 : 16, tora ? 0.05 : 0.09, 12, false);
  const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { /* taper the tip */ const v = tg.attributes.uv.getX(i); const k = 1 - Math.pow(v, 2) * 0.55; tp.setX(i, tp.getX(i) * k); }
  const tailFur = tora ? furry(tg, (c, x, y, z, u) => { c.copy(TORA_O); if (Math.sin(u * 44) > 0.45 || u > 0.9) c.lerp(TORA_S, 0.85); }, { len: 0.03, dens: [40, 8], droop: 0.01 }) : furPart(tg, (c, x, y, z, u) => c.copy(CREAM).lerp(APRICOT, 0.4 + u * 0.35), { len: 0.1, dens: [34, 8], droop: 0.035 });
  if (tora) fur.push(...tailFur.userData.furMats); tail.add(tailFur); if (jijo) tail.scale.setScalar(1.3); /* a big curled tail */
  // ---------- head: big, round, very fluffy ----------
  const head = new THREE.Group(); head.position.y = 0.99; body.add(head);
  const skull = furPart(new THREE.SphereGeometry(0.36, 40, 30), (c, x, y, z) => { creamFn(c, x, y, z); if (jijo) jijoHead(c, x, y, z); c.lerp(HONEY, THREE.MathUtils.smoothstep(y - z * 0.5, -0.05, 0.25) * 0.38);
    c.lerp(WHITE, 0.12 + THREE.MathUtils.smoothstep(z - y * 0.8, 0.18, 0.36) * 0.5);
    if (z > 0.12) { const em = 1 - THREE.MathUtils.smoothstep(Math.hypot(Math.abs(x) - 0.13, (y - 0.035) * 1.2), 0.035, 0.13); c.lerp(TANL, em * 0.62);
      const tl = 1 - THREE.MathUtils.smoothstep(Math.hypot((Math.abs(x) - 0.085 + (y + 0.02) * 0.35) * 2.2, (y + 0.03) * 0.9), 0.02, 0.07); c.lerp(TANL, tl * 0.5); }
    c.multiplyScalar(0.96 + 0.08 * hn(x, y, z)); }, { len: 0.115, dens: [60, 38], droop: 0.035,
    lenFn: (x, y, z) => { const f = THREE.MathUtils.smoothstep(z, 0.12, 0.3) * (1 - THREE.MathUtils.smoothstep(Math.abs(y + 0.03), 0.12, 0.24)) * (1 - THREE.MathUtils.smoothstep(Math.abs(x), 0.2, 0.3)); const bd = 1 - THREE.MathUtils.smoothstep(Math.abs(y - 0.1 + z * 0.12), 0.05, 0.1); return (1 - 0.8 * f) * (1 - 0.45 * THREE.MathUtils.smoothstep(-y, 0.18, 0.34)) * (1 - 0.9 * bd) * (1 + 0.35 * THREE.MathUtils.smoothstep(y, 0.2, 0.34)) * (0.65 + 0.7 * hn(x, y, z)); } });
  skull.scale.set(1.06, 0.96, 0.86); head.add(skull);
  // cheek ruffs make the face wide and round like the art
  for (const s of [-1, 1]) { const ch = furPart(new THREE.SphereGeometry(0.135, 20, 14), (c, x, y, z) => { creamFn(c, x, y, z); c.lerp(HONEY, THREE.MathUtils.smoothstep(Math.abs(x) - z * 0.4, 0.0, 0.16) * 0.3); c.lerp(WHITE, 0.12 + THREE.MathUtils.smoothstep(z, 0.02, 0.14) * 0.4); if (jijo) c.lerp(JIJO_TAN2, (1 - THREE.MathUtils.smoothstep(z, -0.02, 0.1)) * 0.6); }, { len: 0.085, dens: [22, 16], droop: 0.04, lenFn: (x, y, z) => 0.6 + 0.8 * hn(x, y, z), shells: Math.max(8, SHELLS - 4) }); ch.position.set(s * 0.18, -0.12, 0.13); head.add(ch); }
  // a full ruff under the chin that spills over the collar
  const ruff = furPart(new THREE.SphereGeometry(0.2, 26, 16), (c, x, y, z) => { c.copy(CREAM2).lerp(HONEY, THREE.MathUtils.smoothstep(Math.abs(x) - z * 0.3, 0.05, 0.2) * 0.3); }, { len: 0.085, dens: [26, 14], droop: 0.04, lenFn: (x, y, z) => 0.6 + 0.8 * hn(x, y, z), shells: Math.max(8, SHELLS - 4) });
  ruff.position.set(0, -0.23, 0.05); ruff.scale.set(1.3, 0.48, 0.85); head.add(ruff);
  // short muzzle
  const muz = furPart(new THREE.SphereGeometry(0.11, 24, 18), (c, x, y, z) => { c.copy(WHITE).lerp(CREAM, THREE.MathUtils.smoothstep(y, 0.0, 0.1) * 0.3); c.lerp(TANL, THREE.MathUtils.smoothstep(y, 0.02, 0.09) * THREE.MathUtils.smoothstep(Math.abs(x), 0.03, 0.08) * 0.45); c.lerp(BEARD, THREE.MathUtils.smoothstep(-y, 0.05, 0.1) * THREE.MathUtils.smoothstep(z, 0.0, 0.08) * 0.45); }, { len: 0.04, dens: [26, 20], droop: 0.018, shells: 8, lenFn: (x, y, z) => (0.7 + 0.6 * hn(x, y, z)) * (1 + 0.6 * THREE.MathUtils.smoothstep(-y, 0.0, 0.1)) });
  muz.position.set(0, -0.095, 0.295); muz.scale.set(1.3, 0.8, 0.72); head.add(muz);
  const chin = furPart(new THREE.SphereGeometry(0.055, 14, 10), (c, x, y, z) => c.copy(WHITE).lerp(BEARD, 0.15 + THREE.MathUtils.smoothstep(z, 0.0, 0.05) * 0.2), { len: 0.05, dens: [12, 9], droop: 0.035, shells: 6, lenFn: (x, y, z) => 0.6 + 0.8 * hn(x, y, z) }); chin.position.set(0, -0.175, 0.28); chin.scale.set(1.2, 0.7, 0.9); head.add(chin);
  if (old) { // a long white beard that falls from the chin over the robe
    const bg = new THREE.SphereGeometry(0.1, 22, 18), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i), t = THREE.MathUtils.clamp(-y / 0.1, 0, 1), w = 1 - 0.6 * t * t; bp.setXYZ(i, bp.getX(i) * w, y < 0 ? y * 2.5 : y, bp.getZ(i) * w); } bg.computeVertexNormals();
    const beard = whitePart(bg, { len: 0.06, dens: [22, 22], droop: 0.03, shells: Math.max(8, SHELLS - 4), lenFn: (x, y, z) => 0.7 + 0.6 * hn(x, y, z) }); beard.position.set(0, -0.2, 0.25); beard.scale.set(1.25, 1.0, 0.7); beard.rotation.x = 0.18; head.add(beard);
    for (const s of [-1, 1]) { const mus = whitePart(new THREE.SphereGeometry(0.045, 14, 10), { len: 0.04, dens: [12, 9], droop: 0.02, shells: 6 }); mus.position.set(s * 0.05, -0.115, 0.335); mus.scale.set(1.3, 0.5, 0.7); mus.rotation.z = s * 0.35; head.add(mus); } } /* a moustache that turns up at the ends, like a smile */
  head.add(mesh(new THREE.SphereGeometry(0.036, 16, 12), M.nose, 0, -0.058, 0.378, 1.15, 0.78, 0.7));
  head.add(mesh(new THREE.SphereGeometry(0.006, 8, 6), M.glint, -0.012, -0.044, 0.403));
  head.add(mesh(new THREE.TorusGeometry(0.026, 0.005, 6, 16, Math.PI), M.nose, 0, -0.118, 0.362, 1, 0.7, 1, 0, 0, Math.PI));
  // a mouth that only opens for a yawn (or a happy pant on the back): dark inside, pink tongue; hidden otherwise
  const mouth = new THREE.Group(); mouth.position.set(0, -0.128, 0.356); mouth.visible = false; mouth.scale.set(1, 0.01, 1); head.add(mouth);
  mouth.add(mesh(new THREE.SphereGeometry(0.042, 14, 10), std('#3a1214', { roughness: 0.7 }), 0, -0.036, 0, 1.15, 1.0, 0.55));
  mouth.add(mesh(new THREE.SphereGeometry(0.03, 12, 8), M.tongue, 0, -0.058, 0.01, 1.0, 0.55, 0.85));
  // big glossy eyes with a warm brown rim and two catchlights
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.128, 0.025, 0.29); e.rotation.set(0, s * 0.32, -s * 0.1); e.scale.set(0.69, 0.64, 0.66); head.add(e); eyes.push(e);
    e.add(mesh(new THREE.SphereGeometry(0.072, 24, 18), M.lid, 0, 0, -0.004, 1.08, 1.1, 0.55));
    e.add(mesh(new THREE.SphereGeometry(0.068, 24, 18), M.iris, 0, 0, 0.004, 1, 1.05, 0.55));
    e.add(mesh(new THREE.SphereGeometry(0.046, 24, 18), M.eye, 0, 0, 0.018, 1, 1.05, 0.6));
    e.add(mesh(new THREE.SphereGeometry(0.008, 10, 8), M.glint, -s * 0.008 + 0.012, 0.02, 0.044));
  }
  const brows = []; // Version 49.2: brows lift and knit with the feeling of a line
  // wispy brows: longer strands that hang over the top of each eye, like his
  if (old) for (const s of [-1, 1]) { const br = whitePart(new THREE.SphereGeometry(0.06, 14, 10), { len: 0.085, dens: [14, 10], droop: 0.03, shells: Math.max(8, SHELLS - 4), lenFn: (x, y, z) => (0.6 + 0.8 * hn(x, y, z)) * THREE.MathUtils.smoothstep(y, -0.05, 0.03) });
    br.position.set(s * 0.14, 0.125, 0.32); br.scale.set(1.7, 0.7, 0.8); br.rotation.z = -s * 0.16; br.userData.brow = s; brows.push(br); head.add(br); } /* kind old brows: soft, high, drooping gently outward */
  else if (!tora) for (const s of [-1, 1]) { const br = furPart(new THREE.SphereGeometry(0.055, 14, 10), (c, x, y, z) => c.copy(CREAM2).lerp(TANL, 0.18 + 0.2 * hn(x, y, z)), { len: 0.06, dens: [12, 9], droop: 0.025, shells: Math.max(8, SHELLS - 6), lenFn: (x, y, z) => (0.55 + 0.9 * hn(x, y, z)) * THREE.MathUtils.smoothstep(y, -0.04, 0.02) });
    br.position.set(s * 0.13, 0.1, 0.265); br.scale.set(1.35, 0.45, 0.7); br.rotation.z = -s * 0.2; br.userData.brow = s; brows.push(br); head.add(br); }
  // a messy topknot that sticks up out of the headband
  const top = furPart(new THREE.SphereGeometry(0.15, 22, 14), (c, x, y, z) => c.copy(CREAM2).lerp(HONEY, 0.12 + 0.25 * hn(x, y, z)), { len: 0.13, dens: [22, 14], droop: 0.012, lenFn: (x, y, z) => (0.45 + 1.0 * hn(x, y, z)) * THREE.MathUtils.smoothstep(y, -0.08, 0.06) });
  top.position.set(0, 0.27, 0.03); top.scale.set(1.25, 0.75, 1.15); if (!tora && !jijo) head.add(top);
  // floppy ears, cream at the root and tan at the tips; they sit out to the side and hang down past the cheeks
  const earL = new THREE.Group(), earR = new THREE.Group(); earL.position.set(-0.25, 0.29, 0.0); earR.position.set(0.25, 0.29, 0.0);
  if (tora) for (const [e, s] of [[earL, -1], [earR, 1]]) {
    // upright pointed tiger ears; an inner pivot cancels the swing the game gives ears that have no floppy rest pose
    e.position.y = 0.33; e.position.x = s * 0.22; const inner = new THREE.Group(); inner.rotation.z = s * 0.42; e.add(inner);
    const eg = new THREE.ConeGeometry(0.115, 0.27, 16, 6); eg.translate(0, 0.135, 0); const ep = eg.attributes.position; for (let i = 0; i < ep.count; i++) ep.setZ(i, ep.getZ(i) * 0.45); eg.computeVertexNormals();
    const ear = furry(eg, (c, x, y, z) => { c.copy(TORA_O); if (z > 0.01) c.lerp(TORA_P, THREE.MathUtils.smoothstep(y, 0.0, 0.08) * 0.85); if (z < -0.01) c.lerp(TORA_S, THREE.MathUtils.smoothstep(y, 0.05, 0.16) * 0.8); if (y > 0.21) c.lerp(TORA_S, 0.6); }, { len: 0.03, dens: [14, 12], droop: 0.004, shells: 8 });
    fur.push(...ear.userData.furMats); inner.add(ear); head.add(e);
  }
  else for (const [e, s] of [[earL, -1], [earR, 1]]) {
    // a soft triangle: a sphere drawn up to a rounded point, the tip folding forward
    const eg = new THREE.SphereGeometry(0.1, 20, 16); const ep = eg.attributes.position;
    // long, soft and heavy: a spaniel-like leaf that stays wide most of the way down and ends in a round, full tip
    for (let i = 0; i < ep.count; i++) { let x = ep.getX(i), y = ep.getY(i), z = ep.getZ(i); const t = THREE.MathUtils.clamp((y + 0.1) / 0.2, 0, 1), w = 1 - 0.62 * Math.pow(t, 2.2) + 0.12 * Math.sin(t * Math.PI) ;
      x *= w * 1.42; z *= w * 0.92; y = y * 1.62 + 0.152; const f = THREE.MathUtils.smoothstep(t, 0.45, 1); z += 0.06 * f * f; y -= 0.02 * f * f; ep.setXYZ(i, x, y, z); }
    eg.computeVertexNormals();
    const ear = furPart(eg, (c, x, y, z) => c.copy(CREAM).lerp(CARAMEL, THREE.MathUtils.smoothstep(y, 0.02, 0.11)).lerp(RUST, Math.min(1, THREE.MathUtils.smoothstep(y, 0.17, 0.3) * 0.65 + THREE.MathUtils.smoothstep(Math.abs(x), 0.09, 0.15) * 0.45 * THREE.MathUtils.smoothstep(y, 0.06, 0.14))).multiplyScalar(0.94 + 0.12 * hn(x, y, z)), jijo ? { len: 0.068, dens: [26, 44], droop: 0.04, lenFn: (x, y, z) => (0.8 + 0.35 * hn(x, y, z)) * (1 + 0.4 * THREE.MathUtils.smoothstep(y, 0.2, 0.31)), bend: e.userData.bend = { value: new THREE.Vector3(0, 0, 0.1) } } /* Jijo's long ears: short, dense fur so the edges stay smooth */ : { len: 0.095, dens: [24, 18], droop: 0.1, lenFn: (x, y, z) => (0.75 + 0.5 * hn(x, y, z)) * (1 + 0.5 * THREE.MathUtils.smoothstep(y, 0.18, 0.31)), bend: e.userData.bend = { value: new THREE.Vector3(0, 0, 0.1) } });
    ear.scale.set(1.18, 1.08, 0.62); ear.rotation.y = s * EAR_YAW; e.rotation.set(0.15, 0, -s * EAR_REST); e.userData.rest = [0.15, 0, -s * EAR_REST]; e.userData.side = s;
    if (jijo) { /* Jijo's long ears hang lower, framing the face like the sheet */ ear.scale.set(0.98, 1.5, 0.72); e.rotation.z = -s * 2.52; e.userData.rest = [0.15, 0, -s * 2.52]; e.position.set(s * 0.29, 0.31, 0.02); }
    e.add(ear); head.add(e);
  }
  // ---------- headband: wide, satin black, tied at the side with two long tails ----------
  const bandG = garment([[0.392, 0.045], [0.405, 0.0], [0.392, -0.045]], 56, (a, y) => 0.008 * Math.sin(a * 13));
  const bandM = mesh(bandG, M.band, 0, 0.1, 0.0, 1.0, 1, 0.84, -0.12); bandM.material.side = THREE.DoubleSide; head.add(bandM); if (jijo) bandM.position.y = 0.19; if (young) { bandM.scale.set(1.08, 1.5, 0.92); bandM.position.y = 0.15; } /* young Jijo's too-big headband */
  const band = new THREE.Group(); band.position.set(0.3, jijo ? 0.2 : 0.11, -0.26); head.add(band);
  band.add(mesh(new THREE.SphereGeometry(0.055, 12, 8), M.band, 0, 0, 0, 1.2, 0.9, 0.9));
  const tailG = new THREE.PlaneGeometry(0.075, 0.42, 1, 8); tailG.translate(0, -0.21, 0);
  const bandTM = M.band.clone(); bandTM.side = THREE.DoubleSide;
  const bt1 = mesh(tailG, bandTM, 0.02, 0, -0.01, 1, 1, 1, 0.5, 0.6, 0.25), bt2 = mesh(tailG, bandTM, -0.02, 0, -0.02, 1, 0.85, 1, 0.3, 0.3, -0.1);
  band.add(bt1, bt2);
  // ---------- collar: black leather with silver star spikes and the paw medallion ----------
  const collar = new THREE.Group(); collar.position.set(0, 0.63, 0.02); body.add(collar);
  let toraMed = null;
  if (jijo) {
    // a cord of wooden beads with Master Jijo's bronze paw medallion
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; collar.add(mesh(new THREE.SphereGeometry(0.017, 8, 6), M.bead, Math.sin(a) * 0.222, -0.01 - Math.max(0, Math.cos(a)) * 0.05, Math.cos(a) * 0.212)); }
    const med = mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.022, 32), [M.gold, M.medal, M.gold], 0, young ? -0.1 : -0.2, young ? 0.24 : 0.26, 1, 1, 1, Math.PI / 2 - 0.15); med.material = [M.gold, M.medal, M.gold]; collar.add(med); toraMed = null;
  } else if (!tora) {
  { const cb = new THREE.CylinderGeometry(0.212, 0.218, 0.05, 40, 1, true); const lm = M.leather.clone(); lm.side = THREE.DoubleSide; collar.add(mesh(cb, lm, 0, 0, 0, 1.06, 1, 0.95, -0.18)); }
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.48; const sp = mesh(new THREE.ConeGeometry(0.014, 0.05, 8), M.silver, Math.sin(a) * 0.238, -0.005 + Math.abs(i - 2.5) * 0.004, Math.cos(a) * 0.222); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(a), 0.15, Math.cos(a)).normalize()); collar.add(sp); }
  const sg = starGeo();
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.48; if (i === 3) continue;
    const st = mesh(sg, M.silver, Math.sin(a) * 0.215, -0.02 + Math.abs(i - 3) * 0.004, Math.cos(a) * 0.215 * 1.0, 0.032, 0.032, 0.03, 0, a, 0); collar.add(st);
  }
  const med = mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 32), [M.silver, M.medal, M.silver], 0, -0.06, 0.235, 1, 1, 1, Math.PI / 2 - 0.15);
  med.material = [M.silver, M.medal, M.silver]; collar.add(med);
  collar.add(mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 12), M.silver, 0, -0.005, 0.225));
  } else {
    // a red cord with Sen's half of the medallion, gold and warm, the flat edge where Popo's half will one day fit
    collar.add(mesh(new THREE.TorusGeometry(0.215, 0.012, 6, 40), M.sash, 0, 0, 0, 1.06, 0.95, 1, Math.PI / 2 - 0.18));
    const mg = new THREE.CylinderGeometry(0.075, 0.075, 0.022, 24, 1, false, 0, Math.PI);
    toraMed = mesh(mg, std('#ffd27a', { emissive: '#a8701c', emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.28 }), 0, -0.08, 0.24, 1, 1, 1, Math.PI / 2 - 0.15, 0, Math.PI / 2); collar.add(toraMed);
    // the pale tiger mask over the eyes, cut out round them
    const R = 0.405, p0 = Math.PI / 2 - 1.05, pl = 2.1, t0 = 0.72, tl = 0.92, mt = toraMaskTex();
    const ex = 0.128 / 1.06, ey = 0.025 / 0.96, ez = 0.3 / 0.86, el = Math.hypot(ex, ey, ez);
    const th = Math.acos(ey / el), ph = Math.atan2(ez, ex);
    for (const sgn of [-1, 1]) { const phi = sgn < 0 ? Math.PI - ph : ph; const u = (phi - p0) / pl, v = (th - t0) / tl; mt.x.globalCompositeOperation = 'destination-out'; mt.x.beginPath(); mt.x.ellipse(u * 256, v * 128, 21, 15, sgn * 0.18, 0, 7); mt.x.fill(); }
    mt.x.globalCompositeOperation = 'source-over'; mt.t.needsUpdate = true;
    const mm = std('#ffffff', { map: mt.t, alphaTest: 0.5, roughness: 0.42, side: THREE.DoubleSide });
    const mask = mesh(new THREE.SphereGeometry(R, 40, 16, p0, pl, t0, tl), mm, 0, 0, 0.012, 1.06, 0.96, 0.86); head.add(mask);
    M.mask = mm;
  }

  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false }));
  shadowDisc.rotation.x = -Math.PI / 2; shadowDisc.position.y = 0.025; root.add(shadowDisc);
  root.traverse(o => { if (o.isMesh && o !== shadowDisc) o.castShadow = true; });
  const solid = Object.values(M).concat([bandTM]);
  root.userData = { body, legL, legR, armL, armR, head, mouth, earL, earR, tail, brows, bt1, bt2, torso, eyes, sashT1, sashT2, fur, mats: solid.concat(fur), shadow: shadowDisc, hero: true, bandMats: tora ? [] : [M.band, bandTM], tora, toraMed, jijo, young };
  if (old) { /* taller, not wider: a longer body under the same head, and the old master's slight stoop */ const up = 0.2; torso.position.y += up; collar.position.y += up; tail.position.y += up; torso.rotation.x = 0.1; head.position.set(0, 0.95 + up, 0.075); }
  return root;
}
// fur sways a little: call every frame
export function heroTick(root, t) { const f = root.userData.fur; for (let i = 0; i < f.length; i++) f[i].userData.fur.uWind.value = t * 2.2; }
