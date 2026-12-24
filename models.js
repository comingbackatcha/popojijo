/* Popo-Jijo 3D: hand-built stylized models (no external art). Everything is simple shapes with a toon shade. */
import * as THREE from 'three';
import { rimify } from './epic.js';
import { makeHero, FURNIGHT } from './hero.js';

let GRAD = null;
export function gradTex() {
  if (GRAD) return GRAD;
  const d = new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
  GRAD = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
  return GRAD;
}
const MC = new Map();
export function mat(color, o) {
  const k = color + (o ? JSON.stringify(o) : '');
  if (MC.has(k)) return MC.get(k);
  const m = rimify(new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.72, metalness: 0 }, o || {})), { k: 0.6 });
  MC.set(k, m); return m;
}
// a private (unshared) copy, for things that fade or flash
export function own(color, o) { return rimify(new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.72, metalness: 0 }, o || {}))); }
export function glowMat(color, opacity) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacity == null ? 1 : opacity, blending: THREE.AdditiveBlending, depthWrite: false });
}
const GC = new Map();
function g(key, make) { if (!GC.has(key)) GC.set(key, make()); return GC.get(key); }
export const G = {
  sph: (seg) => g('s' + (seg || 14), () => new THREE.SphereGeometry(1, seg || 14, Math.max(6, Math.round((seg || 14) * 0.7)))),
  box: () => g('b', () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: (seg) => g('c' + (seg || 10), () => new THREE.CylinderGeometry(1, 1, 1, seg || 10)),
  cone: (seg) => g('k' + (seg || 10), () => new THREE.ConeGeometry(1, 1, seg || 10)),
  torus: (t, seg) => g('t' + t + '_' + (seg || 24), () => new THREE.TorusGeometry(1, t, 8, seg || 24)),
  oct: () => g('o', () => new THREE.OctahedronGeometry(1, 0)),
  disc: () => g('d', () => new THREE.CircleGeometry(1, 24))
};
export function part(geo, material, x, y, z, sx, sy, sz, rx, ry, rz) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x || 0, y || 0, z || 0);
  m.scale.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz);
  if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
  return m;
}
function add(parent, ...kids) { kids.forEach(k => parent.add(k)); return parent; }

/* Version 47.1: soft round textures drawn pixel by pixel. iPhones dither canvas gradients with coloured noise, and stretched
   over a big glow that noise showed as pink, green and blue speckles. Smoothly blended pixels have no noise. */
export function radTex(n, stops, v) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data, h = n / 2;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = Math.min(1, Math.hypot(i + 0.5 - h, j + 0.5 - h) / h); let a = 0;
    for (let k = 0; k < stops.length - 1; k++) { const [r0, a0] = stops[k], [r1, a1] = stops[k + 1]; if (r >= r0 && r <= r1) { const u = (r - r0) / Math.max(1e-6, r1 - r0), w = u * u * (3 - 2 * u); a = a0 + (a1 - a0) * w; break; } }
    const o = (j * n + i) * 4; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = Math.round(a * 255); }
  x.putImageData(im, 0, 0); return new THREE.CanvasTexture(c);
}
/* soft round shadow under characters */
let SHADOW_TEX = null;
export function blobShadow(r) {
  if (!SHADOW_TEX) {
    SHADOW_TEX = radTex(64, [[0, 0.42], [0.06, 0.42], [0.6, 0.2], [1, 0]], 0);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.renderOrder = 1; return m;
}
let HALO_TEX = null;
export function haloTex() {
  if (HALO_TEX) return HALO_TEX;
  HALO_TEX = radTex(128, [[0, 1], [0.25, 0.55], [1, 0]], 255); return HALO_TEX;
}
export function halo(color, size, opacity) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color, transparent: true, opacity: opacity == null ? 0.8 : opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); return s;
}

/* ============ Popo-Jijo: cream and tan Pomapoo ninja ============ */
export function makePopo() {
  const C = { cream: '#f4e7cf', cream2: '#fbf3e4', tan: '#d6a065', tan2: '#c28a52', gi: '#22232e', gi2: '#2d2f3d', sash: '#c8312b', band: '#121218', nose: '#1b1414', silver: '#c9d2dc' };
  const M = {}; for (const k in C) M[k] = own(C[k]);
  M.eye = own('#120d0d'); M.white = new THREE.MeshBasicMaterial({ color: '#ffffff' }); M.blush = own('#f3a7a0', { transparent: true, opacity: 0.55 });
  M.blade = own('#dfe8f2'); M.gold = own('#d9a53a'); M.scab = own('#5a1b1b');
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const S = G.sph(16), S8 = G.sph(10);
  // legs and paws
  const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-0.12, 0.22, 0); legR.position.set(0.12, 0.22, 0);
  for (const l of [legL, legR]) { add(l, part(G.cyl(), M.gi, 0, -0.08, 0, 0.085, 0.18, 0.085), part(S8, M.cream, 0, -0.18, 0.04, 0.1, 0.07, 0.13)); body.add(l); }
  // torso in a dark gi, red sash with tails
  const torso = new THREE.Group(); torso.position.y = 0.42; body.add(torso);
  add(torso, part(S, M.gi, 0, 0, 0, 0.29, 0.27, 0.25), part(S, M.gi2, 0, -0.12, 0, 0.27, 0.12, 0.24),
    part(S8, M.cream2, 0, 0.1, 0.17, 0.12, 0.12, 0.08), // chest fluff at the collar
    part(G.box(), M.gi2, -0.07, 0.07, 0.2, 0.05, 0.22, 0.03, 0, 0, 0.5), part(G.box(), M.gi2, 0.07, 0.07, 0.2, 0.05, 0.22, 0.03, 0, 0, -0.5),
    part(G.torus(0.2, 28), M.sash, 0, -0.09, 0, 0.28, 0.28, 0.6, Math.PI / 2, 0, 0));
  const sashT = new THREE.Group(); sashT.position.set(0.2, -0.1, -0.12); torso.add(sashT);
  add(sashT, part(G.box(), M.sash, 0.02, -0.1, -0.02, 0.06, 0.2, 0.025, 0.2, 0, 0.15), part(G.box(), M.sash, 0.08, -0.08, -0.04, 0.06, 0.17, 0.025, 0.3, 0, 0.45));
  // arms with cream paws
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-0.28, 0.06, 0); armR.position.set(0.28, 0.06, 0);
  for (const [a, s] of [[armL, -1], [armR, 1]]) { add(a, part(S8, M.gi, s * 0.03, -0.08, 0, 0.09, 0.14, 0.09, 0, 0, s * 0.25), part(S8, M.cream, s * 0.06, -0.21, 0.02, 0.085)); torso.add(a); }
  // katana on the back
  const kat = new THREE.Group(); kat.position.set(0, 0.06, -0.24); kat.rotation.z = 0.85; torso.add(kat);
  add(kat, part(G.cyl(8), M.scab, 0, -0.05, 0, 0.035, 0.6, 0.035), part(G.torus(0.35, 12), M.gold, 0, 0.26, 0, 0.06, 0.06, 0.06, Math.PI / 2), part(G.cyl(8), M.band, 0, 0.37, 0, 0.03, 0.18, 0.03));
  // fluffy tan tail
  const tail = new THREE.Group(); tail.position.set(0, 0.3, -0.24); body.add(tail);
  add(tail, part(S8, M.tan, 0, 0.05, -0.04, 0.12), part(S8, M.tan2, 0, 0.13, -0.08, 0.1), part(S8, M.tan, 0.03, 0.2, -0.06, 0.08));
  // head
  const head = new THREE.Group(); head.position.y = 0.9; body.add(head);
  add(head, part(S, M.cream, 0, 0, 0, 0.36, 0.34, 0.34));
  // poodle curls
  [[0, 0.3, 0.02, 0.15], [-0.15, 0.26, 0.05, 0.12], [0.15, 0.26, 0.05, 0.12], [-0.08, 0.3, -0.12, 0.12], [0.09, 0.3, -0.12, 0.12], [0, 0.22, 0.17, 0.11], [-0.26, 0.12, 0.08, 0.11], [0.26, 0.12, 0.08, 0.11], [0, 0.14, -0.28, 0.13]]
    .forEach(([x, y, z, r]) => head.add(part(S8, M.cream2, x, y, z, r)));
  // droopy tan ears
  const earL = new THREE.Group(), earR = new THREE.Group(); earL.position.set(-0.3, 0.08, -0.02); earR.position.set(0.3, 0.08, -0.02);
  for (const [e, s] of [[earL, -1], [earR, 1]]) { add(e, part(S8, M.tan, s * 0.04, -0.13, 0, 0.12, 0.22, 0.1, 0, 0, s * 0.15), part(S8, M.tan2, s * 0.06, -0.27, 0.01, 0.1, 0.09, 0.09), part(S8, M.tan, s * 0.02, -0.02, 0.02, 0.1)); head.add(e); }
  // face: muzzle, nose, eyes with highlights, blush
  add(head, part(S, M.cream2, 0, -0.1, 0.27, 0.15, 0.12, 0.12), part(S8, M.nose, 0, -0.06, 0.385, 0.05, 0.04, 0.035),
    part(S8, M.eye, -0.13, 0.01, 0.295, 0.055, 0.065, 0.03), part(S8, M.eye, 0.13, 0.01, 0.295, 0.055, 0.065, 0.03),
    part(S8, M.white, -0.115, 0.03, 0.322, 0.018), part(S8, M.white, 0.145, 0.03, 0.322, 0.018),
    part(G.disc(), M.blush, -0.21, -0.07, 0.25, 0.05, 0.035, 1, 0, -0.6), part(G.disc(), M.blush, 0.21, -0.07, 0.25, 0.05, 0.035, 1, 0, 0.6),
    part(G.box(), M.nose, 0, -0.165, 0.36, 0.06, 0.012, 0.01));
  // black ninja headband with a silver plate and fluttering tails
  add(head, part(G.torus(0.13, 32), M.band, 0, 0.1, 0, 0.35, 0.35, 0.45, Math.PI / 2 - 0.12), part(G.box(), M.silver, 0, 0.13, 0.33, 0.14, 0.07, 0.02, -0.12));
  const crest = part(G.torus(0.25, 16), M.band, 0.012, 0.13, 0.342, 0.022, 0.022, 0.02, 0, 0, 0.6); head.add(crest);
  const band = new THREE.Group(); band.position.set(0, 0.13, -0.33); head.add(band);
  const bt1 = part(G.box(), M.band, -0.06, -0.06, -0.08, 0.045, 0.02, 0.22, -0.5, -0.4, 0), bt2 = part(G.box(), M.band, 0.06, -0.04, -0.09, 0.045, 0.02, 0.25, -0.3, 0.4, 0);
  add(band, part(S8, M.band, 0, 0, 0, 0.05), bt1, bt2);
  const shadow = blobShadow(0.45); root.add(shadow);
  root.userData = { body, legL, legR, armL, armR, head, earL, earR, tail, bt1, bt2, torso, mats: Object.values(M), shadow };
  return root;
}
// a curved slash for the claw and katana
export function makeSlash(color) {
  // a brush crescent: bright at the cutting edge, fading inward, tapered at both tips
  const geo = new THREE.RingGeometry(0.55, 1.35, 28, 5, -0.95, 1.9), ps = geo.attributes.position, cl = new Float32Array(ps.count * 3);
  for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), y = ps.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), u = Math.min(1, Math.max(0, (r - 0.55) / 0.8)), t = Math.min(1, Math.max(0, (a + 0.95) / 1.9)); // clamped: the inner edge can land a hair under 0.55, and a power of a negative number is not a number, which blacked out the screen
    const tip = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.7) * (0.35 + 0.65 * t), edge = Math.pow(u, 2.2) * (u > 0.97 ? 0.6 : 1), k = tip * edge; cl[i * 3] = cl[i * 3 + 1] = cl[i * 3 + 2] = isFinite(k) ? k : 0; }
  geo.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; return m;
}
export function makeStar() {
  const grp = new THREE.Group(), m = own('#dbe9ff', { emissive: '#4a7dbd' });
  const shape = new THREE.Shape(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 0.09 : 0.3, a = i / 8 * Math.PI * 2; if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(r, 0); } shape.closePath();
  const s = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }), m); s.rotation.x = -Math.PI / 2;
  grp.add(s, halo('#9fd4ff', 1.1, 0.7)); grp.userData.spin = s; return grp;
}

/* ============ villagers ============ */
export function makeVillager(kind) { const r = makeVillager0(kind); r.userData.talkKind = kind; return r; }
function makeVillager0(kind) {
  if (kind === 'fumi') return makeFumi();
  if (kind === 'kamo') return makeKamo();
  if (kind === 'tora') return makeTora();
  if (kind === 'kaji') return makeKaji();
  const P = {
    elder: { fur: '#a9a39a', fur2: '#8a847b', robe: '#5b4a7a', robe2: '#3f3358', ear: 'round', h: 1.0, beard: true, staff: true },
    sen: { fur: '#dcd6cc', fur2: '#c2bbb0', robe: '#3e4a5e', robe2: '#2a3242', ear: 'point', h: 1.08, beard: true, staff: true, headband: '#c8a050' },
    gonta: { fur: '#c98d50', fur2: '#a86f3a', robe: '#e9e2d0', robe2: '#c9c0aa', ear: 'round', h: 1.25, wide: 1.3, headband: '#ffffff', apron: true },
    mochi: { fur: '#f1f1f1', fur2: '#e6c79a', robe: '#e97f96', robe2: '#c95f78', ear: 'cat', h: 0.8 },
    tetsu: { fur: '#7c6a58', fur2: '#5f5144', robe: '#3c5a7a', robe2: '#2b425a', ear: 'point', h: 1.2, spear: true, helm: true },
    ume: { owl: true },
    kazane: { fur: '#d9773a', fur2: '#f4eee4', robe: '#f2ead8', robe2: '#b8322a', ear: 'point', h: 1.05, foxTail: true, shrineBell: true },
    tsuru: { crane: true },
    tsubaki: { crane: true, hat: '#d8c08a', scarf: '#5a8a4a' },
    hibiki: { fur: '#8a6a4e', fur2: '#e8d8bc', robe: '#2a3a5a', robe2: '#b8322a', ear: 'round', h: 0.95, wide: 1.25, headband: '#f4f0e6', tanuki: true, bachi: true },
    nagi: { fur: '#8a5a3a', fur2: '#e6c8a0', robe: '#3e6a86', robe2: '#2a4a62', ear: 'round', h: 0.92, hat: '#c8a870', otterTail: true, pole: true },
    kiri: { fur: '#9a8268', fur2: '#e8dcc8', robe: '#8a4a6a', robe2: '#5e3048', ear: 'round', h: 0.88, wide: 1.18, apron: true, tanuki: true },
    tobi: { fur: '#a8865e', fur2: '#f2e8da', robe: '#3e6a5a', robe2: '#2a4a3e', ear: 'round', h: 0.84, headband: '#d8a83a', squirrel: true },
    clanA: { fur: '#8a6a4e', fur2: '#ece0cc', robe: '#b8322a', robe2: '#7a2420', ear: 'round', h: 0.8, squirrel: true },
    clanB: { fur: '#b89a72', fur2: '#f4ead8', robe: '#d8a83a', robe2: '#8a6a2a', ear: 'round', h: 0.78, squirrel: true }
    ,isa: { turtle: true },
    ama: { fur: '#7a5038', fur2: '#e2c49c', robe: '#4a7a6a', robe2: '#2e5248', ear: 'round', h: 0.86, hat: '#c8a870', otterTail: true, pole: true },
    kon: { pfox: '#fbf3e2', s: 0.8, scarf: '#d8483a' }, kiku: { pfox: '#f2e6d0', apron: '#3a6ab8', lamp: '#ffb060' }, tsumugi: { pfox: '#e8e0d4', shawl: '#8a5a8a', cane: true },
    koyomi: { pfox: '#f6eedc', band: '#d8483a' }, fuyu: { pfox: '#eef2f8', scarf: '#4a7ac8', lamp: '#8ab8ff' }
  }[kind];
  if (P && P.turtle) return makeIsa();
  if (P && P.pfox) return makeFoxSpirit(P);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const S = G.sph(14), S8 = G.sph(9);
  if (P.owl) {
    // Ume the owl on her post
    add(body, part(G.cyl(8), mat('#6b4a2e'), 0, 0.6, 0, 0.14, 1.2, 0.14), part(S, mat('#8d6a4a'), 0, 1.45, 0, 0.32, 0.36, 0.3), part(S, mat('#e8d8bb'), 0, 1.4, 0.12, 0.22, 0.26, 0.2),
      part(S8, mat('#ffffff'), -0.12, 1.62, 0.22, 0.1), part(S8, mat('#ffffff'), 0.12, 1.62, 0.22, 0.1), part(S8, mat('#1a1410'), -0.12, 1.62, 0.3, 0.05), part(S8, mat('#1a1410'), 0.12, 1.62, 0.3, 0.05),
      part(G.cone(6), mat('#e0a23a'), 0, 1.53, 0.3, 0.04, 0.09, 0.04, Math.PI / 2 + 0.3), part(G.cone(6), mat('#8d6a4a'), -0.2, 1.82, 0, 0.06, 0.14, 0.06, 0, 0, 0.3), part(G.cone(6), mat('#8d6a4a'), 0.2, 1.82, 0, 0.06, 0.14, 0.06, 0, 0, -0.3),
      part(S8, mat('#6e4f33'), -0.3, 1.42, -0.02, 0.1, 0.25, 0.18), part(S8, mat('#6e4f33'), 0.3, 1.42, -0.02, 0.1, 0.25, 0.18));
    root.add(blobShadow(0.4)); root.userData = { body, head: null, h: 2 }; return root;
  }
  if (P.crane) {
    // Tsuru the old crane, keeping watch on the cliffs
    const wh = mat('#f4f2ee'), bk = mat('#1d1d24'), lg = mat('#3a3a40');
    for (const s of [-1, 1]) add(body, part(G.cyl(6), lg, s * 0.09, 0.45, 0, 0.025, 0.9, 0.025));
    add(body, part(S, wh, 0, 1.05, -0.05, 0.3, 0.26, 0.42, -0.25), part(S8, bk, 0, 1.0, -0.42, 0.22, 0.12, 0.2, 0.3),
      part(G.cyl(8), bk, 0, 1.42, 0.14, 0.05, 0.7, 0.05, 0.25), part(S8, wh, 0, 1.78, 0.24, 0.1, 0.1, 0.12), part(S8, mat('#d0262a'), 0, 1.86, 0.22, 0.06, 0.03, 0.06),
      part(G.cone(6), mat('#8a8a6a'), 0, 1.76, 0.42, 0.025, 0.28, 0.025, Math.PI / 2), part(S8, mat('#120d0d'), -0.06, 1.8, 0.31, 0.02), part(S8, mat('#120d0d'), 0.06, 1.8, 0.31, 0.02));
    for (const s of [-1, 1]) body.add(part(S8, mat('#e9e6e0'), s * 0.26, 1.08, -0.08, 0.06, 0.2, 0.38, 0.1, 0, s * 0.2));
    if (P.hat) add(body, part(G.cone(16), mat(P.hat), 0, 2.0, 0.24, 0.3, 0.16, 0.3), part(G.torus(0.1, 20), mat('#8a6a3a'), 0, 1.93, 0.24, 0.17, 0.17, 0.3, Math.PI / 2));
    if (P.scarf) add(body, part(G.torus(0.3, 20), mat(P.scarf), 0, 1.28, 0.08, 0.13, 0.13, 0.2, Math.PI / 2 - 0.4), part(G.box(), mat(P.scarf), 0.06, 1.1, 0.16, 0.08, 0.26, 0.03, 0.2));
    root.add(blobShadow(0.45)); root.userData = { body, head: null, h: 2 }; return root;
  }
  const w = P.wide || 1, h = P.h;
  const robe = mat(P.robe), robe2 = mat(P.robe2), fur = mat(P.fur), fur2 = mat(P.fur2);
  add(body, part(G.cone(14), robe, 0, 0.36 * h, 0, 0.36 * w, 0.75 * h, 0.32 * w), part(S, robe2, 0, 0.62 * h, 0, 0.26 * w, 0.22 * h, 0.23 * w),
    part(G.torus(0.25), robe2, 0, 0.48 * h, 0, 0.24 * w, 0.24 * w, 0.5, Math.PI / 2));
  for (const s of [-1, 1]) body.add(part(S8, robe, s * 0.3 * w, 0.55 * h, 0.04, 0.1, 0.16, 0.1, 0, 0, s * 0.4), part(S8, fur, s * 0.36 * w, 0.42 * h, 0.08, 0.075));
  const head = new THREE.Group(); head.position.y = 0.95 * h; body.add(head);
  add(head, part(S, fur, 0, 0, 0, 0.3 * w, 0.28, 0.28), part(S8, fur2, 0, -0.08, 0.22, 0.13, 0.1, 0.1), part(S8, mat('#1b1414'), 0, -0.04, 0.32, 0.04, 0.035, 0.03),
    part(S8, mat('#120d0d'), -0.11, 0.03, 0.245, 0.045, 0.05, 0.025), part(S8, mat('#120d0d'), 0.11, 0.03, 0.245, 0.045, 0.05, 0.025),
    part(S8, new THREE.MeshBasicMaterial({ color: '#fff' }), -0.1, 0.045, 0.266, 0.014), part(S8, new THREE.MeshBasicMaterial({ color: '#fff' }), 0.12, 0.045, 0.266, 0.014));
  // Version 48.8: the eyes are marked so they can blink and show feelings, and a small mouth shows only while this villager talks
  head.children.slice(-4).forEach(o => { o.userData.eye = true; });
  const mouth = new THREE.Group(); mouth.position.set(0, -0.135, 0.252); mouth.scale.set(1, 0.01, 1); mouth.visible = false; head.add(mouth);
  mouth.add(part(S8, mat('#3a1214'), 0, -0.012, 0, 0.055, 0.035, 0.03), part(S8, mat('#d86a74'), 0, -0.03, 0.012, 0.03, 0.014, 0.02));
  for (const s of [-1, 1]) {
    let ear = null;
    if (P.ear === 'round') head.add(ear = part(S8, fur2, s * 0.24 * w, 0.22, -0.02, 0.1, 0.1, 0.06));
    else if (P.ear === 'cat' || P.ear === 'point') head.add(ear = part(G.cone(4), fur2, s * 0.17 * w, 0.29, 0, 0.09, 0.2, 0.07, 0, 0, -s * 0.25));
    if (ear) ear.userData.ear = s; // Version 49.2: ears twitch and settle
  }
  if (P.beard) add(head, part(G.cone(8), mat('#f2efe8'), 0, -0.25, 0.16, 0.13, 0.32, 0.1, Math.PI), part(S8, mat('#f2efe8'), -0.15, 0.13, 0.22, 0.08, 0.025, 0.03, 0, 0, 0.2), part(S8, mat('#f2efe8'), 0.15, 0.13, 0.22, 0.08, 0.025, 0.03, 0, 0, -0.2));
  if (P.headband) head.add(part(G.torus(0.12, 24), mat(P.headband), 0, 0.1, 0, 0.29 * w, 0.29 * w, 0.4, Math.PI / 2 - 0.15));
  if (P.bachi) for (const s of [-1, 1]) body.add(part(G.cyl(6), mat('#c8a070'), s * 0.4 * w, 0.62 * h, 0.2, 0.025, 0.5, 0.025, 0.9, 0, -s * 0.5));
  if (P.apron) body.add(part(G.box(), mat('#ffffff'), 0, 0.35 * h, 0.27, 0.42, 0.45 * h, 0.03, -0.18));
  if (P.helm) add(head, part(S, mat('#2c3e52'), 0, 0.1, -0.02, 0.32, 0.22, 0.31), part(G.box(), mat('#c9a13a'), 0, 0.27, 0.12, 0.05, 0.16, 0.05, -0.4));
  if (P.staff) body.add(part(G.cyl(6), mat('#6b4a2e'), 0.4, 0.6 * h, 0.12, 0.03, 1.4 * h, 0.03), part(S8, mat('#7fd0c8', { emissive: '#225e58' }), 0.4, 1.32 * h, 0.12, 0.07));
  // Version 48.2: Old Master Sen still carries the wide straw hat he wore as young Sen in every memory, slung on his back
  if (kind === 'sen') { const straw = mat('#d8c08a'); body.add(part(G.cone(20), straw, 0, 0.68 * h, -0.4, 0.4, 0.15, 0.4, -1.45, 0, 0), part(G.cyl(12), straw, 0, 0.62 * h, -0.35, 0.18, 0.05, 0.18, -1.45, 0, 0), part(G.torus(0.2, 16), mat('#6b4a2e'), 0, 0.98 * h, 0.0, 0.17, 0.17, 0.4, 1.15, 0, 0)); }
  const tailG = new THREE.Group(); tailG.position.set(0, 0.3 * h, -0.3); tailG.userData.tailPivot = true; body.add(tailG); const tadd = (...ps) => { for (const p of ps) { p.position.sub(tailG.position); tailG.add(p); } }; // Version 49.2: one pivot so a tail can sway
  if (P.foxTail) { const t = part(S, fur, 0, 0.35 * h, -0.38, 0.17, 0.17, 0.42, 0.7); tadd(t, part(S8, fur2, 0, 0.12 * h, -0.62, 0.1, 0.1, 0.14, 0.7)); }
  if (P.shrineBell) body.add(part(G.cyl(6), mat('#b8322a'), -0.4, 0.62 * h, 0.12, 0.025, 1.3 * h, 0.025), part(S8, mat('#e0b048', { metalness: 0.6, roughness: 0.3 }), -0.4, 1.3 * h, 0.12, 0.08));
  if (P.hat) { head.add(part(G.cone(16), mat(P.hat), 0, 0.3, 0, 0.5, 0.26, 0.5), part(G.cyl(16), mat('#8a6a3a'), 0, 0.18, 0, 0.5, 0.025, 0.5), part(G.torus(0.1, 20), mat('#b8322a'), 0, 0.2, 0, 0.27, 0.27, 0.3, Math.PI / 2)); }
  if (P.otterTail) { for (let i = 0; i < 4; i++) tadd(part(S8, fur, 0, 0.12 * h + i * 0.02, -0.34 - i * 0.16, 0.14 - i * 0.025, 0.1 - i * 0.015, 0.14)); add(head, part(S8, fur2, -0.07, -0.06, 0.25, 0.08, 0.06, 0.05), part(S8, fur2, 0.07, -0.06, 0.25, 0.08, 0.06, 0.05)); }
  if (P.tanuki) { // a tanuki's dark eye mask and a round, ringed tail
    const dk = mat('#3a2e28'); for (const s of [-1, 1]) head.add(part(S8, dk, s * 0.11, 0.025, 0.226, 0.1, 0.075, 0.04, 0, 0, s * 0.35));
    for (const s of [-1, 1]) head.add(part(S8, new THREE.MeshBasicMaterial({ color: '#fff' }), s * 0.1, 0.045, 0.27, 0.016));
    for (let i = 0; i < 4; i++) tadd(part(S8, i % 2 ? dk : fur, 0, 0.2 * h + i * 0.03, -0.36 - i * 0.12, 0.17 - i * 0.012, 0.17 - i * 0.012, 0.11));
    body.add(part(G.cyl(10), mat('#c8b090'), -0.36 * w, 0.5 * h, 0.2, 0.2, 0.03, 0.2), part(G.cyl(8), mat('#f4efe4'), -0.36 * w, 0.56 * h, 0.2, 0.06, 0.07, 0.06)); }
  if (P.squirrel) { // a flying squirrel: big round eyes, gliding flaps of fur from wrist to ankle, and a wide flat tail that curls up behind
    for (const sx of [-1, 1]) { head.add(part(S8, new THREE.MeshBasicMaterial({ color: '#fff' }), sx * 0.1, 0.05, 0.272, 0.02)); body.add(part(S, fur, sx * 0.3 * w, 0.42 * h, -0.02, 0.05, 0.3 * h, 0.2, 0, 0, sx * 0.25)); }
    for (let i = 0; i < 5; i++) tadd(part(S8, i === 4 ? fur2 : fur, 0, 0.25 * h + i * 0.13, -0.32 - Math.sin(i * 0.6) * 0.18, 0.2 - i * 0.012, 0.14, 0.08)); }
  if (P.pole) body.add(part(G.cyl(6), mat('#8a6a42'), 0.42, 1.0 * h, 0.14, 0.03, 2.6 * h, 0.03, 0.08));
  if (P.spear) body.add(part(G.cyl(6), mat('#6b4a2e'), 0.42, 0.8 * h, 0.1, 0.03, 1.9 * h, 0.03), part(G.cone(4), mat('#c8d0da'), 0.42, 1.8 * h, 0.1, 0.06, 0.25, 0.04));
  root.add(blobShadow(0.5 * w));
  root.userData = { body, head, mouth, h: 1.3 * h, tail: tailG.children.length ? tailG : null }; return root;
}

/* ============ foes ============ */
export function makeWisp() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 1.0;
  const m = own('#b9c8ff', { emissive: '#4a3d9a', transparent: true, opacity: 0.92 });
  add(body, part(G.sph(14), m, 0, 0, 0, 0.42, 0.4, 0.42), part(G.cone(10), m, 0, -0.45, -0.05, 0.3, 0.6, 0.3, Math.PI - 0.25),
    part(G.sph(8), mat('#1c1440'), -0.13, 0.06, 0.36, 0.07, 0.09, 0.04), part(G.sph(8), mat('#1c1440'), 0.13, 0.06, 0.36, 0.07, 0.09, 0.04), part(G.box(), mat('#1c1440'), 0, -0.1, 0.39, 0.12, 0.02, 0.01));
  const h = halo('#8f7dff', 2.2, 0.55); body.add(h);
  root.add(blobShadow(0.45)); root.userData = { body, mats: [m], r: 0.5, hy: 1 }; return root;
}
function wingGeo(span, chord) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, span, 0, 0, 0, 0, -chord, span * 0.6, 0, -chord * 0.5], 3));
  g.setIndex([0, 1, 2, 2, 1, 3]); g.computeVertexNormals(); return g;
}
export function makeCrow() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 1.6;
  const k = mat('#1d1d2a'), k2 = mat('#2c2c42');
  add(body, part(G.sph(12), k, 0, 0, 0, 0.22, 0.2, 0.4), part(G.sph(10), k2, 0, 0.12, 0.3, 0.16), part(G.cone(6), mat('#e7b53c'), 0, 0.1, 0.5, 0.05, 0.16, 0.05, Math.PI / 2),
    part(G.sph(6), new THREE.MeshBasicMaterial({ color: '#ff4a3a' }), -0.08, 0.17, 0.42, 0.03), part(G.sph(6), new THREE.MeshBasicMaterial({ color: '#ff4a3a' }), 0.08, 0.17, 0.42, 0.03),
    part(G.cone(4), k, 0, 0.02, -0.45, 0.12, 0.3, 0.04, -Math.PI / 2));
  const wm = new THREE.MeshStandardMaterial({ color: '#23233a', roughness: 0.7, side: THREE.DoubleSide });
  const wl = new THREE.Mesh(wingGeo(-0.9, 0.5), wm), wr = new THREE.Mesh(wingGeo(0.9, 0.5), wm); wl.position.set(-0.12, 0.05, 0.1); wr.position.set(0.12, 0.05, 0.1);
  body.add(wl, wr);
  const sh = blobShadow(0.5); root.add(sh);
  root.userData = { body, wl, wr, r: 0.5, hy: 1.6, shadow: sh }; return root;
}
export function makeLantern() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const st = mat('#8a8f99'), st2 = mat('#6c717c');
  add(body, part(G.box(), st2, 0, 0.15, 0, 0.9, 0.3, 0.9), part(G.cyl(8), st, 0, 0.6, 0, 0.18, 0.7, 0.18), part(G.box(), st2, 0, 1.0, 0, 0.75, 0.12, 0.75),
    part(G.box(), st, 0, 1.35, 0, 0.6, 0.55, 0.6), part(G.cone(4), st2, 0, 1.9, 0, 0.75, 0.5, 0.75, 0, Math.PI / 4), part(G.sph(8), st, 0, 2.2, 0, 0.1));
  const fireM = own('#ffb347', { emissive: '#ff6a1a' });
  const win = part(G.box(), fireM, 0, 1.35, 0.27, 0.36, 0.3, 0.08); body.add(win);
  const eye = part(G.sph(8), new THREE.MeshBasicMaterial({ color: '#2a0a05' }), 0, 1.36, 0.32, 0.07, 0.07, 0.03); body.add(eye);
  const h = halo('#ff8a3a', 2.4, 0.6); h.position.set(0, 1.35, 0.3); body.add(h);
  root.add(blobShadow(0.7)); root.userData = { body, fireM, halo: h, r: 0.6, hy: 1.3, mats: [fireM] }; return root;
}

/* ============ Emberfang, the great dragon ============ */
/* ---- sculpting helpers: one continuous skinned body for necks and tails, and shaped heads ---- */
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gss = (x, w) => Math.exp(-(x / w) * (x / w));
// a smooth tapered tube through the bone joints, weighted so it bends at each joint like real flesh
function skinTube(bones, start, end, rx, ry, mat, o) {
  o = o || {}; const n = bones.length, J = bones.map(b => b.getWorldPosition(new THREE.Vector3()));
  const inv = new THREE.Matrix4().copy(o.space.matrixWorld).invert(); J.forEach(p => p.applyMatrix4(inv));
  const pts = [start.clone(), ...J, end.clone()], N = pts.length, curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const R = o.rings || 44, K = o.seg || 22, off = o.off || 0;
  const pos = [], nrm = [], si = [], sw = [], idx = [];
  const X = new THREE.Vector3(1, 0, 0), side = new THREE.Vector3(), dors = new THREE.Vector3(), c = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= R; i++) {
    const s = i / R; curve.getPoint(s, c); curve.getTangent(s, t);
    side.copy(X).addScaledVector(t, -t.dot(X)).normalize(); dors.crossVectors(t, side); if (o.flip) dors.negate();
    const segF = s * (N - 1), k0 = Math.min(N - 2, Math.floor(segF)), f = segF - k0;
    const rxx = (rx[k0] + (rx[k0 + 1] - rx[k0]) * f), ryy = (ry[k0] + (ry[k0 + 1] - ry[k0]) * f);
    const cap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (s - 0.94) / 0.06), 2))) * Math.min(1, 0.35 + s / 0.06 * 0.65);
    const mus = 1 + Math.sin(s * 37) * 0.025;
    const u = segF - 1, v = u - 0.5; let a = Math.floor(v), w = sstep(0, 1, v - a);
    let b0 = a, b1 = a + 1; if (a < 0) { b0 = b1 = 0; w = 0; } if (a >= n - 1) { b0 = b1 = n - 1; w = 0; }
    for (let j = 0; j <= K; j++) {
      const an = j / K * Math.PI * 2, ca = Math.cos(an), sa = Math.sin(an);
      const px = c.x + (side.x * ca * rxx + dors.x * (sa * ryy + off * ryy)) * cap * mus, py = c.y + (side.y * ca * rxx + dors.y * (sa * ryy + off * ryy)) * cap * mus, pz = c.z + (side.z * ca * rxx + dors.z * (sa * ryy + off * ryy)) * cap * mus;
      pos.push(px, py, pz); nrm.push(side.x * ca + dors.x * sa, side.y * ca + dors.y * sa, side.z * ca + dors.z * sa);
      si.push(b0, b1, 0, 0); sw.push(1 - w, w, 0, 0);
    }
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < K; j++) { const a0 = i * (K + 1) + j, a1 = a0 + K + 1; idx.push(a0, a1, a0 + 1, a1, a1 + 1, a0 + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx);
  g.computeVertexNormals();
  // keep the faces pointing outward
  const p0 = new THREE.Vector3().fromBufferAttribute(g.attributes.position, (R >> 1) * (K + 1)), n0 = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, (R >> 1) * (K + 1)); curve.getPoint(0.5, c);
  if (n0.dot(p0.sub(c)) < 0) { for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; } g.setIndex(idx); g.computeVertexNormals(); }
  const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.userData.sculpt = true;
  o.space.add(m); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones), m.matrixWorld);
  return m;
}
function sculpt(seg, fn) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
// the dragon's skull: a long wedge with cheekbones, a heavy brow, a nasal ridge and flared nostrils
function skullW(t) { return (0.55 + 0.12 * gss(t - 0.33, 0.18)) * (1 - 0.66 * sstep(0.4, 1, t)); }
function skullGeo(seg) {
  return sculpt(seg, v => {
    const t = (v.z + 1) / 2, ax = Math.abs(v.x), up = Math.max(0, v.y);
    const hT = 0.5 * (1 - 0.5 * sstep(0.35, 1, t)), hB = 0.3 * (1 - 0.45 * sstep(0.3, 1, t));
    let X = v.x * skullW(t), Y = v.y > 0 ? v.y * hT : v.y * hB;
    Y += 0.13 * gss(t - 0.56, 0.07) * sstep(0.25, 0.75, ax) * up;            // brow ridge over each eye
    X -= Math.sign(v.x) * 0.05 * gss(t - 0.6, 0.06) * gss(v.y - 0.3, 0.25);    // eye socket
    Y += 0.035 * gss(v.x, 0.18) * up * sstep(0.55, 1, t);                     // nasal ridge
    Y += 0.05 * gss(t - 0.93, 0.04) * gss(ax - 0.5, 0.2) * up;                // nostril flares
    X += Math.sign(v.x) * 0.06 * gss(t - 0.36, 0.1) * gss(v.y + 0.1, 0.35);   // cheekbones
    Y -= 0.06 * gss(t - 0.15, 0.12) * gss(v.x, 0.3) * up;                     // a dip between the horns
    v.set(X, Y + 0.06 + 0.02 * t, -0.55 + t * 2.05);
  });
}
function jawGeo(seg) {
  return sculpt(seg, v => {
    const t = (v.z + 1) / 2, w = (0.47 + 0.05 * gss(t - 0.25, 0.15)) * (1 - 0.62 * sstep(0.35, 1, t));
    let Y = v.y > 0 ? v.y * 0.05 : v.y * 0.21 * (1 - 0.45 * sstep(0.2, 1, t));
    Y -= 0.05 * gss(t - 0.97, 0.05) * Math.max(0, -v.y);                     // a little chin
    v.set(v.x * w, Y - 0.1, -0.25 + t * 1.65);
  });
}
// a reptile thigh: a teardrop with a muscle bulge
// the shin: thick under the knee, tapering to a slim ankle that leans forward into the foot
function shinGeo(seg) { return sculpt(seg, v => { const t = (v.y + 1) / 2; const w = 0.12 + 0.15 * t + 0.05 * gss(t - 0.85, 0.12); v.set(v.x * w, -1.34 + t * 1.0, v.z * w * 1.1 + 0.06 + (1 - t) * 0.16 + 0.04 * gss(t - 0.2, 0.15) * (v.z < 0 ? 1 : 0)); }); }
function thighGeo(seg) { return sculpt(seg, v => { const t = (v.y + 1) / 2; const w = 0.22 + 0.17 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.8); v.set(v.x * w * 0.85, -1.0 + t * 1.45, v.z * w * 1.25 + 0.08 * gss(t - 0.55, 0.22) * (v.z > 0 ? 1 : 0.3)); }); }

export function makeDragon() {
  const C = { hide: '#5b1d22', hide2: '#7a2a2b', belly: '#e0894a', bone: '#efe2c4', dark: '#2a0d10', wing: '#6a1f26' };
  const M = {}; for (const k in C) M[k] = own(C[k]);
  M.eye = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.15, 0.25) });
  M.gem = own('#ff8a3a', { emissive: '#ff4d10', emissiveIntensity: 1.4 });
  M.mouth = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.7, 0.15) });
  M.wingM = rimify(new THREE.MeshStandardMaterial({ color: C.wing, roughness: 0.6, side: THREE.DoubleSide, emissive: '#3a0806', emissiveIntensity: 0.6 }), { k: 1.4 });
  M.claw = own('#1c1416', { roughness: 0.3 });
  M.skin = own(C.hide); M.skin.userData.tp = 0.7; M.skin2 = own(C.hide2); M.skin2.userData.tp = 0.75; M.bellyS = own(C.belly); M.bellyS.userData.tp = 0.6;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 2.1;
  const S = G.sph(30), S8 = G.sph(18);
  // torso, belly plates, spine ridge
  const torso = new THREE.Mesh(sculpt(56, v => {
    const t = (v.z + 1) / 2, w = (1.12 + 0.3 * gss(t - 0.68, 0.22) + 0.06 * gss(t - 0.25, 0.12)) * (1 - 0.45 * sstep(0.82, 1, t)) * (1 - 0.5 * sstep(0.12, 0, t));
    const up = v.y > 0, hT = 1.02 + 0.16 * gss(t - 0.72, 0.16) - 0.12 * sstep(0.5, 0, t), hB = 0.95 + 0.12 * gss(t - 0.55, 0.25);
    let Y = up ? v.y * hT : v.y * hB; Y += 0.05 * Math.sin(t * 40) * gss(t - 0.5, 0.22) * Math.max(0, 0.6 - Math.abs(v.y)) * 0.6; // ribs
    v.set(v.x * w, Y, -2.4 + t * 4.7);
  }), M.skin); torso.userData.sculpt = true;
  add(body, torso, part(S, M.belly, 0, -0.52, 0.55, 1.0, 0.62, 1.55));
  for (let i = 0; i < 6; i++) body.add(part(G.cone(6), M.bone, 0, 1.2 - i * 0.05, 1.3 - i * 0.6, 0.16, 0.5 - i * 0.03, 0.16, -0.3));
  for (let i = 0; i < 7; i++) body.add(part(G.cyl(16), M.belly, 0, -1.0 + i * 0.02, 1.5 - i * 0.42, 0.55 - i * 0.03, 0.05, 0.2, 0.12, 0, 0));
  // a double row of back plates and armoured shoulders
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) body.add(part(G.cone(8), M.bone, s * 0.32, 1.05 - i * 0.05, 1.5 - i * 0.55, 0.11, 0.42 - Math.abs(i - 3) * 0.04, 0.2, -0.35, 0, s * 0.35));
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) body.add(part(G.cone(6), M.bone, s * (1.2 + i * 0.08), 0.75, 1.5 - i * 0.35, 0.07, 0.32, 0.07, -0.5, 0, s * 0.6)); }
  // the heart gem in its chest: the weak point
  const gem = part(G.oct(), M.gem, 0, 0.1, 2.05, 0.32, 0.42, 0.22); body.add(gem);
  const gemHalo = halo('#ff7a2a', 3.2, 0.0); gemHalo.position.set(0, 0.1, 2.25); body.add(gemHalo);
  // neck and head: bones under one continuous skinned neck
  const neck = new THREE.Bone(); neck.position.set(0, 0.6, 1.9); body.add(neck);
  const nk = [];
  for (let i = 0; i < 4; i++) { const s = new THREE.Bone(); s.position.set(0, 0.42, 0.38); (i ? nk[i - 1] : neck).add(s); s.add(part(G.cone(8), M.bone, 0, 0.44 - i * 0.03, -0.36, 0.055, 0.34 - i * 0.02, 0.055, -1.15)); nk.push(s); }
  const head = new THREE.Bone(); head.position.set(0, 0.35, 0.45); nk[3].add(head);
  const skull = new THREE.Mesh(skullGeo(48), M.skin); skull.userData.sculpt = true; head.add(skull);
  add(head, part(S8, M.dark, -0.1, 0.18, 1.37, 0.04, 0.03, 0.06), part(S8, M.dark, 0.1, 0.18, 1.37, 0.04, 0.03, 0.06),
    part(S8, M.eye, -0.405, 0.3, 0.6, 0.1, 0.075, 0.12, 0, -0.35), part(S8, M.eye, 0.405, 0.3, 0.6, 0.1, 0.075, 0.12, 0, 0.35), part(S8, M.dark, -0.43, 0.3, 0.63, 0.03, 0.07, 0.05, 0, -0.35), part(S8, M.dark, 0.43, 0.3, 0.63, 0.03, 0.07, 0.05, 0, 0.35),
    part(G.cone(6), M.bone, 0, 0.36, 1.12, 0.05, 0.2, 0.05, 0.9));
  for (const s of [-1, 1]) {
    const horn = new THREE.Group(); horn.position.set(s * 0.3, 0.45, 0.0); horn.rotation.set(-1.0, 0, s * 0.35); head.add(horn);
    add(horn, part(G.cone(10), M.bone, 0, 0.45, 0, 0.13, 0.9, 0.13), part(G.cone(8), M.bone, 0, 1.0, -0.15, 0.08, 0.5, 0.08, -0.5));
    head.add(part(G.cone(6), M.bone, s * 0.56, -0.02, 0.18, 0.06, 0.38, 0.06, 0, 0, s * 1.4));
    // upper teeth along the lip line, bigger fangs at the front
    for (let i = 0; i < 6; i++) { const z = 0.5 + i * 0.16, tt = (z + 0.55) / 2.05, w = skullW(tt) * 0.86, big = i === 4 ? 1.7 : 1; head.add(part(G.cone(5), M.bone, s * w, -0.08, z, 0.028 * big, 0.11 * big, 0.028 * big, Math.PI)); }
  }
  const jaw = new THREE.Bone(); jaw.position.set(0, -0.12, 0.15); head.add(jaw);
  const jm = new THREE.Mesh(jawGeo(40), M.skin2); jm.userData.sculpt = true; jaw.add(jm);
  jaw.add(part(S8, M.mouth, 0, -0.06, 0.55, 0.3, 0.04, 0.62));
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = 0.35 + i * 0.17, tt = (z + 0.25) / 1.65, w = (0.47 + 0.05 * gss(tt - 0.25, 0.15)) * (1 - 0.62 * sstep(0.35, 1, tt)) * 0.84, big = i === 4 ? 1.6 : 1; jaw.add(part(G.cone(5), M.bone, s * w, -0.04, z, 0.026 * big, 0.1 * big, 0.026 * big)); }
  const mouthGlow = halo('#ff7a2a', 1.8, 0); mouthGlow.position.set(0, 0, 1.3); head.add(mouthGlow);
  for (const s of [-1, 1]) { const eg = halo('#ffc84a', 0.15, 0.2); eg.position.set(s * 0.44, 0.3, 0.62); head.add(eg); }
  // a frill of spines behind the jaw
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) head.add(part(G.cone(6), M.bone, s * (0.45 + i * 0.05), -0.1 - i * 0.08, -0.1 - i * 0.12, 0.05, 0.35 - i * 0.05, 0.05, -1.2, 0, s * (1.1 + i * 0.15)));
  // wings
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 1.1, 0.9, 0.4); body.add(w);
    const arm = new THREE.Group(); w.add(arm);
    const bone = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B); const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, L, 8), M.skin); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m; };
    arm.add(bone([0, 0, 0], [s * 3, 0, 0], 0.17, 0.1), bone([s * 3, 0, 0], [s * 5.3, 0.7, -1.1], 0.1, 0.04), bone([s * 3, 0, 0], [s * 4.2, 0, -2.3], 0.07, 0.025), bone([s * 3, 0, 0], [s * 2.6, 0, -2.9], 0.07, 0.025), bone([s * 3, 0, 0], [s * 1, 0, -2.4], 0.06, 0.02));
    arm.add(part(S8, M.skin, s * 3, 0, 0, 0.16), part(G.cone(5), M.bone, s * 3.05, 0.18, 0.05, 0.05, 0.3, 0.05, 0, 0, -s * 0.4));
    const tip = new THREE.Group(); tip.position.set(s * 3, 0, 0); arm.add(tip);
    tip.add(part(G.cone(5), M.bone, s * 2.5, 0.75, -0.9, 0.06, 0.36, 0.06, 0, 0, -s * 1.2));
    const memb = new THREE.BufferGeometry();
    // the trailing edge scallops in between the finger bones
    const P = [0, 0, 0, s * 3, 0, 0, s * 5.3, 0.7, -1.1, s * 4.2, 0, -2.3, s * 2.6, 0, -2.9, s * 1, 0, -2.4, 0, 0, -1.8, s * 4.25, 0.25, -1.45, s * 3.2, 0, -2.25, s * 1.65, 0, -2.25, s * 0.45, 0, -1.85];
    memb.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); memb.setIndex([1, 2, 7, 1, 7, 3, 1, 3, 8, 1, 8, 4, 1, 4, 9, 1, 9, 5, 0, 1, 5, 0, 5, 10, 0, 10, 6]); memb.computeVertexNormals();
    arm.add(new THREE.Mesh(memb, M.wingM));
    wings.push({ w, arm, s });
  }
  // legs with claws
  const legs = [];
  for (const [x, z] of [[-1, 1.2], [1, 1.2], [-1.1, -1.1], [1.1, -1.1]]) {
    const l = new THREE.Group(); l.position.set(x, -0.6, z); body.add(l);
    const th = new THREE.Mesh(thighGeo(28), M.skin2); th.position.set(0, 0.45, 0); th.userData.sculpt = true; l.add(th);
    const sh = new THREE.Mesh(shinGeo(20), M.skin2); sh.userData.sculpt = true; l.add(sh);
    add(l, part(S8, M.skin2, 0, -1.33, 0.32, 0.26, 0.11, 0.34));
    for (let i = 0; i < 3; i++) l.add(part(S8, M.skin2, (i - 1) * 0.16, -1.36, 0.56, 0.075, 0.07, 0.15));
    for (let i = 0; i < 3; i++) l.add(part(G.cone(8), M.claw, (i - 1) * 0.17, -1.38, 0.68, 0.06, 0.3, 0.06, Math.PI / 2 + 0.25));
    l.add(part(G.cone(6), M.bone, 0, -0.5, -0.35, 0.06, 0.3, 0.06, -2.2));
    legs.push(l);
  }
  // tail: bones under one continuous skinned tail
  const tail = []; let prev = body;
  for (let i = 0; i < 7; i++) { const s = new THREE.Bone(); s.position.set(0, i ? 0 : -0.2, i ? -0.75 : -2.0); prev.add(s); if (i < 6) s.add(part(G.cone(5), M.bone, 0, 0.42 - i * 0.055, -0.2, 0.08, 0.3, 0.08, -0.6)); tail.push(s); prev = s; }
  prev.add(part(G.cone(6), M.bone, 0, 0, -0.6, 0.28, 0.7, 0.12, -Math.PI / 2));
  // skin the neck and tail once every bone is in place
  root.updateMatrixWorld(true);
  const nb = [neck, ...nk, head];
  skinTube(nb, new THREE.Vector3(0, 0.15, 1.2), new THREE.Vector3(0, 2.74, 4.2), [0.7, 0.62, 0.56, 0.5, 0.46, 0.43, 0.4, 0.3], [0.66, 0.58, 0.52, 0.47, 0.43, 0.4, 0.34, 0.26], M.skin, { space: body });
  skinTube(nb, new THREE.Vector3(0, 0.1, 1.3), new THREE.Vector3(0, 2.52, 4.05), [0.44, 0.4, 0.36, 0.32, 0.29, 0.27, 0.24, 0.16], [0.4, 0.37, 0.33, 0.3, 0.27, 0.25, 0.22, 0.14], M.bellyS, { space: body, off: -0.85 }).userData.belly = true;
  skinTube(tail, new THREE.Vector3(0, 0.05, -1.3), new THREE.Vector3(0, -0.2, -7.3), [0.78, 0.62, 0.55, 0.47, 0.39, 0.31, 0.23, 0.15, 0.06], [0.7, 0.56, 0.49, 0.42, 0.35, 0.28, 0.21, 0.13, 0.05], M.skin, { space: body });
  const sh = blobShadow(3.4); root.add(sh);
  root.userData = { body, neck, nk, head, jaw, wings, legs, tail, gem, gemHalo, mouthGlow, mats: Object.values(M).filter(m => m.isMeshStandardMaterial), shadow: sh };
  return root;
}

/* ============ Kurogumo, the Storm Shogun ============ */
// a towering armoured warlord whose legs are a churning storm cloud; the crystal in his crest is the only weak point
export function makeShogun() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 1.4;
  const M = {
    armor: own('#1e2436', { roughness: 0.38, metalness: 0.55 }), armor2: own('#2c3550', { roughness: 0.45, metalness: 0.4 }),
    lace: own('#4a58c8', { roughness: 0.6, emissive: '#141a5a' }), gold: own('#d9a53a', { roughness: 0.28, metalness: 0.9 }),
    mask: own('#5a1a24', { roughness: 0.4, metalness: 0.2 }), cloth: own('#141826', { roughness: 0.9 }), cloud: own('#2a2e44', { roughness: 1, transparent: true, opacity: 0.92 })
  };
  const S = G.sph(16), S8 = G.sph(10), B = G.box();
  // the storm he stands on
  const cloud = new THREE.Group(); body.add(cloud);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; cloud.add(part(S8, M.cloud, Math.cos(a) * 0.9, -0.7 - (i % 3) * 0.18, Math.sin(a) * 0.9, 0.75 + (i % 2) * 0.2, 0.55, 0.75)); }
  cloud.add(part(S, M.cloud, 0, -0.3, 0, 1.25, 0.8, 1.25));
  const cHalo = halo('#7f8cff', 5, 0.35); cHalo.position.y = -0.6; cloud.add(cHalo);
  // skirt of lacquered plates (kusazuri)
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, p = part(B, i % 2 ? M.armor : M.armor2, Math.sin(a) * 0.85, 0.35, Math.cos(a) * 0.85, 0.62, 0.9, 0.08, 0.18, a, 0); p.rotation.order = 'YXZ'; p.rotation.set(-0.22, a, 0); body.add(p);
    body.add(part(B, M.lace, Math.sin(a) * 0.9, 0.55, Math.cos(a) * 0.9, 0.6, 0.04, 0.09, 0, a, 0)); }
  // chest armour (do) with laced rows and a gold storm crest
  add(body, part(S, M.armor, 0, 1.45, 0, 0.95, 0.9, 0.7), part(B, M.armor2, 0, 1.1, 0.02, 1.7, 0.55, 1.2));
  for (let r = 0; r < 4; r++) body.add(part(B, M.lace, 0, 0.95 + r * 0.24, 0.62 - r * 0.03, 1.5 - r * 0.05, 0.035, 0.05));
  body.add(part(G.torus(0.12, 20), M.gold, 0, 1.6, 0.66, 0.22, 0.22, 0.3), part(G.oct(), M.gold, 0, 1.6, 0.7, 0.08, 0.14, 0.04));
  // great shoulder plates (sode), three layers each
  const arms = [];
  for (const sd of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sd * 1.05, 2.0, 0); body.add(sh);
    for (let k = 0; k < 3; k++) sh.add(part(B, k % 2 ? M.armor2 : M.armor, sd * (0.32 + k * 0.05), -0.12 - k * 0.27, 0, 0.75, 0.3, 0.95, 0, 0, sd * (0.32 + k * 0.06)), part(B, M.lace, sd * (0.32 + k * 0.05), -0.25 - k * 0.27, 0, 0.74, 0.03, 0.96, 0, 0, sd * (0.32 + k * 0.06)));
    // arm hangs from a shoulder pivot
    const arm = new THREE.Group(); arm.position.set(sd * 1.15, 1.85, 0.05); body.add(arm);
    add(arm, part(G.cyl(10), M.cloth, 0, -0.45, 0, 0.2, 0.9, 0.2), part(S8, M.armor2, 0, -0.95, 0, 0.23), part(G.cyl(10), M.armor, 0, -1.35, 0.15, 0.2, 0.8, 0.2, 0.4), part(S8, M.armor, 0, -1.75, 0.35, 0.2, 0.18, 0.22));
    arms.push(arm);
  }
  // the lightning katana in the right hand
  const sword = new THREE.Group(); sword.position.set(0, -1.75, 0.38); arms[1].add(sword);
  const swordM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 2.0, 3.2), transparent: true, opacity: 1 });
  add(sword, part(G.cyl(8), mat('#2a1a1a'), 0, 0, 0, 0.06, 0.55, 0.06, Math.PI / 2), part(G.cyl(12), M.gold, 0, 0, 0.3, 0.17, 0.05, 0.17, Math.PI / 2));
  const blade = part(B, swordM, 0, 0, 2.15, 0.07, 0.17, 3.6); sword.add(blade);
  const bladeHalo = []; for (let i = 0; i < 4; i++) { const h = halo('#9fb8ff', 1.2, 0.5); h.position.set(0, 0, 0.8 + i * 1.0); sword.add(h); bladeHalo.push(h); }
  // helmet (kabuto) with a flared neck guard, gold crescent crest and the crown crystal
  const head = new THREE.Group(); head.position.set(0, 2.55, 0.05); body.add(head);
  add(head, part(S, M.armor, 0, 0.18, 0, 0.55, 0.45, 0.58), part(G.cyl(16), M.armor2, 0, 0.05, 0, 0.6, 0.08, 0.62));
  for (let k = 0; k < 3; k++) head.add(part(G.cone(16), k % 2 ? M.armor2 : M.armor, 0, -0.05 - k * 0.14, -0.08, 0.66 + k * 0.12, 0.2, 0.62 + k * 0.12));
  add(head, part(G.cone(4), M.gold, -0.5, 0.25, 0.42, 0.12, 0.5, 0.05, 0, 0, 0.9), part(G.cone(4), M.gold, 0.5, 0.25, 0.42, 0.12, 0.5, 0.05, 0, 0, -0.9));
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 8, 32, Math.PI * 0.9), M.gold); crest.position.set(0, 0.55, 0.42); crest.rotation.z = Math.PI * 0.05; head.add(crest);
  // oni mask (menpo) with glowing eyes and a fanged grimace
  add(head, part(S8, M.mask, 0, -0.08, 0.38, 0.42, 0.32, 0.25), part(G.cone(4), M.mask, 0, -0.22, 0.55, 0.12, 0.2, 0.08, Math.PI / 2 + 0.3), part(B, mat('#1a0a0e'), 0, -0.3, 0.58, 0.32, 0.05, 0.04));
  for (const sd of [-1, 1]) head.add(part(G.cone(6), mat('#f2ead8'), sd * 0.1, -0.36, 0.6, 0.03, 0.09, 0.03, Math.PI), part(B, M.mask, sd * 0.2, 0.02, 0.58, 0.17, 0.05, 0.05, 0, 0, sd * -0.35));
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.6, 4) }); const eyes = [];
  for (const sd of [-1, 1]) { const e = part(S8, eyeM, sd * 0.15, -0.06, 0.61, 0.07, 0.035, 0.03); head.add(e); const eh = halo('#a8c0ff', 0.6, 0.8); eh.position.set(sd * 0.15, -0.06, 0.66); head.add(eh); eyes.push(eh); }
  const gem = new THREE.Mesh(G.oct(), own('#8fd8ff', { emissive: '#2a6aff', emissiveIntensity: 1.2, roughness: 0.15, transparent: true, opacity: 0.95 })); gem.position.set(0, 0.62, 0.5); gem.scale.set(0.2, 0.32, 0.12); head.add(gem);
  const gemHalo = halo('#7fd0ff', 1.8, 0); gemHalo.position.copy(gem.position); head.add(gemHalo);
  // a tattered storm cape behind
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.0, 4, 6), new THREE.MeshStandardMaterial({ color: '#181c30', roughness: 0.9, side: THREE.DoubleSide })); cape.position.set(0, 0.8, -0.62); cape.rotation.x = 0.12; body.add(cape);
  const sh = blobShadow(2.4); root.add(sh);
  const mats = Object.values(M).concat([cape.material]);
  root.userData = { body, head, gem, gemHalo, arms, sword, swordM, bladeHalo, eyes, cloud, cHalo, cape, mats, shadow: sh, blade };
  return root;
}

/* ============ props ============ */
export function makeChest() {
  const root = new THREE.Group(), wood = mat('#8e2f22'), wood2 = mat('#6b2219'), gold = mat('#e0b048');
  add(root, part(G.box(), wood, 0, 0.3, 0, 1.0, 0.6, 0.7), part(G.box(), gold, 0, 0.3, 0, 1.04, 0.08, 0.74), part(G.box(), gold, 0, 0.3, 0.36, 0.14, 0.2, 0.04));
  const lid = new THREE.Group(); lid.position.set(0, 0.6, -0.35); root.add(lid);
  add(lid, part(G.cyl(12), wood2, 0, 0, 0.35, 0.35, 1.0, 0.35, 0, 0, Math.PI / 2), part(G.box(), gold, 0.42, 0, 0.35, 0.06, 0.72, 0.72), part(G.box(), gold, -0.42, 0, 0.35, 0.06, 0.72, 0.72));
  root.add(blobShadow(0.8)); root.userData = { lid }; return root;
}
/* Version 49.4 (Sean picked ideas 1, 2 and 3 for the Mistwood drums): brush-painted symbols, a crescent moon, a sun and a star,
   so the drums, the tablet and the gate all speak the same picture language */
const _symCache = {};
export function drumSymTex(kind, col, carved) {
  const key = kind + col + (carved ? 'c' : ''); if (_symCache[key]) return _symCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const path = () => { x.beginPath();
    if (kind === 'moon') { x.arc(128, 128, 86, 0.25 * Math.PI, 1.75 * Math.PI, false); x.arc(158, 112, 70, 1.62 * Math.PI, 0.44 * Math.PI, true); x.closePath(); }
    else if (kind === 'sun') { x.arc(128, 128, 52, 0, Math.PI * 2); }
    else { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 40 : 98; x.lineTo(128 + Math.cos(a) * r, 136 + Math.sin(a) * r); } x.closePath(); } };
  const rays = () => { if (kind !== 'sun') return; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; x.moveTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); x.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); } };
  x.lineJoin = 'round'; x.lineCap = 'round';
  // a soft dark ink edge first, then the colour, then a lighter brush sweep inside
  x.strokeStyle = carved ? 'rgba(30,18,10,0.92)' : 'rgba(26,16,12,0.85)'; x.lineWidth = carved ? 22 : 18; path(); x.stroke(); rays(); x.lineWidth = carved ? 24 : 20; x.stroke();
  x.fillStyle = col; path(); x.fill(); rays(); x.strokeStyle = col; x.lineWidth = 12; x.stroke();
  x.globalAlpha = 0.35; x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.beginPath();
  if (kind === 'moon') x.arc(128, 128, 70, 0.75 * Math.PI, 1.3 * Math.PI); else if (kind === 'sun') x.arc(128, 128, 34, 1.0 * Math.PI, 1.5 * Math.PI); else { x.moveTo(110, 96); x.lineTo(124, 70); } x.stroke(); x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; _symCache[key] = t; return t;
}
export function drumSymMat(kind, col, carved) { return new THREE.MeshBasicMaterial({ map: drumSymTex(kind, col, carved), transparent: true, depthWrite: false, toneMapped: false }); }
export function makeDrum(rim, kind) {
  const root = new THREE.Group();
  add(root, part(G.box(), mat('#4a2c1c'), -0.55, 0.55, 0, 0.12, 1.1, 0.12, 0, 0, 0.2), part(G.box(), mat('#4a2c1c'), 0.55, 0.55, 0, 0.12, 1.1, 0.12, 0, 0, -0.2));
  const d = new THREE.Group(); d.position.y = 1.1; d.rotation.x = Math.PI / 2 - 0.25; root.add(d);
  add(d, part(G.cyl(18), mat('#9c4a2c'), 0, 0, 0, 0.6, 0.8, 0.6), part(G.cyl(18), kind ? own('#efe3c6', { emissive: '#2c271d' }) : mat('#efe3c6'), 0, 0.41, 0, 0.56, 0.02, 0.56), part(G.torus(0.08, 24), mat(rim), 0, 0.4, 0, 0.6, 0.6, 0.6, Math.PI / 2));
  let sym; if (kind) { sym = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), drumSymMat(kind, rim)); sym.userData.s0 = 0.6; sym.scale.setScalar(0.6); }
  else { sym = new THREE.Mesh(G.disc(), own(rim, { emissive: rim })); sym.scale.setScalar(0.2); }
  sym.position.y = 0.425; sym.rotation.x = -Math.PI / 2; d.add(sym);
  // Version 49.4b (Sean: "the drums can be hit from either side"): a second skin, rim and symbol on the back of each puzzle drum
  let sym2 = null; if (kind) { add(d, part(G.cyl(18), own('#efe3c6', { emissive: '#2c271d' }), 0, -0.41, 0, 0.56, 0.02, 0.56), part(G.torus(0.08, 24), mat(rim), 0, -0.4, 0, 0.6, 0.6, 0.6, Math.PI / 2));
    sym2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), drumSymMat(kind, rim)); sym2.userData.s0 = 0.6; sym2.scale.setScalar(0.6); sym2.position.y = -0.425; sym2.rotation.set(Math.PI / 2, 0, Math.PI); d.add(sym2); }
  root.add(blobShadow(0.8)); root.userData = { d, sym, sym2 }; return root;
}
export function makeCrystal() {
  const root = new THREE.Group(), m = own('#9fe8ff', { emissive: '#1d6a8a', transparent: true, opacity: 0.9 });
  add(root, part(G.cyl(6), mat('#5a6170'), 0, 0.3, 0, 0.5, 0.6, 0.5), part(G.oct(), m, 0, 1.3, 0, 0.42, 0.75, 0.42));
  const h = halo('#7fd9ff', 3, 0.5); h.position.y = 1.3; root.add(h);
  root.userData = { m, h }; return root;
}
export function makeRock() {
  const root = new THREE.Group(), m = mat('#7b7f86'), m2 = mat('#5e6168');
  add(root, part(G.sph(7), m, 0, 0.8, 0, 1.2, 1.0, 1.1), part(G.sph(6), m2, 0.5, 0.5, 0.4, 0.7, 0.6, 0.6), part(G.box(), mat('#2a2a30'), 0, 0.95, 0.95, 0.06, 0.9, 0.05, 0, 0, 0.4), part(G.box(), mat('#2a2a30'), 0.25, 0.7, 0.98, 0.05, 0.5, 0.05, 0, 0, -0.5));
  return root;
}
/* Version 49.5 (Sean picked "1, 2 and 3" to draw players to the Mistwood tablet): the old tablet is now a mossy standing stone,
   taller than a sign, with the moon, sun and star carved in and softly lit, so it reads as special from across the clearing */
export function makeTablet(seq) {
  const root = new THREE.Group(), st = own('#7d817c'), st2 = mat('#62665f'), st3 = own('#6f736d'), moss = own('#5f7d3c'), moss2 = own('#4c6a31'), moss3 = own('#7a9a48'), face = own('#565a54');
  // the low slab it stands on, cracked into two, with pebbles around its foot
  add(root, part(G.box(), st2, -0.33, 0.11, 0, 0.64, 0.22, 0.62, 0, 0.03, 0), part(G.box(), st2, 0.34, 0.1, 0.01, 0.62, 0.2, 0.6, 0, -0.04, 0));
  [[-0.78, 0.25, 0.1], [0.8, -0.2, 0.08], [0.55, 0.42, 0.06], [-0.6, -0.4, 0.07], [-0.2, 0.5, 0.05]].forEach(([x, z, r]) => add(root, part(G.sph(6), st3, x, r * 0.6, z, r, r * 0.7, r)));
  // ferns and grass at the foot
  [[-0.62, 0.36, 0.5], [0.66, 0.34, -0.4], [0.2, -0.38, 0.9], [-0.45, -0.34, 2.2]].forEach(([x, z, ry]) => { for (let i = 0; i < 4; i++) add(root, part(G.box(), i % 2 ? moss2 : moss3, x + Math.sin(i * 1.7) * 0.05, 0.16, z, 0.035, 0.34, 0.012, -0.45 - i * 0.12, ry + i * 1.3, 0)); });
  const s = new THREE.Group(); s.rotation.z = 0.025; root.add(s);
  // the stone: a tall slab with a rounded, uneven crown and one chipped shoulder
  add(s, part(G.box(), st, 0, 1.0, 0, 1.06, 1.62, 0.3), part(G.sph(12), st, -0.06, 1.8, 0, 0.56, 0.22, 0.15), part(G.sph(9), st, 0.32, 1.78, 0, 0.26, 0.16, 0.14),
    part(G.box(), st3, -0.53, 1.45, 0, 0.05, 0.4, 0.3, 0, 0, 0.12), part(G.box(), st3, 0.53, 0.55, 0.02, 0.04, 0.5, 0.28, 0, 0, -0.05));
  add(s, part(G.box(), face, 0, 1.16, 0.151, 0.86, 1.0, 0.012)); // the carved face, a shade darker
  add(s, part(G.box(), mat('#4b4f49'), 0, 1.67, 0.157, 0.9, 0.025, 0.004), part(G.box(), mat('#4b4f49'), 0, 0.65, 0.157, 0.9, 0.025, 0.004)); // its carved frame
  // weathering: rain streaks down from the crown, and pale lichen spots
  [[-0.36, 0.5], [-0.1, 0.35], [0.22, 0.55], [0.42, 0.3]].forEach(([x, l]) => add(s, part(G.box(), mat('#5b5e58'), x, 1.78 - l / 2, 0.153, 0.025, l, 0.003)));
  [[-0.42, 0.42, 0.05, '#b7c08a'], [0.38, 0.9, 0.04, '#c9c79a'], [0.3, 0.35, 0.06, '#a9b47c'], [-0.4, 1.72, 0.035, '#c9c79a'], [0.12, 0.28, 0.03, '#b7c08a']].forEach(([x, y, r, c]) => { const l = new THREE.Mesh(G.disc(), mat(c)); l.position.set(x, y, 0.158); l.scale.set(r, r * 0.8, 1); s.add(l); });
  // moss on the crown, the shoulders and the foot, with a few strands hanging over the edge
  add(s, part(G.sph(8), moss, -0.3, 1.9, 0.02, 0.3, 0.1, 0.2), part(G.sph(8), moss2, 0.28, 1.88, -0.02, 0.24, 0.08, 0.18), part(G.sph(7), moss3, 0.02, 1.98, 0, 0.16, 0.05, 0.12),
    part(G.sph(7), moss, 0.52, 1.5, 0.05, 0.08, 0.26, 0.18), part(G.sph(7), moss2, -0.53, 0.35, 0.08, 0.1, 0.24, 0.18), part(G.sph(7), moss, 0.44, 0.25, 0.12, 0.22, 0.09, 0.15), part(G.sph(7), moss3, -0.15, 0.06, 0.3, 0.32, 0.06, 0.13));
  [[-0.46, 0.16], [-0.24, 0.1], [0.36, 0.13]].forEach(([x, l]) => add(s, part(G.box(), moss2, x, 1.86 - l / 2, 0.17, 0.03, l, 0.02)));
  // a twisted straw rope with zigzag paper streamers, as on sacred stones
  const rope = mat('#d9c48e'), rope2 = mat('#bfa66c'), pap = mat('#f5f1e6');
  for (let i = 0; i < 9; i++) add(s, part(G.sph(6), i % 2 ? rope2 : rope, -0.5 + i * 0.125, 1.69 - Math.sin(i / 8 * Math.PI) * 0.03, 0.17, 0.075, 0.05, 0.05, 0, 0, 0.5));
  [-0.27, 0.27].forEach(x => { add(s, part(G.box(), pap, x, 1.6, 0.18, 0.07, 0.07, 0.004), part(G.box(), pap, x + 0.035, 1.53, 0.18, 0.07, 0.07, 0.004), part(G.box(), pap, x, 1.46, 0.18, 0.07, 0.07, 0.004)); });
  // three carved lines of old writing under the signs
  add(s, part(G.box(), mat('#373833'), 0, 0.98, 0.159, 0.6, 0.035, 0.004), part(G.box(), mat('#373833'), 0, 0.88, 0.159, 0.5, 0.035, 0.004), part(G.box(), mat('#373833'), 0, 0.78, 0.159, 0.56, 0.035, 0.004));
  const glows = [], syms = [];
  (seq || []).forEach(([k, col], i) => { const x = (i - 1) * 0.28, p = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), drumSymMat(k, col, true)); p.position.set(x, 1.3, 0.162); p.userData.tsym = 1; s.add(p); syms.push(p);
    // a soft light painted flat on the stone face behind each sign (a flat plate, so it never cuts into the stone)
    const h = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: haloTex(), color: col, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, 1.3, 0.158); s.add(h); glows.push(h);
    if (i < 2) { const a = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.025), new THREE.MeshBasicMaterial({ color: '#2e2f2b' })); a.position.set(x + 0.14, 1.3, 0.163); a.userData.tsym = 1; s.add(a); } });
  root.add(blobShadow(1.0)); root.userData = { glows, syms, stone: true, cols: (seq || []).map(q => q[1]), lit: [st, st3, moss, moss2, moss3, face] }; return root;
}
// Version 49.6: a small forest bird (sparrow-like) that perches on the Mistwood stone and takes off over the drums
export function makeBird() {
  const root = new THREE.Group(), b = mat('#5a4a3e'), b2 = mat('#3c322b'), cr = mat('#d8cbb4');
  const body = new THREE.Group(); root.add(body);
  add(body, part(G.sph(8), b, 0, 0.07, 0, 0.065, 0.06, 0.1), part(G.sph(8), cr, 0, 0.055, 0.03, 0.05, 0.045, 0.06), part(G.box(), b2, 0, 0.08, -0.11, 0.05, 0.012, 0.07, 0.3, 0, 0));
  const head = new THREE.Group(); head.position.set(0, 0.12, 0.07); body.add(head);
  add(head, part(G.sph(8), b, 0, 0, 0, 0.045, 0.042, 0.045), part(G.box(), mat('#d9a441'), 0, -0.005, 0.05, 0.015, 0.012, 0.03), part(G.sph(5), mat('#111111'), 0.03, 0.01, 0.022, 0.009, 0.009, 0.009), part(G.sph(5), mat('#111111'), -0.03, 0.01, 0.022, 0.009, 0.009, 0.009));
  const wl = new THREE.Group(), wr = new THREE.Group(); wl.position.set(0.05, 0.09, 0); wr.position.set(-0.05, 0.09, 0); body.add(wl, wr);
  add(wl, part(G.box(), b2, 0.06, 0, -0.01, 0.12, 0.01, 0.08)); add(wr, part(G.box(), b2, -0.06, 0, -0.01, 0.12, 0.01, 0.08));
  root.userData = { body, head, wl, wr, bird: true }; root.traverse(o => { if (o.isMesh) o.userData.rev = 1; }); return root;
}
export function makeSign(seq) {
  const root = new THREE.Group(), w = mat('#7a5534');
  if (seq) { // Version 49.4: the order, carved and painted on the tablet: moon, then sun, then star
    const row = new THREE.Group(); row.position.set(0, 1.19, 0.066); root.add(row);
    seq.forEach(([k, col], i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), drumSymMat(k, col, true)); p.position.x = (i - 1) * 0.29; row.add(p);
      if (i < 2) { const a = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.03), new THREE.MeshBasicMaterial({ color: '#3a2414' })); a.position.set((i - 0.5) * 0.29, 0, 0.001); row.add(a); const h = new THREE.Mesh(new THREE.CircleGeometry(0.026, 3), new THREE.MeshBasicMaterial({ color: '#3a2414' })); h.position.set((i - 0.5) * 0.29 + 0.04, 0, 0.001); row.add(h); } }); }
  add(root, part(G.box(), w, 0, 0.55, 0, 0.12, 1.1, 0.12), part(G.box(), mat('#a7794c'), 0, 1.05, 0.02, 0.9, 0.55, 0.08), part(G.box(), mat('#5a3d22'), 0, 1.05, 0.07, 0.6, 0.04, 0.01), part(G.box(), mat('#5a3d22'), 0, 0.95, 0.07, 0.5, 0.04, 0.01));
  root.add(blobShadow(0.4)); return root;
}
export function makeRamenBowl() {
  const root = new THREE.Group();
  add(root, part(G.sph(12), mat('#c8312b'), 0, 0.18, 0, 0.3, 0.2, 0.3), part(G.cyl(14), mat('#f3d9a0'), 0, 0.26, 0, 0.26, 0.02, 0.26), part(G.box(), mat('#7a4a2a'), 0.1, 0.35, 0, 0.02, 0.3, 0.02, 0, 0, 0.5));
  return root;
}
export function makeCoin() {
  const root = new THREE.Group();
  root.add(part(G.cyl(14), mat('#f2c14a', { emissive: '#6a4a00' }), 0, 0.4, 0, 0.22, 0.05, 0.22, Math.PI / 2), part(G.box(), mat('#8a6420'), 0, 0.4, 0.03, 0.07, 0.07, 0.02));
  return root;
}
// the Wind Bell of Kumogami: bronze, hanging from its crossbeam; it swings and glows when rung
export function makeWindBell() {
  const root = new THREE.Group(), pivot = new THREE.Group(); pivot.position.y = 5.2; root.add(pivot);
  const br = own('#8a6a3a', { roughness: 0.32, metalness: 0.85 }), br2 = own('#6a4e2a', { roughness: 0.4, metalness: 0.8 });
  const prof = []; for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push(new THREE.Vector2(0.35 + 0.75 * Math.pow(t, 1.6) + (t > 0.92 ? 0.08 : 0), -t * 1.9)); }
  const bell = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), br); bell.material.side = THREE.DoubleSide; pivot.add(bell);
  add(pivot, part(G.torus(0.08, 28), br2, 0, -1.65, 0, 1.08, 1.08, 1.08, Math.PI / 2), part(G.torus(0.06, 28), br2, 0, -0.7, 0, 0.6, 0.6, 0.6, Math.PI / 2), part(G.cyl(8), br2, 0, 0.1, 0, 0.12, 0.3, 0.12), part(G.torus(0.06, 16), br2, 0, 0.3, 0, 0.16, 0.16, 0.16));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pivot.add(part(S8b(), br2, Math.cos(a) * 0.62, -0.95, Math.sin(a) * 0.62, 0.06)); }
  const glow = halo('#ffe2a0', 5, 0); glow.position.y = -1.0; pivot.add(glow);
  const rope = part(G.cyl(6), mat('#d8c8a0'), 0, -1.25, 0, 0.03, 1.4, 0.03); pivot.add(rope);
  root.userData = { pivot, glow, mats: [br, br2] }; return root;
}
function S8b() { return G.sph(8); }

/* ============ power-move props: the straw training post and the spirit ward ============ */
// a straw training post holding up a round wooden shield with a moon painted on it
export function makeStraw() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wood = mat('#7a5232'), wood2 = mat('#5a3a22'), straw = mat('#d9b66a'), straw2 = mat('#c49a4e'), rope = mat('#8a2a24');
  add(body, part(G.cyl(8), wood2, 0, 0.9, 0, 0.11, 1.8, 0.11), part(G.cyl(10), straw, 0, 1.25, 0, 0.36, 0.9, 0.34), part(G.cone(10), straw2, 0, 1.78, 0, 0.36, 0.25, 0.34),
    part(G.sph(10), straw, 0, 1.98, 0, 0.24, 0.22, 0.24), part(G.torus(0.25, 16), rope, 0, 1.0, 0, 0.36, 0.36, 0.5, Math.PI / 2), part(G.torus(0.25, 16), rope, 0, 1.5, 0, 0.36, 0.36, 0.5, Math.PI / 2),
    part(G.box(), wood, 0, 1.45, 0, 1.4, 0.1, 0.1));
  // stalks poking out of the bundle
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; body.add(part(G.cyl(4), straw2, Math.cos(a) * 0.33, 0.78, Math.sin(a) * 0.31, 0.015, 0.22, 0.015, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4)); }
  const shield = new THREE.Group(); shield.position.set(0, 1.25, 0.46); body.add(shield);
  const sm = own('#8a5a32', { roughness: 0.6 });
  add(shield, part(G.cyl(24), sm, 0, 0, 0, 0.62, 0.08, 0.62, Math.PI / 2), part(G.torus(0.08, 28), mat('#3a3a44', { metalness: 0.5, roughness: 0.4 }), 0, 0, 0.02, 0.62, 0.62, 0.62),
    part(G.cyl(16), mat('#e9dcb8'), 0.08, 0.06, 0.045, 0.3, 0.01, 0.3, Math.PI / 2), part(G.cyl(16), sm, 0.2, 0.08, 0.05, 0.27, 0.012, 0.27, Math.PI / 2), part(G.sph(8), mat('#3a3a44', { metalness: 0.5 }), 0, 0, 0.06, 0.07));
  const h = halo('#ffd890', 2.6, 0); h.position.set(0, 1.3, 0.6); body.add(h);
  root.add(blobShadow(0.7)); root.userData = { body, shield, mats: [sm], halo: h, r: 0.7, hy: 1.3 }; return root;
}
// a glowing spirit ward: quick hits glance off it, a full Moon Cleave or a Shadow Fang breaks it
export function makeWard(r) {
  const g = new THREE.Group(); r = r || 1.1;
  const m = new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const sph = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), m); sph.scale.setScalar(r);
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1, 1)), new THREE.LineBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })); wire.scale.setScalar(r * 1.01);
  const h = halo('#ffd27a', r * 3.2, 0.35);
  g.add(sph, wire, h); g.userData = { m, wire, h, r }; return g;
}

/* ============ Chapter 3: The Moonless Night ============ */
// Hotaru, a firefly spirit: a round glowing tail, a little face, and two pairs of glassy wings
export function makeHotaru() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const glowM = own('#f4ffb0', { emissive: '#d8ff6a', emissiveIntensity: 1.6, roughness: 0.4 });
  const shell = own('#2a2438', { roughness: 0.45 }), red = own('#e0563a', { roughness: 0.5 });
  add(body, part(G.sph(14), glowM, 0, -0.02, -0.12, 0.15, 0.14, 0.2), part(G.sph(12), shell, 0, 0.03, 0.07, 0.1, 0.09, 0.11), part(G.sph(12), red, 0, 0.06, 0.16, 0.085, 0.08, 0.07));
  const eyeM = new THREE.MeshBasicMaterial({ color: '#16101e' });
  body.add(part(G.sph(8), eyeM, -0.04, 0.08, 0.215, 0.022, 0.026, 0.012), part(G.sph(8), eyeM, 0.04, 0.08, 0.215, 0.022, 0.026, 0.012));
  body.add(part(G.sph(6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), -0.035, 0.09, 0.225, 0.007), part(G.sph(6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0.045, 0.09, 0.225, 0.007));
  for (const sd of [-1, 1]) { const a = part(G.cyl(4), shell, sd * 0.04, 0.17, 0.2, 0.006, 0.14, 0.006, -0.5, 0, sd * 0.35); body.add(a); body.add(part(G.sph(6), glowM, sd * 0.07, 0.23, 0.24, 0.016)); }
  const wm = new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const wings = [];
  for (const sd of [-1, 1]) for (const k of [0, 1]) { const w = new THREE.Mesh(G.disc(), wm); w.scale.set(0.2 - k * 0.04, 0.07, 1); w.position.set(sd * 0.1, 0.12, 0.05 - k * 0.1); w.rotation.set(-Math.PI / 2, 0, sd * 0.3); w.userData.sd = sd; w.userData.k = k; body.add(w); wings.push(w); }
  const h = halo('#e8ff8a', 1.6, 0.85), h2 = halo('#b8ff6a', 4.2, 0.28); h.position.z = -0.12; body.add(h, h2);
  root.userData = { body, wings, glowM, halo: h, halo2: h2 }; return root;
}
// the lantern boat: a small cedar boat with a paper lantern on a curved pole at the bow
export function makeBoat() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wood = mat('#7a5034'), wood2 = mat('#5a3824'), rim = mat('#3a2418'), paper = own('#ffe2a8', { emissive: '#ff9a3a', emissiveIntensity: 1.2 });
  const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.15 + Math.sin(t * Math.PI * 0.5) * 0.85, -0.35 + t * 0.6)); }
  const hull = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshStandardMaterial({ color: '#7a5034', roughness: 0.75, side: THREE.DoubleSide })); hull.scale.set(0.95, 0.9, 2.1); body.add(hull);
  add(body, part(G.box(), wood2, 0, -0.12, 0, 1.5, 0.06, 3.6), part(G.torus(0.04, 40), rim, 0, 0.25, 0, 0.98, 2.1, 1, Math.PI / 2), part(G.box(), wood, 0, 0.05, -0.6, 1.7, 0.08, 0.3), part(G.box(), wood, 0, 0.05, 0.7, 1.6, 0.08, 0.3));
  const pole = new THREE.Group(); pole.position.set(0, 0.1, 1.85); body.add(pole);
  for (let i = 0; i < 6; i++) pole.add(part(G.cyl(6), wood2, 0, 0.2 + i * 0.26, i * i * 0.012, 0.04, 0.28, 0.04, i * 0.08));
  const lan = new THREE.Group(); lan.position.set(0, 1.55, 0.55); pole.add(lan);
  add(lan, part(G.sph(14), paper, 0, -0.3, 0, 0.26, 0.32, 0.26), part(G.cyl(10), rim, 0, -0.02, 0, 0.12, 0.05, 0.12), part(G.cyl(10), rim, 0, -0.6, 0, 0.12, 0.05, 0.12), part(G.cyl(4), rim, 0, 0.1, 0, 0.01, 0.2, 0.01));
  const h = halo('#ffb060', 3.2, 0.7); h.position.y = -0.3; lan.add(h);
  root.userData = { body, lan, paper, halo: h }; return root;
}
// a memory lantern from a hundred years ago: a pale paper lantern that hangs in the air and waits to be read
export function makeMemoryLantern() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 1.7;
  const paper = own('#cfe2ff', { emissive: '#3a5aa8', emissiveIntensity: 0.5, transparent: true, opacity: 0.95 }), rim = mat('#2a2a3a');
  const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.06 + Math.sin(t * Math.PI) * 0.36, -0.45 + t * 0.9)); }
  body.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 18), paper));
  for (let i = 0; i < 6; i++) body.add(part(G.torus(0.02, 24), rim, 0, -0.33 + i * 0.13, 0, 0.36 * Math.sin((i + 1) / 7 * Math.PI) + 0.02, 0.36 * Math.sin((i + 1) / 7 * Math.PI) + 0.02, 1, Math.PI / 2));
  add(body, part(G.cyl(10), rim, 0, 0.47, 0, 0.1, 0.06, 0.1), part(G.cyl(10), rim, 0, -0.47, 0, 0.1, 0.06, 0.1), part(G.box(), mat('#d94a3a'), 0, -0.62, 0, 0.04, 0.26, 0.01));
  const h = halo('#9fc0ff', 3.4, 0.55); body.add(h);
  root.add(blobShadow(0.5)); root.userData = { body, paper, halo: h, r: 0.5, hy: 1.7 }; return root;
}
// a perch for Hotaru: a hanging glass cup on an iron hook, high on a post
export function makePerch(h) {
  const root = new THREE.Group(); h = h || 4.6;
  const iron = mat('#2a2a34', { metalness: 0.5, roughness: 0.45 }), glass = new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: 0.25, depthWrite: false });
  add(root, part(G.cyl(8), iron, 0, h / 2, 0, 0.07, h, 0.07), part(G.box(), iron, 0, h + 0.05, 0.35, 0.05, 0.05, 0.75), part(G.cyl(4), iron, 0, h - 0.15, 0.7, 0.01, 0.35, 0.01));
  const cup = part(G.sph(12), glass, 0, h - 0.4, 0.7, 0.2, 0.18, 0.2); root.add(cup);
  const h1 = halo('#e8ff8a', 1.8, 0.25); h1.position.set(0, h - 0.4, 0.7); root.add(h1);
  root.userData = { cup, halo: h1, top: new THREE.Vector3(0, h - 0.4, 0.7) }; return root;
}
// Oboro, the Eclipse Weaver: a tall veiled figure with a pale moon mask, sleeves that trail into threads, and a loom ring behind her
export function makeOboro() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 0.6;
  const M = {
    robe: own('#1a1430', { roughness: 0.85 }), robe2: own('#2c2050', { roughness: 0.8, emissive: '#0c0820' }), silk: own('#d8d0f0', { roughness: 0.5, emissive: '#3a2a6a', emissiveIntensity: 0.5 }),
    mask: own('#f0ece4', { roughness: 0.35 }), hair: own('#0e0a18', { roughness: 0.7 }), gold: own('#c8a050', { roughness: 0.3, metalness: 0.8 }),
    eye: new THREE.MeshBasicMaterial({ color: '#c8a8ff' }), thread: new THREE.MeshBasicMaterial({ color: '#b894ff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  };
  // the robe: a long bell that frays into hanging silk at the hem
  const rp = []; for (let i = 0; i <= 14; i++) { const t = i / 14; rp.push(new THREE.Vector2(0.22 + Math.pow(1 - t, 1.6) * 1.15 + Math.sin(t * 9) * 0.02, -1.2 + t * 3.1)); }
  const robe = new THREE.Mesh(new THREE.LatheGeometry(rp, 28), M.robe); body.add(robe);
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; body.add(part(G.cone(4), i % 2 ? M.robe : M.robe2, Math.cos(a) * 1.25, -1.55 - (i % 3) * 0.15, Math.sin(a) * 1.25, 0.14, 0.8 + (i % 3) * 0.3, 0.05, Math.PI, -a, 0)); }
  // a silk sash and a gold obi cord
  add(body, part(G.cyl(20), M.silk, 0, 0.95, 0, 0.5, 0.32, 0.46), part(G.torus(0.06, 24), M.gold, 0, 0.95, 0, 0.5, 0.46, 0.5, Math.PI / 2), part(G.sph(14), M.robe2, 0, 1.45, 0, 0.5, 0.42, 0.4));
  // the head: dark hair falling long, and the moon mask
  const head = new THREE.Group(); head.position.set(0, 2.05, 0.05); body.add(head);
  add(head, part(G.sph(16), M.hair, 0, 0.05, -0.08, 0.36, 0.4, 0.36), part(G.sph(18), M.mask, 0, 0.02, 0.12, 0.3, 0.36, 0.22));
  for (let i = 0; i < 9; i++) { const a = -1.2 + i / 8 * 2.4; head.add(part(G.cyl(5), M.hair, Math.sin(a) * 0.3, -0.7, -Math.cos(a) * 0.22 - 0.05, 0.05, 1.5, 0.03, 0.1 * Math.cos(a), 0, -Math.sin(a) * 0.12)); }
  const eyes = []; for (const sd of [-1, 1]) { const e = part(G.box(), M.eye, sd * 0.11, 0.06, 0.33, 0.12, 0.022, 0.02, 0, 0, sd * -0.18); head.add(e); eyes.push(e); }
  head.add(part(G.box(), M.hair, 0, 0.34, 0.12, 0.5, 0.05, 0.05), part(G.cyl(6), M.gold, -0.22, 0.36, 0.02, 0.015, 0.5, 0.015, 0.4, 0, 0.7), part(G.cyl(6), M.gold, 0.22, 0.36, 0.02, 0.015, 0.5, 0.015, 0.4, 0, -0.7));
  head.add(part(G.cyl(10), M.mask, 0, -0.2, 0.3, 0.05, 0.01, 0.03, Math.PI / 2));
  // wide sleeves, each a cone that trails threads from the fingertips
  const arms = [];
  for (const sd of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sd * 0.48, 1.6, 0); body.add(arm);
    const sl = part(G.cone(14), M.robe2, sd * 0.25, -0.55, 0.15, 0.45, 1.3, 0.38, 0, 0, sd * 0.25); arm.add(sl);
    arm.add(part(G.cone(12), M.silk, sd * 0.4, -1.15, 0.2, 0.42, 0.06, 0.34, 0, 0, sd * 0.25));
    const hand = new THREE.Group(); hand.position.set(sd * 0.42, -1.1, 0.35); arm.add(hand);
    hand.add(part(G.sph(10), M.mask, 0, 0, 0, 0.08, 0.1, 0.06));
    for (let f = 0; f < 4; f++) { const th = part(G.cyl(4), M.thread, sd * (f - 1.5) * 0.03, -0.9, 0.02, 0.006, 1.8, 0.006); hand.add(th); }
    arms.push(arm);
  }
  // the loom ring behind her, strung with glowing threads
  const loom = new THREE.Group(); loom.position.set(0, 1.9, -0.7); body.add(loom);
  loom.add(part(G.torus(0.03, 48), M.gold, 0, 0, 0, 1.6, 1.6, 1.6));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI; loom.add(part(G.cyl(4), M.thread, 0, 0, 0, 0.008, 3.2, 0.008, 0, 0, a)); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; loom.add(part(G.sph(6), M.gold, Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0, 0.05)); }
  const h = halo('#9a7aff', 7, 0.35); h.position.y = 1.6; body.add(h);
  const shadow = blobShadow(1.4); root.add(shadow);
  root.userData = { body, head, eyes, arms, loom, robe, M, halo: h, shadow, mats: [M.robe, M.robe2, M.silk, M.mask], r: 1.5, hy: 2.4 }; return root;
}
// paper puppets on strings: Oboro's copies of the guardians she once bound
export function makePuppet(kind) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const ember = kind === 'ember';
  const pa = own(ember ? '#c8342a' : '#2c3a6a', { roughness: 0.9, side: THREE.DoubleSide }), pb = own(ember ? '#f2b84a' : '#9aa8d8', { roughness: 0.85, side: THREE.DoubleSide });
  const ink = mat('#1a1018'), stick = mat('#6a4a30');
  if (ember) {
    // a paper dragon: a big folded head with gold horns, a ribbon body on sticks
    body.position.y = 1.4;
    const head = new THREE.Group(); head.position.set(0, 0.6, 0.6); body.add(head);
    add(head, part(G.box(), pa, 0, 0, 0, 0.9, 0.6, 1.0), part(G.box(), pb, 0, -0.32, 0.25, 0.8, 0.12, 0.7), part(G.box(), pa, 0, 0.1, 0.62, 0.7, 0.35, 0.3),
      part(G.cone(4), pb, -0.3, 0.5, -0.2, 0.08, 0.6, 0.08, -0.5), part(G.cone(4), pb, 0.3, 0.5, -0.2, 0.08, 0.6, 0.08, -0.5),
      part(G.box(), ink, -0.22, 0.18, 0.5, 0.16, 0.06, 0.02), part(G.box(), ink, 0.22, 0.18, 0.5, 0.16, 0.06, 0.02));
    for (let i = 0; i < 6; i++) { const seg = part(G.box(), i % 2 ? pb : pa, 0, Math.sin(i * 0.9) * 0.2, -0.2 - i * 0.5, 0.75 - i * 0.08, 0.5 - i * 0.05, 0.42); body.add(seg); body.add(part(G.cyl(4), stick, 0, -0.9 + Math.sin(i * 0.9) * 0.2, -0.2 - i * 0.5, 0.025, 1.4, 0.025)); }
    root.userData = { body, head, anchors: [[0, 2.4, 0.6], [0, 2.0, -1.0], [0, 1.9, -2.6]], mats: [pa, pb], r: 1.1, hy: 1.6 };
  } else {
    // a paper samurai: flat plates, a crescent crest, and a long paper blade
    body.position.y = 0.2;
    add(body, part(G.box(), pa, 0, 1.3, 0, 1.0, 1.0, 0.12), part(G.box(), pb, 0, 0.6, 0, 1.2, 0.6, 0.1), part(G.box(), pa, 0, 2.05, 0.02, 0.55, 0.5, 0.12),
      part(G.box(), ink, -0.12, 2.08, 0.09, 0.12, 0.05, 0.01), part(G.box(), ink, 0.12, 2.08, 0.09, 0.12, 0.05, 0.01), part(G.torus(0.06, 16, Math.PI), pb, 0, 2.4, 0.02, 0.35, 0.3, 0.3));
    const arm = new THREE.Group(); arm.position.set(0.6, 1.55, 0); body.add(arm);
    add(arm, part(G.box(), pa, 0.25, -0.2, 0, 0.5, 0.25, 0.1), part(G.box(), pb, 0.55, 0.6, 0, 0.08, 1.8, 0.04));
    body.add(part(G.cyl(4), stick, 0, -0.2, 0, 0.03, 1.2, 0.03));
    root.userData = { body, arm, anchors: [[0, 2.7, 0], [-0.6, 1.9, 0], [1.15, 2.5, 0]], mats: [pa, pb], r: 0.9, hy: 1.4 };
  }
  root.add(blobShadow(1.0)); return root;
}

/* ============ Version 23: three new foes ============ */
// a hollow samurai: Kurogumo's old guard, empty armour held up by storm wind, eyes burning blue under the helmet.
// It hides behind a tall wooden shield and turns slowly, so a dodge past it opens its back.
export function makeSamurai() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const lac = own('#8c2424', { roughness: 0.38, metalness: 0.15 }), lac2 = own('#5e1818', { roughness: 0.45, metalness: 0.1 }), iron = own('#2a2732', { roughness: 0.5, metalness: 0.55 });
  const gold = mat('#c9a24a', { roughness: 0.35, metalness: 0.8 }), cloth = mat('#1d1b24'), wood = own('#6e4a2a', { roughness: 0.8 }), paint = mat('#e8e0cc', { roughness: 0.9 });
  // legs and skirt plates
  for (const s of [-1, 1]) add(body, part(G.box(), cloth, s * 0.17, 0.32, 0, 0.2, 0.62, 0.22), part(G.box(), iron, s * 0.17, 0.25, 0.08, 0.2, 0.4, 0.07), part(G.box(), iron, s * 0.17, 0.04, 0.04, 0.24, 0.08, 0.36));
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.62, p = part(G.box(), i % 2 ? lac2 : lac, Math.sin(a) * 0.3, 0.68, Math.cos(a) * 0.24, 0.26, 0.34, 0.05, -0.18, a); body.add(p); }
  // the cuirass with its laced bands
  add(body, part(G.box(), lac, 0, 1.05, 0, 0.7, 0.58, 0.44), part(G.box(), lac2, 0, 0.8, 0, 0.64, 0.1, 0.4));
  for (let i = 0; i < 4; i++) body.add(part(G.box(), gold, 0, 0.86 + i * 0.12, 0.225, 0.64, 0.018, 0.01));
  // helmet: a dark bowl, a flared neck guard, a gold crescent crest and a black mask with burning eyes
  const head = new THREE.Group(); head.position.set(0, 1.52, 0.02); body.add(head);
  add(head, part(G.sph(16), iron, 0, 0.05, 0, 0.27, 0.22, 0.28), part(G.cone(16), lac, 0, -0.07, -0.03, 0.56, 0.24, 0.52), part(G.cone(16), lac2, 0, -0.13, -0.03, 0.6, 0.1, 0.56), part(G.box(), cloth, 0, -0.08, 0.16, 0.3, 0.2, 0.12), part(G.box(), iron, 0, 0.06, 0.22, 0.42, 0.035, 0.16, -0.25));
  // the crescent crest opens upward like a new moon, horns high above the brim
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 6, 22, Math.PI), gold); crest.position.set(0, 0.36, 0.25); crest.rotation.set(-0.2, 0, Math.PI); head.add(crest);
  head.add(part(G.sph(10), gold, 0, 0.13, 0.27, 0.055, 0.055, 0.03));
  const eyeM = new THREE.MeshBasicMaterial({ color: '#8ff4ff' });
  for (const s of [-1, 1]) head.add(part(G.sph(8), eyeM, s * 0.075, -0.04, 0.225, 0.05, 0.022, 0.02, 0, 0, s * -0.25));
  const eh = halo('#6fdcff', 1.1, 0.6); eh.position.set(0, -0.04, 0.24); head.add(eh);
  // shoulder plates
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) body.add(part(G.box(), i % 2 ? lac2 : lac, s * 0.47, 1.28 - i * 0.11, 0, 0.2, 0.1, 0.4, 0, 0, s * 0.35));
  // the shield arm and its tall wooden tate, painted with a white storm-cloud crest
  const shA = new THREE.Group(); shA.position.set(-0.4, 1.25, 0.05); body.add(shA);
  const shield = new THREE.Group(); shield.position.set(0.2, -0.38, 0.42); shA.add(shield);
  add(shield, part(G.box(), wood, 0, 0, 0, 0.82, 1.2, 0.08), part(G.box(), iron, 0, 0.58, 0, 0.86, 0.06, 0.1), part(G.box(), iron, 0, -0.58, 0, 0.86, 0.06, 0.1));
  for (const s of [-1, 1]) shield.add(part(G.box(), iron, s * 0.41, 0, 0, 0.05, 1.2, 0.1));
  add(shield, part(G.disc(), paint, 0, 0.08, 0.045, 0.24, 0.24, 1), part(G.disc(), paint, -0.16, -0.02, 0.046, 0.15, 0.15, 1), part(G.disc(), paint, 0.16, -0.03, 0.046, 0.15, 0.15, 1), part(G.disc(), lac2, 0.02, 0.06, 0.05, 0.1, 0.1, 1));
  // the sword arm and a long blade
  const swA = new THREE.Group(); swA.position.set(0.42, 1.25, 0); body.add(swA);
  const arm = part(G.box(), lac2, 0, -0.22, 0.04, 0.16, 0.45, 0.16); swA.add(arm);
  const sword = new THREE.Group(); sword.position.set(0, -0.45, 0.1); swA.add(sword);
  const steel = own('#d8e4f0', { roughness: 0.18, metalness: 0.9, emissive: '#1a2a3a' });
  add(sword, part(G.cyl(6), cloth, 0, 0, 0, 0.035, 0.28, 0.035, Math.PI / 2), part(G.cyl(12), gold, 0, 0, 0.16, 0.08, 0.025, 0.08, Math.PI / 2), part(G.box(), steel, 0, 0, 0.72, 0.03, 0.06, 1.05));
  const glint = halo('#cfefff', 1.4, 0); glint.position.set(0, 0, 1.2); sword.add(glint);
  const aura = halo('#4fb8ff', 3.2, 0.12); aura.position.y = 1.1; body.add(aura);
  root.add(blobShadow(0.75));
  root.userData = { body, head, shA, swA, shield, sword, glint, aura, mats: [lac, lac2, iron, wood, steel], r: 0.62, hy: 1.1 }; return root;
}
// a snow fox spirit: white fur, ink-tipped ears, a great tail with a cold blue flame at its tip. It blinks from place to place in a puff of snow.
export function makeFox() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = own('#f2f6ff', { roughness: 0.85, transparent: true, emissive: '#5a8cff', emissiveIntensity: 0.16 }), ink = own('#2a3040', { transparent: true }), blue = own('#bfe8ff', { emissive: '#4ab8ff', emissiveIntensity: 1.3, transparent: true });
  add(body, part(G.sph(16), fur, 0, 0.48, 0, 0.3, 0.27, 0.5), part(G.sph(14), fur, 0, 0.52, 0.3, 0.24, 0.26, 0.26));
  const head = new THREE.Group(); head.position.set(0, 0.78, 0.48); body.add(head);
  add(head, part(G.sph(16), fur, 0, 0, 0, 0.21, 0.19, 0.2), part(G.cone(12), fur, 0, -0.04, 0.2, 0.1, 0.24, 0.09, Math.PI / 2), part(G.sph(8), ink, 0, -0.03, 0.33, 0.035));
  for (const s of [-1, 1]) { add(head, part(G.cone(8), fur, s * 0.12, 0.2, -0.02, 0.08, 0.22, 0.05, 0, 0, s * -0.3), part(G.cone(8), ink, s * 0.135, 0.28, -0.015, 0.045, 0.09, 0.03, 0, 0, s * -0.3)); }
  const eyeM = new THREE.MeshBasicMaterial({ color: '#2a7aff', transparent: true });
  for (const s of [-1, 1]) head.add(part(G.sph(8), eyeM, s * 0.085, 0.04, 0.16, 0.035, 0.022, 0.02, 0, 0, s * 0.35));
  const legs = [];
  for (const [x, z] of [[-0.14, 0.32], [0.14, 0.32], [-0.14, -0.3], [0.14, -0.3]]) { const l = new THREE.Group(); l.position.set(x, 0.42, z); l.add(part(G.cyl(6), fur, 0, -0.2, 0, 0.055, 0.42, 0.055), part(G.sph(8), ink, 0, -0.4, 0.02, 0.06, 0.04, 0.08)); body.add(l); legs.push(l); }
  // the tail: three puffs curling up, the last one burning blue
  const tail = new THREE.Group(); tail.position.set(0, 0.55, -0.45); body.add(tail);
  add(tail, part(G.sph(12), fur, 0, 0.05, -0.15, 0.17, 0.17, 0.24, -0.6), part(G.sph(12), fur, 0, 0.28, -0.32, 0.2, 0.22, 0.22), part(G.sph(12), blue, 0, 0.55, -0.32, 0.17, 0.2, 0.17));
  const flame = halo('#7fd0ff', 1.6, 0.6); flame.position.set(0, 0.6, -0.32); tail.add(flame);
  const aura = halo('#bfe6ff', 2.6, 0.18); aura.position.y = 0.6; body.add(aura);
  const sh = blobShadow(0.5); root.add(sh);
  root.userData = { body, head, legs, tail, flame, aura, eyeM, shadow: sh, fade: [fur, ink, blue], mats: [fur, ink, blue], r: 0.5, hy: 0.6 }; return root;
}
// a swarm of moon moths: dusky wings with pale eye-spots, circling a dark heart. Light makes them burst apart.
let MOTHW = null;
function mothWingTex() {
  if (MOTHW) return MOTHW;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#6a5a8a'; x.beginPath(); x.ellipse(32, 32, 30, 22, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#3a2e52'; x.beginPath(); x.ellipse(32, 40, 26, 12, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#e6dcff'; x.beginPath(); x.arc(40, 26, 7, 0, Math.PI * 2); x.fill(); x.fillStyle = '#2a1e40'; x.beginPath(); x.arc(40, 26, 3.5, 0, Math.PI * 2); x.fill();
  MOTHW = new THREE.CanvasTexture(c); return MOTHW;
}
export function makeMoths(n) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wm = new THREE.MeshStandardMaterial({ map: mothWingTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9, emissive: '#6a58b0', emissiveIntensity: 0.55 });
  const bm = new THREE.MeshStandardMaterial({ color: '#2a2236', roughness: 0.8 });
  const wg = new THREE.PlaneGeometry(0.34, 0.26); wg.rotateX(-Math.PI / 2); wg.translate(0.17, 0, 0);
  const wings = new THREE.InstancedMesh(wg, wm, n * 2), bodies = new THREE.InstancedMesh(G.sph(6), bm, n);
  wings.frustumCulled = bodies.frustumCulled = false; body.add(wings, bodies);
  const heart = halo('#7a5aff', 2.4, 0.35); heart.position.y = 1.1; body.add(heart);
  const M = []; for (let i = 0; i < n; i++) M.push({ r: 0.45 + Math.random() * 0.75, w: (1.6 + Math.random() * 1.8) * (Math.random() < 0.5 ? -1 : 1), a: Math.random() * 6.28, y: 0.5 + Math.random() * 1.2, yw: 1 + Math.random() * 2, fl: 18 + Math.random() * 10, ph: Math.random() * 6.28, sx: 0, sy: 0, sz: 0 });
  root.add(blobShadow(1.1));
  root.userData = { body, wings, bodies, heart, M, wm, r: 0.95, hy: 1.1, mats: [wm] }; return root;
}
// the Coin Shrine: a little roofed altar with an offering box, a twisted rope with paper streamers, a hanging bell and two stone foxes
export function makeCoinShrine() {
  const root = new THREE.Group();
  const wood = mat('#7a3a24', { roughness: 0.6 }), dark = mat('#3a2418'), roof = mat('#2c3446', { roughness: 0.55 }), stone = mat('#8c8a86', { roughness: 0.9 }), gold = mat('#d8b04a', { roughness: 0.3, metalness: 0.85 }), rope = mat('#e0cfa0'), paper = mat('#f6f2e8');
  // stone base and steps
  add(root, part(G.box(), stone, 0, 0.12, 0, 2.6, 0.24, 2.0), part(G.box(), stone, 0, 0.06, 1.2, 1.4, 0.12, 0.5));
  // four posts and a curved double roof
  for (const [x, z] of [[-1.05, -0.75], [1.05, -0.75], [-1.05, 0.75], [1.05, 0.75]]) root.add(part(G.cyl(8), wood, x, 1.2, z, 0.07, 2.0, 0.07));
  add(root, part(G.box(), wood, 0, 2.22, 0.75, 2.3, 0.1, 0.1), part(G.box(), wood, 0, 2.22, -0.75, 2.3, 0.1, 0.1));
  const r1 = part(G.cone(4), roof, 0, 2.62, 0, 2.2, 0.8, 1.75, 0, Math.PI / 4); r1.scale.set(2.0, 0.75, 1.55); root.add(r1);
  root.add(part(G.box(), dark, 0, 2.98, 0, 0.16, 0.12, 1.4), part(G.box(), gold, 0, 3.06, 0, 0.2, 0.05, 1.45));
  // back wall with a round mirror
  add(root, part(G.box(), dark, 0, 1.1, -0.72, 2.0, 1.75, 0.06), part(G.cyl(24), gold, 0, 1.45, -0.66, 0.32, 0.04, 0.32, Math.PI / 2));
  const mirror = halo('#ffe6a8', 1.8, 0.35); mirror.position.set(0, 1.45, -0.6); root.add(mirror);
  // the offering box: slatted top, gold coin slot
  const box = new THREE.Group(); box.position.set(0, 0.24, 0.55); root.add(box);
  add(box, part(G.box(), wood, 0, 0.32, 0, 1.2, 0.64, 0.6), part(G.box(), dark, 0, 0.66, 0, 1.3, 0.06, 0.7));
  for (let i = -2; i <= 2; i++) box.add(part(G.box(), dark, i * 0.22, 0.7, 0, 0.08, 0.05, 0.6));
  box.add(part(G.box(), gold, 0, 0.36, 0.305, 0.7, 0.08, 0.01), part(G.box(), gold, 0, 0.2, 0.305, 0.7, 0.04, 0.01));
  // the shimenawa rope and zigzag paper streamers
  const ro = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 24, Math.PI), rope); ro.position.set(0, 2.12, 0.8); ro.rotation.set(0, 0, Math.PI); ro.scale.set(1, 0.18, 1); root.add(ro);
  for (const x of [-0.6, 0, 0.6]) for (let j = 0; j < 3; j++) root.add(part(G.box(), paper, x + (j % 2 ? 0.05 : -0.05), 1.86 - j * 0.12, 0.8, 0.09, 0.11, 0.01));
  // the bell and its rope
  const bell = new THREE.Group(); bell.position.set(0, 2.05, 0.85); root.add(bell);
  add(bell, part(G.sph(12), gold, 0, -0.18, 0, 0.13, 0.12, 0.13), part(G.cyl(6), mat('#c8382a'), 0, -0.75, 0, 0.035, 1.0, 0.035));
  // two stone foxes guard the steps
  for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * 1.65, 0, 1.1); f.rotation.y = -s * 0.4; root.add(f);
    add(f, part(G.box(), stone, 0, 0.25, 0, 0.5, 0.5, 0.5), part(G.sph(10), stone, 0, 0.72, 0, 0.2, 0.25, 0.2), part(G.sph(10), stone, 0, 1.0, 0.06, 0.15, 0.14, 0.15), part(G.cone(6), stone, -0.08, 1.15, 0.04, 0.05, 0.12, 0.04), part(G.cone(6), stone, 0.08, 1.15, 0.04, 0.05, 0.12, 0.04), part(G.box(), mat('#c8382a'), 0, 0.86, 0.12, 0.28, 0.12, 0.04)); }
  const glow = halo('#ffd88a', 4.5, 0.2); glow.position.set(0, 1.0, 0.6); root.add(glow);
  root.userData = { bell, glow, mirror }; return root;
}

/* ================= Chapter 4: the falling stars ================= */
function starShape(n, r0, r1) { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r1 : r0, a = Math.PI / 2 + i / (n * 2) * Math.PI * 2; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; }
const STARGEO = new Map();
function starGeo(depth) { const k = 'st' + depth; if (!STARGEO.has(k)) { const g = new THREE.ExtrudeGeometry(starShape(5, 1, 0.42), { depth, bevelEnabled: true, bevelThickness: depth * 0.6, bevelSize: 0.08, bevelSegments: 2 }); g.center(); STARGEO.set(k, g); } return STARGEO.get(k); }
// a falling star: a white-hot five-pointed star wrapped in a gold glow
export function makeFallStar() {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  const core = new THREE.MeshStandardMaterial({ color: '#fff6dc', emissive: '#ffd27a', emissiveIntensity: 2.2, roughness: 0.3 });
  spin.add(part(starGeo(0.35), core, 0, 0, 0, 0.32, 0.32, 0.32));
  const h1 = halo('#fff0c0', 1.6, 0.95), h2 = halo('#ffb84a', 4.2, 0.45); root.add(h1, h2);
  root.userData = { spin, core, h1, h2 }; return root;
}
// a star shard: a long pale crystal that hums with light
export function makeShard() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 1.1;
  const m = own('#e6f0ff', { emissive: '#7aa8ff', emissiveIntensity: 1.1, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 });
  body.add(part(G.oct(), m, 0, 0, 0, 0.2, 0.5, 0.2), part(G.oct(), m, 0.16, -0.18, 0.04, 0.08, 0.22, 0.08, 0, 0, -0.5), part(G.oct(), m, -0.13, -0.2, -0.05, 0.07, 0.18, 0.07, 0, 0, 0.6));
  const h = halo('#bcd4ff', 2.4, 0.7); body.add(h);
  root.add(blobShadow(0.4)); root.userData = { body, m, halo: h }; return root;
}
// the constellations on the star dials, as points in a unit disc and the lines between them
export const CONST = {
  bird: { p: [[0, 0.72], [-0.2, 0.3], [0.18, 0.18], [-0.55, -0.05], [0.05, -0.32], [0.5, -0.5]], l: [[0, 1], [1, 2], [1, 3], [2, 4], [4, 5]] },
  fish: { p: [[-0.6, 0.1], [-0.25, 0.4], [0.2, 0.3], [0.55, 0.0], [0.15, -0.35], [-0.3, -0.25], [0.7, 0.45]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [3, 6]] },
  ladder: { p: [[-0.3, -0.7], [0.3, -0.7], [-0.3, -0.15], [0.3, -0.15], [-0.25, 0.4], [0.35, 0.35], [0.05, 0.78]], l: [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5], [5, 6]] }
};
// a star dial: a bronze ring on a stone post, tipped toward the viewer, with a turning disc of stars inside
export function makeDial(shape) {
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); tilt.position.y = 0.85; tilt.rotation.x = 0.95;
  const bronze = own('#a8844a', { roughness: 0.35, metalness: 0.8 }), dark = own('#1a1c34', { roughness: 0.6, emissive: '#06081a' });
  root.add(part(G.cyl(8), bronze, 0, 0.36, -0.12, 0.07, 0.72, 0.07, -0.3), part(G.sph(10), bronze, 0, 0.06, -0.02, 0.2, 0.08, 0.2));
  add(tilt, part(G.cyl(32), dark, 0, 0, 0, 0.78, 0.06, 0.78), part(G.torus(0.06, 40), bronze, 0, 0.035, 0, 0.8, 0.8, 0.8, Math.PI / 2));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; tilt.add(part(G.sph(6), bronze, Math.sin(a) * 0.86, 0.04, Math.cos(a) * 0.86, i % 2 ? 0.035 : 0.06, 0.03, i % 2 ? 0.035 : 0.06)); }
  const rot = new THREE.Group(); rot.position.y = 0.05; tilt.add(rot);
  const C = CONST[shape], starM = new THREE.MeshBasicMaterial({ color: '#8a96c8' }), lineM = new THREE.MeshBasicMaterial({ color: '#4a5490', transparent: true, opacity: 0.8 });
  const dots = [];
  for (const [x, y] of C.p) { const d = part(G.sph(8), starM, x * 0.62, 0.02, -y * 0.62, 0.045, 0.02, 0.045); rot.add(d); dots.push(d); }
  for (const [a, b] of C.l) { const [x0, y0] = C.p[a], [x1, y1] = C.p[b], L = Math.hypot(x1 - x0, y1 - y0) * 0.62; const ln = part(G.box(), lineM, (x0 + x1) / 2 * 0.62, 0.015, -(y0 + y1) / 2 * 0.62, 0.016, 0.008, L); ln.rotation.y = Math.atan2(x1 - x0, -(y1 - y0)); rot.add(ln); }
  // a little gold pointer at the top of the disc so its turn is easy to read
  rot.add(part(G.cone(4), bronze, 0, 0.02, -0.7, 0.05, 0.12, 0.03, -Math.PI / 2, 0, 0));
  const h = halo('#ffe0a0', 2.2, 0); h.position.set(0, 0.2, 0); tilt.add(h);
  root.userData = { rot, tilt, starM, lineM, halo: h, dots }; return root;
}
// a mural for the observatory: a painted panel with a scene and a constellation drawn in gold the right way up
export function muralTex(shape, scene) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 420; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 420); gr.addColorStop(0, '#1c2048'); gr.addColorStop(1, '#0e1028'); x.fillStyle = gr; x.fillRect(0, 0, 512, 420);
  // flecks of old paint and a worn border
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${200 + Math.random() * 55},${200 + Math.random() * 40},255,${Math.random() * 0.5})`; const r = Math.random() * 1.6; x.beginPath(); x.arc(Math.random() * 512, Math.random() * 420, r, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(200,168,96,0.8)'; x.lineWidth = 6; x.strokeRect(10, 10, 492, 400); x.lineWidth = 2; x.strokeRect(22, 22, 468, 376);
  const gold = 'rgba(255,214,130,0.95)', pale = 'rgba(220,230,255,0.85)';
  x.lineCap = 'round'; x.lineJoin = 'round';
  // the scene, painted simply on the right half
  const P = (px, py) => [px, py];
  x.save(); x.translate(330, 210);
  if (scene === 1) { // a star falls from the sky onto the meadow
    x.strokeStyle = pale; x.lineWidth = 3; x.beginPath(); x.moveTo(-90, 120); x.quadraticCurveTo(0, 90, 120, 120); x.stroke();
    x.strokeStyle = gold; x.lineWidth = 4; x.beginPath(); x.moveTo(90, -150); x.lineTo(10, 70); x.stroke(); star5(x, 10, 78, 20, gold);
    for (let i = 0; i < 5; i++) { x.fillStyle = pale; x.beginPath(); x.arc(-80 + i * 40, 115 - (i % 2) * 6, 4, 0, 7); x.fill(); }
  } else if (scene === 2) { // the star tries to climb back; the stargazers build a tower and a long ladder that falls short
    x.strokeStyle = pale; x.lineWidth = 4; x.strokeRect(-110, -10, 60, 130); x.beginPath(); x.moveTo(-115, -10); x.lineTo(-80, -50); x.lineTo(-45, -10); x.stroke();
    x.strokeStyle = gold; x.lineWidth = 3; x.beginPath(); x.moveTo(-20, 120); x.lineTo(60, -120); x.moveTo(10, 120); x.lineTo(90, -120); for (let k = 0; k < 9; k++) { const t = k / 8; x.moveTo(-20 + 80 * t, 120 - 240 * t); x.lineTo(10 + 80 * t, 120 - 240 * t); } x.stroke();
    star5(x, 120, -150, 14, gold); x.setLineDash([6, 10]); x.beginPath(); x.moveTo(95, -125); x.lineTo(118, -140); x.stroke(); x.setLineDash([]);
  } else { // the star cuts a black thread that ties a weaver's loom under the moon
    x.strokeStyle = pale; x.lineWidth = 4; x.beginPath(); x.arc(40, -90, 46, 0, 7); x.stroke(); x.beginPath(); x.arc(-60, 40, 50, 0, 7); x.stroke();
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; x.beginPath(); x.moveTo(-60, 40); x.lineTo(-60 + Math.cos(a) * 50, 40 + Math.sin(a) * 50); x.stroke(); }
    x.strokeStyle = '#3a2a5a'; x.lineWidth = 5; x.beginPath(); x.moveTo(-10, 20); x.lineTo(50, -40); x.moveTo(62, -52); x.lineTo(110, -100); x.stroke();
    star5(x, 56, -46, 16, gold);
  }
  x.restore();
  // the constellation on the left, in gold, the way the dial must be turned
  const C = CONST[shape]; x.save(); x.translate(140, 210);
  x.strokeStyle = gold; x.lineWidth = 3; x.beginPath(); for (const [a, b] of C.l) { x.moveTo(C.p[a][0] * 105, -C.p[a][1] * 105); x.lineTo(C.p[b][0] * 105, -C.p[b][1] * 105); } x.stroke();
  for (const [px, py] of C.p) { x.fillStyle = '#fff2c8'; x.beginPath(); x.arc(px * 105, -py * 105, 6, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(200,168,96,0.7)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 118, 0, 7); x.stroke();
  x.fillStyle = gold; x.beginPath(); x.moveTo(0, -132); x.lineTo(-8, -118); x.lineTo(8, -118); x.closePath(); x.fill();
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function star5(x, cx, cy, r, col) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.42 : r, a = -Math.PI / 2 + i / 10 * 6.283; if (i) x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
export function makeMural(shape, scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.62), new THREE.MeshStandardMaterial({ map: muralTex(shape, scene), roughness: 0.85, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 }));
  m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 0.35; return m;
}
// a starry cloth texture for Sora's cloak
let SKYCLOTH = null;
function skyClothTex() {
  if (SKYCLOTH) return SKYCLOTH; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2a3270'); gr.addColorStop(1, '#0c0e2a'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) { const r = Math.random() < 0.08 ? 1.8 : 0.8; x.fillStyle = `rgba(255,${230 + Math.random() * 25},${190 + Math.random() * 60},${0.5 + Math.random() * 0.5})`; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, r, 0, 7); x.fill(); }
  SKYCLOTH = new THREE.CanvasTexture(c); SKYCLOTH.wrapS = SKYCLOTH.wrapT = THREE.RepeatWrapping; SKYCLOTH.colorSpace = THREE.SRGBColorSpace; return SKYCLOTH;
}
// Sora, a lost star spirit: a small glowing child in a cloak of night sky, a star crown behind the head, and a long comet tail of light
export function makeSora() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 0.3;
  const M = {
    cloak: own('#ffffff', { map: skyClothTex(), roughness: 0.8, emissive: '#1a2058', emissiveIntensity: 0.6, side: THREE.DoubleSide }),
    skin: own('#fff4dc', { emissive: '#ffcf7a', emissiveIntensity: 0.9, roughness: 0.45 }),
    gold: own('#ffd88a', { emissive: '#ffb040', emissiveIntensity: 1.4, roughness: 0.3, metalness: 0.4 }),
    eye: new THREE.MeshBasicMaterial({ color: '#16122a' }), shine: new THREE.MeshBasicMaterial({ color: '#ffffff' })
  };
  // the cloak: a soft bell that frays into points of starlight at the hem
  const cp = []; for (let i = 0; i <= 12; i++) { const t = i / 12; cp.push(new THREE.Vector2(0.12 + Math.pow(1 - t, 1.4) * 0.62 + Math.sin(t * 8) * 0.015, -0.2 + t * 1.25)); }
  const cloak = new THREE.Mesh(new THREE.LatheGeometry(cp, 26), M.cloak); body.add(cloak);
  const hem = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, p = part(G.cone(4), M.cloak, Math.cos(a) * 0.68, -0.42 - (i % 2) * 0.1, Math.sin(a) * 0.68, 0.1, 0.5 + (i % 3) * 0.12, 0.04, Math.PI, -a, 0); body.add(p); hem.push(p);
    const tip = halo('#ffe6a8', 0.35, 0.8); tip.position.set(Math.cos(a) * 0.7, -0.75 - (i % 2) * 0.12, Math.sin(a) * 0.7); body.add(tip); }
  // collar and a small gold clasp
  body.add(part(G.torus(0.25, 24), M.cloak, 0, 1.04, 0, 0.24, 0.24, 0.5, Math.PI / 2), part(starGeo(0.2), M.gold, 0, 0.98, 0.25, 0.07, 0.07, 0.07));
  // the head: a round glowing face with big dark eyes
  const head = new THREE.Group(); head.position.y = 1.4; body.add(head);
  head.add(part(G.sph(20), M.skin, 0, 0, 0, 0.36, 0.34, 0.33));
  const eyes = [];
  for (const s of [-1, 1]) { const e = part(G.sph(12), M.eye, s * 0.12, 0.01, 0.28, 0.07, 0.09, 0.04); head.add(e); eyes.push(e); head.add(part(G.sph(6), M.shine, s * 0.12 + 0.02, 0.04, 0.315, 0.018)); }
  const mouth = part(G.torus(0.3, 12), M.eye, 0, -0.12, 0.3, 0.035, 0.022, 0.02, 0, 0, Math.PI); head.add(mouth);
  for (const s of [-1, 1]) head.add(part(G.sph(8), new THREE.MeshBasicMaterial({ color: '#ffb0a0', transparent: true, opacity: 0.5 }), s * 0.21, -0.07, 0.25, 0.05, 0.03, 0.02));
  // five little rays of light like hair, and the star crown standing behind the head
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; head.add(part(G.cone(6), M.gold, Math.sin(a) * 0.26, 0.28 + Math.cos(a) * 0.06, -0.05, 0.06, 0.22, 0.06, 0, 0, -a)); }
  const crown = new THREE.Group(); crown.position.set(0, 0.12, -0.34); head.add(crown);
  crown.add(part(starGeo(0.12), M.gold, 0, 0, 0, 0.42, 0.42, 0.42)); const ch = halo('#ffe8a8', 2.2, 0.55); ch.position.z = -0.05; crown.add(ch);
  // little arms in the cloak's sleeves, ending in hands of light
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.3, 0.92, 0); body.add(a); a.add(part(G.cyl(8), M.cloak, 0, -0.22, 0, 0.09, 0.44, 0.09)); const hnd = part(G.sph(10), M.skin, 0, -0.47, 0, 0.08); a.add(hnd); const hh = halo('#fff0c0', 0.6, 0.7); hh.position.y = -0.47; a.add(hh); a.rotation.z = s * 0.35; arms.push(a); }
  // the comet tail: a chain of glows that streams behind as Sora flies
  const tail = []; for (let i = 0; i < 9; i++) { const h = halo(i % 2 ? '#ffd88a' : '#fff2c8', 1.4 - i * 0.12, 0.6 - i * 0.05); root.add(h); tail.push(h); }
  const glow = halo('#ffe0a0', 5.2, 0.32); glow.position.y = 1.0; body.add(glow);
  const shadow = blobShadow(0.8); root.add(shadow);
  root.userData = { body, head, eyes, mouth, crown, arms, tail, glow, shadow, hem, mats: [M.cloak, M.skin, M.gold], M, r: 0.9 }; return root;
}

/* ============ lookout spire: a tall weathered rock with handholds, a little wooden deck and a banner on top ============ */
export function makeLookout(snow) {
  const root = new THREE.Group(), rock = mat(snow ? '#8f97a4' : '#8a7f72', { roughness: 0.95 }), rock2 = mat(snow ? '#a7aebb' : '#9d9184', { roughness: 0.95 }), moss = mat(snow ? '#eef3f8' : '#5f8a4a', { roughness: 0.9 }),
    wood = mat('#7a4a2c', { roughness: 0.7 }), dark = mat('#3a2418'), cloth = mat('#c8312b', { roughness: 0.6 }), gold = mat('#d8b04a', { roughness: 0.35, metalness: 0.7 }), vine = mat('#4f7a3c');
  // the spire: stacked, leaning rocks narrowing to the top
  const st = [[0, 0.9, 0, 1.75, 1.0], [0.1, 2.3, -0.05, 1.5, 1.0], [-0.08, 3.6, 0.05, 1.3, 0.95], [0.06, 4.8, 0, 1.15, 0.95], [0, 6.0, 0.02, 1.0, 0.9]];
  st.forEach(([x, y, z, r, h], i) => { const m = part(G.oct(), i % 2 ? rock2 : rock, x, y, z, r, h * 0.95, r * 0.92, 0.1 * (i % 2 ? 1 : -1), i * 0.7, 0.06); m.castShadow = true; root.add(m);
    const c = part(G.sph(10), moss, x + r * 0.35, y + h * 0.55, z - r * 0.2, r * 0.55, 0.12, r * 0.5); root.add(c); });
  // handholds and a vine up the climbing face (the face looks toward +z)
  for (let i = 0; i < 9; i++) { const y = 0.7 + i * 0.68, s = 1.62 - i * 0.075; root.add(part(G.box(), rock2, (i % 2 ? 0.28 : -0.28), y, s, 0.34, 0.1, 0.22)); }
  const pts = []; for (let i = 0; i <= 14; i++) { const y = 0.1 + i * 0.47; pts.push(new THREE.Vector3(Math.sin(i * 0.9) * 0.22, y, 1.66 - y * 0.08)); }
  const v = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.04, 5, false), vine); root.add(v);
  for (let i = 1; i < 14; i += 2) { const p = pts[i]; root.add(part(G.sph(6), moss, p.x + 0.08, p.y, p.z + 0.03, 0.12, 0.06, 0.1)); }
  // the deck
  const top = 6.85; root.add(part(G.cyl(10), wood, 0, top, 0, 1.25, 0.16, 1.25));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; if (i === 2) continue; root.add(part(G.cyl(6), wood, Math.sin(a) * 1.12, top + 0.38, Math.cos(a) * 1.12, 0.05, 0.62, 0.05)); }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.035, 5, 28, Math.PI * 1.65), wood); rail.rotation.set(Math.PI / 2, 0, Math.PI * 0.82); rail.position.y = top + 0.68; root.add(rail);
  // the banner pole and a long red banner that the wind can move
  root.add(part(G.cyl(6), dark, -0.8, top + 1.4, -0.6, 0.05, 2.8, 0.05), part(G.sph(8), gold, -0.8, top + 2.85, -0.6, 0.09));
  const bn = new THREE.Group(); bn.position.set(-0.8, top + 2.55, -0.6); const flag = part(G.box(), cloth, 0.45, -0.32, 0, 0.9, 0.62, 0.02); bn.add(flag); bn.add(part(G.box(), gold, 0.45, -0.32, 0.015, 0.22, 0.22, 0.01, 0, 0, Math.PI / 4)); root.add(bn);
  const glow = halo('#ffe6a8', 2.6, 0.0); glow.position.set(0, top + 0.8, 0); root.add(glow);
  root.userData = { top, banner: bn, glow, face: 1.75 };
  return root;
}

/* ============ spirit shrine: a small mossy stone shrine with a blue spirit flame and three orb cups ============ */
export function makeSpiritShrine() {
  const root = new THREE.Group(), stone = mat('#8c8a86', { roughness: 0.9 }), stone2 = mat('#6f6d6a', { roughness: 0.9 }), moss = mat('#5f8a4a'), wood = mat('#7a3a24'), rope = mat('#e8dcc0'), paper = mat('#fbf6ea');
  add(root, part(G.box(), stone2, 0, 0.12, 0, 2.2, 0.24, 2.2), part(G.box(), stone, 0, 0.36, 0, 1.6, 0.24, 1.6), part(G.cyl(8), stone, 0, 1.0, 0, 0.42, 1.05, 0.42));
  add(root, part(G.box(), stone, 0, 1.6, 0, 1.0, 0.18, 1.0), part(G.cone(4), stone2, 0, 1.95, 0, 0.95, 0.5, 0.95, 0, Math.PI / 4), part(G.sph(8), stone, 0, 2.28, 0, 0.13));
  root.add(part(G.sph(10), moss, 0.4, 0.5, 0.45, 0.4, 0.1, 0.35), part(G.sph(10), moss, -0.55, 0.26, -0.6, 0.45, 0.1, 0.4));
  // the sacred rope with paper streamers
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 6, 20), rope); r.rotation.x = Math.PI / 2; r.position.y = 1.25; root.add(r);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; root.add(part(G.box(), paper, Math.sin(a) * 0.47, 1.08, Math.cos(a) * 0.47, 0.07, 0.26, 0.02, 0, a, 0)); }
  // the flame and its orb cups
  const fl = halo('#7fd4ff', 1.5, 0.85); fl.position.set(0, 1.45, 0.43); root.add(fl);
  const core = halo('#e8fbff', 0.55, 0.95); core.position.set(0, 1.42, 0.45); root.add(core);
  const cups = []; for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.5; root.add(part(G.cyl(10), stone2, x, 0.53, 0.72, 0.13, 0.1, 0.13)); const o = halo('#bfe8ff', 0.5, 0.0); o.position.set(x, 0.72, 0.72); root.add(o); cups.push(o); }
  root.userData = { flame: fl, core, cups };
  return root;
}

/* ============ leaf kite: a broad leaf on a little bamboo frame, held over Popo's head ============ */
export function makeLeafKite() {
  const root = new THREE.Group(), leaf = mat('#6fae4f', { roughness: 0.6, side: THREE.DoubleSide }), vein = mat('#3f6e2e'), bam = mat('#c9b27a');
  const sh = new THREE.Shape(); sh.moveTo(0, -0.9); sh.bezierCurveTo(0.95, -0.55, 0.95, 0.5, 0, 1.0); sh.bezierCurveTo(-0.95, 0.5, -0.95, -0.55, 0, -0.9);
  const lg = new THREE.ShapeGeometry(sh, 16); const L = new THREE.Mesh(lg, leaf); L.rotation.x = -Math.PI / 2; L.scale.set(1.25, 1.0, 1); L.position.y = 1.55; root.add(L);
  root.add(part(G.box(), vein, 0, 1.56, 0.05, 0.03, 0.01, 1.85));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) root.add(part(G.box(), vein, s * 0.32, 1.56, -0.35 + i * 0.45, 0.62, 0.008, 0.02, 0, s * 0.55, 0));
  root.add(part(G.cyl(6), bam, 0.28, 1.15, 0, 0.025, 0.82, 0.025, 0, 0, -0.32), part(G.cyl(6), bam, -0.28, 1.15, 0, 0.025, 0.82, 0.025, 0, 0, 0.32), part(G.cyl(6), bam, 0, 1.53, 0, 0.02, 1.6, 0.02, Math.PI / 2, 0, 0));
  root.userData = { leaf: L };
  return root;
}

/* ============ Chapter 8 ============ */
// the Grey Heron: a great folded-paper heron, grey as the patches Nanashi leaves, with Sasanami's festival lantern stolen in its beak
export function makeHeron() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 2.5;
  const paper = own('#d2cfc8', { flatShading: true, roughness: 0.85 }), paper2 = own('#a9a59d', { flatShading: true, roughness: 0.85 }), ink = own('#3a3a42', { roughness: 0.6 });
  paper.side = paper2.side = THREE.DoubleSide;
  add(body, part(G.oct(), paper, 0, 0, 0, 0.95, 0.72, 1.6), part(G.oct(), paper2, 0, -0.18, -0.2, 0.78, 0.5, 1.3), part(G.cone(4), paper2, 0, 0.05, -1.75, 0.42, 1.3, 0.22, -Math.PI / 2 - 0.2, Math.PI / 4));
  // the neck folds in two, so it can coil back and strike
  const neck = new THREE.Group(); neck.position.set(0, 0.45, 1.15); body.add(neck);
  neck.add(part(G.box(), paper, 0, 0.75, 0, 0.2, 1.5, 0.22, -0.15));
  const neck2 = new THREE.Group(); neck2.position.set(0, 1.45, 0.1); neck.add(neck2);
  neck2.add(part(G.box(), paper, 0, 0.55, 0.05, 0.17, 1.1, 0.19, 0.35));
  const head = new THREE.Group(); head.position.set(0, 1.1, 0.3); neck2.add(head);
  add(head, part(G.oct(), paper, 0, 0, 0, 0.26, 0.22, 0.42), part(G.cone(4), ink, 0, -0.02, 0.95, 0.09, 1.25, 0.07, Math.PI / 2, Math.PI / 4),
    part(G.box(), ink, 0, 0.18, -0.35, 0.04, 0.04, 0.7, 0.4), part(G.box(), ink, 0, 0.12, -0.42, 0.03, 0.03, 0.6, 0.6));
  const eyeM = new THREE.MeshBasicMaterial({ color: '#c8d8e8' });
  for (const sx of [-1, 1]) add(head, part(G.sph(8), ink, sx * 0.17, 0.06, 0.12, 0.06, 0.06, 0.06), part(G.sph(6), eyeM, sx * 0.2, 0.08, 0.15, 0.022));
  // the stolen lantern swings from the beak on a cord: the one place a shuriken can make the heron let go
  const lan = new THREE.Group(); lan.position.set(0, -0.12, 1.3); head.add(lan);
  const lanM = own('#ffd8a0', { emissive: '#ff8a2a', emissiveIntensity: 0.9 });
  add(lan, part(G.cyl(4), ink, 0, -0.2, 0, 0.01, 0.4, 0.01), part(G.sph(12), lanM, 0, -0.62, 0, 0.24, 0.3, 0.24), part(G.cyl(10), ink, 0, -0.34, 0, 0.1, 0.05, 0.1), part(G.cyl(10), ink, 0, -0.9, 0, 0.1, 0.05, 0.1));
  const lh = halo('#ffb060', 2.6, 0.55); lh.position.y = -0.62; lan.add(lh);
  const gem = new THREE.Object3D(); gem.position.y = -0.62; lan.add(gem);
  // folded wings
  const wl = new THREE.Group(), wr = new THREE.Group(); wl.position.set(-0.5, 0.35, 0.3); wr.position.set(0.5, 0.35, 0.3); body.add(wl, wr);
  const wgeo = sp => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.5, sp * 1.6, 0.15, 0.1, 0, 0, -1.4, sp * 3.2, 0.05, -0.9, sp * 1.8, -0.05, -1.8], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); g.computeVertexNormals(); return g; };
  wl.add(new THREE.Mesh(wgeo(-1), paper)); wr.add(new THREE.Mesh(wgeo(1), paper));
  wl.add(part(G.box(), ink, -1.6, 0.1, -0.4, 3.2, 0.02, 0.04, 0, 0.32, 0)); wr.add(part(G.box(), ink, 1.6, 0.1, -0.4, 3.2, 0.02, 0.04, 0, -0.32, 0));
  // long legs, folded thin
  const legs = [];
  for (const sx of [-1, 1]) { const L = new THREE.Group(); L.position.set(sx * 0.32, -0.45, 0.1); body.add(L); legs.push(L);
    add(L, part(G.cyl(5), ink, 0, -1.0, 0, 0.05, 2.0, 0.05), part(G.box(), ink, 0, -2.02, 0.22, 0.06, 0.03, 0.6), part(G.box(), ink, sx * 0.14, -2.02, 0.12, 0.05, 0.03, 0.4, 0, sx * 0.6, 0)); }
  const sh = blobShadow(1.6); root.add(sh);
  root.userData = { body, neck, neck2, head, gem, lan, lanM, lanHalo: lh, wl, wr, legs, shadow: sh, mats: [paper, paper2], r: 1.6, hy: 3 }; return root;
}
// Tora-Sen: Version 48.2 uses one model everywhere, the same fluffy rig as the playable Tora in Chapter 17:
// warm tiger-orange striped fur, upright pointed ears, a slate-blue gi, the striped tiger mask and Sen's half of the medallion.
export function makeTora() {
  const root = makeHero({ tora: true }), u = root.userData;
  root.traverse(o => { const m = o.material; if (o.isMesh && m && m.isMeshStandardMaterial && !(m.userData && m.userData.fur) && !o.userData.noAO) rimify(m, { k: 0.9, hero: FURNIGHT }); });
  u.med = u.toraMed; u.medHalo = null; u.h = 1.3; u.npcTora = true; return root;
}
// a lantern post Nanashi has made the town forget: grey stone, a grey paper lantern that waits for a bark to light it
export function makeQuietPost() {
  const root = new THREE.Group(), st = mat('#8a8a8e'), st2 = mat('#6e6e74');
  add(root, part(G.box(), st2, 0, 0.12, 0, 0.8, 0.24, 0.8), part(G.cyl(8), st, 0, 1.0, 0, 0.12, 1.8, 0.12), part(G.box(), st2, 0, 1.92, 0, 0.9, 0.08, 0.08), part(G.cyl(4), st2, 0.38, 1.78, 0, 0.01, 0.24, 0.01));
  const paper = own('#9a9a9c', { emissive: '#000000', roughness: 0.8 }), rim = mat('#2a2226');
  const lan = new THREE.Group(); lan.position.set(0.38, 1.38, 0); root.add(lan);
  add(lan, part(G.sph(12), paper, 0, 0, 0, 0.24, 0.3, 0.24), part(G.cyl(10), rim, 0, 0.29, 0, 0.1, 0.05, 0.1), part(G.cyl(10), rim, 0, -0.29, 0, 0.1, 0.05, 0.1));
  const h = halo('#ffb060', 3.0, 0); lan.add(h);
  root.add(blobShadow(0.5)); root.userData = { paper, halo: h, lan, r: 0.4 }; return root;
}

/* ============ Chapter 9 ============ */
// the Grey Kettle: a great iron kettle spirit, grey and cold-hearted, puffing Nanashi's quiet steam
export function makeKettle() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const iron = own('#5e5a58', { roughness: 0.55, metalness: 0.35 }), iron2 = own('#44403e', { roughness: 0.6, metalness: 0.3 }), rust = own('#7a5a48', { roughness: 0.8 });
  // three stubby feet and the round pot body, with a band of raised studs like an old tea kettle
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.5; body.add(part(G.cyl(8), iron2, Math.sin(a) * 1.1, 0.25, Math.cos(a) * 1.1, 0.24, 0.5, 0.24)); }
  const pot = part(G.sph(22), iron, 0, 1.65, 0, 1.85, 1.35, 1.85); body.add(pot);
  body.add(part(G.cyl(28), iron2, 0, 1.7, 0, 1.9, 0.16, 1.9), part(G.cyl(24), iron2, 0, 2.85, 0, 0.95, 0.2, 0.95));
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; body.add(part(G.sph(6), rust, Math.sin(a) * 1.68, 2.25, Math.cos(a) * 1.68, 0.11)); }
  // the spout curls out of the front, where the grey steam spills
  const spout = new THREE.Group(); spout.position.set(0, 1.5, 1.6); body.add(spout);
  spout.add(part(G.cyl(10), iron, 0, 0.35, 0.35, 0.28, 1.1, 0.28, 0.75), part(G.cyl(10), iron2, 0, 0.78, 0.82, 0.24, 0.1, 0.24, 0.75));
  const tip = new THREE.Object3D(); tip.position.set(0, 0.82, 0.88); spout.add(tip);
  // the handle arches over the top
  const handle = part(G.torus(0.06, 20), iron2, 0, 3.0, 0, 1.15, 1.0, 1.0, 0, Math.PI / 2, 0); body.add(handle);
  // the lid: it rattles, it pops, and a Steam Leap can land right on it
  const lid = new THREE.Group(); lid.position.set(0, 2.95, 0); body.add(lid);
  lid.add(part(G.cyl(24), iron, 0, 0.06, 0, 0.92, 0.14, 0.92), part(G.sph(14), iron, 0, 0.12, 0, 0.88, 0.22, 0.88), part(G.sph(10), rust, 0, 0.42, 0, 0.2, 0.18, 0.2));
  const gem = new THREE.Object3D(); gem.position.set(0, 0.45, 0); lid.add(gem);
  // two pale eyes and a grumpy brow, high on the front of the pot
  const head = new THREE.Group(); head.position.set(0, 2.05, 1.55); body.add(head);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#dde6f2' }), pup = new THREE.MeshBasicMaterial({ color: '#2a2630' });
  const eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.52, 0, 0.12); head.add(e); eyes.push(e);
    e.add(part(G.sph(12), eyeM, 0, 0, 0, 0.26, 0.2, 0.08), part(G.sph(8), pup, s * -0.04, -0.02, 0.06, 0.09, 0.09, 0.04));
    head.add(part(G.box(), iron2, s * 0.52, 0.24, 0.12, 0.46, 0.08, 0.1, 0, 0, s * 0.35)); }
  const eh = halo('#c8d4e8', 1.6, 0.25); eh.position.set(0, 0, 0.3); head.add(eh);
  const sh = blobShadow(2.3); root.add(sh);
  root.userData = { body, pot, spout, tip, lid, gem, head, eyes, eyeHalo: eh, handle, shadow: sh, mats: [iron, iron2, rust], r: 2.1, hy: 2.6 }; return root;
}
// one flying lid, with its own paint so a parry can turn it gold
export function makeKettleLid() {
  const root = new THREE.Group(), m = own('#6a6664', { roughness: 0.5, metalness: 0.35 }), k = own('#7a5a48', { roughness: 0.8 });
  root.add(part(G.cyl(18), m, 0, 0, 0, 0.6, 0.1, 0.6), part(G.sph(12), m, 0, 0.05, 0, 0.56, 0.14, 0.56), part(G.sph(8), k, 0, 0.2, 0, 0.13, 0.12, 0.13));
  const h = halo('#e8e4f0', 1.4, 0.35); root.add(h); root.userData = { halo: h }; return root;
}
// a wind chime on the Chime Roof: a little bell with a clapper and a paper strip for the wind to catch
export function makeChime(color) {
  const root = new THREE.Group(), sw = new THREE.Group(); root.add(sw);
  const bm = own(color, { roughness: 0.35, metalness: 0.6, emissive: '#000000' }), dk = mat('#3a2a22');
  sw.add(part(G.cyl(4), dk, 0, -0.18, 0, 0.012, 0.36, 0.012), part(G.sph(16), bm, 0, -0.55, 0, 0.36, 0.3, 0.36), part(G.cyl(16), bm, 0, -0.66, 0, 0.36, 0.18, 0.36));
  sw.add(part(G.cyl(4), dk, 0, -0.85, 0, 0.01, 0.4, 0.01), part(G.sph(6), dk, 0, -0.78, 0, 0.05));
  const paper = own('#f4ecd8', { side: THREE.DoubleSide }); const strip = part(G.box(), paper, 0, -1.3, 0, 0.22, 0.6, 0.01); sw.add(strip);
  const h = halo(color, 2.4, 0); h.position.y = -0.6; sw.add(h);
  root.userData = { sw, bell: bm, strip, halo: h }; return root;
}
// a kite on the cliff winds: a paper diamond on a bamboo cross, with a long ribbon tail
export function makeKite(c1, c2, striped) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const a = own(c1, { side: THREE.DoubleSide, roughness: 0.6 }), b = own(c2, { side: THREE.DoubleSide, roughness: 0.6 }), bam = mat('#c9b27a');
  const sh = new THREE.Shape(); sh.moveTo(0, 1.1); sh.lineTo(0.75, 0.2); sh.lineTo(0, -1.0); sh.lineTo(-0.75, 0.2); sh.lineTo(0, 1.1);
  body.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), a));
  if (striped) for (let i = 0; i < 4; i++) { const y = 0.65 - i * 0.42, w = 0.75 * (1 - Math.abs(y - 0.2) / (y > 0.2 ? 0.9 : 1.2)); body.add(part(G.box(), b, 0, y, 0.01, w * 1.5, 0.12, 0.01, 0, 0, (i % 2 ? 0.25 : -0.25))); }
  else body.add(part(G.box(), b, 0, 0.2, 0.01, 1.2, 0.18, 0.01));
  body.add(part(G.cyl(4), bam, 0, 0.05, -0.02, 0.015, 2.1, 0.015), part(G.cyl(4), bam, 0, 0.2, -0.02, 0.015, 1.5, 0.015, 0, 0, Math.PI / 2));
  const tail = []; for (let i = 0; i < 6; i++) { const t = part(G.box(), i % 2 ? a : b, 0, -1.2 - i * 0.32, 0, 0.12, 0.26, 0.01); body.add(t); tail.push(t); }
  root.userData = { body, tail }; return root;
}

/* ============ Chapter 10 ============ */
// the Grey Kite: the Kite Clan's great dragon kite, gone grey with Nanashi's quiet, its string snapped, flying wild on its own
export function makeGreyKite() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const paper = own('#c4c2ca', { side: THREE.DoubleSide, roughness: 0.7 }), paper2 = own('#9e9ca6', { side: THREE.DoubleSide, roughness: 0.7 }), ink = own('#4a4852', { roughness: 0.6 }), bam = mat('#b8a478');
  // the sail: a wide dragon-wing diamond, flat in the air with the head at the front
  const sh = new THREE.Shape(); sh.moveTo(0, 2.6); sh.lineTo(1.3, 1.5); sh.lineTo(3.4, 1.1); sh.lineTo(2.6, -0.2); sh.lineTo(3.0, -1.2); sh.lineTo(0.9, -1.0); sh.lineTo(0, -2.4); sh.lineTo(-0.9, -1.0); sh.lineTo(-3.0, -1.2); sh.lineTo(-2.6, -0.2); sh.lineTo(-3.4, 1.1); sh.lineTo(-1.3, 1.5); sh.lineTo(0, 2.6);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), paper); sail.rotation.x = Math.PI / 2; body.add(sail);
  // painted scales and wing ribs, faded grey
  const ribs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const r = part(G.box(), paper2, s * (1.2 + i * 0.7), 0.012, 0.6 - i * 0.55, 1.6, 0.01, 0.1, 0, s * (0.5 + i * 0.12), 0); body.add(r); ribs.push(r); }
  for (let i = 0; i < 4; i++) body.add(part(G.sph(10), paper2, 0, 0.014, 1.1 - i * 0.75, 0.42 - i * 0.06, 0.01, 0.3));
  // the bamboo spars
  body.add(part(G.cyl(5), bam, 0, 0.03, 0.1, 0.035, 5.0, 0.035, Math.PI / 2, 0, 0), part(G.cyl(5), bam, 0, 0.03, 1.1, 0.03, 6.8, 0.03, 0, 0, Math.PI / 2), part(G.cyl(5), bam, 0, 0.03, -0.9, 0.03, 5.6, 0.03, 0, 0, Math.PI / 2));
  // the dragon's head at the front: a paper mask with horns, whiskers and wide pale eyes
  const head = new THREE.Group(); head.position.set(0, 0.25, 2.75); body.add(head);
  add(head, part(G.sph(14), paper, 0, 0, 0, 0.75, 0.5, 0.62), part(G.box(), paper2, 0, -0.18, 0.42, 0.9, 0.18, 0.4), part(G.box(), ink, 0, -0.3, 0.55, 0.7, 0.05, 0.2));
  for (const s of [-1, 1]) {
    head.add(part(G.cone(6), paper2, s * 0.42, 0.55, -0.25, 0.1, 0.7, 0.1, -0.6, 0, -s * 0.35));
    head.add(part(G.box(), ink, s * 0.9, -0.2, 0.55, 1.1, 0.02, 0.025, 0, -s * 0.3, s * 0.15));
  }
  const eyeM = new THREE.MeshBasicMaterial({ color: '#dde6f2' }), pup = new THREE.MeshBasicMaterial({ color: '#2a2630' }), eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.34, 0.16, 0.46); head.add(e); eyes.push(e); e.add(part(G.sph(12), eyeM, 0, 0, 0, 0.2, 0.17, 0.08), part(G.sph(8), pup, 0, -0.01, 0.06, 0.08, 0.08, 0.04)); head.add(part(G.box(), ink, s * 0.34, 0.36, 0.48, 0.34, 0.06, 0.06, 0, 0, s * 0.3)); }
  const eh = halo('#c8d4e8', 1.4, 0.2); eh.position.set(0, 0.1, 0.6); head.add(eh);
  // the bridle lines meet in a knot under the sail, with a frayed end of the snapped string: that knot is the kite's weak spot
  const knot = new THREE.Group(); knot.position.set(0, -1.15, 0.4); body.add(knot);
  for (const [x, z] of [[-1.6, 1.0], [1.6, 1.0], [0, -1.2], [0, 2.2]]) { const dx = x, dy = 1.15, dz = z - 0.4, L = Math.hypot(dx, dy, dz), m = part(G.cyl(4), ink, dx / 2, dy / 2, dz / 2, 0.012, L, 0.012); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); knot.add(m); }
  const knotM = own('#8a8690', { emissive: '#000000', roughness: 0.6 });
  knot.add(part(G.sph(12), knotM, 0, 0, 0, 0.26, 0.22, 0.26), part(G.cyl(5), knotM, 0, -0.55, 0, 0.03, 0.9, 0.03, 0.3, 0, 0.2));
  const kh = halo('#ffd27a', 2.0, 0); knot.add(kh);
  const gem = new THREE.Object3D(); knot.add(gem);
  // the long dragon tail of paper segments, and two ribbons, each free to wave
  const tail = []; let prev = body, py = 0, pz = -2.2;
  for (let i = 0; i < 9; i++) { const sg = new THREE.Group(); sg.position.set(0, py, pz); prev.add(sg); const w = 0.7 - i * 0.06;
    sg.add(part(G.box(), i % 2 ? paper2 : paper, 0, 0, -0.32, w, 0.02, 0.6), part(G.box(), ink, 0, 0.012, -0.32, 0.05, 0.01, 0.56)); tail.push(sg); prev = sg; py = 0; pz = -0.62; }
  prev.add(part(G.cone(6), paper2, 0, 0, -0.5, 0.35, 0.6, 0.04, -Math.PI / 2));
  const rib = [];
  for (const s of [-1, 1]) { let pv = body; for (let i = 0; i < 6; i++) { const sg = new THREE.Group(); sg.position.set(i ? 0 : s * 2.8, 0, i ? -0.5 : -1.25); pv.add(sg); sg.add(part(G.box(), i % 2 ? paper : paper2, 0, 0, -0.25, 0.16, 0.01, 0.48)); rib.push(sg); pv = sg; } }
  const sh2 = blobShadow(2.6); root.add(sh2);
  root.userData = { body, sail, head, eyes, eyeHalo: eh, knot, knotM, knotHalo: kh, gem, tail, rib, shadow: sh2, mats: [paper, paper2, ink], paper, paper2, r: 2.6, hy: 1 }; return root;
}
// a gold race ring hanging in the air over the gorge, on a thin paper streamer
export function makeRaceRing() {
  const root = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 8, 36), m); root.add(ring);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.03, 6, 36), new THREE.MeshBasicMaterial({ color: '#fff4d0', transparent: true, opacity: 0.6, depthWrite: false, fog: false })); root.add(inner);
  const h = halo('#ffd27a', 3.6, 0.25); root.add(h);
  root.userData = { ring, inner, m, halo: h }; return root;
}
// Tobi's Kite Wing: a red paper kite with a gold band, held over Popo's head on a bamboo frame (sits where the leaf kite does)
export function makeWingKite() {
  const root = new THREE.Group(), red = own('#c8402e', { roughness: 0.6, side: THREE.DoubleSide }), gold = own('#f0c048', { roughness: 0.5, side: THREE.DoubleSide }), bam = mat('#c9b27a'), ink = mat('#3a2a22');
  const sh = new THREE.Shape(); sh.moveTo(0, 1.05); sh.lineTo(1.15, 0.15); sh.lineTo(0.55, -0.35); sh.lineTo(0, -0.95); sh.lineTo(-0.55, -0.35); sh.lineTo(-1.15, 0.15); sh.lineTo(0, 1.05);
  const L = new THREE.Mesh(new THREE.ShapeGeometry(sh), red); L.rotation.x = Math.PI / 2; L.position.y = 1.55; root.add(L);
  root.add(part(G.box(), gold, 0, 1.565, -0.12, 1.7, 0.012, 0.16, 0, 0, 0), part(G.sph(10), gold, 0, 1.57, 0.32, 0.22, 0.01, 0.22));
  root.add(part(G.box(), ink, 0, 1.575, 0.05, 0.03, 0.01, 1.85));
  root.add(part(G.cyl(6), bam, 0.28, 1.15, 0, 0.025, 0.82, 0.025, 0, 0, -0.32), part(G.cyl(6), bam, -0.28, 1.15, 0, 0.025, 0.82, 0.025, 0, 0, 0.32), part(G.cyl(6), bam, 0, 1.55, 0, 0.02, 2.2, 0.02, 0, 0, Math.PI / 2));
  const tail = []; let pv = root; for (let i = 0; i < 5; i++) { const sg = new THREE.Group(); sg.position.set(0, i ? 0 : 1.55, i ? -0.3 : -0.95); pv.add(sg); sg.add(part(G.box(), i % 2 ? gold : red, 0, 0, -0.14, 0.12, 0.01, 0.26)); tail.push(sg); pv = sg; }
  root.userData = { leaf: L, tail };
  return root;
}


/* ============ Chapter 11 ============ */
// Isa: a very old sea turtle with a barnacled shell and a little straw hat, who sang the tide home every evening
export function makeIsa() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = mat('#8aa088'), skin2 = mat('#b8c8a8'), shell = mat('#6a7a52'), shell2 = mat('#8e9a62'), rim = mat('#4e5a3a'), S = G.sph(16), S8 = G.sph(9);
  // the shell: a big dome with raised plates, and a pale belly plate underneath
  add(body, part(S, shell, 0, 0.62, -0.05, 0.82, 0.5, 1.0), part(G.cyl(24), rim, 0, 0.42, -0.05, 0.86, 0.1, 1.04), part(S, skin2, 0, 0.36, -0.05, 0.74, 0.16, 0.9));
  for (const [x, z, s] of [[0, 0.1, 0.3], [0, -0.42, 0.26], [0.42, -0.1, 0.22], [-0.42, -0.1, 0.22], [0.36, 0.38, 0.18], [-0.36, 0.38, 0.18], [0.3, -0.62, 0.17], [-0.3, -0.62, 0.17]]) {
    const y = 0.62 + Math.sqrt(Math.max(0, 1 - (x * x) / 0.67 - (z + 0.05) * (z + 0.05) / 1)) * 0.46; body.add(part(G.cyl(6), shell2, x, y, z, s, 0.05, s, -(z + 0.05) * 0.5, 0, x * 0.6));
  }
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.4; body.add(part(S8, mat('#dcd6c4'), Math.sin(a) * 0.62, 0.66 + Math.cos(a * 2) * 0.08, Math.cos(a) * 0.72 - 0.05, 0.06, 0.04, 0.06)); }
  // four flippers, the front pair long and wing-like
  const flips = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(s * 0.72, 0.38, 0.42); body.add(f); f.add(part(S, skin, s * 0.32, 0, 0.1, 0.48, 0.08, 0.2, 0, -s * 0.5, 0)); flips.push(f);
    const b = new THREE.Group(); b.position.set(s * 0.6, 0.36, -0.7); body.add(b); b.add(part(S, skin, s * 0.16, 0, -0.08, 0.24, 0.07, 0.16, 0, s * 0.6, 0)); flips.push(b);
  }
  body.add(part(G.cone(6), skin, 0, 0.4, -1.08, 0.1, 0.3, 0.06, -Math.PI / 2));
  // the head on a wrinkly neck: kind, sleepy eyes, a beak-like mouth and a straw hat
  const head = new THREE.Group(); head.position.set(0, 0.62, 1.12); body.add(head);
  add(head, part(S, skin, 0, -0.12, -0.24, 0.22, 0.2, 0.3, 0.4), part(S, skin, 0, 0, 0, 0.3, 0.26, 0.34), part(S8, skin2, 0, -0.1, 0.16, 0.22, 0.12, 0.2), part(G.box(), mat('#4a4a38'), 0, -0.1, 0.32, 0.2, 0.02, 0.04));
  const lids = [];
  for (const s of [-1, 1]) { head.add(part(S8, mat('#f4f0e4'), s * 0.17, 0.07, 0.2, 0.08, 0.08, 0.06), part(S8, mat('#1e1a16'), s * 0.18, 0.07, 0.25, 0.045, 0.05, 0.03));
    const l = part(S8, skin, s * 0.17, 0.1, 0.2, 0.09, 0.05, 0.07); head.add(l); lids.push(l); }
  const hat = new THREE.Group(); hat.position.set(0, 0.24, -0.02); hat.rotation.x = -0.15; head.add(hat);
  add(hat, part(G.cone(18), mat('#d8c08a'), 0, 0.08, 0, 0.42, 0.18, 0.42), part(G.cyl(18), mat('#b8322a'), 0, 0.02, 0, 0.2, 0.05, 0.2));
  root.add(blobShadow(1.0)); root.userData = { body, head, flips, lids, hat, h: 1.5 }; return root;
}
// the Grey Eel: a great sea eel coiled in the drowned shrine's bell, grey with Nanashi's quiet. Its body is a chain of segments the game lays along its path.
export function makeEel() {
  const root = new THREE.Group();
  const skin = own('#8e8c96', { roughness: 0.45 }), belly = own('#c4c2ca', { roughness: 0.6 }), finM = own('#b4b2bc', { side: THREE.DoubleSide, roughness: 0.5, transparent: true, opacity: 0.92 }), ink = own('#4a4852');
  const gemM = own('#b4b2bc', { side: THREE.DoubleSide, emissive: '#000000', roughness: 0.4 });
  // the head: long and rounded, with a hinged jaw, whiskers and wide pale eyes
  const head = new THREE.Group(); root.add(head);
  add(head, part(G.sph(18), skin, 0, 0.05, 0, 0.55, 0.46, 0.9), part(G.sph(14), skin, 0, 0.02, 0.7, 0.36, 0.28, 0.42), part(G.sph(12), belly, 0, -0.16, 0.36, 0.42, 0.16, 0.6));
  const jaw = new THREE.Group(); jaw.position.set(0, -0.12, 0.1); head.add(jaw);
  add(jaw, part(G.sph(14), belly, 0, -0.12, 0.42, 0.34, 0.14, 0.56), part(G.sph(10), mat('#6a3a44'), 0, -0.04, 0.4, 0.26, 0.06, 0.44));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) jaw.add(part(G.cone(5), mat('#f4f0e8'), s * (0.12 + i * 0.05), 0.02, 0.72 - i * 0.16, 0.035, 0.09, 0.035));
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.33, 0.2, 0.42); head.add(e); eyes.push(e);
    e.add(part(G.sph(12), new THREE.MeshBasicMaterial({ color: '#dde6f2' }), 0, 0, 0, 0.13, 0.13, 0.08), part(G.sph(10), new THREE.MeshBasicMaterial({ color: '#2a2630' }), s * 0.02, 0, 0.06, 0.06, 0.08, 0.04));
    head.add(part(G.cyl(5), ink, s * 0.5, -0.02, 0.86, 0.012, 0.9, 0.012, 0.4, 0, s * 1.2));
    head.add(part(G.cone(6), finM, s * 0.42, 0.12, -0.2, 0.06, 0.36, 0.18, -0.5, 0, -s * 1.1));
  }
  const eyeHalo = halo('#dde6f2', 1.4, 0.2); eyeHalo.position.set(0, 0.24, 0.5); head.add(eyeHalo);
  const crest = new THREE.Mesh(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.1, 0.5, -0.7, 0.6); s.lineTo(-0.9, 0); s.lineTo(0, 0); return s; })()), finM);
  crest.rotation.y = -Math.PI / 2; crest.position.set(0, 0.42, 0.1); head.add(crest);
  // the body: a chain of rounded segments, thick behind the head and tapering to a fin-tipped tail, each with its own dorsal fin
  const segs = [], fins = [], N = 18;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1), r = 0.46 * (1 - k * 0.72), sg = new THREE.Group(); root.add(sg);
    sg.add(part(G.sph(12), skin, 0, 0, 0, r, r * 0.92, r * 1.5), part(G.sph(10), belly, 0, -r * 0.42, 0, r * 0.8, r * 0.5, r * 1.4));
    if (i % 2 === 0) sg.add(part(G.sph(6), ink, 0, r * 0.75, 0, r * 0.25, r * 0.15, r * 0.6));
    const fn = part(G.box(), finM, 0, r * 0.95, 0, 0.02, r * 0.9, r * 1.6); sg.add(fn); fins.push(fn);
    if (i === N - 1) sg.add(part(G.cone(8), finM, 0, 0, -0.35, 0.05, 0.7, 0.4, -Math.PI / 2));
    segs.push({ g: sg, r });
  }
  // the glowing fin: one tall fan fin just behind the head, its weak spot when its head is stuck
  const gem = new THREE.Group(); root.add(gem);
  const fsh = new THREE.Shape(); fsh.moveTo(-0.7, 0); fsh.quadraticCurveTo(-0.6, 0.9, 0.1, 1.25); fsh.quadraticCurveTo(0.5, 0.8, 0.7, 0); fsh.lineTo(-0.7, 0);
  const fan = new THREE.Mesh(new THREE.ShapeGeometry(fsh), gemM); fan.rotation.y = Math.PI / 2; fan.position.y = 0.3; gem.add(fan);
  for (let i = -2; i <= 2; i++) gem.add(part(G.cyl(4), ink, 0, 0.75, i * 0.22, 0.015, 0.95 - Math.abs(i) * 0.15, 0.015, i * 0.25, 0, 0));
  const gemHalo = halo('#ffd27a', 2.6, 0); gemHalo.position.y = 0.8; gem.add(gemHalo);
  const shadow = blobShadow(1.2); root.add(shadow);
  root.userData = { head, jaw, eyes, eyeHalo, segs, fins, gem, gemM, gemHalo, skin, belly, finM, ink, shadow, mats: [skin, belly, finM, gemM], N };
  return root;
}
// a clam on the sea floor that opens to give back a memory pearl
export function makeClam() {
  const root = new THREE.Group(), sh = own('#b8b2a8', { roughness: 0.6 }), in1 = mat('#f2e0e4'), S = G.sph(14);
  const bot = new THREE.Group(); root.add(bot); add(bot, part(S, sh, 0, 0.12, 0, 0.55, 0.16, 0.48), part(S, in1, 0, 0.2, 0, 0.48, 0.06, 0.42));
  for (let i = -3; i <= 3; i++) bot.add(part(G.box(), sh, i * 0.13, 0.14, 0.04, 0.03, 0.12, 0.84, 0, i * 0.14, 0));
  const top = new THREE.Group(); top.position.set(0, 0.2, -0.42); root.add(top);
  add(top, part(S, sh, 0, 0.06, 0.42, 0.55, 0.16, 0.48), part(S, in1, 0, 0.0, 0.42, 0.48, 0.06, 0.42));
  for (let i = -3; i <= 3; i++) top.add(part(G.box(), sh, i * 0.13, 0.1, 0.44, 0.03, 0.12, 0.84, 0, i * 0.14, 0));
  const pm = own('#f6f2ff', { emissive: '#d8c8ff', emissiveIntensity: 0.0, roughness: 0.15, metalness: 0.2 });
  const pearl = part(G.sph(16), pm, 0, 0.32, 0, 0.18); root.add(pearl);
  const h = halo('#e8e0ff', 1.8, 0); h.position.y = 0.32; root.add(h);
  root.userData = { top, pearl, pm, halo: h, sh }; return root;
}
// a round seal stone set in the shrine path: a carved wave that glows sea-green while something heavy stands on it
export function makeSealStone() {
  const root = new THREE.Group(), st = mat('#7a8a8a'), st2 = mat('#5e6e70');
  add(root, part(G.cyl(24), st2, 0, 0.06, 0, 1.05, 0.12, 1.05), part(G.cyl(24), st, 0, 0.14, 0, 0.92, 0.06, 0.92));
  const gm = own('#5a7a7a', { emissive: '#000000', roughness: 0.5 });
  for (let i = 0; i < 3; i++) root.add(part(G.torus(0.08, 20), gm, 0, 0.18, 0, 0.25 + i * 0.22, 0.25 + i * 0.22, 0.4, Math.PI / 2));
  const h = halo('#8affd8', 2.6, 0); h.position.y = 0.4; root.add(h);
  root.userData = { gm, halo: h }; return root;
}
// the great bronze bell of the drowned shrine, grey and dull until the end
export function makeBell() {
  const root = new THREE.Group(), bm = own('#8a8a86', { roughness: 0.45, metalness: 0.55 }), bm2 = own('#6e6e6a', { roughness: 0.5, metalness: 0.5 });
  const pts = []; for (let i = 0; i <= 14; i++) { const k = i / 14; pts.push(new THREE.Vector2(0.9 + 0.35 * Math.pow(k, 3) + 0.08 * Math.sin(k * 3), 3.2 * (1 - k))); } pts.push(new THREE.Vector2(0.01, 3.25)); pts.reverse();
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p.x, p.y)), 30); const bell = new THREE.Mesh(g, bm); root.add(bell);
  bm.side = THREE.DoubleSide;
  add(root, part(G.torus(0.06, 30), bm2, 0, 0.14, 0, 1.3, 1.3, 1.6, Math.PI / 2), part(G.torus(0.05, 30), bm2, 0, 1.4, 0, 1.0, 1.0, 1.4, Math.PI / 2), part(G.torus(0.05, 30), bm2, 0, 2.5, 0, 0.92, 0.92, 1.4, Math.PI / 2),
    part(G.torus(0.12, 12), bm2, 0, 3.4, 0, 0.3, 0.3, 0.5));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; root.add(part(G.sph(6), bm2, Math.sin(a) * (0.97 - r * 0.02), 2.35 - r * 0.22, Math.cos(a) * (0.97 - r * 0.02), 0.06)); }
  const tongue = new THREE.Group(); tongue.position.y = 2.8; root.add(tongue); tongue.add(part(G.cyl(6), bm2, 0, -1.1, 0, 0.04, 2.2, 0.04), part(G.sph(12), bm2, 0, -2.3, 0, 0.26));
  root.userData = { bm, bm2, tongue }; return root;
}
// a little fish for the schools that swim round the drowned shrine
export function makeFish(c, c2) {
  const root = new THREE.Group(), m = mat(c), m2 = mat(c2 || '#ffffff');
  add(root, part(G.sph(10), m, 0, 0, 0, 0.07, 0.09, 0.2), part(G.sph(8), m2, 0, -0.03, 0.02, 0.05, 0.05, 0.16), part(G.cone(4), m, 0, 0, -0.24, 0.07, 0.12, 0.02, -Math.PI / 2, 0, Math.PI / 2),
    part(G.sph(6), mat('#14141a'), 0.05, 0.03, 0.12, 0.018), part(G.sph(6), mat('#14141a'), -0.05, 0.03, 0.12, 0.018));
  return root;
}
// a little paper fox spirit, folded from white paper, with ink markings and a lantern-orange tail tip
export function makePaperFox(tint) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const pp = own(tint || '#f6f0e4', { roughness: 0.85, side: THREE.DoubleSide, emissive: '#000000' }), ink = mat('#2a2226'), tip = mat('#ff9a3a', { emissive: '#ff7a1a', emissiveIntensity: 0.6 });
  add(body, part(G.oct(), pp, 0, 0.42, 0, 0.22, 0.26, 0.34), part(G.cyl(4), pp, 0.1, 0.16, 0.14, 0.03, 0.32, 0.03), part(G.cyl(4), pp, -0.1, 0.16, 0.14, 0.03, 0.32, 0.03), part(G.cyl(4), pp, 0.1, 0.16, -0.16, 0.03, 0.32, 0.03), part(G.cyl(4), pp, -0.1, 0.16, -0.16, 0.03, 0.32, 0.03));
  const head = new THREE.Group(); head.position.set(0, 0.66, 0.26); body.add(head);
  add(head, part(G.oct(), pp, 0, 0, 0.06, 0.17, 0.15, 0.22), part(G.cone(4), pp, 0, -0.03, 0.26, 0.07, 0.16, 0.06, Math.PI / 2));
  for (const s of [-1, 1]) { head.add(part(G.cone(3), pp, s * 0.1, 0.17, 0.0, 0.07, 0.2, 0.04, 0, 0, -s * 0.2)); head.add(part(G.box(), ink, s * 0.07, 0.04, 0.2, 0.06, 0.012, 0.012, 0, 0, s * 0.3)); head.add(part(G.box(), mat('#d8483a'), s * 0.11, -0.06, 0.17, 0.05, 0.012, 0.012, 0, 0, -s * 0.3)); }
  const tail = new THREE.Group(); tail.position.set(0, 0.48, -0.3); body.add(tail);
  add(tail, part(G.cone(4), pp, 0, 0.12, -0.18, 0.12, 0.5, 0.1, -1.0), part(G.sph(8), tip, 0, 0.3, -0.38, 0.07));
  root.add(blobShadow(0.32)); root.userData = { body, head, tail, pp, h: 0.9 }; return root;
}
// a soap-bubble shell of air round Popo-Jijo while he walks the sea floor: clear in the middle, a soft pale rim at the edge, no glow
export function makeAirBubble() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uA: { value: 1 }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = position; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uA; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); f = pow(clamp(f,0.0,1.0), 2.6); vec3 c = mix(vec3(0.82,0.94,1.0), vec3(0.95,0.86,1.0), 0.5 + 0.5*sin(vW.y*5.0 + uT*1.3)); gl_FragColor = vec4(c, (0.025 + f*0.42) * uA); }',
    transparent: true, depthWrite: false
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.88, 28, 18), m); s.position.y = 0.62; s.renderOrder = 7;
  const g = new THREE.Group(); g.add(s);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false })); hl.scale.set(0.1, 0.06, 0.04); hl.position.set(-0.34, 1.18, 0.6); hl.rotation.z = 0.6; hl.renderOrder = 7; g.add(hl);
  g.userData = { s, m, hl }; return g;
}
// a strand of kelp: stacked leaves that the game sways in the current
export function makeKelp(h, c) {
  const root = new THREE.Group(), m = mat(c || '#4a7a3a', { side: THREE.DoubleSide }), n = Math.max(3, Math.round(h / 0.6)), segs = [];
  let par = root;
  for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.position.y = i ? 0.6 : 0; par.add(g); g.add(part(G.cyl(4), m, 0, 0.3, 0, 0.03, 0.6, 0.03), part(G.sph(6), m, 0.12, 0.35, 0, 0.16, 0.04, 0.07, 0, 0, 0.5), part(G.sph(6), m, -0.12, 0.2, 0, 0.14, 0.04, 0.06, 0, 0, -0.5)); segs.push(g); par = g; }
  root.userData = { segs }; return root;
}

/* ============ Chapter 12 ============ */
// the paper fox spirits of Kamibi Market: a paper fox with a little something of their own (a scarf, a shawl and cane, an apron, a lantern)
export function makeFoxSpirit(P) {
  const root = makePaperFox(P.pfox), u = root.userData, b = u.body;
  if (P.s) root.scale.setScalar(P.s);
  if (P.scarf) { const m = mat(P.scarf); add(b, part(G.torus(0.05, 16), m, 0, 0.56, 0.2, 0.17, 0.17, 0.2, Math.PI / 2 - 0.3), part(G.box(), m, 0.1, 0.42, 0.3, 0.07, 0.2, 0.02, 0.2, 0, 0.3)); }
  if (P.shawl) { const m = mat(P.shawl); add(b, part(G.sph(10), m, 0, 0.5, 0.02, 0.26, 0.16, 0.34), part(G.box(), m, 0, 0.38, -0.08, 0.36, 0.1, 0.3)); }
  if (P.cane) { const m = mat('#6a4a30'); b.add(part(G.cyl(5), m, 0.2, 0.3, 0.32, 0.018, 0.6, 0.018, 0.2, 0, -0.2)); b.add(part(G.sph(8), m, 0.26, 0.6, 0.38, 0.035)); }
  if (P.apron) { const m = mat(P.apron); b.add(part(G.box(), m, 0, 0.36, 0.24, 0.26, 0.2, 0.02, -0.5)); b.add(part(G.box(), mat('#f4ecdc'), 0, 0.82, 0.3, 0.28, 0.035, 0.035)); }
  if (P.band) { const m = mat(P.band); u.head.add(part(G.box(), m, 0, 0.09, 0.06, 0.3, 0.04, 0.3)); }
  if (P.lamp) { const m = mat('#2a2226'); b.add(part(G.cyl(4), m, -0.2, 0.62, 0.2, 0.014, 0.6, 0.014, 0.3, 0, 0.2)); const l = part(G.sph(10), mat(P.lamp, { emissive: P.lamp, emissiveIntensity: 0.8 }), -0.26, 0.78, 0.38, 0.09, 0.12, 0.09); b.add(l); const h = halo(P.lamp, 0.9, 0.5); h.position.copy(l.position); b.add(h); }
  if (P.grey) { u.pp.color.set('#c8c6cc'); }
  return root;
}
// the Fox Mask Kon lends Popo: a little white paper fox face with red markings and a lantern-orange tassel, worn on the side of the head
export function makeFoxMask() {
  const root = new THREE.Group(), pp = own('#fbf6ea', { roughness: 0.7, side: THREE.DoubleSide, emissive: '#000000' }), red = mat('#d8483a'), ink = mat('#2a2226');
  add(root, part(G.oct(), pp, 0, 0, 0, 0.17, 0.15, 0.08), part(G.cone(4), pp, 0, -0.06, 0.06, 0.05, 0.12, 0.04, Math.PI / 2 + 0.3));
  for (const s of [-1, 1]) {
    root.add(part(G.cone(3), pp, s * 0.1, 0.15, -0.01, 0.06, 0.16, 0.03, 0, 0, -s * 0.25), part(G.cone(3), red, s * 0.1, 0.15, 0.005, 0.03, 0.1, 0.02, 0, 0, -s * 0.25));
    root.add(part(G.box(), ink, s * 0.065, 0.025, 0.07, 0.06, 0.012, 0.01, 0, 0, s * 0.35), part(G.box(), red, s * 0.1, -0.035, 0.065, 0.06, 0.012, 0.01, 0, 0, -s * 0.3));
  }
  root.add(part(G.sph(8), red, 0, 0.07, 0.075, 0.018));
  const tas = new THREE.Group(); tas.position.set(0.15, -0.06, -0.02); root.add(tas);
  add(tas, part(G.cyl(4), red, 0, -0.06, 0, 0.008, 0.12, 0.008), part(G.sph(8), mat('#ff9a3a', { emissive: '#ff7a1a', emissiveIntensity: 0.6 }), 0, -0.13, 0, 0.025, 0.04, 0.025));
  const h = halo('#ffd8a0', 0.5, 0); root.add(h);
  root.userData = { pp, tas, halo: h }; return root;
}
// a flat sight cone on the ground: what the grey buyer can see when it stops and looks back
function sightFan(r, half) {
  const s = new THREE.Shape(); s.moveTo(0, 0); const n = 18;
  for (let i = 0; i <= n; i++) { const t = -half + (2 * half) * i / n; s.lineTo(Math.sin(t) * r, Math.cos(t) * r); } s.lineTo(0, 0);
  const g = new THREE.ShapeGeometry(s), fan = new THREE.Group();
  const fm = new THREE.MeshBasicMaterial({ color: '#e8e2ff', transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
  const inner = new THREE.Mesh(g, fm); inner.rotation.x = Math.PI / 2; inner.renderOrder = 2; fan.add(inner);
  const em = new THREE.LineBasicMaterial({ color: '#f4f0ff', transparent: true, opacity: 0 });
  const pts = [new THREE.Vector3(0, 0, 0)]; for (let i = 0; i <= n; i++) { const t = -half + (2 * half) * i / n; pts.push(new THREE.Vector3(Math.sin(t) * r, 0, Math.cos(t) * r)); } pts.push(new THREE.Vector3(0, 0, 0));
  fan.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), em));
  fan.position.y = 0.06; fan.userData = { fm, em }; return fan;
}
// the grey buyer: a tall stranger in a grey hooded coat and a wide hat, a blank paper face, and a satchel of stolen memory lanterns
export function makeGreyBuyer() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const coat = own('#7a7882', { roughness: 0.9 }), coat2 = mat('#5e5c66'), face = own('#e8e6ea', { roughness: 0.8, emissive: '#000000' }), ink = mat('#2a2830');
  add(body, part(G.cone(10), coat, 0, 0.78, 0, 0.42, 1.5, 0.38), part(G.cyl(10), coat2, 0, 0.06, 0, 0.44, 0.12, 0.4), part(G.sph(12), coat, 0, 1.46, 0, 0.26, 0.22, 0.24));
  const head = new THREE.Group(); head.position.set(0, 1.66, 0.02); body.add(head);
  add(head, part(G.sph(12), coat, 0, 0.02, -0.04, 0.22, 0.25, 0.22), part(G.sph(12), face, 0, -0.01, 0.06, 0.15, 0.18, 0.12));
  head.add(part(G.box(), ink, -0.06, 0.02, 0.17, 0.06, 0.012, 0.01), part(G.box(), ink, 0.06, 0.02, 0.17, 0.06, 0.012, 0.01));
  const hat = new THREE.Group(); hat.position.y = 0.2; head.add(hat);
  add(hat, part(G.cone(16), mat('#8e8a80'), 0, 0.06, 0, 0.56, 0.2, 0.56), part(G.cyl(16), mat('#6e6a62'), 0, -0.02, 0, 0.5, 0.03, 0.5));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; hat.add(part(G.box(), mat('#5e5a54'), Math.sin(a) * 0.5, -0.1, Math.cos(a) * 0.5, 0.02, 0.14, 0.02)); }
  // long sleeves, one holding a pole with a pale lantern out in front
  for (const s of [-1, 1]) body.add(part(G.cone(8), coat, s * 0.32, 1.12, 0.12, 0.13, 0.62, 0.13, 0.5, 0, s * 0.25));
  const lamp = new THREE.Group(); lamp.position.set(0.4, 0.95, 0.4); body.add(lamp);
  const lampM = own('#dfe0ee', { emissive: '#8890c0', emissiveIntensity: 0.7 });
  add(lamp, part(G.cyl(5), mat('#4a4652'), 0, 0.4, 0, 0.018, 1.0, 0.018), part(G.box(), mat('#4a4652'), 0, 0.9, 0.12, 0.018, 0.018, 0.26), part(G.sph(10), lampM, 0, 0.62, 0.24, 0.13, 0.18, 0.13));
  const lh = halo('#c8ccff', 1.6, 0.4); lh.position.set(0, 0.62, 0.24); lamp.add(lh);
  // the satchel on its back, stuffed with little dim lanterns
  add(body, part(G.box(), mat('#5a564e'), 0, 1.0, -0.34, 0.5, 0.56, 0.26), part(G.box(), mat('#4a4640'), 0, 1.3, -0.34, 0.52, 0.06, 0.28));
  const bag = [];
  for (let i = 0; i < 5; i++) { const m = own('#d8d4cc', { emissive: '#000000' }); bag.push(m); body.add(part(G.sph(8), m, -0.18 + i * 0.09, 1.38 + (i % 2) * 0.06, -0.34 + (i % 3 - 1) * 0.06, 0.06, 0.08, 0.06)); }
  const fan = sightFan(7.5, 32 * Math.PI / 180); root.add(fan);
  root.add(blobShadow(0.5));
  root.userData = { body, head, hat, lamp, lampM, lh, fan, bag, face, coat, h: 1.9 }; return root;
}
// Nanashi's puppet: a hollow grey paper doll on strings, with no face at all, that buys memories for its master
export function makeNanashiPuppet() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 0.4;
  const pp = own('#9a98a2', { roughness: 0.9, side: THREE.DoubleSide, emissive: '#000000', transparent: true, opacity: 1 }), ink = mat('#2a2830'), pale = own('#d4d2da', { side: THREE.DoubleSide, transparent: true, opacity: 1 });
  add(body, part(G.cone(4), pp, 0, 0.7, 0, 0.5, 1.3, 0.34, 0, Math.PI / 4, 0), part(G.box(), pp, 0, 1.28, 0, 0.9, 0.12, 0.16), part(G.oct(), pale, 0, 1.62, 0, 0.24, 0.3, 0.12));
  for (const s of [-1, 1]) { body.add(part(G.box(), pp, s * 0.5, 1.0, 0, 0.12, 0.6, 0.1, 0, 0, s * 0.2)); body.add(part(G.cyl(4), ink, s * 0.52, 2.8, 0, 0.006, 2.6, 0.006)); }
  body.add(part(G.cyl(4), ink, 0, 3.1, 0, 0.006, 2.6, 0.006));
  for (let i = 0; i < 7; i++) body.add(part(G.box(), pale, -0.36 + i * 0.12, 0.02, 0.18, 0.04, 0.26 + (i % 2) * 0.1, 0.01, 0.1 * (i - 3), 0, 0));
  const glow = halo('#b8b4d8', 2.2, 0.25); glow.position.y = 1.4; body.add(glow);
  root.add(blobShadow(0.6)); root.userData = { body, head: body, mats: [pp, pale], glow, h: 2.2 }; return root;
}
// the Grey Paper Dragon: a long dragon folded from grey paper, made of every memory the buyer collected.
// Built like the Grey Eel (a head, a jaw, and a chain of segments the game lays along its flight path), with a paper charm on its back.
export function makePaperDragon() {
  const root = new THREE.Group();
  const skin = own('#9c9aa4', { roughness: 0.85, side: THREE.DoubleSide }), belly = own('#cac8d0', { roughness: 0.85, side: THREE.DoubleSide }), finM = own('#b8b6c0', { side: THREE.DoubleSide, roughness: 0.8, transparent: true, opacity: 0.95 }), ink = own('#3a3842');
  const gemM = own('#f0e8d4', { side: THREE.DoubleSide, emissive: '#000000', roughness: 0.6 });
  // the head: a folded paper box with a long snout, a hinged jaw, horns swept back and a mane of paper strips
  const head = new THREE.Group(); root.add(head);
  add(head, part(G.oct(), skin, 0, 0.08, 0, 0.62, 0.48, 0.86), part(G.box(), skin, 0, 0.02, 0.62, 0.56, 0.32, 0.7), part(G.box(), belly, 0, -0.12, 0.6, 0.5, 0.1, 0.66),
    part(G.oct(), skin, 0, 0.16, 0.96, 0.24, 0.12, 0.2), part(G.box(), ink, 0, 0.21, 0.4, 0.04, 0.03, 0.9));
  for (const s of [-1, 1]) {
    head.add(part(G.cone(4), belly, s * 0.24, 0.5, -0.4, 0.07, 0.7, 0.07, -1.0, 0, s * 0.25), part(G.cone(4), belly, s * 0.34, 0.4, -0.2, 0.05, 0.36, 0.05, -0.7, 0, s * 0.7));
    head.add(part(G.cyl(4), ink, s * 0.5, -0.02, 1.2, 0.012, 1.3, 0.012, 1.1, 0, s * 0.9));
    head.add(part(G.box(), ink, s * 0.36, 0.32, 0.28, 0.26, 0.03, 0.02, 0, s * 0.5, s * -0.3));
  }
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.2; head.add(part(G.box(), i % 2 ? belly : finM, Math.sin(a) * 0.4, 0.3 + Math.cos(a) * 0.2, -0.52, 0.06, 0.5, 0.02, -0.5, 0, a)); }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.16, 0.2); head.add(jaw);
  add(jaw, part(G.box(), belly, 0, -0.08, 0.5, 0.48, 0.1, 0.78), part(G.box(), mat('#5a3a44'), 0, -0.02, 0.48, 0.38, 0.04, 0.66));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) jaw.add(part(G.cone(4), mat('#f4f0e8'), s * (0.18 - i * 0.02), 0.04, 0.82 - i * 0.16, 0.03, 0.08, 0.03));
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.3, 0.24, 0.3); head.add(e); eyes.push(e);
    e.add(part(G.sph(10), new THREE.MeshBasicMaterial({ color: '#e8e6f0' }), 0, 0, 0, 0.12, 0.12, 0.07), part(G.sph(8), new THREE.MeshBasicMaterial({ color: '#3a3448' }), s * 0.02, 0, 0.05, 0.055, 0.085, 0.04));
  }
  const eyeHalo = halo('#e8e6f0', 1.4, 0.2); eyeHalo.position.set(0, 0.26, 0.4); head.add(eyeHalo);
  // the body: folded segments like a paper lantern pulled long, each with a paper spine sail; little clawed legs near the front and back
  const segs = [], fins = [], N = 20;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1), r = 0.46 * (1 - k * 0.7), sg = new THREE.Group(); root.add(sg);
    sg.add(part(G.oct(), i % 2 ? skin : belly, 0, 0, 0, r * 1.05, r * 1.0, r * 1.2), part(G.box(), ink, 0, 0, 0, r * 1.5, r * 1.42, 0.02, 0, 0, Math.PI / 4));
    const fn = part(G.cone(3), finM, 0, r * 1.05, 0, 0.03, r * 1.1, r * 0.9, 0, 0, 0); sg.add(fn); fins.push(fn);
    if (i === 3 || i === 12) for (const s of [-1, 1]) { sg.add(part(G.box(), skin, s * r * 1.1, -r * 0.6, 0.06, 0.08, r * 1.1, 0.1, 0, 0, s * 0.5)); for (let c = -1; c <= 1; c++) sg.add(part(G.cone(3), belly, s * r * 1.4, -r * 1.15, 0.16 + c * 0.06, 0.025, 0.1, 0.025, Math.PI / 2)); }
    if (i === N - 1) for (let t = 0; t < 5; t++) sg.add(part(G.box(), t % 2 ? belly : finM, (t - 2) * 0.1, (t % 2) * 0.05, -0.55, 0.06, 0.02, 0.9, 0, (t - 2) * 0.22, 0));
    segs.push({ g: sg, r });
  }
  // the paper charm on its back that holds all those memories folded up: its weak spot while it is tangled and dizzy
  const gem = new THREE.Group(); root.add(gem);
  add(gem, part(G.box(), gemM, 0, 0.55, 0, 0.36, 0.82, 0.02), part(G.box(), mat('#c8382c'), 0, 0.72, 0.015, 0.2, 0.2, 0.01), part(G.box(), mat('#2a2226'), 0, 0.4, 0.015, 0.03, 0.4, 0.01),
    part(G.cyl(4), ink, 0, 0.1, 0, 0.008, 0.2, 0.008));
  const gemHalo = halo('#ffd27a', 2.6, 0); gemHalo.position.y = 0.6; gem.add(gemHalo);
  const shadow = blobShadow(1.2); root.add(shadow);
  root.userData = { head, jaw, eyes, eyeHalo, segs, fins, gem, gemM, gemHalo, skin, belly, finM, ink, shadow, mats: [skin, belly, finM, gemM], N };
  return root;
}
// a warm memory lantern, set free from the dragon, that drifts home to whoever it belongs to
export function makeWarmLantern() {
  const root = new THREE.Group(), m = own('#ffe6b0', { emissive: '#ff9a3a', emissiveIntensity: 0.7 }), rim = mat('#4a3426');
  add(root, part(G.sph(10), m, 0, 0, 0, 0.16, 0.2, 0.16), part(G.cyl(8), rim, 0, 0.2, 0, 0.06, 0.03, 0.06), part(G.cyl(8), rim, 0, -0.2, 0, 0.06, 0.03, 0.06));
  const h = halo('#ffc070', 1.3, 0.55); root.add(h);
  root.userData = { m, halo: h }; return root;
}

/* ============ Chapter 13: the Archive of Bells ============ */
// one shared bell shape (a lathe), used by every small bell: the bridge bells, the floor bells of the Echo Doors, the memory bells
let BELL13 = null;
export function bell13Geo() {
  if (BELL13) return BELL13;
  const pts = []; for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new THREE.Vector2(0.27 + 0.13 * Math.pow(k, 3) + 0.03 * Math.sin(k * 3), 0.9 * (1 - k))); }
  pts.push(new THREE.Vector2(0.01, 0.93)); pts.reverse();
  BELL13 = new THREE.LatheGeometry(pts, 20); BELL13.__shared = true; return BELL13;
}
// a small bronze bell hanging from its loop. userData.sw is the part that swings (its pivot is the loop), userData.m its metal.
export function makeSmallBell(c, s, glow) {
  const root = new THREE.Group(), m = own(c || '#b8904e', { roughness: 0.36, metalness: 0.62, side: THREE.DoubleSide, emissive: glow || '#000000', emissiveIntensity: glow ? 0.0 : 0 });
  const dark = mat('#4a3a2a', { roughness: 0.6, metalness: 0.3 }), sw = new THREE.Group(); root.add(sw);
  const b = new THREE.Mesh(bell13Geo(), m); b.position.y = -1.0; sw.add(b);
  add(sw, part(G.torus(0.3, 10), dark, 0, -0.02, 0, 0.09, 0.09, 0.09), part(G.cyl(6), dark, 0, -0.06, 0, 0.05, 0.08, 0.05), part(G.torus(0.12, 18), dark, 0, -0.96, 0, 0.42, 0.42, 0.42, Math.PI / 2),
    part(G.cyl(5), dark, 0, -0.5, 0, 0.018, 0.8, 0.018), part(G.sph(8), dark, 0, -0.92, 0, 0.08));
  root.scale.setScalar(s || 1); root.userData = { m, sw, b }; return root;
}
// a floor bell for the Echo Doors: a little wooden frame, a bell hanging in it, and a coloured cord and floor disc that say which note it is
export function makePadBell(col) {
  const root = new THREE.Group(), wood = mat('#5a3e2a'), wood2 = mat('#6e4c32'), cm = own(col, { emissive: col, emissiveIntensity: 0.25, roughness: 0.5 });
  for (const sx of [-1, 1]) add(root, part(G.box(), wood, sx * 0.46, 0.75, 0, 0.1, 1.5, 0.1), part(G.box(), wood2, sx * 0.46, 0.05, 0, 0.24, 0.1, 0.34));
  add(root, part(G.box(), wood, 0, 1.52, 0, 1.12, 0.1, 0.14), part(G.cone(4), wood2, 0, 1.66, 0, 0.7, 0.18, 0.16, 0, Math.PI / 4, 0), part(G.box(), cm, 0, 1.52, 0.08, 0.5, 0.06, 0.02));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), own(col, { emissive: col, emissiveIntensity: 0.3, transparent: true, opacity: 0.55, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.03; disc.renderOrder = 2; root.add(disc);
  const bell = makeSmallBell('#c49a56', 0.62); bell.position.y = 1.47; root.add(bell);
  const h = halo(col, 1.6, 0); h.position.y = 0.95; root.add(h);
  root.userData = { bell, sw: bell.userData.sw, bm: bell.userData.m, cm, disc, halo: h }; return root;
}
// the Bell Mallet: a short wooden mallet with a felt head and a red cord, carried across Popo-Jijo's back
export function makeMallet() {
  const root = new THREE.Group(), wood = mat('#8a5a34'), felt = own('#e8dcc4', { roughness: 0.9 }), cord = mat('#c8312b');
  add(root, part(G.cyl(8), wood, 0, 0, 0, 0.022, 0.42, 0.022), part(G.cyl(12), felt, 0, 0.24, 0, 0.075, 0.13, 0.075, 0, 0, Math.PI / 2), part(G.cyl(12), wood, 0, 0.24, 0, 0.08, 0.04, 0.08, 0, 0, Math.PI / 2),
    part(G.torus(0.3, 10), cord, 0, -0.2, 0, 0.04, 0.04, 0.04), part(G.box(), cord, 0, -0.27, 0.01, 0.012, 0.1, 0.012));
  return root;
}
// Fumi, the hedgehog who keeps the Archive: round spectacles, a scroll satchel, quills with a tiny bell on one
export function makeFumi() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = mat('#c8a882'), face = mat('#f2e2c8'), quill = mat('#6a5444'), quill2 = mat('#8a7058'), robe = mat('#3e5a7a'), robe2 = mat('#2a3e58'), dark = mat('#1b1414'), S = G.sph(14), S8 = G.sph(9);
  add(body, part(S, robe, 0, 0.38, 0, 0.3, 0.32, 0.28), part(G.cyl(14), robe2, 0, 0.12, 0, 0.32, 0.24, 0.3), part(G.torus(0.2), mat('#d8a83a'), 0, 0.42, 0, 0.3, 0.3, 0.5, Math.PI / 2));
  for (const sx of [-1, 1]) add(body, part(S8, fur, sx * 0.12, 0.03, 0.08, 0.08, 0.05, 0.1), part(S8, fur, sx * 0.3, 0.42, 0.06, 0.07, 0.12, 0.07, 0, 0, sx * 0.4));
  const head = new THREE.Group(); head.position.y = 0.78; body.add(head);
  add(head, part(S, fur, 0, 0, 0, 0.26, 0.24, 0.24), part(S8, face, 0, -0.04, 0.12, 0.17, 0.15, 0.15), part(G.cone(10), face, 0, -0.06, 0.27, 0.07, 0.16, 0.07, Math.PI / 2, 0, 0),
    part(S8, dark, 0, -0.06, 0.36, 0.035), part(S8, fur, -0.17, 0.16, 0.05, 0.06, 0.05, 0.03), part(S8, fur, 0.17, 0.16, 0.05, 0.06, 0.05, 0.03));
  // the quills: a crown of soft cones round the back of the head and down the back
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const a = -1.9 + i / 8 * 3.8, y = 0.12 - r * 0.14, rr = 0.24 + r * 0.03;
    head.add(part(G.cone(5), (i + r) % 2 ? quill : quill2, Math.sin(a) * rr * 0.9, y, -Math.cos(a) * rr * 0.75 - 0.04, 0.05, 0.22, 0.05, -1.1 - r * 0.2, 0, -Math.sin(a) * 0.8)); }
  for (let i = 0; i < 7; i++) { const a = -1.2 + i / 6 * 2.4; body.add(part(G.cone(5), i % 2 ? quill : quill2, Math.sin(a) * 0.26, 0.5, -0.2 - Math.cos(a) * 0.06, 0.05, 0.22, 0.05, -1.3, 0, -Math.sin(a) * 0.6)); }
  // spectacles: two gold rings and a bridge
  const gold = mat('#d8b050', { metalness: 0.6, roughness: 0.3 }), glass = new THREE.MeshBasicMaterial({ color: '#eaf4ff', transparent: true, opacity: 0.25 });
  for (const sx of [-1, 1]) add(head, part(S8, dark, sx * 0.085, 0.04, 0.21, 0.032), part(G.torus(0.12, 16), gold, sx * 0.085, 0.04, 0.235, 0.065, 0.065, 0.065), part(G.disc(), glass, sx * 0.085, 0.04, 0.236, 0.06));
  head.add(part(G.box(), gold, 0, 0.05, 0.24, 0.04, 0.012, 0.012));
  // a tiny bell tied to one quill
  const tb = makeSmallBell('#e0b860', 0.11); tb.position.set(0.12, 0.2, -0.14); head.add(tb);
  // the scroll satchel and a scroll under one arm
  add(body, part(G.box(), mat('#8a5a34'), 0.22, 0.28, 0.08, 0.1, 0.18, 0.2, 0, 0, -0.1), part(G.cyl(10), mat('#efe4cc'), -0.28, 0.42, 0.14, 0.05, 0.34, 0.05, 0.3, 0, Math.PI / 2 - 0.3));
  root.add(blobShadow(0.42)); root.userData = { body, head, bell: tb, h: 1.05 }; return root;
}
// Old Master Sen as a memory: a gold, see-through figure of a young ninja dog in a wide straw hat, a long scarf and a staff
export function makeSenGhost() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const gm = new THREE.MeshBasicMaterial({ color: '#ffd890', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), gm2 = gm.clone(); gm2.opacity = 0.35;
  const S = G.sph(14), S8 = G.sph(9);
  add(body, part(S, gm, 0, 0.62, 0, 0.3, 0.4, 0.28), part(G.cyl(12), gm2, 0, 0.34, 0, 0.34, 0.5, 0.32));
  for (const sx of [-1, 1]) add(body, part(S8, gm, sx * 0.14, 0.08, 0.04, 0.09, 0.12, 0.11), part(S8, gm, sx * 0.3, 0.68, 0.06, 0.07, 0.16, 0.07, 0, 0, sx * 0.35));
  const head = new THREE.Group(); head.position.y = 1.18; body.add(head);
  add(head, part(S, gm, 0, 0, 0, 0.24, 0.22, 0.23), part(S8, gm, 0, -0.06, 0.2, 0.11, 0.08, 0.09));
  for (const sx of [-1, 1]) head.add(part(G.cone(5), gm, sx * 0.15, 0.22, 0, 0.07, 0.16, 0.06, 0, 0, -sx * 0.3));
  const hat = new THREE.Group(); hat.position.y = 0.17; head.add(hat);
  add(hat, part(G.cone(20), gm2, 0, 0.09, 0, 0.62, 0.22, 0.62), part(G.cyl(6), gm, 0, 0, 0, 0.26, 0.04, 0.26));
  const scarf = part(G.box(), gm2, 0.06, 0.92, -0.26, 0.1, 0.02, 0.7, 0.9, 0.2, 0); body.add(scarf);
  const staff = part(G.cyl(6), gm, 0.42, 0.75, 0.1, 0.025, 1.6, 0.025, 0.1, 0, -0.08); body.add(staff);
  const h = halo('#ffd890', 3.2, 0.35); h.position.y = 0.8; root.add(h);
  root.userData = { body, head, scarf, hat, mats: [gm, gm2], halo: h }; return root;
}
// the Grey Bell: the Archive's Great Bell, wrapped by Nanashi in grey cloth and thread. Four seals sit round its rim;
// when one glows, a strike on it shakes the bell. userData: bell (the swinging body), rim seals, wrap strips, the clapper.
export function makeGreyBell() {
  const root = new THREE.Group(), sw = new THREE.Group(); root.add(sw);
  const bm = own('#8a7a62', { roughness: 0.42, metalness: 0.58, side: THREE.DoubleSide, emissive: '#000000' }), bm2 = own('#5e5446', { roughness: 0.5, metalness: 0.5 });
  const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16; pts.push(new THREE.Vector2(1.5 + 0.62 * Math.pow(k, 3) + 0.14 * Math.sin(k * 3), 4.6 * (1 - k))); } pts.push(new THREE.Vector2(0.01, 4.66)); pts.reverse();
  const bell = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), bm); sw.add(bell);
  add(sw, part(G.torus(0.07, 36), bm2, 0, 0.22, 0, 2.18, 2.18, 2.6, Math.PI / 2), part(G.torus(0.06, 36), bm2, 0, 2.0, 0, 1.72, 1.72, 2.2, Math.PI / 2), part(G.torus(0.06, 36), bm2, 0, 3.7, 0, 1.56, 1.56, 2.0, Math.PI / 2),
    part(G.torus(0.2, 14), bm2, 0, 4.9, 0, 0.5, 0.5, 0.8));
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4; sw.add(part(G.disc(), mat('#4a4238'), Math.sin(a) * 1.62, 2.9, Math.cos(a) * 1.62, 0.36, 0.36, 1, 0, a, 0)); }
  // the grey wrap: cloth strips wound round the bell, and loose threads trailing from them
  const wrapM = own('#a8a6ae', { roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 1 }), thM = own('#c4c2ca', { roughness: 0.9, transparent: true, opacity: 0.9 }), wraps = [];
  for (let i = 0; i < 6; i++) { const y = 0.7 + i * 0.66, r = 1.62 + 0.55 * Math.pow(1 - y / 4.6, 3) + 0.06; const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.05, 0.3, 32, 1, true), wrapM); w.position.y = y; w.rotation.z = (i % 2 ? 0.12 : -0.1); sw.add(w); wraps.push(w); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; const t = part(G.box(), thM, Math.sin(a) * 2.0, 0.4 - (i % 3) * 0.2, Math.cos(a) * 2.0, 0.04, 1.0 + (i % 3) * 0.4, 0.02, 0, a, 0.1); sw.add(t); wraps.push(t); }
  // a faceless pale mask where the bell's crest should be: Nanashi's mark
  const mask = part(G.oct(), own('#d4d2da', { roughness: 0.7, transparent: true, opacity: 1 }), 0, 3.2, 1.78, 0.42, 0.56, 0.1); sw.add(mask);
  // the seals on the rim: dark until one glows, gold, for a strike
  const seals = [];
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283; const sm = own('#6a6470', { emissive: '#ffb030', emissiveIntensity: 0, roughness: 0.4, metalness: 0.3 });
    const s = part(G.cyl(16), sm, Math.sin(a) * 2.18, 0.55, Math.cos(a) * 2.18, 0.34, 0.1, 0.34, Math.PI / 2, a, 0); sw.add(s);
    const h = halo('#ffc860', 2.2, 0); h.position.set(Math.sin(a) * 2.3, 0.6, Math.cos(a) * 2.3); sw.add(h); seals.push({ m: s, mat: sm, halo: h, a }); }
  // the clapper inside, and the grey halo round it all
  const tongue = new THREE.Group(); tongue.position.y = 4.2; sw.add(tongue); tongue.add(part(G.cyl(6), bm2, 0, -1.7, 0, 0.07, 3.4, 0.07), part(G.sph(12), bm2, 0, -3.5, 0, 0.42));
  const glow = halo('#b8b4d8', 9, 0.25); glow.position.y = 2.4; root.add(glow);
  const shadow = blobShadow(2.6); root.add(shadow);
  root.userData = { sw, bell, bm, bm2, wraps, wrapM, thM, mask, seals, tongue, glow, shadow, gem: mask, head: mask }; return root;
}
// a memory bell: a tall frame of red lacquer with a bronze bell, a plaque, and a soft glow that wakes when it is rung
export function makeMemoryBell(col) {
  const root = new THREE.Group(), red = mat('#a8392e'), dark = mat('#2a1a1a'), gold = own('#e8c070', { emissive: col || '#ffc070', emissiveIntensity: 0.2, metalness: 0.5, roughness: 0.4 });
  for (const sx of [-1, 1]) add(root, part(G.cyl(8), red, sx * 0.95, 1.5, 0, 0.09, 3.0, 0.09), part(G.cyl(8), dark, sx * 0.95, 0.1, 0, 0.13, 0.2, 0.13));
  add(root, part(G.box(), red, 0, 2.9, 0, 2.3, 0.16, 0.2), part(G.box(), dark, 0, 3.16, 0, 2.7, 0.18, 0.3), part(G.box(), gold, 0, 2.62, 0.12, 0.5, 0.26, 0.03));
  const bell = makeSmallBell('#c8a060', 1.35); bell.position.y = 2.82; root.add(bell);
  const h = halo(col || '#ffc070', 4.4, 0); h.position.y = 1.7; root.add(h);
  root.userData = { bell, sw: bell.userData.sw, bm: bell.userData.m, plate: gold, halo: h }; return root;
}

/* ============ Chapter 14: the Lighthouse Without a Light ============ */
// Kamo, the old gull who keeps watch on Tomoshi Isle: a round white gull on a mooring post, grey wings, a knitted blue keeper's cap and a whistle on a cord
export function makeKamo() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wh = mat('#f4f2ee'), wh2 = mat('#e2e0dc'), gy = mat('#8a909c'), gy2 = mat('#5e6470'), beak = mat('#f0b830'), leg = mat('#e88a3a'), dark = mat('#1b1414'), cap = mat('#3a5a8a'), cap2 = mat('#2a4268'), wood = mat('#5a4030'), S = G.sph(14), S8 = G.sph(9);
  // the mooring post, with a coil of rope
  add(root, part(G.cyl(10), wood, 0, 0.42, 0, 0.2, 0.84, 0.2), part(G.cyl(10), mat('#4a3426'), 0, 0.86, 0, 0.22, 0.05, 0.22), part(G.torus(0.25, 16), mat('#c8b48a'), 0, 0.5, 0, 0.22, 0.22, 0.3, Math.PI / 2));
  body.position.y = 0.88;
  for (const sx of [-1, 1]) add(body, part(G.cyl(6), leg, sx * 0.07, 0.07, 0.02, 0.02, 0.14, 0.02), part(S8, leg, sx * 0.07, 0.01, 0.07, 0.05, 0.015, 0.07));
  add(body, part(S, wh, 0, 0.36, -0.02, 0.27, 0.26, 0.34, -0.15), part(S, wh2, 0, 0.3, 0.1, 0.22, 0.2, 0.22), part(G.cone(8), gy2, 0, 0.36, -0.42, 0.13, 0.22, 0.06, -Math.PI / 2 - 0.4));
  const wings = [];
  for (const sx of [-1, 1]) { const w = new THREE.Group(); w.position.set(sx * 0.22, 0.46, -0.02); body.add(w); add(w, part(S, gy, sx * 0.04, -0.04, -0.08, 0.08, 0.17, 0.3, -0.2), part(S8, gy2, sx * 0.05, -0.1, -0.3, 0.05, 0.08, 0.14, -0.4)); w.userData.sx = sx; wings.push(w); }
  const head = new THREE.Group(); head.position.set(0, 0.72, 0.1); body.add(head);
  add(head, part(S, wh, 0, 0, 0, 0.18, 0.17, 0.18), part(G.cone(8), beak, 0, -0.03, 0.22, 0.045, 0.16, 0.05, Math.PI / 2), part(S8, mat('#d8402a'), 0, -0.06, 0.25, 0.018));
  for (const sx of [-1, 1]) add(head, part(S8, dark, sx * 0.1, 0.03, 0.13, 0.03), part(S8, wh, sx * 0.105, 0.042, 0.152, 0.009), part(G.box(), gy2, sx * 0.1, 0.08, 0.12, 0.06, 0.012, 0.02, 0, 0, sx * 0.25));
  // the knitted keeper's cap with a bobble, and the whistle
  add(head, part(S, cap, 0, 0.1, -0.01, 0.17, 0.11, 0.17), part(G.torus(0.3, 20), cap2, 0, 0.07, 0, 0.17, 0.17, 0.2, Math.PI / 2), part(S8, mat('#e8e0d0'), 0, 0.22, -0.02, 0.05));
  add(body, part(G.torus(0.08, 16), mat('#c8312b'), 0, 0.58, 0.04, 0.17, 0.17, 0.2, Math.PI / 2 - 0.3), part(G.cyl(8), mat('#d8b050', { metalness: 0.6, roughness: 0.3 }), 0, 0.46, 0.28, 0.025, 0.09, 0.025, 0.3));
  root.add(blobShadow(0.36)); root.userData = { body, head, wings, h: 1.75 }; return root;
}
// the keeper's Storm Lantern: a little brass lantern with a glass chimney; userData.flame is the light inside, set by setFlame(on)
export function makeStormLantern() {
  const root = new THREE.Group(), brass = mat('#c89a48', { metalness: 0.6, roughness: 0.35 }), dark = mat('#3a2a1e');
  const glass = new THREE.MeshStandardMaterial({ color: '#f4f0e0', transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false });
  add(root, part(G.cyl(12), brass, 0, 0, 0, 0.1, 0.04, 0.1), part(G.cyl(12), glass, 0, 0.12, 0, 0.08, 0.2, 0.08), part(G.cyl(12), brass, 0, 0.24, 0, 0.09, 0.04, 0.09), part(G.cone(12), dark, 0, 0.3, 0, 0.07, 0.08, 0.07),
    part(G.torus(0.12, 16), brass, 0, 0.38, 0, 0.06, 0.06, 0.06));
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4; root.add(part(G.cyl(4), brass, Math.sin(a) * 0.088, 0.12, Math.cos(a) * 0.088, 0.008, 0.22, 0.008)); }
  const fm = own('#ffd890', { emissive: '#ff9a2a', emissiveIntensity: 1.6 }), flame = new THREE.Group(); flame.position.y = 0.1; root.add(flame);
  flame.add(part(G.cone(8), fm, 0, 0.03, 0, 0.035, 0.11, 0.035), part(G.sph(8), fm, 0, -0.01, 0, 0.03));
  const h = halo('#ffb860', 0.7, 0.32); h.position.y = 0.11; root.add(h);
  root.userData = { flame, halo: h, fm, setFlame(on) { flame.visible = on; h.visible = on; } }; return root;
}
// an old beacon brazier on the cliff path: a stone pillar and an iron bowl. userData.fire waits, hidden, until the beacon is lit
export function makeBrazier() {
  const root = new THREE.Group(), st = mat('#6a6a72'), st2 = mat('#56565e'), iron = mat('#2e2a2a', { metalness: 0.5, roughness: 0.5 });
  add(root, part(G.box(), st2, 0, 0.1, 0, 0.9, 0.2, 0.9), part(G.cyl(8), st, 0, 0.6, 0, 0.26, 0.9, 0.26), part(G.cyl(8), st2, 0, 1.08, 0, 0.36, 0.1, 0.36));
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.3, 0.32, 16, 1, true), iron); bowl.position.y = 1.3; root.add(bowl); bowl.material.side = THREE.DoubleSide;
  add(root, part(G.torus(0.06, 18), iron, 0, 1.46, 0, 0.55, 0.55, 0.55, Math.PI / 2), part(G.cyl(10), mat('#3a3030'), 0, 1.2, 0, 0.32, 0.08, 0.32));
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; root.add(part(G.box(), mat('#4a3a2e'), Math.sin(a) * 0.18, 1.3, Math.cos(a) * 0.18, 0.06, 0.06, 0.4, 0.3, a, 0)); }
  const fire = new THREE.Group(); fire.position.y = 1.36; root.add(fire); fire.visible = false;
  const fm = own('#ffe0a0', { emissive: '#ff8a2a', emissiveIntensity: 1.8 }), fm2 = own('#ff9a4a', { emissive: '#ff5a1a', emissiveIntensity: 1.4 }), tongues = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, t = part(G.cone(6), i % 2 ? fm : fm2, Math.sin(a) * 0.16, 0.26, Math.cos(a) * 0.16, 0.12, 0.55, 0.12); fire.add(t); tongues.push(t); }
  const core = part(G.cone(8), fm, 0, 0.4, 0, 0.2, 0.85, 0.2); fire.add(core); tongues.push(core);
  const h = halo('#ffb050', 4.2, 0.7); h.position.y = 0.4; fire.add(h);
  root.userData = { fire, tongues, halo: h, fm }; return root;
}
// the Grey Moth: Nanashi's grey shape, drawn to the new light to smother it. Four soft grey wings, feathery feelers, and a pale face with no features
export function makeGreyMoth() {
  const root = new THREE.Group(), bd = new THREE.Group(); root.add(bd);
  const fur = own('#a8a4b0', { roughness: 0.95 }), fur2 = own('#8a8694', { roughness: 0.95 }), S = G.sph(14), S8 = G.sph(9);
  const wm = own('#c4c0cc', { roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.95, emissive: '#000000' }), wm2 = own('#9a96a6', { roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  // body: a fuzzy thorax and a ringed abdomen
  add(bd, part(S, fur, 0, 0, 0.25, 0.42, 0.4, 0.46), part(S, fur2, 0, -0.04, -0.4, 0.34, 0.32, 0.5), part(S, fur2, 0, -0.08, -0.95, 0.26, 0.24, 0.36), part(S8, fur, 0, -0.1, -1.3, 0.16, 0.15, 0.2));
  for (let i = 0; i < 3; i++) bd.add(part(G.torus(0.16, 20), fur, 0, -0.05 - i * 0.03, -0.3 - i * 0.32, 0.3 - i * 0.04, 0.3 - i * 0.04, 0.3, 0, 0, 0));
  bd.add(part(S, own('#d8d4de', { roughness: 0.95 }), 0, 0.08, 0.5, 0.36, 0.3, 0.24));
  // the face: pale, smooth, featureless. Nanashi's mark
  const mask = part(G.oct(), own('#dcdae2', { roughness: 0.7, transparent: true, opacity: 1, emissive: '#000000' }), 0, 0.12, 0.74, 0.3, 0.36, 0.08); bd.add(mask);
  // feathery feelers
  for (const sx of [-1, 1]) { const f = new THREE.Group(); f.position.set(sx * 0.14, 0.4, 0.7); f.rotation.set(-0.7, 0, sx * 0.5); bd.add(f); f.add(part(G.cyl(4), fur2, 0, 0.45, 0, 0.015, 0.9, 0.015));
    for (let i = 0; i < 7; i++) for (const s2 of [-1, 1]) f.add(part(G.box(), fur, s2 * 0.07, 0.15 + i * 0.11, 0, 0.12 - i * 0.012, 0.012, 0.01, 0, 0, s2 * 0.5)); }
  // the wings: shaped panels on pivots at the shoulders. Fore and hind on each side
  const fore = new THREE.Shape(); fore.moveTo(0, 0.1); fore.bezierCurveTo(0.8, 0.9, 2.2, 1.2, 2.9, 0.7); fore.bezierCurveTo(3.1, 0.2, 2.6, -0.5, 1.8, -0.7); fore.bezierCurveTo(1.0, -0.6, 0.4, -0.3, 0, -0.1); fore.lineTo(0, 0.1);
  const hind = new THREE.Shape(); hind.moveTo(0, 0); hind.bezierCurveTo(0.7, 0.1, 1.9, -0.2, 2.0, -0.9); hind.bezierCurveTo(1.9, -1.6, 0.9, -1.7, 0.3, -1.0); hind.lineTo(0, 0);
  const band = new THREE.Shape(); band.absarc(0, 0, 0.42, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, 0.3, 0, Math.PI * 2, true); band.holes.push(hole);
  const gF = new THREE.ShapeGeometry(fore, 18), gH = new THREE.ShapeGeometry(hind, 18), gB = new THREE.ShapeGeometry(band, 20);
  const wings = [];
  for (const sx of [-1, 1]) for (const k of [0, 1]) {
    const pv = new THREE.Group(); pv.position.set(sx * 0.3, 0.12, k ? -0.2 : 0.25); bd.add(pv);
    const pl = new THREE.Group(); pl.rotation.x = -Math.PI / 2; pl.scale.set(sx, 1, 1); pv.add(pl);
    const w = new THREE.Mesh(k ? gH : gF, k ? wm2 : wm); pl.add(w);
    const r = new THREE.Mesh(gB, wm2); r.position.set(k ? 1.1 : 1.9, k ? -0.85 : 0.25, 0.01); r.scale.setScalar(k ? 0.8 : 1.1); pl.add(r);
    pv.userData = { sx, k }; wings.push(pv);
  }
  const glow = halo('#b8b4d8', 8, 0.22); glow.position.y = 0.2; root.add(glow);
  const shadow = blobShadow(2.2); root.add(shadow);
  root.userData = { bd, wings, wm, wm2, fur, mask, glow, shadow, gem: mask, head: mask }; return root;
}
// a small white moth, the shape the Grey Moth was before Nanashi found it
export function makeWhiteMoth() {
  const root = new THREE.Group(), w = own('#fffaf0', { emissive: '#fff0c8', emissiveIntensity: 0.5, side: THREE.DoubleSide }), wings = [];
  root.add(part(G.sph(8), mat('#f4ecdc'), 0, 0, 0, 0.05, 0.05, 0.14));
  for (const sx of [-1, 1]) { const pv = new THREE.Group(); root.add(pv); pv.add(part(G.disc(), w, sx * 0.13, 0, 0.02, 0.14, 0.11, 1, -Math.PI / 2, 0, 0)); pv.userData.sx = sx; wings.push(pv); }
  const h = halo('#fff0c8', 0.9, 0.6); root.add(h); root.userData = { wings, halo: h }; return root;
}


/* ================= Chapters 15 and 16 (Version 47.5 test) ================= */
// a taiko drum on a red-lacquered stand, its heads facing along x. s: size. userData: heads, glow (the heads' gold light), halo, body
export function makeTaikoDrum(s, col) {
  s = s || 1; const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 1.05 * s;
  const red = mat('#8a2a22'), red2 = mat('#6a1e18'), wood = mat(col || '#7a4a2a', { roughness: 0.55 }), brass = mat('#c8a050', { metalness: 0.6, roughness: 0.35 });
  const headM = own('#efe2c4', { roughness: 0.8, emissive: '#ffb050', emissiveIntensity: 0 });
  // the stand: two splayed legs each side and a cross bar
  for (const sz of [-1, 1]) { root.add(part(G.box(), red, 0, 0.42 * s, sz * 0.5 * s, 0.14 * s, 0.84 * s, 0.12 * s, sz * 0.25, 0, 0)); root.add(part(G.box(), red2, 0, 0.08 * s, sz * 0.62 * s, 0.9 * s, 0.1 * s, 0.14 * s)); }
  root.add(part(G.box(), red2, 0, 0.62 * s, 0, 0.1 * s, 0.1 * s, 1.0 * s));
  // the barrel: three slices so it bulges in the middle, lacquered wood with brass rings of tacks at each head
  const bar = new THREE.CylinderGeometry(0.66, 0.6, 0.5, 24); bar.rotateZ(Math.PI / 2);
  const bar2 = new THREE.CylinderGeometry(0.6, 0.66, 0.5, 24); bar2.rotateZ(Math.PI / 2);
  const m1 = new THREE.Mesh(bar, wood); m1.scale.setScalar(s); m1.position.x = 0.25 * s; body.add(m1); const m2 = new THREE.Mesh(bar2, wood); m2.scale.setScalar(s); m2.position.x = -0.25 * s; body.add(m2);
  m1.castShadow = m2.castShadow = true;
  const heads = [];
  for (const sx of [-1, 1]) {
    const h = part(G.cyl(28), headM, sx * 0.5 * s, 0, 0, 0.6 * s, 0.03 * s, 0.6 * s, 0, 0, Math.PI / 2); body.add(h); heads.push(h);
    body.add(part(G.torus(0.05, 28), brass, sx * 0.49 * s, 0, 0, 0.61 * s, 0.61 * s, 0.61 * s, 0, Math.PI / 2, 0));
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; body.add(part(G.sph(6), brass, sx * 0.44 * s, Math.sin(a) * 0.63 * s, Math.cos(a) * 0.63 * s, 0.035 * s)); }
    // a tomoe crest painted on each head
    const cr = part(G.disc(), mat('#a8322a'), sx * 0.52 * s, 0, 0, 0.18 * s, 0.18 * s, 1, 0, sx * Math.PI / 2, 0); body.add(cr);
  }
  // two carrying rings on top
  for (const sx of [-1, 1]) body.add(part(G.torus(0.04, 16), brass, sx * 0.15 * s, 0.68 * s, 0, 0.12 * s, 0.12 * s, 0.12 * s));
  const glow = halo('#ffd080', 3.4 * s, 0); glow.position.y = 1.05 * s; root.add(glow);
  root.add(blobShadow(0.9 * s));
  root.userData = { body, heads, headM, glow, s, setGlow(k) { headM.emissiveIntensity = k * 1.4; glow.material.opacity = k * 0.7; } }; return root;
}
// the grey wrapping Nanashi winds round a sleeping drum: loose grey cloth and thread. userData.strips fall away when Popo barks
export function makeGreyWrap(s) {
  s = s || 1; const root = new THREE.Group(), cm = own('#9a98a4', { roughness: 0.95, transparent: true, opacity: 0.96, side: THREE.DoubleSide }), strips = [];
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.12, 20, 1, true), cm); c.rotation.z = Math.PI / 2; c.scale.setScalar(s); root.add(c); strips.push(c);
  for (let i = 0; i < 5; i++) { const t = part(G.torus(0.05, 24), cm, (-0.44 + i * 0.22) * s, 0, 0, 0.74 * s, 0.74 * s, 0.74 * s, 0.4 * (i % 2 ? 1 : -1), Math.PI / 2, 0); root.add(t); strips.push(t); }
  for (const sx of [-1, 1]) { const d = part(G.disc(), cm, sx * 0.57 * s, 0, 0, 0.7 * s, 0.7 * s, 1, 0, sx * Math.PI / 2, 0); root.add(d); strips.push(d); }
  for (let i = 0; i < 4; i++) { const t = part(G.box(), cm, (-0.3 + i * 0.2) * s, -0.75 * s, 0.2 * (i % 2 ? 1 : -1) * s, 0.12 * s, 0.5 * s, 0.01, 0.2, 0, 0.3 * (i - 1.5)); root.add(t); strips.push(t); }
  root.userData = { strips, cm }; return root;
}
// the Odaiko: the island's great drum, as tall as a house, on a heavy black frame, its head facing -z
export function makeOdaiko() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 2.9;
  const blk = mat('#2a1e1a'), wood = mat('#6a3a22', { roughness: 0.5 }), brass = mat('#c8a050', { metalness: 0.6, roughness: 0.35 });
  const headM = own('#efe0c0', { roughness: 0.8, emissive: '#ffb050', emissiveIntensity: 0 });
  const bar = new THREE.CylinderGeometry(2.1, 2.0, 2.6, 36); bar.rotateX(Math.PI / 2); const m = new THREE.Mesh(bar, wood); m.castShadow = true; body.add(m);
  const heads = [];
  for (const sz of [-1, 1]) { const h = part(G.cyl(40), headM, 0, 0, sz * 1.32, 2.0, 0.05, 2.0, Math.PI / 2, 0, 0); body.add(h); heads.push(h);
    body.add(part(G.torus(0.09, 40), brass, 0, 0, sz * 1.3, 2.02, 2.02, 2.02));
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; body.add(part(G.sph(6), brass, Math.sin(a) * 2.05, Math.cos(a) * 2.05, sz * 1.18, 0.08)); } }
  // the crest: three gold tomoe in a ring on the front head
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; body.add(part(G.sph(10), mat('#d8a840', { metalness: 0.5, roughness: 0.4 }), Math.sin(a) * 0.5, Math.cos(a) * 0.5, -1.36, 0.3, 0.3, 0.04)); }
  // the frame: two black pillars, a beam, and a curved roof with shimenawa rope and paper streamers
  for (const sx of [-1, 1]) { root.add(part(G.box(), blk, sx * 2.6, 2.6, 0, 0.4, 5.2, 0.5)); root.add(part(G.box(), blk, sx * 2.6, 0.15, 0, 0.9, 0.3, 1.6)); }
  root.add(part(G.box(), blk, 0, 5.3, 0, 6.2, 0.4, 0.6), part(G.box(), mat('#3a2a22'), 0, 5.7, 0, 7.0, 0.2, 1.4));
  root.add(part(G.torus(0.14, 30), mat('#d8c890'), 0, 5.0, -0.38, 2.6, 0.5, 1, 0, 0, 0));
  for (let i = 0; i < 5; i++) root.add(part(G.box(), mat('#f4f0e6'), -1.6 + i * 0.8, 4.5, -0.42, 0.14, 0.5, 0.01, 0, 0, 0.1 * (i - 2)));
  const glow = halo('#ffd080', 9, 0); glow.position.set(0, 2.9, -1.4); root.add(glow);
  root.userData = { body, heads, headM, glow, setGlow(k) { headM.emissiveIntensity = k * 1.2; glow.material.opacity = k * 0.6; } }; return root;
}
// Danmari, "the one who keeps silent": a great drum spirit gone grey. A squat barrel body on four stubby legs, grey cloth
// wound round it, two mallet arms, and Nanashi's blank pale mask where its face should be. Its belly drumhead glows when stunned.
export function makeDanmari() {
  const root = new THREE.Group(), bd = new THREE.Group(); root.add(bd); bd.position.y = 1.9;
  const wood = own('#6a6470', { roughness: 0.7, emissive: '#000000' }), cloth = own('#a8a6b0', { roughness: 0.95, side: THREE.DoubleSide }), dark = mat('#3a3844');
  const bellyM = own('#d8d4cc', { roughness: 0.8, emissive: '#ffb050', emissiveIntensity: 0 });
  const bar = new THREE.CylinderGeometry(1.45, 1.35, 2.2, 28); const m = new THREE.Mesh(bar, wood); m.castShadow = true; bd.add(m);
  bd.add(part(G.sph(20), wood, 0, 1.1, 0, 1.38, 0.35, 1.38), part(G.sph(20), wood, 0, -1.1, 0, 1.3, 0.3, 1.3));
  // the belly drumhead facing forward (+z), and its brass ring
  const belly = part(G.cyl(28), bellyM, 0, -0.1, 1.38, 0.9, 0.04, 0.9, Math.PI / 2, 0, 0); bd.add(belly);
  bd.add(part(G.torus(0.06, 28), dark, 0, -0.1, 1.36, 0.92, 0.92, 0.92));
  // grey wrappings
  for (let i = 0; i < 4; i++) bd.add(part(G.torus(0.08, 30), cloth, 0, -0.8 + i * 0.55, 0, 1.5 - Math.abs(i - 1.5) * 0.04, 1.5 - Math.abs(i - 1.5) * 0.04, 1.2, Math.PI / 2 + (i % 2 ? 0.12 : -0.12), 0, 0));
  const tails = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3, t = new THREE.Group(); t.position.set(Math.sin(a) * 1.4, -0.9, Math.cos(a) * 1.4); bd.add(t); t.add(part(G.box(), cloth, 0, -0.45, 0, 0.25, 0.9, 0.02)); t.rotation.y = a; tails.push(t); }
  // the mask: smooth, pale and featureless, set high on the barrel
  const maskM = own('#e0dee6', { roughness: 0.6, emissive: '#000000' }); const mask = part(G.oct(), maskM, 0, 0.62, 1.32, 0.42, 0.52, 0.1); bd.add(mask);
  // stubby legs
  const legs = []; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = part(G.cyl(10), dark, sx * 0.85, 0.35, sz * 0.75, 0.32, 0.8, 0.32); root.add(l); legs.push(l); }
  // mallet arms: a pivot at each shoulder, a grey arm and a big round mallet head
  const arms = [];
  for (const sx of [-1, 1]) { const pv = new THREE.Group(); pv.position.set(sx * 1.45, 0.6, 0.2); bd.add(pv);
    pv.add(part(G.cyl(8), dark, 0, -0.7, 0, 0.12, 1.4, 0.12), part(G.sph(14), cloth, 0, -1.55, 0, 0.42, 0.36, 0.42)); pv.userData.sx = sx; arms.push(pv); }
  const glow = halo('#b8b4d8', 7, 0.18); glow.position.y = 2; root.add(glow);
  const shadow = blobShadow(2.0); root.add(shadow);
  root.userData = { bd, arms, legs, tails, wood, cloth, mask, maskM, belly, bellyM, glow, shadow, gem: belly, head: mask }; return root;
}
// a little drum spirit: what Danmari was before the grey found it. A hand drum with stubby legs and two bright eyes
export function makeDrumSpirit() {
  const root = new THREE.Group(), bd = new THREE.Group(); root.add(bd); bd.position.y = 0.42;
  const wood = mat('#b85a3a', { roughness: 0.5 }), headM = own('#fff4dc', { emissive: '#ffd080', emissiveIntensity: 0.6 });
  bd.add(part(G.cyl(18), wood, 0, 0, 0, 0.3, 0.42, 0.3), part(G.cyl(18), headM, 0, 0.22, 0, 0.29, 0.02, 0.29), part(G.torus(0.03, 18), mat('#d8a840'), 0, 0.21, 0, 0.3, 0.3, 0.3, Math.PI / 2));
  for (const sx of [-1, 1]) { bd.add(part(G.sph(8), mat('#1a1414'), sx * 0.1, 0.04, 0.29, 0.045)); bd.add(part(G.sph(6), new THREE.MeshBasicMaterial({ color: '#fff' }), sx * 0.1 + 0.012, 0.055, 0.32, 0.014));
    root.add(part(G.cyl(6), mat('#6a3a22'), sx * 0.14, 0.12, 0, 0.05, 0.24, 0.05)); }
  const h = halo('#ffd890', 1.2, 0.4); h.position.y = 0.5; root.add(h);
  root.add(blobShadow(0.32)); root.userData = { bd, halo: h }; return root;
}
// Nanashi itself, as Sen saw it a hundred years ago: a towering grey mist in a ragged robe, long ribbon arms, and the blank pale face
export function makeNanashi() {
  const root = new THREE.Group(), bd = new THREE.Group(); root.add(bd);
  const mist = own('#8e8c98', { roughness: 1, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide }), mist2 = own('#aaa8b2', { roughness: 1, transparent: true, opacity: 0.4, depthWrite: false });
  const pale = own('#e4e2ea', { roughness: 0.5, transparent: true, opacity: 1, emissive: '#000000' });
  add(bd, part(G.cone(10), mist, 0, 2.4, 0, 1.5, 4.8, 1.2), part(G.sph(14), mist, 0, 4.6, 0, 0.9, 1.0, 0.8));
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; bd.add(part(G.sph(10), mist2, Math.sin(a) * 1.3, 0.6 + (i % 3) * 0.5, Math.cos(a) * 1.1, 0.9, 0.7, 0.9)); }
  const face = part(G.oct(), pale, 0, 4.7, 0.62, 0.42, 0.56, 0.12); bd.add(face);
  const arms = [];
  for (const sx of [-1, 1]) { const pv = new THREE.Group(); pv.position.set(sx * 0.9, 3.8, 0.2); bd.add(pv); for (let i = 0; i < 6; i++) pv.add(part(G.box(), mist, sx * (0.35 + i * 0.5), -i * 0.18, 0, 0.55, 0.22 - i * 0.02, 0.02, 0, 0, -sx * (0.3 + i * 0.05))); pv.userData.sx = sx; arms.push(pv); }
  const glow = halo('#b8b4d8', 10, 0.25); glow.position.y = 3; root.add(glow);
  root.userData = { bd, arms, face, mats: [mist, mist2, pale], glow }; return root;
}
// a cherry tree the game can bring into bloom: a twisting trunk, and a canopy of soft clusters that go from grey to pink.
// userData.setBloom(k) 0..1; s: size
export function makeCherryTree(s, k0) {
  s = s || 1; const root = new THREE.Group(); const bark = mat('#4a3428', { roughness: 0.9 });
  root.add(part(G.cyl(9), bark, 0, 1.2 * s, 0, 0.26 * s, 2.4 * s, 0.26 * s, 0, 0, 0.06), part(G.cyl(8), bark, 0.4 * s, 2.5 * s, 0.1 * s, 0.14 * s, 1.3 * s, 0.14 * s, 0.2, 0, -0.7), part(G.cyl(8), bark, -0.42 * s, 2.6 * s, -0.1 * s, 0.13 * s, 1.3 * s, 0.13 * s, -0.2, 0, 0.75), part(G.cyl(7), bark, 0, 2.8 * s, -0.4 * s, 0.11 * s, 1.1 * s, 0.11 * s, -0.8, 0, 0));
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.5; root.add(part(G.cone(6), bark, Math.sin(a) * 0.3 * s, 0.15 * s, Math.cos(a) * 0.3 * s, 0.2 * s, 0.4 * s, 0.2 * s, Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9)); }
  const cm = own('#8a8690', { roughness: 0.95, emissive: '#000000' }), cm2 = own('#9a96a0', { roughness: 0.95, emissive: '#000000' }), canopy = new THREE.Group(); canopy.position.y = 3.1 * s; root.add(canopy);
  const R = (() => { let v = 0.37 + s; return () => { v = (v * 9301 + 49297) % 233280; return v / 233280; }; })();
  const cl = [];
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + R() * 0.4, r = (i < 3 ? 0.2 : 0.9 + R() * 0.5) * s, y = (i < 3 ? 0.55 : -0.1 + R() * 0.7) * s, sz = (0.62 + R() * 0.35) * s;
    const p = part(G.sph(10), i % 2 ? cm : cm2, Math.sin(a) * r, y, Math.cos(a) * r, sz, sz * 0.82, sz); p.castShadow = true; canopy.add(p); cl.push(p); }
  const glow = halo('#ffc0d4', 6 * s, 0); glow.position.y = 3.2 * s; root.add(glow);
  root.add(blobShadow(1.4 * s));
  const G0 = new THREE.Color('#8a8690'), G1 = new THREE.Color('#9a96a0'), P0 = new THREE.Color('#f6b4c8'), P1 = new THREE.Color('#ffd6e2');
  const ud = { canopy, cl, cm, cm2, glow, k: 0, s, setBloom(k) { ud.k = k; cm.color.copy(G0).lerp(P0, k); cm2.color.copy(G1).lerp(P1, k); cm.emissive.setRGB(0.18 * k, 0.06 * k, 0.1 * k); cm2.emissive.setRGB(0.2 * k, 0.08 * k, 0.12 * k);
    const sc = 0.78 + 0.22 * k; canopy.scale.setScalar(sc); glow.material.opacity = 0.28 * k; } };
  root.userData = ud; ud.setBloom(k0 || 0); return root;
}
// a spring bud: a little glowing green-and-pink bud, carried over Popo's head
export function makeBud() {
  const root = new THREE.Group(); const lf = own('#7ac86a', { emissive: '#3a8a2a', emissiveIntensity: 0.4 }), pk = own('#ffc0d4', { emissive: '#ff8ab0', emissiveIntensity: 0.7 });
  root.add(part(G.sph(10), pk, 0, 0.1, 0, 0.12, 0.17, 0.12));
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; root.add(part(G.sph(8), lf, Math.sin(a) * 0.08, 0.02, Math.cos(a) * 0.08, 0.06, 0.14, 0.04, Math.cos(a) * 0.5, a, 0)); }
  root.add(part(G.cyl(5), lf, 0, -0.08, 0, 0.015, 0.14, 0.015));
  const h = halo('#ffd0e0', 1.3, 0.55); h.position.y = 0.08; root.add(h);
  root.userData = { halo: h, pk }; return root;
}
// Kogarashi, the withering wind: a whirlwind of grey dead leaves round Nanashi's pale mask. userData.rings spin; leaves are cards
export function makeKogarashi() {
  const root = new THREE.Group(), bd = new THREE.Group(); root.add(bd);
  const lm = own('#9a96a0', { roughness: 0.95, side: THREE.DoubleSide, emissive: '#000000' }), lm2 = own('#7e7a86', { roughness: 0.95, side: THREE.DoubleSide });
  const leafG = new THREE.CircleGeometry(0.22, 6); leafG.scale(0.6, 1, 1);
  const rings = [];
  for (let r = 0; r < 6; r++) { const g = new THREE.Group(); g.position.y = 0.3 + r * 0.55; bd.add(g); const rad = 0.5 + r * 0.32, n = 10 + r * 3;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, l = new THREE.Mesh(leafG, i % 3 ? lm : lm2); l.position.set(Math.sin(a) * rad, (Math.random() - 0.5) * 0.3, Math.cos(a) * rad); l.rotation.set(Math.random() * 3, a, Math.random() * 3); g.add(l); }
    g.userData.sp = (r % 2 ? -1 : 1) * (2.4 - r * 0.2); rings.push(g); }
  const core = part(G.sph(12), own('#b8b6c0', { transparent: true, opacity: 0.25, depthWrite: false }), 0, 1.6, 0, 0.7, 1.6, 0.7); bd.add(core);
  const maskM = own('#e2e0e8', { roughness: 0.6, emissive: '#000000' }); const mask = part(G.oct(), maskM, 0, 2.3, 0.5, 0.34, 0.44, 0.1); bd.add(mask);
  const glow = halo('#c8c4dc', 7, 0.2); glow.position.y = 1.8; root.add(glow);
  const shadow = blobShadow(1.6); root.add(shadow);
  root.userData = { bd, rings, lm, lm2, mask, maskM, glow, shadow, gem: mask, head: mask }; return root;
}

/* ============ Version 48: Chapters 17 and 18 ============ */
/* a paper chochin lantern on a short cord: grey and dark until lit, then warm and glowing. setLit(0..1) */
export function makeShipLantern(s, col) {
  const root = new THREE.Group(); s = s || 1;
  const paper = own('#c8c2b8', { roughness: 0.85, emissive: '#000000', side: THREE.DoubleSide }), cap = mat('#2a2226'), ink = mat('#3a2a26');
  const L = new THREE.Group(); root.add(L);
  add(L, part(G.sph(14), paper, 0, 0, 0, 0.26 * s, 0.34 * s, 0.26 * s), part(G.cyl(10), cap, 0, 0.31 * s, 0, 0.14 * s, 0.07 * s, 0.14 * s), part(G.cyl(10), cap, 0, -0.31 * s, 0, 0.14 * s, 0.07 * s, 0.14 * s));
  for (let i = -2; i <= 2; i++) L.add(part(G.torus(0.02, 20), ink, 0, i * 0.1 * s, 0, 0.255 * s * Math.cos(i * 0.36), 0.255 * s * Math.cos(i * 0.36), 0.255 * s, Math.PI / 2));
  root.add(part(G.cyl(4), cap, 0, 0.5 * s, 0, 0.006, 0.36 * s, 0.006));
  const h = halo(col || '#ffb060', 2.4 * s, 0); root.add(h);
  const lit = new THREE.Color(col || '#ffb060');
  root.userData = { L, paper, halo: h, k: 0, setLit(k) { this.k = k; paper.emissive.copy(lit).multiplyScalar(0.95 * k); paper.color.set('#c8c2b8').lerp(new THREE.Color('#fff0d8'), k); h.material.opacity = 0.75 * k; } };
  return root;
}
/* Kaji, the ghost ship's old cat captain: a faded, see-through tabby in a captain's coat, holding a lantern that will not light */
export function makeKaji() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const gm = (c, e) => own(c, { transparent: true, opacity: 0.8, emissive: e || '#24324a', emissiveIntensity: 0.6, roughness: 0.6, depthWrite: true });
  const fur = gm('#a8b4c8'), fur2 = gm('#dce4ee'), coat = gm('#2a3654', '#121a2e'), gold = gm('#d8b860', '#4a3a10'), dk = mat('#141820'), S = G.sph(14), S8 = G.sph(9);
  add(body, part(G.cone(14), coat, 0, 0.42, 0, 0.4, 0.86, 0.34), part(S, coat, 0, 0.72, 0, 0.3, 0.24, 0.26));
  for (let i = 0; i < 3; i++) body.add(part(S8, gold, 0, 0.62 - i * 0.12, 0.3 - i * 0.02, 0.03));
  for (const s of [-1, 1]) body.add(part(S8, coat, s * 0.34, 0.6, 0.04, 0.11, 0.18, 0.11, 0, 0, s * 0.4), part(S8, fur, s * 0.4, 0.45, 0.08, 0.075));
  const head = new THREE.Group(); head.position.y = 1.05; body.add(head);
  add(head, part(S, fur, 0, 0, 0, 0.3, 0.27, 0.27), part(S8, fur2, 0, -0.08, 0.22, 0.13, 0.1, 0.1), part(S8, dk, 0, -0.04, 0.32, 0.035, 0.03, 0.03));
  for (const s of [-1, 1]) { head.add(part(G.cone(4), fur, s * 0.17, 0.27, 0, 0.09, 0.18, 0.07, 0, 0, -s * 0.25));
    head.add(part(S8, new THREE.MeshBasicMaterial({ color: '#cfe4ff' }), s * 0.11, 0.03, 0.245, 0.045, 0.05, 0.025));
    for (const y of [-0.04, -0.08]) head.add(part(G.box(), fur2, s * 0.26, y, 0.2, 0.18, 0.006, 0.006, 0, s * 0.3, s * (y + 0.06) * 2)); }
  // a captain's cap with a gold band and a little anchor badge
  add(head, part(G.cyl(16), coat, 0, 0.24, 0, 0.27, 0.1, 0.27), part(G.cyl(16), coat, 0, 0.19, 0.1, 0.3, 0.02, 0.24), part(G.torus(0.06, 20), gold, 0, 0.2, 0, 0.27, 0.27, 0.3, Math.PI / 2), part(G.box(), gold, 0, 0.25, 0.27, 0.06, 0.06, 0.01));
  // the tail, curled like a question mark
  for (let i = 0; i < 6; i++) body.add(part(S8, fur, Math.sin(i * 0.5) * 0.1, 0.2 + i * 0.12, -0.36 - Math.sin(i * 0.6) * 0.12, 0.07, 0.08, 0.07));
  // the old lantern on a stick, unlit
  const lan = makeShipLantern(0.6); lan.position.set(0.48, 0.9, 0.22); body.add(lan, part(G.cyl(4), mat('#4a3a2a'), 0.44, 0.9, 0.2, 0.02, 0.9, 0.02, 0, 0, -0.3));
  const glow = halo('#9ac0ff', 1.8, 0.25); glow.position.y = 0.8; root.add(glow);
  root.add(blobShadow(0.45)); root.userData = { body, head, lantern: lan, glow, mats: [fur, fur2, coat, gold], h: 1.3 }; return root;
}
/* Ikari, the Anchor of Forgetting: a huge grey ghost anchor on a chain that goes up into the fog, with a lantern caught in its crown */
export function makeIkari() {
  const root = new THREE.Group(), bd = new THREE.Group(); root.add(bd);
  const ir = own('#7c7a86', { roughness: 0.55, metalness: 0.6, emissive: '#000000' }), ir2 = own('#5e5c68', { roughness: 0.7, metalness: 0.5 }), rust = mat('#5a4a44');
  // the shank, stock and ring
  add(bd, part(G.cyl(12), ir, 0, 2.2, 0, 0.26, 3.6, 0.26), part(G.box(), ir2, 0, 3.6, 0, 2.6, 0.24, 0.3), part(G.sph(10), ir2, -1.32, 3.6, 0, 0.2), part(G.sph(10), ir2, 1.32, 3.6, 0, 0.2));
  bd.add(part(G.torus(0.16, 28), ir, 0, 4.4, 0, 0.5, 0.5, 0.5));
  // the crown: a big curved arm with a fluke at each end
  const arc = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.22, 10, 32, Math.PI), ir); arc.rotation.z = Math.PI; arc.position.y = 1.0; bd.add(arc);
  for (const s of [-1, 1]) { const f = part(G.cone(4), ir2, s * 1.5, 1.35, 0, 0.42, 0.9, 0.16, 0, 0, s * 0.25); bd.add(f); }
  for (let i = 0; i < 10; i++) bd.add(part(G.sph(6), rust, (Math.random() - 0.5) * 2.4, 0.6 + Math.random() * 3, 0.22, 0.08 + Math.random() * 0.06));
  // the lantern caught where the shank meets the crown: dim and grey until it is struck
  const lanM = own('#c0b8b0', { emissive: '#000000', roughness: 0.6 });
  const lan = part(G.sph(14), lanM, 0, 0.55, 0.32, 0.34, 0.42, 0.34); bd.add(lan);
  const lanH = halo('#ffb060', 3.2, 0.15); lanH.position.set(0, 0.55, 0.5); bd.add(lanH);
  // the chain up into the fog
  const chain = new THREE.Group(); chain.position.y = 4.4; bd.add(chain);
  for (let i = 0; i < 16; i++) { const l = part(G.torus(0.12, 16), ir2, 0, 0.5 + i * 0.5, 0, 0.32, 0.42, 0.32, 0, i % 2 ? Math.PI / 2 : 0, 0); chain.add(l); }
  const mist = own('#b8b6c4', { transparent: true, opacity: 0.22, depthWrite: false }); bd.add(part(G.sph(12), mist, 0, 2.2, 0, 2.2, 3.2, 1.4));
  const glow = halo('#c8c4dc', 9, 0.18); glow.position.y = 2; root.add(glow);
  const shadow = blobShadow(2.2); root.add(shadow);
  root.userData = { bd, arc, lan, lanM, lanH, chain, ir, ir2, glow, shadow, mist, gem: lan, head: lan }; return root;
}
/* a floating shard of mirror with a cold rim of light */
export function makeMirrorShard() {
  const root = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, 0.9); s.lineTo(0.42, 0.1); s.lineTo(0.22, -0.8); s.lineTo(-0.3, -0.6); s.lineTo(-0.46, 0.3); s.lineTo(0, 0.9);
  const gm = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }); gm.translate(0, 0, -0.025);
  const m = own('#d8e4f4', { metalness: 1, roughness: 0.06, emissive: '#2a3a5a', emissiveIntensity: 0.5 }); const sh = new THREE.Mesh(gm, m); root.add(sh);
  const h = halo('#bcd4ff', 2.2, 0.4); root.add(h);
  root.userData = { sh, m, halo: h }; return root;
}
/* a page of one of Sen's scrolls, fluttering */
export function makeScrollPage() {
  const root = new THREE.Group(), c = document.createElement('canvas'); c.width = 64; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = '#f4ead2'; x.fillRect(0, 0, 64, 96); x.fillStyle = '#2a2420'; for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) if ((i * 7 + j * 3) % 5) x.fillRect(46 - i * 12, 8 + j * 10, 6, 6);
  x.fillStyle = '#b8322a'; x.fillRect(6, 74, 12, 12);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.62), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8, emissive: '#806a40', emissiveIntensity: 0.35 })); root.add(pg);
  const h = halo('#ffe0a0', 1.3, 0.55); root.add(h);
  root.userData = { pg, halo: h }; return root;
}

// Version 48.2: each recurring character carries its name (userData.ck), so the test audit can check it keeps its one look in every scene.
{ const tag = (f, ck) => (...a) => { const r = f(...a); if (r && r.userData && !r.userData.ck) r.userData.ck = typeof ck === 'function' ? ck(...a) : ck; return r; };
  makeTora = tag(makeTora, 'tora'); makeHotaru = tag(makeHotaru, 'hotaru'); makeNanashi = tag(makeNanashi, 'nanashi'); makeSenGhost = tag(makeSenGhost, 'senGhost'); makeVillager = tag(makeVillager, k => k); }

/* ---------------- Version 48.8: three new foes for Chapters 3 to 12 ---------------- */
// the stone tanuki: a round little tanuki with a mossy stone shell on its back and a leaf on its head. It curls up and rolls.
export function makeTanuki() {
  const root = new THREE.Group(), spin = new THREE.Group(), body = new THREE.Group(); spin.position.y = 0.55; body.position.y = -0.55; spin.add(body); root.add(spin);
  const fur = own('#8c6a48', { roughness: 0.9 }), belly = own('#ead8b6', { roughness: 0.9 }), mask = own('#3a2e2a', { roughness: 0.8 });
  const stone = own('#a19c92', { roughness: 0.95, flatShading: true }), moss = own('#6f8f58', { roughness: 0.95, flatShading: true }), leaf = own('#82b05e', { roughness: 0.7 });
  add(body, part(G.sph(16), fur, 0, 0.55, 0, 0.46, 0.43, 0.45), part(G.sph(14), belly, 0, 0.5, 0.2, 0.33, 0.32, 0.29));
  const shell = new THREE.Group(); body.add(shell);
  add(shell, part(G.sph(9), stone, 0, 0.7, -0.08, 0.54, 0.42, 0.5), part(G.oct(), stone, 0.22, 0.98, -0.12, 0.12, 0.1, 0.12, 0.3, 0.4, 0), part(G.oct(), stone, -0.25, 0.9, -0.2, 0.1, 0.09, 0.1, 0.2, 1, 0.3),
    part(G.sph(7), moss, 0.05, 1.06, -0.18, 0.2, 0.07, 0.17), part(G.sph(7), moss, -0.3, 0.75, -0.35, 0.12, 0.06, 0.1));
  const head = new THREE.Group(); head.position.set(0, 0.88, 0.32); body.add(head);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#1a1412' }), glint = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  add(head, part(G.sph(16), fur, 0, 0, 0, 0.29, 0.26, 0.26), part(G.sph(12), belly, 0, -0.07, 0.2, 0.15, 0.1, 0.12), part(G.sph(8), mask, 0, -0.04, 0.32, 0.05, 0.04, 0.04));
  for (const s of [-1, 1]) add(head, part(G.sph(10), mask, s * 0.1, 0.03, 0.19, 0.1, 0.075, 0.06, 0, 0, s * 0.3), part(G.sph(8), eyeM, s * 0.1, 0.04, 0.245, 0.042), part(G.sph(6), glint, s * 0.09, 0.06, 0.28, 0.014),
    part(G.sph(10), fur, s * 0.19, 0.2, -0.02, 0.085, 0.085, 0.05), part(G.sph(8), mask, s * 0.19, 0.2, 0.01, 0.05, 0.05, 0.03));
  head.add(part(G.sph(8), leaf, 0.02, 0.27, 0.02, 0.13, 0.02, 0.07, 0, 0.3, 0.45), part(G.cyl(5), leaf, -0.06, 0.25, 0.01, 0.01, 0.08, 0.01, 0, 0, 0.9));
  const tail = new THREE.Group(); tail.position.set(0, 0.42, -0.45); body.add(tail);
  add(tail, part(G.sph(10), fur, 0, 0, -0.06, 0.15, 0.14, 0.16), part(G.sph(10), mask, 0, 0.02, -0.2, 0.13, 0.12, 0.12), part(G.sph(10), fur, 0, 0.04, -0.32, 0.11, 0.1, 0.1));
  const legs = [];
  for (const [x, z] of [[-0.2, 0.22], [0.2, 0.22], [-0.2, -0.2], [0.2, -0.2]]) { const l = new THREE.Group(); l.position.set(x, 0.24, z); l.add(part(G.cyl(7), fur, 0, -0.1, 0, 0.08, 0.22, 0.08), part(G.sph(8), mask, 0, -0.21, 0.02, 0.085, 0.05, 0.1)); body.add(l); legs.push(l); }
  const sh = blobShadow(0.6); root.add(sh);
  root.userData = { body, spin, head, tail, legs, shell, mats: [fur, belly, mask, stone, moss, leaf], r: 0.6, hy: 0.75, shadow: sh }; return root;
}
// the umbrella spirit (karakasa): an old oil-paper umbrella with one big eye, a tongue and one wooden leg on a geta sandal
export function makeKasa() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const paper = own('#c4473c', { roughness: 0.8, side: THREE.DoubleSide }), band = own('#f2e6cc', { roughness: 0.8, side: THREE.DoubleSide }), rib = mat('#4a3426'), wood = own('#9a7448', { roughness: 0.8 });
  const canopy = new THREE.Group(); body.add(canopy);
  add(canopy, part(G.cone(18), paper, 0, 1.25, 0, 0.76, 0.56, 0.76), part(G.cyl(18), band, 0, 0.985, 0, 0.765, 0.04, 0.765), part(G.cyl(8), rib, 0, 1.56, 0, 0.05, 0.1, 0.05), part(G.sph(8), rib, 0, 1.62, 0, 0.05));
  for (let i = 0; i < 8; i++) { const g = new THREE.Group(); g.rotation.y = i * Math.PI / 4 + Math.PI / 8; g.add(part(G.box(), rib, 0, 1.257, 0.382, 0.016, 0.935, 0.016, -0.938)); canopy.add(g); }
  const eye = new THREE.Group(); eye.position.set(0, 1.13, 0.53); eye.rotation.x = -0.6; canopy.add(eye);
  add(eye, part(G.sph(14), mat('#fbf6ea'), 0, 0, 0, 0.16, 0.16, 0.06), part(G.sph(10), new THREE.MeshBasicMaterial({ color: '#1b1418' }), 0, -0.01, 0.045, 0.085, 0.085, 0.03), part(G.sph(6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), -0.03, 0.03, 0.07, 0.022, 0.022, 0.01));
  const tongue = part(G.sph(10), own('#e8707a', { roughness: 0.5 }), 0, 0.94, 0.74, 0.1, 0.035, 0.17, 0.5); canopy.add(tongue);
  add(body, part(G.cyl(8), wood, 0, 0.64, 0, 0.042, 0.72, 0.042), part(G.box(), wood, 0, 0.11, 0.03, 0.22, 0.05, 0.36), part(G.box(), rib, 0, 0.055, 0.14, 0.18, 0.07, 0.04), part(G.box(), rib, 0, 0.055, -0.08, 0.18, 0.07, 0.04),
    part(G.box(), own('#b8302a'), 0, 0.16, 0.12, 0.2, 0.03, 0.035));
  const sh = blobShadow(0.65); root.add(sh);
  root.userData = { body, canopy, eye, tongue, mats: [paper, band, wood], r: 0.6, hy: 1.1, shadow: sh }; return root;
}
// the ink imp: a glossy drop of ink with big paper-white eyes and a brush-stroke tail. Struck once, it splits into two little ones.
export function makeInkImp(small) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const ink = own('#262a3e', { roughness: 0.3, metalness: 0.1, emissive: '#1c2250', emissiveIntensity: 0.35 }), white = mat('#f6f1e4'), dark = new THREE.MeshBasicMaterial({ color: '#10121c' });
  add(body, part(G.sph(16), ink, 0, 0.36, 0, 0.36, 0.32, 0.35), part(G.cone(10), ink, 0, 0.7, -0.04, 0.11, 0.24, 0.11, -0.25), part(G.sph(10), ink, 0, 0.18, -0.3, 0.12, 0.07, 0.24, 0.35),
    part(G.sph(8), ink, -0.15, 0.05, 0.06, 0.08, 0.05, 0.1), part(G.sph(8), ink, 0.15, 0.05, 0.06, 0.08, 0.05, 0.1));
  for (const s of [-1, 1]) add(body, part(G.sph(12), white, s * 0.12, 0.43, 0.27, 0.085, 0.1, 0.05), part(G.sph(8), dark, s * 0.115, 0.42, 0.31, 0.045, 0.055, 0.02), part(G.sph(6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), s * 0.1, 0.45, 0.325, 0.014));
  const sh = blobShadow(0.42); root.add(sh);
  if (small) root.scale.setScalar(0.62);
  root.userData = { body, mats: [ink], r: small ? 0.3 : 0.45, hy: small ? 0.3 : 0.45, shadow: sh }; return root;
}
