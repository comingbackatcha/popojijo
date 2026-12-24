/* Popo-Jijo 3D: the places. Static scenery is merged into a few meshes per area so phones stay smooth. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, G, halo, haloTex, bell13Geo } from './models.js';
import { PHONE, Q, U, surfMat, surfType, leafMat, litterMat, leafGeometry, grassMesh, mountainRing } from './look.js';

export class Builder {
  constructor() { this.L = new Map(); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.extra = []; this.LV = new Map(); this.GR = []; }
  add(geo, color, x, y, z, sx, sy, sz, rx, ry, rz, o) {
    const k = color + (o ? JSON.stringify(o) : '');
    let L = this.L.get(k); if (!L) { L = { color, o, geos: [] }; this.L.set(k, L); }
    const g = geo.index ? geo.clone() : geo.clone();
    this.e.set(rx || 0, ry || 0, rz || 0); this.q.setFromEuler(this.e);
    this.m.compose(this.v.set(x, y, z), this.q, this.s.set(sx, sy == null ? sx : sy, sz == null ? sx : sz)); g.applyMatrix4(this.m);
    L.geos.push(g);
  }
  box(c, x, y, z, w, h, d, ry, o) { this.add(G.box(), c, x, y, z, w, h, d, 0, ry || 0, 0, o); }
  cyl(c, x, y, z, r, h, seg, o) { this.add(G.cyl(seg || 10), c, x, y, z, r, h, r, 0, 0, 0, o); }
  sph(c, x, y, z, r, sy, seg, o) { this.add(G.sph(seg || 10), c, x, y, z, r, sy == null ? r : sy, r, 0, 0, 0, o); }
  cone(c, x, y, z, r, h, seg, ry, o) { this.add(G.cone(seg || 8), c, x, y, z, r, h, r, 0, ry || 0, 0, o); }
  obj(o3d) { this.extra.push(o3d); }
  // leaf cards scattered through an ellipsoid canopy (kind: broad, cherry, pine)
  leaves(kind, tint, cx, cy, cz, rx, ry, rz, R, dens, sizeK) {
    const k = kind + tint; let L = this.LV.get(k); if (!L) { L = { kind, tint, cards: [] }; this.LV.set(k, L); }
    const r = Math.max(rx, ry, rz), n = Math.max(8, Math.round(r * r * 30 * (dens || 1) * Q.leafDens));
    for (let i = 0; i < n; i++) {
      let dx = R() * 2 - 1, dy = R() * 2 - 1, dz = R() * 2 - 1; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy = dy / l * 0.85 + 0.15; dz /= l;
      const d = 0.62 + 0.4 * Math.sqrt(R());
      L.cards.push({ cx, cy, cz, r, x: cx + dx * rx * d, y: cy + dy * ry * d, z: cz + dz * rz * d, size: r * (0.42 + R() * 0.3) * (sizeK || 1) / Math.sqrt(Q.leafDens), rx: R() * 6.28, ry: R() * 6.28, rz: R() * 6.28 });
    }
  }
  // needle sprays round a cone layer of a pine
  needles(tint, x, y, z, rr, hh, R, dens) {
    const k = 'pine' + tint; let L = this.LV.get(k); if (!L) { L = { kind: 'pine', tint, cards: [] }; this.LV.set(k, L); }
    const n = Math.max(10, Math.round(rr * hh * 14 * (dens || 1) * Q.leafDens));
    const up = new THREE.Vector3(), nrm = new THREE.Vector3(), side = new THREE.Vector3(), M = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const t = Math.pow(R(), 0.8), a = R() * Math.PI * 2, rad = rr * (1 - t) * (0.7 + R() * 0.35) + 0.05, yy = y - hh / 2 + t * hh;
      up.set(Math.cos(a), -0.45 - R() * 0.3, Math.sin(a)).normalize(); side.set(-Math.sin(a), 0, Math.cos(a)); nrm.crossVectors(side, up).normalize();
      M.makeBasis(side, up, nrm); const q = new THREE.Quaternion().setFromRotationMatrix(M);
      const sz = (0.55 + R() * 0.5) * Math.max(0.6, rr * 0.75) / Math.sqrt(Q.leafDens);
      L.cards.push({ cx: x, cy: yy, cz: z, r: rr, x: x + Math.cos(a) * rad + up.x * sz * 0.3, y: yy + up.y * sz * 0.3, z: z + Math.sin(a) * rad + up.z * sz * 0.3, size: sz, q });
    }
  }
  grass(x, z, color, s) { this.GR.push([x, z, color, s || 1]); }
  // fallen leaves and petals lying flat on the ground (no wind, so they stay put)
  litter(kind, tint, x, z, size, yaw, tilt) {
    if (!this.LT) this.LT = new Map(); const k = kind + tint; let L = this.LT.get(k); if (!L) { L = { kind, tint, cards: [] }; this.LT.set(k, L); }
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (tilt || 0), 0, yaw, 'YXZ'));
    L.cards.push({ cx: x, cy: -50, cz: z, r: 0.01, x, y: 0.03 + Math.abs(tilt || 0) * size * 0.3, z, size, q });
  }
  geo(g, color, o) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); const k = color + (o ? JSON.stringify(o) : ''); let L = this.L.get(k); if (!L) { L = { color, o, geos: [] }; this.L.set(k, L); } L.geos.push(g); }
  finish() {
    const grp = new THREE.Group();
    for (const L of this.L.values()) {
      const merged = mergeGeometries(L.geos.map(g => g.index ? g : g), false); L.geos.forEach(g => g.dispose());
      const m = L.o && L.o.basic ? new THREE.MeshBasicMaterial({ color: L.color }) : surfMat(L.color, L.o);
      const mesh = new THREE.Mesh(merged, m); const t = surfType(L.color);
      mesh.castShadow = !(L.o && (L.o.basic || L.o.emissive)) && t !== 'grass' && t !== 'dirt' && t !== 'cloud'; mesh.receiveShadow = true;
      grp.add(mesh);
    }
    for (const L of this.LV.values()) { if (!L.cards.length) continue; const mesh = new THREE.Mesh(leafGeometry(L.cards), leafMat(L.kind, L.tint)); mesh.castShadow = true; mesh.receiveShadow = true; grp.add(mesh); }
    if (this.LT) for (const L of this.LT.values()) { if (!L.cards.length) continue; const mesh = new THREE.Mesh(leafGeometry(L.cards), litterMat(L.kind, L.tint)); mesh.receiveShadow = true; mesh.renderOrder = 1; grp.add(mesh); }
    if (this.GR.length) grp.add(grassMesh(this.GR));
    this.extra.forEach(o => grp.add(o));
    return grp;
  }
}
// seeded randomness so every visit looks the same
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ---------- reusable scenery ---------- */
function house(B, x, z, w, d, ry, opt) {
  opt = opt || {}; const h = opt.h || 3.2, wall = opt.wall || '#efe4cc', wood = '#4d3326', roof = opt.roof || '#38475f';
  const rot = (dx, dz) => [x + dx * Math.cos(ry) + dz * Math.sin(ry), z - dx * Math.sin(ry) + dz * Math.cos(ry)];
  B.box('#5c544c', x, 0.2, z, w + 0.3, 0.4, d + 0.3, ry);
  B.box(wall, x, 0.4 + h / 2, z, w, h, d, ry);
  // timber frame
  for (const s of [-1, 1]) { const [px, pz] = rot(s * w / 2, d / 2 + 0.02); B.box(wood, px, 0.4 + h / 2, pz, 0.22, h, 0.12, ry); const [qx, qz] = rot(s * w / 2, -d / 2 - 0.02); B.box(wood, qx, 0.4 + h / 2, qz, 0.22, h, 0.12, ry); }
  { const [px, pz] = rot(0, d / 2 + 0.03); B.box(wood, px, 0.4 + h - 0.1, pz, w, 0.2, 0.1, ry); B.box(wood, px, 0.4 + h * 0.45, pz, w, 0.14, 0.1, ry); }
  // door and glowing paper windows
  { const [px, pz] = rot(opt.doorX || 0, d / 2 + 0.06); B.box('#3a2219', px, 1.45, pz, 1.1, 2.0, 0.08, ry); }
  for (const s of [-1, 1]) { const [px, pz] = rot(s * w * 0.3, d / 2 + 0.06); if (Math.abs(s * w * 0.3 - (opt.doorX || 0)) > 1) B.box('#ffd98a', px, 2.2, pz, 0.9, 0.8, 0.05, ry, { emissive: '#d9822b' }); }
  // big tiled roof with upturned eaves
  B.add(G.cone(4), roof, x, 0.4 + h + 1.05, z, Math.max(w, d) * 0.82, 2.1, Math.max(w, d) * 0.82 * (d / w > 1 ? 1 : d / w * 1.12), 0, ry + Math.PI / 4, 0);
  B.box('#2a3446', x, 0.4 + h + 0.05, z, w + 1.2, 0.18, d + 1.2, ry);
  B.box('#c9a13a', x, 0.4 + h + 2.15, z, 0.3, 0.2, 0.3, ry);
}
function cherry(B, x, z, s, r) {
  s = s || 1; const GS = gnShapes(), ch = k => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
  B.add(GS.trunk, '#5a3a2a', x, 1.2 * s, z, 0.24 * s, 2.4 * s, 0.24 * s, 0, ch(1) * 6.283, 0);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + ch(i + 2) * 1.5; B.add(GS.root, '#5a3a2a', x + Math.cos(a) * 0.12 * s, 0, z + Math.sin(a) * 0.12 * s, 0.5 * s, 0.45 * s, 0.5 * s, 0, -a, 0); }
  B.add(GS.branch, '#5a3a2a', x + 0.5 * s, 2.2 * s, z, 0.12 * s, 1.2 * s, 0.12 * s, 0, 0, -0.9);
  const R = r || Math.random;
  B.add(GS.branch, '#5a3a2a', x - 0.45 * s, 2.4 * s, z + 0.2 * s, 0.11 * s, 1.1 * s, 0.11 * s, 0.3, 0, 0.8);
  B.add(GS.branch, '#5a3a2a', x + 0.1 * s, 2.6 * s, z - 0.45 * s, 0.1 * s, 1.0 * s, 0.1 * s, -0.8, 0, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + R(), cx = x + Math.cos(a) * 0.9 * s, cy = (2.8 + R() * 0.8) * s, cz = z + Math.sin(a) * 0.9 * s, rr = (0.8 + R() * 0.3) * s;
    B.sph('#b86f86', cx, cy, cz, rr * 0.36, null, 8); B.leaves('cherry', i % 2 ? '#ffe6ea' : '#ffdbe2', cx, cy, cz, rr, rr * 0.85, rr, R, 1.7); }
  B.sph('#b86f86', x, 3.5 * s, z, 0.36 * s, null, 8); B.leaves('cherry', '#ffe2e8', x, 3.55 * s, z, 1.05 * s, 0.9 * s, 1.05 * s, R, 1.7);
}
function pine(B, x, z, s, dark) {
  s = s || 1; B.cyl('#4a3426', x, 0.9 * s, z, 0.2 * s, 1.8 * s, 6);
  const c = dark ? ['#1f4a3e', '#24574a', '#2c6656'] : ['#2f6b4a', '#377a55', '#418a60'], R = Math.random, nt = dark ? '#7fa48c' : '#a2c49a';
  const L = [[2.2, 1.5, 2.2], [3.3, 1.15, 1.9], [4.3, 0.75, 1.5]];
  L.forEach(([y, r, h], i) => { B.cone(c[i], x, y * s, z, r * s * 0.72, h * s * 0.95, 7); B.needles(nt, x, y * s, z, r * s, h * s, R, 1); });
}

/* V40 richer world: shared shapes, built once. A gnarled, flared trunk with twisting bark ridges; a tapered root that snakes out and dives into the soil; a lumpy boulder. */
let GN = null;
function gnShapes() {
  if (GN) return GN;
  const seg = Q.leafDens < 0.8 ? 10 : 14, t = new THREE.CylinderGeometry(0.6, 1.0, 1, seg, Q.leafDens < 0.8 ? 7 : 12, true), p = t.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), u = y + 0.5;
    const ridge = 1 + 0.08 * Math.sin(a * 7 + u * 5.5) + 0.04 * Math.sin(a * 13 - u * 9), flare = 1 + 0.55 * Math.pow(1 - u, 5) * (1 + 0.45 * Math.sin(a * 5 + 1)) ;
    x *= ridge * flare; z *= ridge * flare; x += 0.16 * Math.sin(u * 2.7); z += 0.1 * Math.sin(u * 3.9 + 1); p.setXYZ(i, x, y, z); }
  t.computeVertexNormals();
  const br = new THREE.CylinderGeometry(0.45, 1, 1, 7, 1, true);
  const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0.5, 0.36, 0.05), new THREE.Vector3(1.05, 0.14, -0.08), new THREE.Vector3(1.7, -0.14, 0.06)]);
  const TS = Q.leafDens < 0.8 ? 6 : 10, RS = Q.leafDens < 0.8 ? 4 : 6, r = new THREE.TubeGeometry(cv, TS, 1, RS, false), rp = r.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i < rp.count; i++) { const u = Math.floor(i / (RS + 1)) / TS; cv.getPointAt(u, c); const k = 0.24 * Math.pow(1 - u, 1.2) + 0.03; rp.setXYZ(i, c.x + (rp.getX(i) - c.x) * k, c.y + (rp.getY(i) - c.y) * k, c.z + (rp.getZ(i) - c.z) * k); }
  r.computeVertexNormals();
  let ro = new THREE.IcosahedronGeometry(1, Q.leafDens < 0.8 ? 1 : 2); ro.deleteAttribute('normal'); ro.deleteAttribute('uv'); ro = mergeVertices(ro); const qp = ro.attributes.position;
  for (let i = 0; i < qp.count; i++) { const x = qp.getX(i), y = qp.getY(i), z = qp.getZ(i), n = 1 + 0.14 * Math.sin(x * 3.1 + z * 2.3) + 0.09 * Math.sin(y * 5.3 + x * 4.1) + 0.05 * Math.sin(z * 9 + y * 7); qp.setXYZ(i, x * n, (y > 0 ? y * 0.82 : y * 0.5) * n, z * n); }
  ro.computeVertexNormals(); ro.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(qp.count * 2), 2));
  GN = { trunk: t, branch: br, root: r, rock: ro }; return GN;
}
// a mossy boulder: grey stone with a soft green blanket draped over its top
function mossRock(B, x, z, s, k, snow) {
  const g = gnShapes(), ry = k * 6.283;
  B.add(g.rock, '#6d716b', x, 0.28 * s, z, 1.15 * s, 0.85 * s, 0.95 * s, 0, ry, 0);
  B.add(g.rock, snow ? '#eef3fa' : '#4f7a45', x, 0.42 * s, z, 1.08 * s, 0.5 * s, 0.9 * s, 0, ry + 0.3, 0);
}
// a tall cloth banner on a pole, rippling in the wind (one shared material, waved in the shader)
let NOB = null;
function noboriMat(col) {
  NOB = NOB || new Map(); if (NOB.has(col)) return NOB.get(col);
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(0, 0, 64, 256); x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(0, 0, 64, 14); x.fillRect(0, 242, 64, 14);
  // a crescent moon over a paw print, the village's own sign
  x.beginPath(); x.arc(32, 70, 20, 0, Math.PI * 2); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(41, 63, 17, 0, Math.PI * 2); x.fill(); x.globalCompositeOperation = 'source-over';
  x.fillStyle = 'rgba(255,240,220,0.92)'; x.beginPath(); x.ellipse(32, 150, 12, 10, 0, 0, Math.PI * 2); x.fill(); for (const [a, b] of [[18, 130], [27, 122], [37, 122], [46, 130]]) { x.beginPath(); x.ellipse(a, b, 5, 6.5, 0, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i < 6; i++) x.fillRect(0, 20 + i * 38, 64, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.85 });
  m.onBeforeCompile = sh => { sh.uniforms.uTime = U.time; sh.uniforms.uWind = U.wind; sh.uniforms.uGust = U.gust;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWind; uniform vec4 uGust;').replace('#include <begin_vertex>', `#include <begin_vertex>
  { float fr = clamp(position.x / 0.6 + 0.5, 0.0, 1.0), ph = uTime * 3.2 + modelMatrix[3].x * 0.7 + modelMatrix[3].z * 0.4;
    /* Version 47.8: a passing gust makes the banner snap and stream out */
    float gd = dot(modelMatrix[3].xz, uGust.xy) - uGust.z, gb = exp(-gd * gd * 0.09) * uGust.w;
    transformed.z += (sin(ph * (1.0 + gb * 0.9) + position.y * 2.4 + fr * 3.0) * 0.1 + sin(ph * 1.7 + position.y * 4.0) * 0.04 + sin(ph * 3.1 + position.y * 7.0) * 0.035 * gb) * fr * (0.6 + 0.5 * uWind + 1.1 * gb);
    transformed.x -= fr * fr * (0.04 * uWind + 0.12 * gb); }`); };
  m.customProgramCacheKey = () => 'nobori2'; NOB.set(col, m); return m;
}
function nobori(B, x, z, ry, col) {
  B.cyl('#3a2a20', x, 1.7, z, 0.05, 3.4, 6); B.add(G.box(), '#3a2a20', x + Math.cos(ry) * 0.33, 3.3, z - Math.sin(ry) * 0.33, 0.7, 0.05, 0.05, 0, ry, 0);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 2.3, 4, 12), noboriMat(col)); b.position.set(x + Math.cos(ry) * 0.36, 2.12, z - Math.sin(ry) * 0.36); b.rotation.y = ry; b.castShadow = true; B.obj(b);
}
// a winding scatter of fallen leaves or petals: thick on the path, thinning to its edges
function litterAlong(B, R, kind, cols, pts, w, n, size) {
  for (let i = 0; i < n; i++) { const j = Math.floor(R() * (pts.length - 1)), [ax, az] = pts[j], [bx, bz] = pts[j + 1], t = R(), dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    const off = (R() + R() + R() - 1.5) / 1.5 * w, x = ax + dx * t - dz / L * off, z = az + dz * t + dx / L * off;
    B.litter(kind, cols[Math.floor(R() * cols.length)], x, z, size * (0.7 + R() * 0.6), R() * 6.283, (R() - 0.5) * 0.5); }
}
function bigTree(B, x, z, s, R) {
  s = s || 1; const GS = gnShapes();
  // a flared, mossy foot so the trunk grows out of the ground instead of standing on it
  // (its own hash, so the rest of the zone's random layout stays exactly as it was)
  const hh = k => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
  B.add(GS.trunk, '#4b3a2e', x, 3 * s, z, 0.58 * s, 6 * s, 0.58 * s, 0, hh(9) * 6, 0);
  for (let i = 0; i < 3; i++) { const a = hh(i) * 6.283; B.sph(i ? '#2f5242' : '#3f6b4f', x + Math.cos(a) * 0.85 * s, 0.12 * s, z + Math.sin(a) * 0.85 * s, (0.35 + hh(i + 4) * 0.2) * s, 0.14 * s, 8); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + R(), k = 0.85 + hh(i + 20) * 0.5; B.add(GS.root, '#4b3a2e', x + Math.cos(a) * 0.35 * s, 0, z + Math.sin(a) * 0.35 * s, k * s, (0.8 + hh(i + 30) * 0.5) * s, k * s, 0, -a, 0); }
  { const a = hh(40) * 6.283; B.add(GS.root, '#4b3a2e', x + Math.cos(a) * 0.3 * s, 0, z + Math.sin(a) * 0.3 * s, 1.25 * s, 0.9 * s, 1.1 * s, 0, -a, 0); }
  const c = ['#1e4f45', '#245a4d', '#2b6656'], lt = ['#6f9a72', '#86ab7a', '#5f8a6a'];
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + R(); B.add(GS.branch, '#4b3a2e', x + Math.cos(a) * 0.9 * s, 5.2 * s, z + Math.sin(a) * 0.9 * s, 0.2 * s, 2.4 * s, 0.2 * s, Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + R(), cx = x + Math.cos(a) * 1.6 * s, cy = (6 + R() * 1.4) * s, cz = z + Math.sin(a) * 1.6 * s, rr = (1.6 + R() * 0.5) * s, ry = (1.3 + R() * 0.3) * s;
    B.sph(c[i % 3], cx, cy, cz, rr * 0.6, ry * 0.6, 8); B.leaves('broad', lt[i % 3], cx, cy, cz, rr, ry, rr, R, 0.5, 1); }
  B.sph('#2f6d5c', x, 7.6 * s, z, 1.8 * s * 0.6, 1.5 * s * 0.6, 8); B.leaves('broad', '#7aa37a', x, 7.7 * s, z, 1.8 * s, 1.5 * s, 1.8 * s, R, 0.5, 1);
}
/* a tall mountain cedar: a straight trunk under stacked, drooping tiers of needles; cheap enough to plant by the hundred */
function cedar(B, x, z, s, R) {
  const h = (9 + R() * 4) * s, c = ['#1c4a40', '#21544a', '#18413a'][Math.floor(R() * 3)];
  B.cyl('#3e3128', x, h * 0.35, z, 0.32 * s, h * 0.7, 6);
  const n = 4; for (let i = 0; i < n; i++) { const k = i / (n - 1), y = h * (0.38 + k * 0.52), rr = (2.3 - k * 1.5) * s * (0.85 + R() * 0.3); B.cone(c, x + (R() - 0.5) * 0.3 * s, y, z + (R() - 0.5) * 0.3 * s, rr, h * 0.3, 7, R() * 3); }
}
function stoneLantern(B, x, z, list, s) {
  s = s || 1;
  B.box('#7f848d', x, 0.15 * s, z, 0.7 * s, 0.3 * s, 0.7 * s); B.cyl('#8a8f99', x, 0.65 * s, z, 0.13 * s, 0.7 * s, 6); B.box('#7f848d', x, 1.05 * s, z, 0.6 * s, 0.1 * s, 0.6 * s);
  B.box('#ffcf7a', x, 1.35 * s, z, 0.42 * s, 0.45 * s, 0.42 * s, 0, { emissive: '#ff9a3a' }); B.cone('#6c717c', x, 1.8 * s, z, 0.6 * s, 0.4 * s, 4, Math.PI / 4);
  if (list) list.push([x, 1.4 * s, z, '#ffae5a', 2.6 * s, 1]);
}
// gate tops the camera should pull in past, so a torii never hides Popo-Jijo (filled while a zone is built)
export const CAMOCC = [];
function torii(B, x, z, ry, s) {
  s = s || 1; const rot = d => [x + d * Math.cos(ry), z - d * Math.sin(ry)];
  { const side = Math.abs(Math.sin(ry)) > 0.5; CAMOCC.push({ x, z, hw: (side ? 0.23 : 2.4) * s, hd: (side ? 2.4 : 0.23) * s, y0: 3.15 * s, h: 4.2 * s }); }
  for (const d of [-1.6, 1.6]) { const [px, pz] = rot(d * s); B.cyl('#c0392b', px, 2 * s, pz, 0.2 * s, 4 * s, 8); B.cyl('#2a1a1a', px, 0.2 * s, pz, 0.26 * s, 0.4 * s, 8); }
  B.box('#c0392b', x, 3.3 * s, z, 4.0 * s, 0.25 * s, 0.3 * s, ry); B.box('#2a1a1a', x, 4.05 * s, z, 4.8 * s, 0.3 * s, 0.45 * s, ry); B.box('#c0392b', x, 3.75 * s, z, 0.3 * s, 0.6 * s, 0.2 * s, ry);
}
function fence(B, x0, z0, x1, z1, c) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.2)), ry = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2;
  for (let i = 0; i <= n; i++) { const t = i / n; B.box(c || '#6b4a32', x0 + (x1 - x0) * t, 0.5, z0 + (z1 - z0) * t, 0.14, 1.0, 0.14); }
  const L = Math.hypot(x1 - x0, z1 - z0); B.box(c || '#7a5638', (x0 + x1) / 2, 0.8, (z0 + z1) / 2, L, 0.1, 0.08, ry); B.box(c || '#7a5638', (x0 + x1) / 2, 0.45, (z0 + z1) / 2, L, 0.1, 0.08, ry);
}
function grassField(B, R, x0, z0, x1, z1, n, cols, avoid) {
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (avoid && avoid(x, z)) continue;
    const c = cols[Math.floor(R() * cols.length)];
    B.grass(x, z, c, 1); if (R() < 0.5) B.grass(x + (R() - 0.5) * 1.2, z + (R() - 0.5) * 1.2, c, 0.8);
  }
}
// solid helpers
const box = (x, z, hw, hd, h, tag) => ({ t: 'b', x, z, hw, hd, h: h == null ? 3 : h, tag });
const circ = (x, z, r, h, tag) => ({ t: 'c', x, z, r, h: h == null ? 4 : h, tag });
const rect = (x0, z0, x1, z1) => ({ t: 'r', x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) });

/* ================= Tsukikage Village ================= */
function village(F) {
  const ch2 = !!(F && F.ch2), night = !!(F && F.ch3 && !F.ch3boss), ch4 = !!(F && F.ch4);
  const Z = {
    id: 'village', name: 'Tsukikage Village', jp: '月影の里', song: 'village', amb: 'village', kill: 'water',
    sky: { top: '#3b3f86', mid: '#e98a6a', bot: '#ffd2a0', fog: '#e8a88a', near: 30, far: 95 },
    light: { sky: '#ffe3c4', ground: '#6a5a7a', hemi: 1.25, sun: '#ffd6a0', sunI: 1.35, dir: [-0.6, 0.55, 0.35] },
    floors: [rect(-29.5, -10, 29.5, 29.5), rect(-29.5, -29.5, 29.5, -14), rect(2.6, -10.7, 5.4, -10), rect(2.6, -14, 5.4, -13.3)].concat(ch2 ? [rect(-2.4, 29, 2.4, 32)] : []),
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, 18, Math.PI]
  };
  const S = Z.solids;
  // edges of the village
  const seW = F && F.ch7 ? [box(8.2, 30, 5.8, 0.6, 3), box(24.5, 30, 6.5, 0.6, 3)] : [box(16.7, 30, 14.3, 0.6, 3)]; // Version 42.4: the wall opens for the Hundred Steps gate
  S.push(box(0, -30, 31, 0.6, 3), ...(ch4 ? [box(-22.5, 30, 8.5, 0.6, 3), box(-6.2, 30, 3.8, 0.6, 3), ...seW] : ch2 ? [box(-16.7, 30, 14.3, 0.6, 3), ...seW] : [box(0, 30, 31, 0.6, 3)]), box(-30, -14.6, 0.6, 14.4, 3), ...(F && F.ch8 ? [box(-30, 11.7, 0.6, 7.7, 3), box(-30, 27.3, 0.6, 2.7, 3)] : [box(-30, 17, 0.6, 13, 3)]), box(30, -14.6, 0.6, 14.4, 3), box(30, 17, 0.6, 13, 3));
  // canal railings (the broken bridge is the only way across)
  S.push(...(night ? [box(-25.35, -10.15, 4.15, 0.12, 1), box(-8.15, -10.15, 10.65, 0.12, 1)] : [box(-13.5, -10.15, 16, 0.12, 1)]), box(17.75, -10.15, 12.1, 0.12, 1), box(-13.5, -13.85, 16, 0.12, 1), box(17.75, -13.85, 12.1, 0.12, 1));
  S.push(box(2.5, -10.35, 0.1, 0.4, 1), box(5.5, -10.35, 0.1, 0.4, 1), box(2.5, -13.65, 0.1, 0.4, 1), box(5.5, -13.65, 0.1, 0.4, 1));
  const houses = [[-18, 19, 7, 6, 0], [-21, 5, 6, 7, Math.PI / 2], [18, 19, 7, 6, 0], [20, -3, 6, 6, -Math.PI / 2], [-7, 24, 5, 4.5, 0], [10, 25, 6, 4, 0], [-16, -22, 8, 6, 0], [15, -22, 8, 6, 0], [-22, -5, 5, 5, Math.PI / 2]];
  Z.exits.push({ x0: -31, z0: 0, x1: -29.2, z1: 4, to: 'mistwood', at: [27, 2, -Math.PI / 2] });
  Z.exits.push({ x0: 29.2, z0: 0, x1: 31, z1: 4, to: 'peak', at: [0, 25, Math.PI] });
  Z.exits.push({ x0: 2.5, z0: -30, x1: 5.5, z1: -28.2, to: 'rooftops', at: [0, 5.5, Math.PI] });
  Z.gates.push({ flag: 'elder', x: -29.6, z: 2, hw: 0.4, hd: 2.1, h: 2.4, style: 'barrier' }, { flag: 'key', x: 29.6, z: 2, hw: 0.4, hd: 2.1, h: 3, style: 'moon' });
  Z.npcs.push({ id: 'elder', kind: 'elder', name: 'Elder Hoshimi', x: 0, z: -6.2, yaw: 0 }, { id: 'gonta', kind: 'gonta', name: 'Gonta', x: -12, z: 5.9, yaw: 0 },
    { id: 'ume', kind: 'ume', name: 'Ume', x: 12, z: -6, yaw: -0.4 }, { id: 'mochi', kind: 'mochi', name: 'Mochi', x: 7, z: 12, yaw: 0.5, wander: 2.2 }, { id: 'tetsu', kind: 'tetsu', name: 'Tetsu', x: 26.5, z: 6.4, yaw: -1.2 });
  S.push(box(-12, 7.1, 1.7, 0.5, 1.2), circ(12, -6, 0.35, 2.5), box(0, -8.6, 1.3, 0.9, 2.4));
  // the coin shrine under the trees north of Gonta's stand, facing the main path
  Z.shrine = { x: -11, z: 13, yaw: Math.PI / 2 };
  // a gold ring each side of the broken bridge: dash from one to the other
  Z.leaps = [{ x0: 4, z0: -9.9, x1: 4, z1: -14.1 }];
  Z.signs.push({ x: 7.2, z: -9.0, yaw: 0, text: 'The old bridge broke in the spring storm. Too wide to walk across... but a swift enough dash might clear it.' },
    { x: -26.5, z: 6.2, yaw: Math.PI / 2, text: 'West: the Mistwood. Strange lights drift between the trees after dusk.' },
    { x: 26.8, z: -0.6, yaw: -Math.PI / 2, text: 'East: Ember Peak, home of Emberfang the Ash Dragon. The Moon Gate opens only for the Moonstone Key.' },
    { x: 1.2, z: -26.5, yaw: 0, text: 'Rooftop stairs. The old ninja run across the roofs of Tsukikage starts here.' });
  const B = new Builder(), R = rng(7), lights = [];
  // ground, paths, plaza
  B.add(new THREE.PlaneGeometry(64, 64, 1, 1), '#79a96a', 0, 0, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.add(new THREE.PlaneGeometry(260, 260, 1, 1), '#6f9a62', 0, -0.05, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.box('#cdb184', 0, 0.02, 10, 5, 0.04, 40); B.box('#cdb184', 0, 0.02, 2, 60, 0.04, 4.5); B.cyl('#d8c094', 0, 0.03, 3, 7.5, 0.04, 28);
  B.box('#cdb184', 4, 0.02, -21, 4, 0.04, 16); B.box('#cdb184', 0, 0.02, -18, 50, 0.04, 3.2);
  // canal with stone banks
  B.box('#6f6a66', 0, -0.7, -10.0, 62, 1.4, 0.5); B.box('#6f6a66', 0, -0.7, -14.0, 62, 1.4, 0.5); B.box('#2a5a72', 0, -1.6, -12, 62, 0.2, 4);
  // railings
  for (const [x0, x1, zz] of night ? [[-29.5, -21.2, [-10.15]], [-18.8, 2.4, [-10.15]], [-29.5, 2.4, [-13.85]], [5.6, 29.5]] : [[-29.5, 2.4], [5.6, 29.5]]) for (const z of zz || [-10.15, -13.85]) { B.box('#7a5638', (x0 + x1) / 2, 0.85, z, x1 - x0, 0.12, 0.12); for (let x = x0; x <= x1; x += 2) B.box('#6b4a32', x, 0.45, z, 0.14, 0.9, 0.14); }
  // the broken arched bridge
  B.box('#8a5a3a', 4, 0.05, -10.35, 3, 0.18, 0.7); B.box('#8a5a3a', 4, 0.05, -13.65, 3, 0.18, 0.7);
  for (const x of [2.5, 5.5]) { B.box('#b8402e', x, 0.55, -10.35, 0.16, 1.1, 0.7); B.box('#b8402e', x, 0.55, -13.65, 0.16, 1.1, 0.7); }
  B.add(G.box(), '#8a5a3a', 3.3, -0.5, -11.1, 0.9, 0.12, 0.6, 0.9, 0.2, 0); B.add(G.box(), '#8a5a3a', 4.8, -0.45, -12.8, 0.8, 0.12, 0.5, -0.8, -0.3, 0);
  for (const h of houses) house(B, h[0], h[1], h[2], h[3], h[4], { roof: R() < 0.5 ? '#38475f' : '#4a3a5f' });
  houses.forEach(h => { const sw = h[4] && Math.abs(Math.sin(h[4])) > 0.5; S.push(box(h[0], h[1], (sw ? h[3] : h[2]) / 2 + 0.15, (sw ? h[2] : h[3]) / 2 + 0.15, 5.5)); });
  // the tall gatehouse behind the rooftop stairs
  B.box('#3e2c2a', 4, 3, -31.5, 9, 6, 3); B.box('#ffd98a', 1.5, 3.5, -29.95, 1, 0.8, 0.05, 0, { emissive: '#d9822b' }); B.box('#ffd98a', 6.5, 3.5, -29.95, 1, 0.8, 0.05, 0, { emissive: '#d9822b' });
  for (let i = 0; i < 8; i++) B.box('#8a5a3a', 4, 0.15 + i * 0.35, -28.6 - i * 0.18, 2.6, 0.12, 0.5);
  B.add(G.cone(4), '#2a3446', 4, 7.0, -31.5, 7.5, 2, 3.2, 0, Math.PI / 4, 0);
  // Gonta's ramen stand
  B.box('#8a5a3a', -12, 0.6, 7.1, 3.4, 1.2, 1.0); B.box('#c8312b', -12, 3.0, 6.5, 4.2, 0.2, 2.6); B.box('#5a3a2a', -13.9, 1.5, 7.4, 0.15, 3, 0.15); B.box('#5a3a2a', -10.1, 1.5, 7.4, 0.15, 3, 0.15);
  for (let i = 0; i < 4; i++) B.box(i % 2 ? '#ffffff' : '#c8312b', -13.2 + i * 0.8, 2.6, 7.62, 0.7, 0.6, 0.03);
  B.sph('#d9433a', -13.5, 1.35, 7.1, 0.25, null, 8); B.sph('#d9433a', -10.6, 1.35, 7.1, 0.25, null, 8);
  // the elder's little shrine by the canal
  B.box('#7a5638', 0, 0.9, -8.6, 2.4, 1.8, 1.6); B.add(G.cone(4), '#2a3446', 0, 2.3, -8.6, 2.0, 1.0, 1.4, 0, Math.PI / 4, 0); B.box('#ffd98a', 0, 1.0, -7.78, 0.6, 0.6, 0.04, 0, { emissive: '#d9822b' });
  // plaza: the great cherry tree, lanterns, a well
  cherry(B, 0, 3, 1.5, R); S.push(circ(0, 3, 0.7, 6));
  for (const [x, z] of [[-4, -1], [4, -1], [-4, 7.5], [4, 7.5], [-8, -7], [8, -7], [-27, -2], [-27, 6], [27, -2], [27, 6], [0, -24], [8, -24]]) { stoneLantern(B, x, z, lights); S.push(circ(x, z, 0.4, 2)); }
  B.cyl('#8a8f99', 10, 0.4, 4, 0.9, 0.8, 12); B.cyl('#2a5a72', 10, 0.75, 4, 0.75, 0.05, 12); B.box('#6b4a32', 9.2, 1.5, 4, 0.12, 1.5, 0.12); B.box('#6b4a32', 10.8, 1.5, 4, 0.12, 1.5, 0.12); B.add(G.cone(4), '#4a3a5f', 10, 2.5, 4, 1.3, 0.6, 1.3, 0, Math.PI / 4, 0);
  S.push(circ(10, 4, 1.0, 1));
  // trees all round
  const trees = [[-6, 14, 1], [12, 13, 0.9], [-14, -2, 1], [16, 8, 1.1], [-25, 25, 1], [25, 25, 1.1], [-25, -25, 1], [24, -25, 1], [8, -4, 0.8], [-24, 14, 1], [22, 10, 0.9]];
  for (const [x, z, s] of trees) { cherry(B, x, z, s, R); S.push(circ(x, z, 0.35 * s + 0.1, 5)); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = 38 + R() * 8; if (ch2 && Math.abs(Math.cos(a) * r) < 6 && a < Math.PI) continue; pine(B, Math.cos(a) * r, Math.sin(a) * r, 1.4 + R() * 0.8); }
  B.geo(mountainRing(70, 160, 46, 3, 5), '#6a6488'); R(); R();
  // fences and the two gates
  torii(B, -29.6, 2, Math.PI / 2, 1); fence(B, -29.7, -9.6, -29.7, -0.5); if (F && F.ch8) { fence(B, -29.7, 4.5, -29.7, 19.4); fence(B, -29.7, 24.6, -29.7, 29.5); } else fence(B, -29.7, 4.5, -29.7, 29.5); fence(B, 29.7, -9.6, 29.7, -0.5); fence(B, 29.7, 4.5, 29.7, 29.5);
  if (ch4) { fence(B, -29.5, 29.7, -14.2, 29.7); fence(B, -9.8, 29.7, -2.6, 29.7); if (F.ch7) { fence(B, 2.6, 29.7, 13.8, 29.7); fence(B, 18.2, 29.7, 29.5, 29.7); } else fence(B, 2.6, 29.7, 29.5, 29.7); }
  else if (ch2) { fence(B, -29.5, 29.7, -2.6, 29.7); fence(B, 2.6, 29.7, 29.5, 29.7); } else fence(B, -29.5, 29.7, 29.5, 29.7);
  fence(B, -29.5, -29.7, 1, -29.7); fence(B, 8, -29.7, 29.5, -29.7);
  fence(B, -29.7, -29.5, -29.7, -14.2); fence(B, 29.7, -29.5, 29.7, -14.2);
  // the round Moon Gate in its stone wall
  B.box('#bdb6a8', 29.9, 2.2, -1.6, 1.0, 4.4, 2.6); B.box('#bdb6a8', 29.9, 2.2, 5.6, 1.0, 4.4, 2.6); B.box('#bdb6a8', 29.9, 4.7, 2, 1.0, 0.8, 9.8);
  B.add(G.torus(0.14, 36), '#a39b8c', 29.6, 2.3, 2, 2.3, 2.3, 2.3, 0, Math.PI / 2, 0); B.add(G.cone(4), '#2a3446', 29.9, 5.6, 2, 7.2, 1.0, 1.6, 0, Math.PI / 4, 0);
  grassField(B, R, -29, -9.5, 29, 29, 650, ['#5f9a55', '#6fae5f', '#4f8a4a'], (x, z) => Math.abs(x) < 3 || Math.abs(z - 2) < 2.6 || Math.hypot(x, z - 3) < 7.6 || houses.some(h => Math.abs(x - h[0]) < h[2] / 2 + 1 && Math.abs(z - h[1]) < h[3] / 2 + 1));
  grassField(B, R, -29, -29, 29, -14.5, 200, ['#5f9a55', '#6fae5f'], (x, z) => Math.abs(x - 4) < 2.5 || Math.abs(z + 18) < 2);
  // little flowers
  for (let i = 0; i < 120; i++) { const x = -28 + R() * 56, z = -9 + R() * 38; if (Math.abs(x) < 3 || Math.hypot(x, z - 3) < 7.6) continue; B.sph(['#ffffff', '#ffd1e0', '#ffe27a'][i % 3], x, 0.12, z, 0.08, null, 5); }
  Z.water = { x: 0, z: -12, w: 62, d: 3.5, y: -0.9, color: '#3d86a8', mirror: true, lake: true };
  if (ch2) {
    // Chapter 2: the south road to Mount Kumogami opens, and the mountain looms over the village under its storm
    Z.gates.push({ flag: 'ch2road', x: 0, z: 29.7, hw: 2.1, hd: 0.4, h: 2.4, style: 'barrier' });
    Z.exits.push({ x0: -2.4, z0: 30.6, x1: 2.4, z1: 32.2, to: 'pass', at: [0, -27.4, 0], flag: 'ch2road' });
    torii(B, 0, 29.2, 0, 1); S.push(circ(-1.6, 29.2, 0.25, 4), circ(1.6, 29.2, 0.25, 4));
    B.box('#cdb184', 0, 0.02, 40, 4.6, 0.04, 22); for (const x of [-3.2, 3.2]) { stoneLantern(B, x, 27.6, lights); S.push(circ(x, 27.6, 0.4, 2)); }
    Z.signs.push({ x: 3.4, z: 26.2, yaw: Math.PI, text: 'South: Frostpine Pass, and the road up Mount Kumogami.' });
    farPeak(B, 0, -10, 190, 85, 215, 5, '#4a4e60', '#dfe6ef', F.ch2boss ? '#8a6a70' : '#3a3a5a', 0.55);
    if (!F.ch2boss) { stormCrown(B, 0, 205, 190, 75, 24, 9, '#262840'); Z.stormMount = { x: 0, y: 195, z: 190, w: 60 }; }
  }
  else if (F && F.tease2v) { // Version 41.1: the Chapter 2 teaser after Emberfang shows the storm on Mount Kumogami, with no road open yet
    farPeak(B, 0, -10, 190, 85, 215, 5, '#4a4e60', '#dfe6ef', '#3a3a5a', 0.55);
    stormCrown(B, 0, 205, 190, 75, 24, 9, '#262840'); Z.stormMount = { x: 0, y: 195, z: 190, w: 60 };
  }
  if (night) villageNight(Z, B, lights);
  if (F && F.ch5 && !F.fest0) villageFestival(Z, B, lights);
  if (F && F.ch6 && !F.ch7) villageWinter(Z, B, lights);
  if (F && F.ch7) {
    // Chapter 7: spring, and the old road south-east to the Hundred Steps opens
    // Version 42.4: the gate stands at x 16, clear of the house at x 7 to 13, and the south wall has a gap for it
    Z.floors.push(rect(14, 29, 18, 32));
    Z.exits.push({ x0: 14, z0: 30.6, x1: 18, z1: 32.2, to: 'steps', at: [0, -9.6, 0], c7at: 0 });
    torii(B, 16, 29.2, 0, 0.9); S.push(circ(14.55, 29.2, 0.25, 4), circ(17.45, 29.2, 0.25, 4));
    B.box('#cdb184', 16, 0.02, 40, 3.8, 0.04, 22); B.box('#cdb184', 16, 0.021, 25.9, 2.6, 0.04, 6.4); B.box('#cdb184', 13.4, 0.019, 22.6, 6.4, 0.04, 2.4);
    for (const x of [13.4, 18.6]) { stoneLantern(B, x, 27.8, lights); S.push(circ(x, 27.8, 0.4, 2)); }
    Z.signs.push({ x: 19.4, z: 26.2, yaw: Math.PI, text: 'South-east: the Hundred Steps, up to the Moon Shrine. Master Jijo has gone up ahead.' });
  }
  if (ch4) {
    // Chapter 4: a second road south-west, down to the meadow where the stars have been falling
    Z.floors.push(rect(-14, 29, -10, 32));
    Z.exits.push({ x0: -14, z0: 30.6, x1: -10, z1: 32.2, to: 'fields', at: [0, -20.5, 0] });
    torii(B, -12, 29.2, 0, 0.9); S.push(circ(-13.45, 29.2, 0.25, 4), circ(-10.55, 29.2, 0.25, 4));
    B.box('#cdb184', -12, 0.02, 40, 3.8, 0.04, 22); B.box('#cdb184', -12, 0.021, 23, 2.6, 0.04, 12);
    for (const x of [-15, -9]) { stoneLantern(B, x, 27.6, lights); S.push(circ(x, 27.6, 0.4, 2)); }
    Z.signs.push({ x: -15.4, z: 26.0, yaw: Math.PI, text: 'South-west: Starfall Fields. For three nights now, stars have been falling there like rain.' });
    Z.starfall = true;
  }
  if (F && F.ch8) {
    // Chapter 8: a new gate in the west wall, and the Lantern Road over the mountains to Sasanami
    Z.floors.push(rect(-33, 20, -29.5, 24));
    Z.exits.push({ x0: -33, z0: 20, x1: -30.6, z1: 24, to: 'sasanami', at: [27, 0, -Math.PI / 2] });
    torii(B, -29.6, 22, Math.PI / 2, 0.9); S.push(circ(-29.6, 20.55, 0.25, 4), circ(-29.6, 23.45, 0.25, 4));
    B.box('#cdb184', -40, 0.02, 22, 22, 0.04, 3.8); B.box('#cdb184', -25.8, 0.021, 22.6, 7.4, 0.04, 2.4);
    for (const z of [19, 25]) { stoneLantern(B, -27.6, z, lights); S.push(circ(-27.6, z, 0.4, 2)); }
    Z.signs.push({ x: -26.4, z: 18.6, yaw: Math.PI / 2, text: 'West: the Lantern Road, over the mountains to the river town of Sasanami. Old Master Sen walked it a hundred years ago.' });
  }
  // V40: banners by the houses, petals along the paths, mossy stones beyond the fences (own randomness, so nothing else moves)
  { const R2 = rng(4040), winter = F && F.ch6 && !F.ch7;
    const nb = [[-18, 19, 7, 6, 0, '#b8402e'], [18, 19, 7, 6, 0, '#2f4a7a'], [-7, 24, 5, 4.5, 0, '#b8402e'], [10, 25, 6, 4, 0, '#6a3a7a'], [-16, -22, 8, 6, 0, '#2f4a7a'], [15, -22, 8, 6, 0, '#b8402e']];
    for (const [hx, hz, w, d, , col] of nb) { const side = hx < 0 ? 1 : -1; nobori(B, hx + side * (w / 2 + 0.55), hz + (hz > 0 ? -(d / 2) + 0.2 : d / 2 - 0.2), side > 0 ? 0 : Math.PI, col); }
    const n = Q.leafDens < 0.8 ? 130 : 220, cols = winter ? ['#f4f7fb', '#e8eef7'] : ['#ffd6de', '#ffc2cf', '#ffe4ea', '#f7b3c4'];
    litterAlong(B, R2, 'cherry', cols, [[0, 29], [0, 12], [0, 3], [0, -9.5]], 1.6, Math.round(n * 0.45), 0.22);
    litterAlong(B, R2, 'cherry', cols, [[-29, 2], [-8, 2], [8, 2], [29, 2]], 1.4, Math.round(n * 0.45), 0.22);
    litterAlong(B, R2, 'cherry', cols, [[4, -16], [4, -28]], 1.2, Math.round(n * 0.1), 0.22);
    for (let i = 0; i < 26; i++) { const a = R2() * 6.283, r = 31 + R2() * 6, s = 0.6 + R2() * 1.1; mossRock(B, Math.cos(a) * r, Math.sin(a) * r, s, R2(), winter); }
  }
  Z.static = B; Z.glows = lights;
  return Z;
}
/* Chapter 3: the night the moon did not rise. Stars only, a cold sky, and a lantern boat waiting at a new pier on the canal. */
function villageNight(Z, B, lights) {
  Object.assign(Z, { night: true, song: 'moonless', amb: 'roofs', stars: true, fireflies: true,
    sky: { top: '#03040c', mid: '#0d1230', bot: '#1c2148', fog: '#0c1028', near: 26, far: 90 },
    light: { sky: '#7f8fd8', ground: '#141428', hemi: 1.0, sun: '#9fb0ff', sunI: 0.6, dir: [-0.3, 0.8, 0.5] } });
  Z.npcs = Z.npcs.filter(n => n.id !== 'mochi' && n.id !== 'tetsu');
  Z.signs.push({ x: -17.6, z: -9.2, yaw: 0, text: 'A new pier, built in one night by no one in the village. A lantern boat waits at the end, its paper glowing though no one lit it.' });
  // the pier, the boat and the thread that bars the way
  Z.floors.push(rect(-21, -12.4, -19, -9.6));
  B.box('#6a4630', -20, -0.08, -11.0, 2.2, 0.14, 3.0); for (let i = 0; i < 6; i++) B.box('#5a3a26', -20, -0.0, -9.8 - i * 0.48, 2.25, 0.03, 0.06);
  for (const x of [-21.05, -18.95]) for (const z of [-10.2, -12.3]) B.cyl('#4a3224', x, -0.5, z, 0.1, 1.6, 6);
  for (const x of [-21.15, -18.85]) { B.cyl('#4a3224', x, 0.5, -12.3, 0.06, 1.0, 6); }
  Z.solids.push(box(-21.15, -11.0, 0.08, 1.4, 1), box(-18.85, -11.0, 0.08, 1.4, 1), box(-20, -12.45, 1.2, 0.08, 0.6));
  Z.boat = { x: -20, z: -13.05, y: -0.82, use: [-20, -12.1] };
  Z.threads = [{ id: 'pier', x0: -21.3, z0: -11.0, x1: -18.7, z1: -11.0, y: 1.0, solid: true }];
  // a few cold spirit lights drift over the canal
  for (const x of [-14, -6, 9, 20]) lights.push([x, 1.6, -12, '#7f9cff', 1.6]);
  lights.push([-20, 0.4, -13.0, '#ffb060', 2.2]);
}

/* ================= The Mistwood ================= */
function mistwood() {
  const Z = {
    id: 'mistwood', name: 'The Mistwood', jp: '霧の森', song: 'forest', amb: 'forest', kill: 'void',
    sky: { top: '#0f2a34', mid: '#426e66', bot: '#3c645e', fog: '#3f6a63', near: 6, far: 46 },
    light: { sky: '#bfe8d8', ground: '#2a3a3a', hemi: 1.15, sun: '#c8f0ff', sunI: 0.8, dir: [0.3, 0.8, 0.2] },
    floors: [rect(-29.5, -29.5, 29.5, 29.5)], solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [27, 2, -Math.PI / 2], fireflies: true
  };
  const S = Z.solids, B = new Builder(), R = rng(21), lights = [];
  S.push(box(0, -30, 31, 0.6, 6), box(0, 30, 31, 0.6, 6), box(-30, 0, 0.6, 31, 6), box(30, -15, 0.6, 15, 6), box(30, 17, 0.6, 13, 6));
  Z.exits.push({ x0: 29.2, z0: 0, x1: 31, z1: 4, to: 'village', at: [-27, 2, Math.PI / 2] });
  B.add(new THREE.PlaneGeometry(64, 64), '#3f6b4f', 0, 0, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.add(new THREE.PlaneGeometry(240, 240), '#2f5242', 0, -0.05, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  // winding path
  const path = [[29, 2], [20, 3], [13, 0], [6, -4], [0, -8], [0, -18], [0, -21]];
  for (let i = 0; i < path.length - 1; i++) { const [a, b] = [path[i], path[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); B.box('#7a6a4e', (a[0] + b[0]) / 2, 0.02, (a[1] + b[1]) / 2, 3, 0.04, L + 2.5, Math.atan2(b[0] - a[0], b[1] - a[1])); }
  B.cyl('#7a6a4e', 0, 0.025, -10, 7, 0.04, 24);
  // the shrine courtyard (gate opens when the drums are played in order)
  S.push(box(-5, -23.5, 0.3, 3.6, 3), box(5, -23.5, 0.3, 3.6, 3), box(-3.25, -20, 1.75, 0.3, 3), box(3.25, -20, 1.75, 0.3, 3), box(0, -26.2, 3.2, 1.6, 5));
  for (const [x0, z0, x1, z1] of [[-5, -27, -5, -20], [5, -27, 5, -20], [-5, -20, -1.5, -20], [1.5, -20, 5, -20]]) { const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0); B.box('#d8cfc0', (x0 + x1) / 2, 1.1, (z0 + z1) / 2, 0.5, 2.2, L, ry); B.box('#5a4a5f', (x0 + x1) / 2, 2.3, (z0 + z1) / 2, 0.8, 0.25, L + 0.3, ry); }
  B.box('#6b2a24', 0, 1.6, -26.2, 6, 3.2, 3); B.add(G.cone(4), '#2a3446', 0, 4.1, -26.2, 4.9, 1.8, 2.7, 0, Math.PI / 4, 0); B.box('#ffd98a', 0, 1.6, -24.68, 1.6, 1.4, 0.05, 0, { emissive: '#d9822b' });
  torii(B, 0, -18.2, 0, 1.1); S.push(circ(-1.76, -18.2, 0.3, 4), circ(1.76, -18.2, 0.3, 4));
  Z.gates.push({ flag: 'drums', x: 0, z: -20, hw: 1.5, hd: 0.3, h: 2.5, style: 'bars' });
  Z.chests.push({ id: 'katana', x: 0, z: -23.2, yaw: 0, item: 'katana' });
  // three drums: the tablet tells the order
  Z.drums.push({ id: 'sun', x: -6, z: -11, rim: '#e8a33a', n: 2 }, { id: 'star', x: 0, z: -13.5, rim: '#7fe0a0', n: 3 }, { id: 'moon', x: 6, z: -11, rim: '#b8d4ff', n: 1 });
  Z.drums.forEach(d => S.push(circ(d.x, d.z, 0.8, 2)));
  Z.signs.push({ x: 0, z: -6.4, yaw: 0, tablet: true, seq: [['moon', '#b8d4ff'], ['sun', '#e8a33a'], ['star', '#7fe0a0']], text: "Carved in the old stone: 'First the Moon wakes. Then the Sun climbs. Last, the Star falls.' Strike the drums in that order." },
    { x: 24, z: 6, yaw: -Math.PI / 2, text: 'Beware the wisps. They cannot see a ninja hidden in smoke... if only you had some.' });
  // the hidden alcove behind a cracked boulder
  S.push(box(-25.5, 8.6, 3.6, 0.5, 4), box(-25.5, 15.4, 3.6, 0.5, 4), box(-22.2, 9.9, 0.5, 1.1, 4), box(-22.2, 14.1, 0.5, 1.1, 4));
  Z.rocks.push({ id: 'mwrock', x: -22, z: 12, r: 1.25 });
  Z.chests.push({ id: 'mwcache', x: -26.5, z: 12, yaw: Math.PI / 2, item: 'cache' });
  for (const [x0, z0, x1, z1] of [[-29, 8.6, -22, 8.6], [-29, 15.4, -22, 15.4], [-22.2, 8.8, -22.2, 11], [-22.2, 13, -22.2, 15.2]]) { const L = Math.hypot(x1 - x0, z1 - z0) + 0.6, ry = Math.atan2(x1 - x0, z1 - z0); B.box('#5d6660', (x0 + x1) / 2, 1.4, (z0 + z1) / 2, 1.2, 2.8, L, ry); B.box('#3f6b4f', (x0 + x1) / 2, 2.9, (z0 + z1) / 2, 1.3, 0.3, L, ry); }
  Z.enemies.push(['wisp', 10, -2], ['wisp', -8, 4], ['wisp', -14, -8], ['wisp', 14, -14], ['wisp', -4, 16], ['wisp', 18, 12], ['wisp', -16, 22]);
  // the forest itself
  const trunks = [[8, 8], [-4, 8], [16, -6], [-12, -14], [10, -18], [-18, 2], [20, 18], [-10, 24], [4, 22], [22, -22], [-22, -22], [-24, 24], [14, 26], [-20, -10], [24, 10], [-6, -26], [12, -26], [-28, 0], [16, 2]];
  for (const [x, z] of trunks) { bigTree(B, x, z, 0.9 + R() * 0.4, R); S.push(circ(x, z, 0.75, 8)); }
  // the deep forest: layer after layer of trees fading into the mist, so the wood seems to go on for ever
  for (let i = 0; i < 30; i++) { const a = (i + R() * 0.7) / 30 * Math.PI * 2, r = 31 + R() * 7; bigTree(B, Math.cos(a) * r, Math.sin(a) * r, 1.15 + R() * 0.75, R); }
  for (let i = 0; i < 38; i++) { const a = (i + R()) / 38 * Math.PI * 2, r = 39 + R() * 12; R() < 0.45 ? bigTree(B, Math.cos(a) * r, Math.sin(a) * r, 1.6 + R() * 0.8, R) : cedar(B, Math.cos(a) * r, Math.sin(a) * r, 1.5 + R() * 0.9, R); }
  for (let i = 0; i < 44; i++) { const a = (i + R()) / 44 * Math.PI * 2, r = 54 + R() * 22; cedar(B, Math.cos(a) * r, Math.sin(a) * r, 2.1 + R() * 1.3, R); }
  for (let i = 0; i < 26; i++) { const a = (i + R()) / 26 * Math.PI * 2, r = 82 + R() * 20; cedar(B, Math.cos(a) * r, Math.sin(a) * r, 3.2 + R() * 1.4, R); }
  // glowing mushrooms, ferns, stones
  for (let i = 0; i < 70; i++) { const x = -28 + R() * 56, z = -28 + R() * 56; if (Math.hypot(x, z + 10) < 8 || (Math.abs(x) < 6 && z < -17)) continue; const c = R() < 0.5;
    if (c) { B.cyl('#e9e2d0', x, 0.15, z, 0.05, 0.3, 5); B.sph('#7fd8ff', x, 0.32, z, 0.16, 0.08, 7, { emissive: '#1b6a8a' }); } else { B.add(G.cone(3), '#2f6d4a', x, 0.3, z, 0.4, 0.6, 0.12, 0.5, R() * 6, 0); B.add(G.cone(3), '#3a7d56', x, 0.3, z, 0.4, 0.6, 0.12, -0.5, R() * 6, 0); } }
  for (const [x, z] of [[-3, -3], [3, -3], [8, -12], [-8, -12], [20, 6], [-2, -16], [2, -16]]) { stoneLantern(B, x, z, lights, 0.9); S.push(circ(x, z, 0.35, 2)); }
  grassField(B, R, -29, -29, 29, 29, 500, ['#2f6d4a', '#3a7d56', '#2a5e40'], (x, z) => Math.hypot(x, z + 10) < 7.5 || (Math.abs(x) < 6 && z < -17));
  // the tablet's stone
  // V40: fallen leaves along the path, and moss-covered boulders among the roots at the forest's edge
  { const R2 = rng(4041), n = Q.leafDens < 0.8 ? 140 : 240;
    litterAlong(B, R2, 'broad', ['#c98c4a', '#e3a252', '#a07a44', '#a9b35a', '#d27c3c'], [[29, 2], [20, 3], [13, 0], [6, -4], [0, -8], [0, -18], [0, -21]], 1.9, n, 0.37);
    for (let i = 0; i < 40; i++) { const x = -28 + R2() * 56, z = -28 + R2() * 56; if (Math.hypot(x, z + 10) < 8 || (Math.abs(x) < 6 && z < -17)) { R2(); continue; } B.litter('broad', ['#7a5a2e', '#8f7a3a', '#6a7a3a'][i % 3], x, z, 0.3 + R2() * 0.2, R2() * 6.283, 0.2); }
    for (let i = 0; i < 34; i++) { const a = R2() * 6.283, r = 30.6 + R2() * 7, s = 0.7 + R2() * 1.4; mossRock(B, Math.cos(a) * r, Math.sin(a) * r, s, R2()); }
  }
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ================= Moonlit Rooftops ================= */
function rooftops() {
  const plats = [
    { x0: -6, z0: -2, x1: 6, z1: 8, h: 9 }, { x0: -7, z0: -12, x1: 7, z1: -5, h: 10 }, { x0: -9, z0: -24, x1: 9, z1: -15, h: 11 },
    { x0: 6, z0: -30, x1: 9, z1: -24, h: 11, walk: true }, { x0: 5, z0: -35.5, x1: 10, z1: -30, h: 12 }, { x0: -10, z0: -43, x1: 1, z1: -32, h: 12 }
  ];
  const Z = {
    id: 'rooftops', name: 'Moonlit Rooftops', jp: '月夜の屋根', song: 'hero', amb: 'roofs', kill: 'void',
    sky: { top: '#060a1f', mid: '#1a2550', bot: '#3a3f72', fog: '#1d2550', near: 25, far: 110 },
    light: { sky: '#9fb4ff', ground: '#2a2440', hemi: 1.15, sun: '#d6e2ff', sunI: 1.0, dir: [0.2, 0.7, -0.6] },
    floors: plats.map(p => rect(p.x0, p.z0, p.x1, p.z1)), solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, 5.5, Math.PI], moon: true, stars: true
  };
  const S = Z.solids, B = new Builder(), R = rng(33), lights = [];
  Z.exits.push({ x0: -1.6, z0: 7.3, x1: 1.6, z1: 8.6, to: 'village', at: [4, -26.4, 0] });
  // parapets on the outer edges keep the run fair: only the gaps ahead are open
  const par = (x, z, hw, hd) => { S.push(box(x, z, hw, hd, 0.7)); B.box('#2d2533', x, 0.35, z, hw * 2, 0.7, hd * 2); B.box('#4a3f55', x, 0.72, z, hw * 2 + 0.06, 0.08, hd * 2 + 0.06); };
  par(-6, 3, 0.15, 5); par(6, 3, 0.15, 5); par(-3.9, 8, 2.25, 0.15); par(3.9, 8, 2.25, 0.15);
  par(-7, -8.5, 0.15, 3.5); par(7, -8.5, 0.15, 3.5);
  par(-9, -19.5, 0.15, 4.5); par(9, -19.5, 0.15, 4.5); par(-4.5, -15, 0.15, 0.15);
  par(6, -27, 0.15, 3); par(9, -27, 0.15, 3); par(5, -32.75, 0.15, 2.75); par(10, -32.75, 0.15, 2.75); par(7.5, -35.5, 2.5, 0.15);
  par(-10, -37.5, 0.15, 5.5); par(1, -37.5, 0.15, 5.5); par(-4.5, -43, 5.5, 0.15); par(3, -24, 3, 0.15);
  // Version 33: the far roof's open north edge beside the plank bridge gets a low wall, so the walk back can't step off it
  par(-8.35, -32, 1.65, 0.15); par(-0.65, -32, 1.65, 0.15);
  // the little pagoda on the middle roof
  S.push(box(2.5, -20, 1.5, 2.6, 4)); B.box('#5a2a28', 2.5, 1.3, -20, 3, 2.6, 5.2); B.add(G.cone(4), '#2a3446', 2.5, 3.4, -20, 3.4, 1.6, 4.4, 0, Math.PI / 4, 0); B.box('#ffd98a', 4.03, 1.4, -20, 0.05, 1, 2, 0, { emissive: '#d9822b' });
  Z.shadows.push({ x: 7.5, z: -24.6, hw: 1.5, hd: 0.35, h: 3 });
  Z.chests.push({ id: 'smoke', x: 4.8, z: -10.6, yaw: 0, item: 'smoke' }, { id: 'shuriken', x: 7.5, z: -33.6, yaw: 0, item: 'shuriken' }, { id: 'key', x: -4.5, z: -40.6, yaw: 0, item: 'key' });
  Z.crystal = { x: -4.5, z: -33.2, flag: 'bridge' };
  Z.bridges.push({ flag: 'bridge', x0: -6.7, z0: -32.2, x1: -2.3, z1: -23.8, rails: true }); // a wide plank bridge with solid rope rails
  // gold rings over the two roof gaps; a rope across the unbuilt plank bridge, and along the open roof edge beside it
  Z.leaps = [{ x0: 0, z0: -1.1, x1: 0, z1: -5.9 }, { x0: 0, z0: -11.1, x1: 0, z1: -15.9 }];
  Z.ropes = [{ x0: -6.75, z0: -23.75, x1: -2.25, z1: -23.75, flag: 'bridge', msg: 'The plank bridge is still wound up on the far roof. Wake the crystal over there with a thrown star.' },
    { x0: -8.85, z0: -23.75, x1: -6.75, z1: -23.75 }, { x0: -2.25, z0: -23.75, x1: -0.05, z1: -23.75 }];
  Z.enemies.push(['lantern', -5, -10], ['crow', 2, -8], ['crow', -3, -10], ['lantern', -7, -17, { shield: true }], ['crow', 0, -21], ['lantern', -8.4, -36], ['crow', -3, -38], ['crow', -6, -35]);
  Z.signs.push({ x: -4.5, z: 2.2, yaw: 0, text: 'Ninja run, rule one: the gaps between the roofs are only wide to those who walk. Dash across them!' },
    { x: -7.6, z: -22.6, yaw: 0, text: 'A crystal glints on the far roof. The old plank bridge is wound up beside it. Something thrown from here might wake it.' });
  // the buildings under each roof
  for (const p of plats) {
    const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, w = p.x1 - p.x0, d = p.z1 - p.z0;
    B.box('#3a2a2c', cx, -p.h / 2 - 0.25, cz, w - 0.4, p.h, d - 0.4);
    B.box('#46566f', cx, -0.12, cz, w, 0.24, d);
    for (let x = p.x0 + 1; x < p.x1 - 0.5; x += 2) B.box('#3c4a60', x, 0.005, cz, 0.12, 0.02, d);
    B.box('#26202e', cx, -0.5, cz, w + 0.7, 0.18, d + 0.7);
    for (let y = -2; y > -p.h; y -= 2.6) for (let x = p.x0 + 1.2; x < p.x1 - 0.8; x += 2.4) if (R() < 0.6) { B.box('#ffd98a', x, y, p.z1 - 0.18, 0.8, 0.9, 0.05, 0, { emissive: '#d9822b' }); }
  }
  B.box('#8a5a3a', 0, -1, 8.6, 3, 0.15, 1.6);
  // lantern strings between roofs and a city below
  for (let i = 0; i < 14; i++) { const x = -8 + R() * 18, z = -42 + R() * 48; lights.push([x, 1.4 + R(), z, R() < 0.5 ? '#ff8a5a' : '#ffcf7a', 1.4]); B.sph('#ff6a4a', x, 1.4 + 0, z, 0.18, 0.24, 8, { emissive: '#a03018' }); }
  B.add(new THREE.PlaneGeometry(400, 400), '#121626', 0, -12, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  for (let i = 0; i < 90; i++) {
    const x = -70 + R() * 140, z = -110 + R() * 160; if (x > -14 && x < 14 && z > -48 && z < 12) continue;
    const w = 4 + R() * 6, d = 4 + R() * 6, h = 4 + R() * 9; B.box(R() < 0.5 ? '#231c2a' : '#2b2232', x, -12 + h / 2, z, w, h, d);
    B.add(G.cone(4), '#1b2236', x, -12 + h + 1, z, w * 0.8, 2, d * 0.8, 0, Math.PI / 4, 0);
    if (R() < 0.6) B.box('#ffd98a', x, -12 + h * 0.6, z + d / 2 + 0.03, 1, 1, 0.05, 0, { emissive: '#d9822b' });
  }
  // the great pagoda on the horizon
  for (let i = 0; i < 5; i++) { B.box('#2b2232', 30, -12 + 6 + i * 6, -80, 12 - i * 1.8, 6, 12 - i * 1.8); B.add(G.cone(4), '#1b2236', 30, -12 + 9 + i * 6, -80, (12 - i * 1.8) * 0.95, 2.4, (12 - i * 1.8) * 0.95, 0, Math.PI / 4, 0); }
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ================= Ember Peak ================= */
function peak() {
  const Z = {
    id: 'peak', name: 'Ember Peak', jp: '炎の峰', song: 'peak', amb: 'chamber', kill: 'lava',
    sky: { top: '#1a0a14', mid: '#6a1e1e', bot: '#e0622a', fog: '#6a2a20', near: 22, far: 90 },
    light: { sky: '#ffb08a', ground: '#4a1a10', hemi: 1.1, sun: '#ffb070', sunI: 1.2, dir: [0.4, 0.7, 0.3] },
    floors: [{ t: 'c', x: 0, z: 0, r: 15 }, rect(-2.2, 13, 2.2, 27), rect(-4, 24, 4, 29.5)], solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, 25, Math.PI], arena: { x: 0, z: 0, r: 15 }, embers: true, lava: true
  };
  const S = Z.solids, B = new Builder(), R = rng(55), lights = [];
  Z.exits.push({ x0: -4, z0: 29, x1: 4, z1: 30.5, to: 'village', at: [26.4, 2, -Math.PI / 2] });
  S.push(box(-4.2, 26.75, 0.2, 2.75, 1), box(4.2, 26.75, 0.2, 2.75, 1), box(0, 29.7, 4.2, 0.2, 1));
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: 14.2, hw: 2.4, hd: 0.4, h: 3, style: 'fire' });
  // Version 40.4: the ember seal. It opens once Popo hits its gem with a shuriken while the gem glows
  Z.gates.push({ flag: 'gemPrac', x: 0, z: 19.6, hw: 2.4, hd: 0.4, h: 3, style: 'fire' });
  Z.signs.push({ x: 3.2, z: 25.5, yaw: -Math.PI / 2, text: 'Emberfang sleeps above. It is said only a ninja who has run the moonlit roofs can wound the Ash Dragon.' });
  const ring = [];
  for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + (i + 1) / 8 * Math.PI * 2, x = Math.cos(a) * 13.2, z = Math.sin(a) * 13.2; ring.push([x, z]); S.push(circ(x, z, 1.0, 6)); }
  // arena rock and the lava sea
  B.cyl('#3a2a2a', 0, -2.5, 0, 15, 5, 40); B.cyl('#4b3634', 0, 0.0, 0, 14.8, 0.06, 40);
  for (let i = 0; i < 9; i++) { const a = R() * 6.28, r = 3 + R() * 10; B.box('#ff7a2a', Math.cos(a) * r, 0.04, Math.sin(a) * r, 0.18, 0.02, 2 + R() * 3, R() * 3, { emissive: '#ff4a10' }); }
  B.box('#3a2a2a', 0, -2.5, 21, 4.4, 5, 16); B.box('#3a2a2a', 0, -2.5, 26.75, 8, 5, 5.5);
  B.box('#4b3634', 0, 0.01, 21, 4.4, 0.04, 16);
  for (const [x, z] of ring) { B.add(G.cyl(6), '#2a1e20', x, 2.5, z, 1.0, 5.4, 1.0, 0, R(), 0); B.add(G.cone(6), '#2a1e20', x, 5.6, z, 1.0, 0.9, 1.0); B.box('#ff7a2a', x, 5.0, z, 0.3, 0.6, 1.9, R() * 3, { emissive: '#ff4a10' }); lights.push([x, 6.2, z, '#ff6a2a', 3]); }
  for (const z of [17, 22]) for (const x of [-2.6, 2.6]) { B.cyl('#2a1e20', x, 0.7, z, 0.35, 1.4, 6); B.sph('#ff9a4a', x, 1.6, z, 0.3, null, 8, { emissive: '#ff5a10' }); lights.push([x, 1.6, z, '#ff7a2a', 2]); }
  // volcano walls far away
  B.geo(mountainRing(55, 130, 42, 8, 4), '#2a1416');
  for (let i = 0; i < 18; i++) { const a = R() * 6.28, r = 24 + R() * 30; B.add(G.cone(5), '#2e1a1a', Math.cos(a) * r, 0, Math.sin(a) * r, 2 + R() * 3, 5 + R() * 6, 2 + R() * 3, 0, R(), 0); }
  Z.static = B; Z.glows = lights;
  return Z;
}


/* ================= Chapter 2: Mount Kumogami ================= */
// a jagged mountain cone: noise on the radius that fades towards the summit; t0..t1 picks a band (rock, or the snow cap)
function peakGeo(r, h, seed, t0, t1, grow, rough) {
  const R = rng(seed), ph = Array.from({ length: 8 }, () => R() * 6.283), A = 56, N = 18, pos = [], idx = []; rough = rough == null ? 1 : rough;
  for (let j = 0; j <= N; j++) { const t = t0 + (t1 - t0) * j / N;
    for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2;
      const n = rough * (0.2 * Math.sin(a * 3 + ph[0] + t * 2) + 0.12 * Math.sin(a * 7 + ph[1] - t * 5) + 0.07 * Math.sin(a * 13 + ph[2] + t * 9) + 0.04 * Math.sin(a * 29 + ph[3] + t * 17) + 0.1 * Math.sin(t * 11 + ph[4]) * Math.sin(a * 2 + ph[5]));
      const rr = r * Math.pow(Math.max(0, 1 - t), 1.15) * (1 + n) * (grow || 1) + (t >= 0.999 ? 0 : 0);
      pos.push(Math.cos(a) * rr, t * h, Math.sin(a) * rr);
      if (i < A && j < N) { const k = j * (A + 1) + i; idx.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a distant mountain drawn without fog but tinted towards the sky, so it stands out on the horizon like real air
function farPeak(B, x, y, z, r, h, seed, rock, snow, haze, snowFrom) {
  const mk = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, fog: false, emissive: haze, emissiveIntensity: 0.55 });
  const m1 = new THREE.Mesh(peakGeo(r, h, seed, 0, 0.995, 1), mk(rock)); m1.position.set(x, y, z); B.obj(m1);
  const m2 = new THREE.Mesh(peakGeo(r, h, seed, snowFrom || 0.62, 0.995, 1.025), mk(snow)); m2.position.set(x, y + 0.2, z); B.obj(m2);
  return [m1, m2];
}
// a dark storm crown round a far summit: soft dark puffs, drawn over the sky
function stormCrown(B, x, y, z, w, n, seed, col) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) { const a = R() * 6.283, rr = R() * w; const h = halo(col || '#262840', w * (0.5 + R() * 0.6), 0.75 + R() * 0.2); h.material.blending = THREE.NormalBlending; h.material.fog = false; h.material.depthWrite = false; h.position.set(x + Math.cos(a) * rr, y + (R() - 0.3) * w * 0.35, z + Math.sin(a) * rr * 0.6); h.renderOrder = 2; B.obj(h); }
}
function snowPine(B, x, z, s, R) {
  s = s || 1; B.cyl('#4a3426', x, 0.9 * s, z, 0.2 * s, 1.8 * s, 6);
  const c = ['#1f4a3e', '#24574a', '#2c6656'], L = [[2.2, 1.5, 2.2], [3.3, 1.15, 1.9], [4.3, 0.75, 1.5]];
  L.forEach(([y, r, h], i) => { B.cone(c[i], x, y * s, z, r * s * 0.72, h * s * 0.95, 7); B.cone('#f4f7fb', x, (y + h * 0.18) * s, z, r * s * 0.6, h * s * 0.62, 7, R() * 3); B.needles('#cfdfe6', x, y * s, z, r * s, h * s, R, 0.7); });
}
function snowCedar(B, x, z, s, R) {
  const h = (9 + R() * 4) * s; B.cyl('#3e3128', x, h * 0.35, z, 0.32 * s, h * 0.7, 6);
  for (let i = 0; i < 4; i++) { const k = i / 3, y = h * (0.38 + k * 0.52), rr = (2.3 - k * 1.5) * s * (0.85 + R() * 0.3); B.cone('#1c4a40', x, y, z, rr, h * 0.3, 7, R() * 3); B.cone('#f4f7fb', x, y + h * 0.05, z, rr * 0.82, h * 0.2, 7, R() * 3); }
}
function iceRock(B, x, z, s, R) { B.sph('#8d96a6', x, 0.3 * s, z, 0.9 * s, 0.6 * s, 7); B.sph('#f4f7fb', x, 0.62 * s, z + 0.05, 0.7 * s, 0.25 * s, 7); }
function snowLantern(B, x, z, list, s) { stoneLantern(B, x, z, list, s); B.cone('#f4f7fb', x, 1.92 * (s || 1), z, 0.5 * (s || 1), 0.22 * (s || 1), 4, Math.PI / 4); }

/* ---------- Frostpine Pass: a snowy valley cut by a ravine; Kazane's shrine on the west side ---------- */
function pass() {
  const Z = {
    id: 'pass', name: 'Frostpine Pass', jp: '霜松の峠', song: 'frost', amb: 'snow', kill: 'void',
    sky: { top: '#3f66a8', mid: '#b8cbe6', bot: '#eef2f8', fog: '#c8d4e6', near: 30, far: 120 },
    light: { sky: '#e8f0ff', ground: '#8a94a8', hemi: 1.2, sun: '#fff0dc', sunI: 1.3, dir: [-0.4, 0.45, 0.8] },
    floors: [rect(-15, -29.5, 15, 7.8), rect(-15, 14.2, 15, 29.5), rect(-2, -31, 2, -29.5), rect(-2, 29.5, 2, 31)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -27, 0]
  };
  const S = Z.solids, B = new Builder(), R = rng(71), lights = [];
  S.push(box(-9, -30, 7.2, 0.6, 6), box(9, -30, 7.2, 0.6, 6), box(-9, 30, 7.2, 0.6, 6), box(9, 30, 7.2, 0.6, 6), box(-15.6, 0, 0.6, 31, 8), box(15.6, 0, 0.6, 31, 8));
  Z.exits.push({ x0: -2, z0: -31.2, x1: 2, z1: -29.9, to: 'village', at: [0, 27.4, Math.PI] }, { x0: -2, z0: 29.9, x1: 2, z1: 31.2, to: 'cliffs', at: [0, -31, 0] });
  // ground: two snowfields either side of the ravine
  B.add(new THREE.PlaneGeometry(31, 37.5), '#eef2f7', 0, 0, -10.85, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.add(new THREE.PlaneGeometry(31, 15.5), '#eef2f7', 0, 0, 21.95, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.add(new THREE.PlaneGeometry(300, 140), '#e4eaf2', 0, -0.06, -62.2, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.add(new THREE.PlaneGeometry(300, 150), '#e4eaf2', 0, -0.06, 89.2, 1, 1, 1, -Math.PI / 2, 0, 0);
  // the trodden path
  B.box('#dfe6ef', 0, 0.015, -11, 3.4, 0.03, 38); B.box('#dfe6ef', 0, 0.015, 22, 3.4, 0.03, 16);
  // the ravine: sheer rock walls into blue mist, with icicles along the lips
  B.box('#6f7686', 0, -20, 7.4, 300, 40, 0.8); B.box('#6f7686', 0, -20, 14.6, 300, 40, 0.8);
  for (let x = -40; x < 40; x += 3 + R() * 2) { B.box('#5f6274', x, -3 - R() * 6, 7.85, 2 + R() * 3, 6 + R() * 8, 0.4); B.box('#5f6274', x + 1.5, -3 - R() * 6, 14.15, 2 + R() * 3, 6 + R() * 8, 0.4); }
  for (let x = -16; x < 16; x += 0.55 + R() * 0.6) { if (Math.abs(x) < 1.8) continue; for (const [z, s] of [[7.95, 1], [14.05, -1]]) B.add(G.cone(5), '#dfe6ef', x, -0.35 - R() * 0.3, z + s * 0.05, 0.08 + R() * 0.08, 0.7 + R() * 1.4, 0.08 + R() * 0.08, Math.PI, 0, 0); }
  B.add(new THREE.PlaneGeometry(300, 6), '#9aa3b4', 0, -26, 11, 1, 1, 1, -Math.PI / 2, 0, 0);
  // a frozen waterfall down the far wall
  B.box('#cfe8f2', -8, -9, 14.1, 4.5, 18, 0.5, 0, { emissive: '#2a4a5a' }); B.box('#e4f4fa', -8, -9, 13.95, 2.2, 18, 0.3, 0, { emissive: '#3a6a7a' });
  // the rope bridge: posts on each bank; the deck unrolls when the crystal wakes
  for (const z of [7.3, 14.7]) for (const x of [-1.75, 1.75]) { B.cyl('#5a3a2a', x, 0.6, z, 0.12, 1.4, 6); B.sph('#f4f7fb', x, 1.33, z, 0.14, 0.06, 6); S.push(circ(x, z, 0.15, 1.5)); }
  Z.bridges.push({ flag: 'span1', x0: -1.5, z0: 7.7, x1: 1.5, z1: 14.3 });
  // a rope across the bridge until it unrolls, and a low rope fence along both lips of the ravine
  Z.ropes = [{ x0: -1.75, z0: 7.35, x1: 1.75, z1: 7.35, flag: 'span1', ends: false, msg: 'The rope bridge is still wound up on the far bank. Wake its crystal with a thrown star.' },
    { x0: -1.75, z0: 14.65, x1: 1.75, z1: 14.65, flag: 'span1', ends: false },
    { x0: -14.9, z0: 7.35, x1: -1.75, z1: 7.35, end1: false }, { x0: 1.75, z0: 7.35, x1: 14.9, z1: 7.35, end0: false },
    { x0: -14.9, z0: 14.65, x1: -1.75, z1: 14.65, end1: false }, { x0: 1.75, z0: 14.65, x1: 14.9, z1: 14.65, end0: false }];
  Z.crystal = { x: 3.6, z: 16.4, flag: 'span1' };
  Z.signs.push({ x: -2.6, z: 5.2, yaw: 0, text: 'The old rope bridge is wound up on the far bank. The mountain monks woke its crystal with a thrown star.' },
    { x: 2.6, z: -25.5, yaw: 0, text: 'Frostpine Pass. Kazane, keeper of the shrine, lives just to the west.' });
  // Kazane's shrine on the west side, with its torii and lanterns
  B.box('#7f848d', -11.5, 0.15, -8, 4.6, 0.3, 5); house(B, -11.6, -8, 3.6, 3.4, Math.PI / 2, { roof: '#38475f', h: 2.5, wall: '#efe4cc' });
  B.box('#f4f7fb', -11.6, 5.05, -8, 3.4, 0.25, 4.2); S.push(box(-11.6, -8, 2.0, 2.1, 5));
  torii(B, -7.6, -8, Math.PI / 2, 0.9); S.push(circ(-7.6, -9.45, 0.25, 4), circ(-7.6, -6.55, 0.25, 4));
  B.box('#f4f7fb', -7.6, 3.75, -8, 0.5, 0.12, 4.4);
  for (const z of [-10.8, -5.2]) { snowLantern(B, -9.2, z, lights, 0.9); S.push(circ(-9.2, z, 0.35, 2)); }
  Z.npcs.push({ id: 'kazane', kind: 'kazane', name: 'Kazane', x: -8.4, z: -4.6, yaw: Math.PI / 2 });
  // the hidden alcove behind a cracked boulder (east)
  S.push(box(12.8, -18, 2.8, 0.45, 3), box(12.8, -11, 2.8, 0.45, 3), box(10.2, -16.85, 0.45, 0.85, 3), box(10.2, -12.15, 0.45, 0.85, 3));
  for (const [x, z, w, d] of [[12.8, -18, 5.6, 0.9], [12.8, -11, 5.6, 0.9], [10.2, -16.85, 0.9, 1.7], [10.2, -12.15, 0.9, 1.7]]) { B.box('#7d7a8c', x, 1.4, z, w, 2.8, d); B.box('#f4f7fb', x, 2.86, z, w + 0.1, 0.16, d + 0.1); }
  Z.rocks.push({ id: 'fprock', x: 10.2, z: -14.5, r: 1.25 });
  Z.chests.push({ id: 'fpcache', x: 13.4, z: -14.5, yaw: -Math.PI / 2, item: 'cache' });
  // the far bank: the way up to the cliffs under a snowy torii
  torii(B, 0, 27.6, 0, 1.05); S.push(circ(-1.68, 27.6, 0.25, 4), circ(1.68, 27.6, 0.25, 4)); B.box('#f4f7fb', 0, 4.4, 27.6, 5.2, 0.14, 0.5);
  for (const [x, z] of [[-3, 18], [3, 21], [-3, 24], [3, 25.5], [-3, -20], [3, -16], [-3, -2], [3, 2]]) { snowLantern(B, x, z, lights, 0.85); S.push(circ(x, z, 0.35, 2)); }
  Z.enemies.push(['wisp', -4, -15], ['fox', 6, -3], ['crow', -6, 1], ['crow', 6, -20], ['fox', -7, 21], ['crow', 6, 22], ['lantern', -10, 25, { shield: true }], ['samurai', 8, 26]);
  // the forest of frosted pines, thicker towards the edges and climbing away into the haze
  const keep = (x, z) => Math.abs(x) < 3.5 || (z > 6 && z < 16) || (x < -5 && x > -15 && z > -13 && z < -3) || (x > 8.5 && z > -19 && z < -10);
  for (let i = 0; i < 46; i++) { const x = -14 + R() * 28, z = -28 + R() * 57; if (keep(x, z) || (Math.abs(x) < 6 && R() < 0.7)) continue; snowPine(B, x, z, 0.9 + R() * 0.7, R); S.push(circ(x, z, 0.3, 5)); }
  for (let i = 0; i < 40; i++) { const x = (R() < 0.5 ? -1 : 1) * (17 + R() * 22), z = -40 + R() * 80; if (z > 6 && z < 16) continue; snowPine(B, x, z, 1.3 + R() * 1.1, R); }
  for (let i = 0; i < 46; i++) { const x = (R() - 0.5) * 140, z = (R() < 0.5 ? -1 : 1) * (36 + R() * 50); snowCedar(B, x, z, 1.4 + R() * 1.2, R); }
  for (let i = 0; i < 30; i++) { const x = -14 + R() * 28, z = -28 + R() * 57; if (keep(x, z)) continue; iceRock(B, x, z, 0.4 + R() * 0.6, R); }
  // the snowy ranges, and Kumogami itself rising out of the south under its black storm
  B.geo(mountainRing(80, 180, 52, 17, 6), '#dfe6ef');
  farPeak(B, 0, -10, 230, 95, 175, 5, '#4a4e60', '#dfe6ef', '#3a4460', 0.55);
  stormCrown(B, 0, 175, 230, 70, 22, 9, '#2a2c44');
  Z.stormMount = { x: 0, y: 165, z: 230, w: 60 };
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ---------- Cloudstep Cliffs: floating islands above a sea of dawn clouds ---------- */
function island(B, x, z, r, R, top, y0) {
  y0 = y0 || 0; const B0 = B; B = { cyl: (c, x, y, z, ...a) => B0.cyl(c, x, y + y0, z, ...a), add: (g, c, x, y, z, ...a) => B0.add(g, c, x, y + y0, z, ...a), sph: (c, x, y, z, ...a) => B0.sph(c, x, y + y0, z, ...a), grass: (x, z, c, s) => { if (!y0) B0.grass(x, z, c, s); } };
  B.cyl(top || '#79a96a', x, -0.2, z, r, 0.4, 28);
  B.add(G.cyl(28), '#7d7a8c', x, -0.75, z, r * 1.01, 0.7, r * 1.01);
  B.add(G.cone(14), '#7d7a8c', x, -1.1 - r * 0.85, z, r * 0.98, r * 1.7, r * 0.98, Math.PI, R() * 3, 0);
  for (let i = 0; i < 4; i++) { const a = R() * 6.283, d = r * (0.3 + R() * 0.45), rr = r * (0.25 + R() * 0.25); B.add(G.cone(8), '#5f6274', x + Math.cos(a) * d, -1.3 - rr * 1.6, z + Math.sin(a) * d, rr, rr * 3.2, rr, Math.PI, R() * 3, 0); }
  for (let i = 0; i < Math.round(r * 2); i++) { const a = R() * 6.283; B.add(G.cyl(5), '#5a3a2a', x + Math.cos(a) * r * 0.9, -1.4 - R(), z + Math.sin(a) * r * 0.9, 0.04, 1.4 + R() * 1.6, 0.04, (R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3); }
  for (let i = 0; i < Math.round(r * 3); i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r * 0.92; B.grass(x + Math.cos(a) * d, z + Math.sin(a) * d, ['#5f9a55', '#6fae5f', '#86b86a'][i % 3], 0.9); }
  for (let i = 0; i < Math.round(r * 0.8); i++) { const a = R() * 6.283, d = r * (0.75 + R() * 0.2); B.sph('#8d96a6', x + Math.cos(a) * d, 0.1, z + Math.sin(a) * d, 0.25 + R() * 0.3, 0.2, 6); }
}
function cliffs() {
  const isl = [[0, -26, 6.5], [0, -14, 3.4], [0, -4, 3.8], [0, 10.5, 4.5], [0, 26, 7], [-11.5, 23, 2.4]];
  const Z = {
    id: 'cliffs', name: 'Cloudstep Cliffs', jp: '雲渡りの崖', song: 'cliffs', amb: 'roofs', kill: 'void',
    sky: { top: '#34509c', mid: '#f0a880', bot: '#ffe2b4', fog: '#f2c8aa', near: 40, far: 200 },
    light: { sky: '#ffe8d0', ground: '#8a7a9a', hemi: 1.15, sun: '#ffe0b8', sunI: 1.4, dir: [0.15, 0.2, 0.97] },
    floors: isl.map(([x, z, r]) => ({ t: 'c', x, z, r })).concat([rect(-1.6, -35, 1.6, -32), rect(-1.3, 14.6, 1.3, 19.6), rect(-1.6, 32.4, 1.6, 37.4), rect(-3.6, 18.3, 3.6, 20.8)]),
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -31, 0]
  };
  const S = Z.solids, B = new Builder(), R = rng(83), lights = [];
  Z.exits.push({ x0: -1.6, z0: -35.4, x1: 1.6, z1: -34.2, to: 'pass', at: [0, 28.4, Math.PI] }, { x0: -1.6, z0: 36.2, x1: 1.6, z1: 37.6, to: 'summit', at: [0, -27, 0], flag: 'seal' });
  isl.forEach(([x, z, r]) => island(B, x, z, r, R));
  // the piers and the walkway between the fourth and fifth islands
  B.box('#8a5a3a', 0, -0.1, -33.5, 3.2, 0.2, 3.2); B.box('#8a5a3a', 0, -0.1, 17.1, 2.6, 0.2, 5.6); B.box('#8a5a3a', 0, -0.1, 34.9, 3.2, 0.2, 5.4);
  for (const [z0, z1, w] of [[-35, -32, 1.6], [14.4, 19.8, 1.3], [32.4, 37.4, 1.6]]) for (const sd of [-1, 1]) { B.box('#7a5638', sd * w, 0.85, (z0 + z1) / 2, 0.1, 0.1, z1 - z0); for (let z = z0; z <= z1 + 0.01; z += 1.2) B.box('#6b4a32', sd * w, 0.45, z, 0.12, 0.9, 0.12); S.push(box(sd * (w + 0.05), (z0 + z1) / 2, 0.1, (z1 - z0) / 2, 1)); }
  S.push(box(0, -35.3, 1.7, 0.1, 1));
  // a stone landing where the walkway meets the big island, so the corners no longer drop away
  B.box('#a39b8c', 0, -0.13, 19.55, 7.2, 0.3, 2.5); B.box('#8d8678', 0, -0.42, 19.55, 7.0, 0.3, 2.3);
  for (const sd of [-1, 1]) { B.add(G.cone(8), '#7d7a8c', sd * 3, -1.6, 19.5, 0.9, 2.4, 0.9, Math.PI, 0, 0); B.box('#bdb6a8', sd * 3.5, 0.06, 19.55, 0.2, 0.12, 2.5); }
  // the jumps: a gold ring each side of the gaps a lunge can cross
  Z.leaps = [{ x0: 0, z0: -20.4, x1: 0, z1: -16.2 }, { x0: 0, z0: -11.6, x1: 0, z1: -6.6 }, { x0: -4.6, z0: 24.6, x1: -10.2, z1: 23.5 }];
  // the sky bridge between the third and fourth islands
  Z.bridges.push({ flag: 'span2', x0: -1.2, z0: -0.4, x1: 1.2, z1: 6.2 });
  Z.ropes = [{ x0: -1.45, z0: -0.5, x1: 1.45, z1: -0.5, flag: 'span2', ends: false, msg: 'The sky bridge is still wound up. Wake the crystal on the next island with a thrown star.' },
    { x0: -1.45, z0: 6.3, x1: 1.45, z1: 6.3, flag: 'span2', ends: false }];
  Z.crystal = { x: 1.8, z: 8.4, flag: 'span2' };
  for (const z of [-0.5, 6.3]) for (const x of [-1.45, 1.45]) { B.cyl('#5a3a2a', x, 0.6, z, 0.12, 1.4, 6); S.push(circ(x, z, 0.15, 1.5)); }
  // a shadow wall on the walkway: only smoke slips through
  Z.shadows.push({ x: 0, z: 17.2, hw: 1.25, hd: 0.35, h: 3 });
  // the Storm Seal, and the stair to the summit behind its seal-gate
  Z.chests.push({ id: 'seal', x: 0, z: 28.6, yaw: Math.PI, item: 'seal' }, { id: 'clcache', x: -11.5, z: 23, yaw: Math.PI / 2, item: 'cache' });
  Z.gates.push({ flag: 'seal', x: 0, z: 34, hw: 1.6, hd: 0.3, h: 3.2, style: 'seal' });
  torii(B, 0, 33.2, 0, 0.95); S.push(circ(-1.52, 33.2, 0.22, 4), circ(1.52, 33.2, 0.22, 4));
  for (let i = 0; i < 12; i++) B.box('#bdb6a8', 0, 0.2 + i * 0.42, 37.6 + i * 0.7, 3.4, 0.4, 0.75);
  for (const sd of [-1, 1]) B.box('#a39b8c', sd * 1.9, 2.6, 41.5, 0.4, 5.6, 8.4);
  Z.npcs.push({ id: 'tsuru', kind: 'tsuru', name: 'Tsuru', x: 2.3, z: -5.2, yaw: -0.6 });
  Z.signs.push({ x: -2.4, z: -21.5, yaw: 0, text: 'Cloudstep Cliffs. The gaps are short for a ninja who dashes, and very long for one who walks.' },
    { x: -2.2, z: 13.2, yaw: 0, text: 'Beyond: a shadow gate, raised by the old monks. Only smoke can pass through shadow.' },
    { x: 2.6, z: 22, yaw: 0, text: 'The Storm Seal rests here. Whoever lifts it will be tested by the storm.' });
  Z.enemies.push(['crow', 1, -14], ['fox', -1, -3], ['samurai', -2, 11], ['lantern', 2.6, 12.6], ['wisp', -4, 24], ['wisp', 4, 29]);
  // shrine lanterns on the islands
  for (const [x, z] of [[-4, -24], [4, -24], [-2.6, 9], [-4.6, 28], [4.6, 28]]) { stoneLantern(B, x, z, lights, 0.9); S.push(circ(x, z, 0.35, 2)); }
  cherry(B, 4.2, 23.5, 1.0, R); S.push(circ(4.2, 23.5, 0.45, 5)); cherry(B, -4.2, -28.5, 0.9, R); S.push(circ(-4.2, -28.5, 0.4, 5));
  for (const [x, z, s] of [[-2.2, -15.2, 0.8], [2.6, 11.8, 0.9], [-5, 23, 0.8]]) { pine(B, x, z, s); S.push(circ(x, z, 0.3, 5)); }
  // prayer-flag lines between the islands
  const flags = (x0, z0, x1, z1, y) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.6); for (let i = 1; i < n; i++) { const t = i / n, sag = Math.sin(t * Math.PI) * 0.8; B.box(['#d94a3a', '#f2d05a', '#3a8ad9', '#4ab86a', '#f2f2f2'][i % 5], lerp(x0, x1, t), y - sag, lerp(z0, z1, t), 0.04, 0.32, 0.26, Math.atan2(x1 - x0, z1 - z0)); } };
  for (const [x0, z0, x1, z1] of [[-5, -21, -3, -12], [3, -12, 3.5, -6], [-3.5, 6, -3.5, 14], [3.5, 14, 4, 20], [-6, 30, 6, 30]]) { flags(x0, z0, x1, z1, 3.4); B.cyl('#5a3a2a', x0, 1.8, z0, 0.07, 3.6, 5); B.cyl('#5a3a2a', x1, 1.8, z1, 0.07, 3.6, 5); }
  // the sea of clouds below, lit gold by the rising sun
  for (let i = 0; i < 260; i++) { const a = R() * 6.283, d = 8 + Math.sqrt(R()) * 190, x = Math.cos(a) * d, z = Math.sin(a) * d + 20, r = 9 + R() * 16; B.sph(i % 3 ? '#f6f1f4' : '#fbe9dc', x, -15 - R() * 5, z, r, r * (0.35 + R() * 0.2), 10); }
  for (let i = 0; i < 40; i++) { const a = R() * 6.283, d = 140 + R() * 120, r = 26 + R() * 30; B.sph('#ece6f0', Math.cos(a) * d, -10 + R() * 18, Math.sin(a) * d + 30, r, r * (0.5 + R() * 0.5), 10); }
  // more islands drifting far off, with little shrines and trees
  for (let i = 0; i < 16; i++) { const a = R() * 6.283, d = 40 + R() * 90, x = Math.cos(a) * d, z = Math.sin(a) * d + 10; if (Math.abs(x) < 20 && z > -40 && z < 50) continue; const r = 3 + R() * 6, y = -4 + R() * 14; island(B, x, z, r, R, null, y);  }
  // the summit of Kumogami ahead, in its storm
  farPeak(B, 0, -40, 200, 70, 150, 12, '#3e4256', '#dfe6ef', '#7a5a60', 0.58);
  stormCrown(B, 0, 115, 200, 60, 26, 13, '#2a2c44');
  Z.stormMount = { x: 0, y: 108, z: 200, w: 50 };
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ---------- Kumogami Summit: a stone ring on the very top of the mountain, and the silent Wind Bell ---------- */
function summit(F) {
  const clear = !!(F && F.ch2boss);
  const Z = {
    id: 'summit', name: 'Kumogami Summit', jp: '雲上の頂', song: clear ? 'cliffs' : null, amb: clear ? 'roofs' : 'storm', kill: 'void',
    sky: clear ? { top: '#3a5aa8', mid: '#f2b088', bot: '#ffe2b8', fog: '#e8c0a8', near: 40, far: 200 } : { top: '#080a1a', mid: '#262a52', bot: '#44467a', fog: '#2a2c4a', near: 30, far: 120 },
    light: clear ? { sky: '#ffe8d0', ground: '#7a6a8a', hemi: 1.15, sun: '#ffe0b8', sunI: 1.4, dir: [0.2, 0.35, -0.9] } : { sky: '#a8b8ff', ground: '#2a2a3a', hemi: 1.1, sun: '#c8d4ff', sunI: 1.1, dir: [0.2, 0.6, -0.75] },
    floors: [{ t: 'c', x: 0, z: 0, r: 15 }, rect(-2.2, -27, 2.2, -13), rect(-4, -30, 4, -25)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -27, 0], arena: { x: 0, z: 0, r: 15 }
  };
  const S = Z.solids, B = new Builder(), R = rng(97), lights = [];
  Z.exits.push({ x0: -4, z0: -30.6, x1: 4, z1: -29.4, to: 'cliffs', at: [0, 34.6, Math.PI] });
  S.push(box(-4.2, -27.5, 0.2, 2.5, 1), box(4.2, -27.5, 0.2, 2.5, 1), box(0, -30.2, 4.2, 0.2, 1));
  for (const sd of [-1, 1]) S.push(box(sd * 2.4, -19, 0.2, 6, 1));
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -14.2, hw: 2.4, hd: 0.4, h: 3, style: 'wind' });
  Z.signs.push({ x: 3.1, z: -26.4, yaw: -Math.PI / 2, text: clear ? 'Kumogami Summit. Listen: the Wind Bell sings again.' : 'Kumogami Summit. The Wind Bell hangs silent above, and the storm has a voice.' });
  // the summit ring of stone, with standing stones and their sacred ropes
  B.cyl('#6f7686', 0, -0.5, 0, 15, 1, 48); B.cyl('#8d96a6', 0, 0.0, 0, 14.8, 0.06, 48); B.add(G.torus(0.004, 64), '#bdb6a8', 0, 0.04, 0, 9, 9, 9, Math.PI / 2, 0, 0); B.add(G.torus(0.01, 48), '#bdb6a8', 0, 0.04, 0, 4, 4, 4, Math.PI / 2, 0, 0);
  B.box('#6f7686', 0, -0.5, -21, 4.4, 1, 16); B.box('#8d96a6', 0, 0.01, -21, 4.4, 0.04, 16); B.box('#6f7686', 0, -0.5, -27.5, 8, 1, 5.5);
  const ring = []; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i + 1) / 10 * Math.PI * 2, x = Math.cos(a) * 13.6, z = Math.sin(a) * 13.6; ring.push([x, z, a]); S.push(circ(x, z, 0.8, 6)); }
  for (const [x, z, a] of ring) { B.add(G.box(), '#4a4e60', x, 2.0, z, 1.1, 4.0, 0.8, 0, -a, 0); B.add(G.torus(0.09, 16), '#d8c8a0', x, 3.2, z, 0.75, 0.75, 0.75, Math.PI / 2, 0, 0); B.box('#f2ead8', x, 2.8, z, 0.2, 0.5, 0.03, -a); lights.push([x, 4.4, z, clear ? '#ffd08a' : '#8fa8ff', 2.2]); B.sph(clear ? '#ffd98a' : '#bfd0ff', x, 4.3, z, 0.22, null, 8, { emissive: clear ? '#d9822b' : '#3a5aff' }); }
  for (const sd of [-1, 1]) for (const z of [-24, -17]) { B.cyl('#4a4e60', sd * 2.5, 0.7, z, 0.3, 1.4, 6); B.sph('#bfd0ff', sd * 2.5, 1.6, z, 0.26, null, 8, { emissive: '#3a5aff' }); lights.push([sd * 2.5, 1.6, z, '#8fa8ff', 1.8]); }
  // the bell frame on the north side of the ring
  for (const sd of [-1, 1]) { B.cyl('#6a2a22', sd * 2.3, 3.2, 12.4, 0.26, 6.4, 8); B.cyl('#3a2a2a', sd * 2.3, 0.2, 12.4, 0.36, 0.4, 8); S.push(circ(sd * 2.3, 12.4, 0.35, 6)); }
  B.box('#6a2a22', 0, 6.3, 12.4, 6.4, 0.4, 0.5); B.box('#2a3446', 0, 6.9, 12.4, 7.6, 0.35, 1.4); B.box('#2a3446', 0, 7.2, 12.4, 5, 0.3, 1.0);
  Z.bell = { x: 0, z: 12.4 };
  // the mountain falling away below the ring, and a sea of storm cloud around it
  { const g = peakGeo(110, 190, 31, 0, 0.8, 1, 0.8); g.translate(0, -0.8 * 190 - 0.6, 0); B.geo(g, '#5f6274'); const g2 = peakGeo(110, 190, 31, 0.6, 0.8, 1.03, 0.8); g2.translate(0, -0.8 * 190 - 0.5, 0); B.geo(g2, '#c6d0de'); }
  // break the clean rim of the snow cap with drifts and dark rocks along the path and round the ring, so it reads as a mountain top, not a sheet
  { const h = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    const spots = []; for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1; spots.push([sd * (3.0 + h(i, 1) * 2.6), -29 + i * 1.1 + h(i, 2) * 0.8]); }
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2 + h(i, 3) * 0.15, r = 15.6 + h(i, 4) * 2.2; if (Math.abs(Math.cos(a) * r) < 3.2 && Math.sin(a) * r < -12) continue; spots.push([Math.cos(a) * r, Math.sin(a) * r]); }
    spots.forEach(([x, z], i) => { const r = 0.7 + h(i, 5) * 1.3, rock = h(i, 6) < 0.38;
      if (rock) { const ry = h(i, 8) * 3; B.add(G.box(), '#5f6274', x, -0.9 + r * 0.2, z, r * 1.1, r * 1.0, r * 0.9, h(i, 7) * 1.2 - 0.6, ry, h(i, 9) * 1.0 - 0.5); B.add(G.box(), '#4a4e60', x + r * 0.35, -0.9 + r * 0.05, z - r * 0.2, r * 0.8, r * 0.7, r * 0.75, h(i, 10) - 0.5, ry + 0.8, h(i, 11) * 0.9 - 0.45); B.add(G.sph(9), '#c6d0de', x, -0.9 + r * 0.78, z, r * 0.5, r * 0.16, r * 0.42, 0, ry, 0); }
      else B.sph('#c6d0de', x, -1.0, z, r * 1.5, r * 0.75, 12); }); }
  const cc = clear ? ['#f6f1f4', '#fbe9dc'] : ['#464a66', '#5a5f7a'];
  for (let i = 0; i < 160; i++) { const a = R() * 6.283, d = 30 + Math.sqrt(R()) * 170, r = 10 + R() * 18; B.sph(cc[i % 2], Math.cos(a) * d, -38 - R() * 10, Math.sin(a) * d, r, r * (0.4 + R() * 0.2), 10); }
  for (let i = 0; i < 9; i++) { const a = R() * 6.283, d = 120 + R() * 90; farPeak(B, Math.cos(a) * d, -60, Math.sin(a) * d, 30 + R() * 30, 70 + R() * 50, 40 + i, clear ? '#3e4256' : '#1e2236', clear ? '#dfe6ef' : '#5a6488', clear ? '#8a6a70' : '#141830', 0.6); }
  if (!clear) stormCrown(B, 0, 60, 0, 120, 30, 17, '#1e2036');
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ================= Chapter 3: The Moonless Night ================= */
/* The upward falls: the river runs flat through a night forest, curls up a quarter pipe, climbs a cliff straight up,
   bends over the top and runs on along the underside of a cloud, upside down, to a gate of light. One loop, about 445 m.
   fallsAt(s) gives the point, the way forward and the way 'up' (out of the water) at distance s along the river. */
export const FALLS = { R: 30, R2: 24, sB: 150, sC: 197.124, sD: 347.124, sE: 384.823, end: 446, half: 4.4 };
export function fallsAt(s, o) {
  o = o || {}; const F = FALLS; let x = 0, y, z, ty, tz, uy, uz;
  if (s <= F.sB) { y = 0; z = s; ty = 0; tz = 1; uy = 1; uz = 0; }
  else if (s <= F.sC) { const a = (s - F.sB) / F.R; y = F.R - F.R * Math.cos(a); z = F.sB + F.R * Math.sin(a); ty = Math.sin(a); tz = Math.cos(a); uy = Math.cos(a); uz = -Math.sin(a); }
  else if (s <= F.sD) { y = F.R + (s - F.sC); z = F.sB + F.R; ty = 1; tz = 0; uy = 0; uz = -1; }
  else if (s <= F.sE) { const a = (s - F.sD) / F.R2; y = 180 + F.R2 * Math.sin(a); z = 156 + F.R2 * Math.cos(a); ty = Math.cos(a); tz = -Math.sin(a); uy = -Math.sin(a); uz = -Math.cos(a); }
  else { y = 204; z = 156 - (s - F.sE); ty = 0; tz = -1; uy = -1; uz = 0; }
  o.x = x; o.y = y; o.z = z; o.tx = 0; o.ty = ty; o.tz = tz; o.ux = 0; o.uy = uy; o.uz = uz; return o;
}
// a point on the river surface: u across (positive to the right of the way down the river), h above the water
function fp(s, u, h, o) { const f = fallsAt(s); return [f.x - u, f.y + f.uy * (h || 0), f.z + f.uz * (h || 0)]; }
// a strip that follows the river at u0..u1 across and h0..h1 above it
function fallsStrip(u0, h0, u1, h1, s0, s1, ds) {
  const pos = [], uv = [], idx = []; let n = 0;
  for (let s = s0; s <= s1 + 1e-6; s += ds) { const a = fp(s, u0, h0), b = fp(s, u1, h1); pos.push(...a, ...b); uv.push(0, s / 5, 1, s / 5); if (n) { const i = n * 2; idx.push(i - 2, i - 1, i, i - 1, i + 1, i); } n++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a solid in the (z, y) plane, given as a list of points, pushed out across x
function sideSolid(pts, x0, x1) {
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false, curveSegments: 4 });
  const m = new THREE.Matrix4().set(0, 0, 1, x0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1); g.applyMatrix4(m); g.computeVertexNormals(); return g.toNonIndexed();
}
function falls(F) {
  const FA = FALLS, Z = {
    id: 'falls', name: 'The Upward Falls', jp: '昇り滝', song: 'falls', amb: 'bridge', kill: 'void',
    sky: { top: '#02030a', mid: '#0a1030', bot: '#1a2458', fog: '#0a0e26', near: 60, far: 300 },
    light: { sky: '#8fa8ff', ground: '#10101c', hemi: 1.0, sun: '#a8b8ff', sunI: 0.8, dir: [0.35, 0.8, -0.45] },
    floors: [], solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, 2, 0], stars: true
  };
  const B = new Builder(), R = rng(311), lights = [], hw = FA.half;
  Z.ribbon = fallsStrip(-hw - 0.4, 0, hw + 0.4, 0, 0, FA.end, 0.75);
  // the banks: a low stone lip on both sides all the way round the loop
  for (const sd of [-1, 1]) { B.geo(fallsStrip(sd * (hw + 0.3), -0.6, sd * (hw + 0.9), 1.1, 0, FA.end, 1.5), '#4a4a5a'); B.geo(fallsStrip(sd * (hw + 0.9), 1.1, sd * (hw + 2.6), 0.6, 0, FA.end, 1.5), '#3a3c4a'); }
  B.geo(fallsStrip(-hw - 0.6, -0.5, hw + 0.6, -0.5, 0, FA.end, 1.5), '#16233a');
  // the forest floor, pines and stone lanterns along the flat run
  B.box('#1c2a26', 0, -0.4, 70, 140, 0.6, 180); B.box('#1c2a26', 0, -0.4, -40, 60, 0.6, 40);
  for (let i = 0; i < 170; i++) { const sd = R() < 0.5 ? -1 : 1, x = sd * (8 + Math.pow(R(), 0.7) * 50), z = -30 + R() * 175; pine(B, x, z, 1.4 + R() * 1.3, true); }
  for (let z = 6; z < 146; z += 14) for (const sd of [-1, 1]) { stoneLantern(B, sd * 7.4, z + (sd > 0 ? 7 : 0), null, 1.1); lights.push([sd * 7.4, 1.6, z + (sd > 0 ? 7 : 0), '#7fa0ff', 2.2]); }
  // the start: a little stone landing where the boat sets off
  B.box('#5c544c', 0, -0.3, -4.5, 11, 0.6, 5); torii(B, 0, -2.4, 0, 1.15);
  // the quarter pipe and the great cliff the river climbs
  const curve = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI / 2; curve.push([FA.sB + FA.R * Math.sin(a), FA.R - FA.R * Math.cos(a)]); }
  B.geo(sideSolid([[FA.sB - 1, -0.6], ...curve.map(p => [p[0], p[1] - 0.55]), [181, 31], [181, -0.6]], -12, 12), '#3a3a48');
  B.box('#34343f', 0, 106, 196, 120, 216, 30); B.box('#2c2c36', -40, 90, 172, 40, 190, 30); B.box('#2c2c36', 40, 90, 172, 40, 190, 30);
  for (let i = 0; i < 60; i++) { const sd = R() < 0.5 ? -1 : 1, y = 8 + R() * 190; B.sph('#41414f', sd * (7 + R() * 5), y, 180.5 + R() * 1.5, 1.5 + R() * 2.5, null, 6); }
  for (let y = 40; y < 200; y += 22) for (const sd of [-1, 1]) lights.push([sd * 7, y, 178, '#9fb8ff', 3]);
  // over the top: the bend, and the cloud the river runs under, upside down
  const bend = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI / 2; bend.push([156 + FA.R2 * Math.cos(a), 180 + FA.R2 * Math.sin(a)]); }
  B.geo(sideSolid([[181, 179], ...bend.map(p => [p[0] + (p[0] - 156) * 0.02, p[1] + (p[1] - 180) * 0.02]), [156, 213], [181, 213]], -12, 12), '#3a3a48');
  B.box('#cfd4e8', 0, 210, 120, 40, 11, 80); B.box('#cfd4e8', 0, 210, 70, 26, 10, 24);
  for (let i = 0; i < 70; i++) { const z = 60 + R() * 120, x = (R() - 0.5) * 60; B.sph(i % 2 ? '#e2e6f4' : '#c4c8de', x, 214 + R() * 6, z, 6 + R() * 8, 3 + R() * 2, 8); }
  for (let i = 0; i < 40; i++) { const z = 70 + R() * 110, x = (R() - 0.5) * 50; B.sph('#b8bed6', x, 204.6 - R() * 0.4, z, 3 + R() * 4, 0.8, 7); }
  for (let s = 390; s < 445; s += 12) for (const sd of [-1, 1]) { const p = fp(s, sd * 6.5, 0.2); lights.push([p[0], p[1] - 0.8, p[2], '#ffe08a', 2.4]); B.sph('#fff2c0', p[0], p[1] - 0.4, p[2], 0.3, null, 8, { emissive: '#ffd27a' }); }
  // far away: dark mountains and the sea of cloud the whole loop stands in
  B.geo(mountainRing(160, 300, 70, 21, 5), '#141828');
  for (let i = 0; i < 50; i++) { const a = R() * 6.283, d = 120 + R() * 200; B.sph(i % 2 ? '#20264a' : '#1a1f3c', Math.cos(a) * d, -30 - R() * 10, 100 + Math.sin(a) * d, 20 + R() * 20, 8, 8); }
  // what lies in the river: [kind, s, u]  rock, thread (cut it), low (hop or cut), motes are coins
  Z.falls = {
    obs: [['rock', 40, -1.6], ['rock', 52, 1.9], ['thread', 72], ['low', 96], ['rock', 110, -2.2], ['rock', 117, 1.6], ['rock', 124, -1.0], ['rock', 131, 2.3], ['thread', 141],
      ['thread', 238], ['rock', 258, 0], ['low', 274], ['rock', 289, -2.3], ['rock', 300, 2.3], ['rock', 306, -0.6], ['thread', 318], ['low', 334],
      ['thread', 366], ['rock', 388, -2.4], ['rock', 388, 2.4], ['low', 404], ['rock', 414, 0.4], ['thread', 424]],
    motes: [], checks: [0, 100, 150, 280, FA.sD], gate: 438
  };
  for (const [s0, s1, u0, u1] of [[20, 34, 0, 0], [58, 66, 2, -2], [80, 90, -2.4, 2.4], [102, 108, 2, 2], [160, 190, 0, 0], [205, 230, -2, 2], [245, 254, 2.5, 2.5], [280, 286, 0, 0], [350, 362, 0, 0], [375, 384, -2, 2], [394, 400, 0, 0]])
    for (let s = s0; s <= s1; s += 2) Z.falls.motes.push([s, u0 + (u1 - u0) * (s - s0) / Math.max(1, s1 - s0)]);
  for (const o of Z.falls.obs) if (o[0] === 'rock') { const p = fp(o[1], o[2], 0.1), f = fallsAt(o[1]); B.add(G.sph(7), '#5a5a6a', p[0], p[1], p[2], 1.0, 0.9, 1.1, f.uz ? Math.atan2(-f.uz, f.uy) : 0, R(), 0); B.add(G.sph(6), '#6a6a7c', p[0] + 0.3, p[1] + f.uy * 0.5, p[2] + f.uz * 0.5, 0.5, 0.4, 0.5); }
  Z.static = B; Z.glows = lights;
  return Z;
}

/* The Upside-down Village: the village as the moon remembers it, floating over the dark in pieces. The real village hangs
   overhead. Hotaru's light, set on an iron perch, throws the shadows of the posts across the gaps, and Popo can walk on them. */
function mirror(F) {
  const Z = {
    id: 'mirror', name: 'The Upside-down Village', jp: '逆さの里', song: 'moonless', amb: 'chamber', kill: 'void',
    sky: { top: '#05040f', mid: '#17123a', bot: '#2a2060', fog: '#120e2c', near: 30, far: 140 },
    light: { sky: '#b8a8ff', ground: '#1a1430', hemi: 1.05, sun: '#c8b8ff', sunI: 0.7, dir: [0.3, 0.85, 0.4] },
    floors: [rect(-7, -32, 7, -18), rect(-8, -12, 8, 0), rect(-7, 7, 7, 19), { t: 'c', x: 0, z: 24.5, r: 1.7 }, rect(8, 20, 18, 34.5)],
    solids: [], exits: [], npcs: [], enemies: [['wisp', 5, -3], ['moth', -5, -4], ['lantern', 3, 13, { shield: true }], ['kasa', -4, 10], ['moth', 12, 24]], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -29, 0], stars: true, noLeap: true
  };
  const S = Z.solids, B = new Builder(), R = rng(404), lights = [];
  // posts that cast walkable shadows, and the perches Hotaru can light
  Z.posts = [{ id: 'p1', x: 0, z: -18.6, h: 2.4 }, { id: 'p2', x: -3, z: -0.6, h: 2.8 }, { id: 'p3a', x: 0, z: 18.4, h: 2.6 }, { id: 'p3b', x: 1.1, z: 24.5, h: 2.6 }];
  Z.perches = [{ id: 'h1', x: 0, z: -26, y: 4.6, ry: 0 }, { id: 'h2a', x: 4, z: -6, y: 5, ry: -2.2 }, { id: 'h2b', x: -3, z: -9, y: 5, ry: Math.PI }, { id: 'h3a', x: 0, z: 13, y: 5, ry: Math.PI }, { id: 'h3b', x: -5, z: 24.5, y: 4.2, ry: Math.PI / 2 }];
  Z.memories = [{ id: 'mem1', x: -6, z: -9 }, { id: 'mem2', x: 5, z: 16 }, { id: 'mem3', x: 12, z: 30 }];
  for (const p of Z.posts) S.push(circ(p.x, p.z, 0.32, 3));
  for (const m of Z.memories) S.push(circ(m.x, m.z, 0.35, 2));
  // islands: dark glass on top, stone under, tapering away into the dark
  const isl = (x0, z0, x1, z1, seed) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    B.box('#2a2440', cx, -0.25, cz, w, 0.5, d); B.box('#141022', cx, 0.005, cz, w - 0.3, 0.02, d - 0.3, 0, { emissive: '#0a0818' });
    B.add(G.cone(6), '#2a2440', cx, -0.5 - d * 0.35, cz, w * 0.62, d * 0.7, d * 0.62, Math.PI, 0.4, 0);
    for (let i = 0; i < 6; i++) B.sph('#3a3256', cx + (R() - 0.5) * w * 0.8, -1.2 - R() * 3, cz + (R() - 0.5) * d * 0.8, 0.8 + R() * 1.2, null, 6);
    for (let x = x0 + 0.6; x < x1; x += 2.4) for (const z of [z0 + 0.15, z1 - 0.15]) B.box('#6a5aa8', x, 0.02, z, 1.4, 0.03, 0.08, 0, { emissive: '#3a2a8a' }); };
  isl(-7, -32, 7, -18); isl(-8, -12, 8, 0); isl(-7, 7, 7, 19); isl(8, 20, 18, 34.5);
  B.cyl('#2a2440', 0, -0.25, 24.5, 1.7, 0.5, 18); B.add(G.cone(8), '#2a2440', 0, -3.5, 24.5, 1.6, 6, 1.6, Math.PI, 0, 0);
  B.sph('#3a3256', -5, -0.8, 24.5, 1.1, 0.7, 7);
  // the village as remembered: pale houses, pale cherry trees, lanterns burning violet
  const ghostHouse = (x, z, w, d, ry) => house(B, x, z, w, d, ry, { wall: '#bdb4e0', roof: '#3a2c6a', h: 2.6 });
  ghostHouse(-4, -26.5, 4, 3.5, 0); S.push(box(-4, -26.5, 2.15, 1.9, 5)); ghostHouse(4.2, -22.4, 3.5, 3, Math.PI); S.push(box(4.2, -22.4, 1.9, 1.65, 5));
  ghostHouse(4.8, -10, 4, 3, 0); S.push(box(4.8, -10, 2.15, 1.65, 5));
  ghostHouse(-4.2, 16.5, 4, 3, Math.PI); S.push(box(-4.2, 16.5, 2.15, 1.65, 5));
  ghostHouse(15, 22, 4, 4, -Math.PI / 2); S.push(box(15, 22, 2.15, 2.15, 5));
  cherry(B, -5, -21, 0.9, R); S.push(circ(-5, -21, 0.35, 5)); cherry(B, 6, 9, 0.85, R); S.push(circ(6, 9, 0.35, 5));
  for (const [x, z] of [[5.5, -30.5], [-6, -1.2], [6.5, -1.2], [-6, 8.2], [8, 33], [17, 33]]) { stoneLantern(B, x, z, null, 0.9); lights.push([x, 1.3, z, '#a88aff', 1.8]); S.push(circ(x, z, 0.35, 2)); }
  for (const x of [-1.6, 1.6]) for (const z of [-30.5, -20.5]) B.box('#6a5aa8', x, 0.02, z, 0.2, 0.03, 0.2, 0, { emissive: '#3a2a8a' });
  torii(B, 0, -31, 0, 0.9); S.push(circ(-1.45, -31, 0.25, 4), circ(1.45, -31, 0.25, 4));
  // the posts: old wooden poles with a paper charm, and the stair up to the moon at the far end
  for (const p of Z.posts) { B.cyl('#5a3a2a', p.x, p.h / 2, p.z, 0.18, p.h, 8); B.cyl('#3a2418', p.x, p.h + 0.05, p.z, 0.26, 0.1, 8); B.box('#f2ead8', p.x, p.h * 0.7, p.z + 0.19, 0.18, 0.5, 0.02); }
  for (let i = 0; i < 12; i++) B.box(i % 2 ? '#c8c0e8' : '#b0a8d8', 12, 0.2 + i * 0.55, 35 + i * 0.6, 3.2, 0.2, 0.6);
  Z.floors.push(rect(10.4, 34.4, 13.6, 36.2)); S.push(box(10.3, 35.4, 0.1, 1.2, 2), box(13.7, 35.4, 0.1, 1.2, 2));
  Z.gates.push({ flag: 'memAll', x: 12, z: 34.6, hw: 1.7, hd: 0.3, h: 3, style: 'seal' });
  Z.exits.push({ x0: 10.4, z0: 35.6, x1: 13.6, z1: 36.4, to: 'moon', at: [0, -27, 0], flag: 'memAll' });
  Z.signs.push({ x: -2.6, z: -29.6, yaw: 0, text: 'Everything here is upside down, even the light. Where Hotaru shines, the shadows grow solid enough to walk on.' });
  // overhead: the real village, hanging upside down
  const U = new Builder(), UR = rng(77);
  U.add(new THREE.PlaneGeometry(90, 90, 1, 1), '#1e2a24', 0, 0, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  for (const h of [[-18, 19, 7, 6, 0], [-21, 5, 6, 7, Math.PI / 2], [18, 19, 7, 6, 0], [20, -3, 6, 6, -Math.PI / 2], [-16, -22, 8, 6, 0], [15, -22, 8, 6, 0], [-7, 24, 5, 4.5, 0], [10, 25, 6, 4, 0]]) house(U, h[0], h[1], h[2], h[3], h[4], { roof: '#2a2a44' });
  cherry(U, 0, 3, 1.5, UR); for (const [x, z] of [[-6, 14], [12, 13], [-14, -2], [16, 8], [8, -4]]) cherry(U, x, z, 1, UR);
  for (const [x, z] of [[-4, -1], [4, -1], [-4, 7.5], [4, 7.5], [-8, -7], [8, -7]]) stoneLantern(U, x, z, null);
  const up = U.finish(); up.scale.y = -1; up.position.set(0, 46, 0); up.rotation.y = 0.3; B.obj(up);
  for (let i = 0; i < 60; i++) { const a = R() * 6.283, d = 40 + R() * 120; B.sph(i % 2 ? '#2a2058' : '#201a48', Math.cos(a) * d, -40 - R() * 30, Math.sin(a) * d, 10 + R() * 14, 4, 7); }
  Z.static = B; Z.glows = lights;
  return Z;
}

/* The far side of the moon: a ring of pale stone on the dark moon, four loom pillars, and Oboro. */
function moon(F) {
  const clear = !!(F && F.ch3boss);
  const Z = {
    id: 'moon', name: 'The Dark Moon', jp: '闇月', song: clear ? 'moonless' : null, amb: 'chamber', kill: 'void',
    sky: clear ? { top: '#0a1030', mid: '#2a3a7a', bot: '#6a7ac8', fog: '#202c60', near: 60, far: 260 } : { top: '#010106', mid: '#0c0a20', bot: '#1c1640', fog: '#0a0818', near: 40, far: 200 },
    light: clear ? { sky: '#e8ecff', ground: '#3a3a5a', hemi: 1.15, sun: '#fff6e0', sunI: 1.3, dir: [-0.3, 0.7, 0.6] } : { sky: '#a898ff', ground: '#120e22', hemi: 1.0, sun: '#c8b8ff', sunI: 0.9, dir: [-0.3, 0.75, 0.6] },
    floors: [{ t: 'c', x: 0, z: 0, r: 15 }, rect(-2.2, -27, 2.2, -13), rect(-4, -30, 4, -25)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -27, 0], arena: { x: 0, z: 0, r: 15 }, stars: true
  };
  const S = Z.solids, B = new Builder(), R = rng(131), lights = [];
  Z.exits.push({ x0: -4, z0: -30.6, x1: 4, z1: -29.4, to: 'mirror', at: [12, 32.4, Math.PI] });
  S.push(box(-4.2, -27.5, 0.2, 2.5, 1), box(4.2, -27.5, 0.2, 2.5, 1), box(0, -30.2, 4.2, 0.2, 1));
  for (const sd of [-1, 1]) S.push(box(sd * 2.4, -19, 0.2, 6, 1));
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -14.2, hw: 2.4, hd: 0.4, h: 3, style: 'veil' });
  // Master Jijo's sparring post stands on the stair before the ring; a veil holds the way until Shadow Fang is learned
  if (!clear) { Z.spar = { x: 0, z: -19.4 }; Z.gates.push({ flag: 'fangDone', x: 0, z: -16.6, hw: 2.4, hd: 0.3, h: 3, style: 'veil' }); }
  Z.signs.push({ x: 3.1, z: -26.4, yaw: -Math.PI / 2, text: clear ? 'The far side of the moon. Quiet now, and full of light.' : 'The far side of the moon. Somewhere ahead, a loom is working.' });
  // the moon itself under the ring, and the ring of pale stone
  B.add(G.sph(40), clear ? '#d8d4e0' : '#8a8698', 0, -120.6, 0, 120, 120, 120);
  for (let i = 0; i < 40; i++) { const a = R() * 6.283, e = 0.2 + R() * 1.1, r = 120; const x = Math.cos(a) * Math.sin(e) * r, y = Math.cos(e) * r - 120.4, z = Math.sin(a) * Math.sin(e) * r; if (Math.hypot(x, z) < 20) continue; B.add(G.cyl(14), clear ? '#c4c0cc' : '#6a6678', x, y, z, 2 + R() * 5, 0.3, 2 + R() * 5, Math.sin(a) * e, 0, -Math.cos(a) * e); }
  B.cyl('#bcb8c8', 0, -0.4, 0, 15, 0.8, 48); B.cyl('#d8d4e2', 0, 0.0, 0, 14.8, 0.04, 48);
  B.add(G.torus(0.01, 64), '#9a8ad8', 0, 0.03, 0, 10, 10, 10, Math.PI / 2, 0, 0, { emissive: '#4a3a9a' }); B.add(G.torus(0.015, 48), '#9a8ad8', 0, 0.03, 0, 5, 5, 5, Math.PI / 2, 0, 0, { emissive: '#4a3a9a' });
  B.box('#bcb8c8', 0, -0.4, -21, 4.4, 0.8, 16); B.box('#d8d4e2', 0, 0.01, -21, 4.4, 0.04, 16); B.box('#bcb8c8', 0, -0.4, -27.5, 8, 0.8, 5.5);
  for (const sd of [-1, 1]) for (const z of [-24, -17]) { B.cyl('#6a6678', sd * 2.5, 0.7, z, 0.3, 1.4, 6); B.sph('#d8c8ff', sd * 2.5, 1.6, z, 0.26, null, 8, { emissive: '#7a5aff' }); lights.push([sd * 2.5, 1.6, z, '#a890ff', 1.8]); }
  // the four loom pillars on the diagonals
  Z.looms = [];
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a) * 13.5, z = Math.sin(a) * 13.5; Z.looms.push({ x, z, y: 6.4 }); S.push(circ(x, z, 0.9, 8));
    B.cyl('#4a4060', x, 3.2, z, 0.7, 6.4, 8); B.cyl('#2a2240', x, 0.25, z, 1.0, 0.5, 8); B.add(G.torus(0.08, 20), '#c8a050', x, 6.4, z, 0.8, 0.8, 0.8, Math.PI / 2, 0, 0);
    B.sph('#e8d8ff', x, 6.6, z, 0.35, null, 10, { emissive: '#9a6aff' }); lights.push([x, 6.6, z, clear ? '#ffe8b0' : '#a07aff', 3]); }
  // far below the moon: the world, and the sea of cloud
  for (let i = 0; i < 80; i++) { const a = R() * 6.283, d = 140 + R() * 160; B.sph(i % 2 ? '#1e1a40' : '#161230', Math.cos(a) * d, -150 - R() * 40, Math.sin(a) * d, 18 + R() * 20, 6, 8); }
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ================= Chapter 4: Where the Stars Fall ================= */
// a crater where a star came down: a scorched hollow, a lip of thrown-up earth and stones, and a glowing ember in the middle
function crater(B, R, x, z, r, glow) {
  B.cyl('#3e3430', x, 0.012, z, r, 0.02, 20); B.cyl('#2c2422', x, 0.016, z, r * 0.62, 0.02, 18);
  const n = Math.round(6 + r * 4);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * 0.4, rr = r * (0.95 + R() * 0.2), s = 0.18 + R() * 0.28 * r * 0.5; B.sph(R() < 0.5 ? '#6a5a4c' : '#5a4c42', x + Math.cos(a) * rr, s * 0.35, z + Math.sin(a) * rr, s, s * 0.6, 6); }
  B.add(G.torus(0.34, 28), '#5c4e44', x, 0.02, z, r * 1.02, r * 1.02, r * 0.5, Math.PI / 2, 0, 0);
  if (glow) { B.sph('#ffe8b0', x, 0.12, z, 0.22 + r * 0.06, 0.16, 8, { emissive: '#ffb84a' }); for (let i = 0; i < 4; i++) { const a = R() * 6.283, d = R() * r * 0.5; B.sph('#ffd890', x + Math.cos(a) * d, 0.05, z + Math.sin(a) * d, 0.07, 0.05, 5, { emissive: '#ff9a3a' }); } }
}
function standingStone(B, R, x, z, h, ry) { B.add(G.box(), R() < 0.5 ? '#7a7a86' : '#6a6a78', x, h / 2, z, 0.55, h, 0.42, (R() - 0.5) * 0.08, ry, (R() - 0.5) * 0.1); B.add(G.box(), '#8a8a98', x, h + 0.04, z, 0.5, 0.08, 0.38, 0, ry, 0); }
function fields(F) {
  const Z = {
    id: 'fields', name: 'Starfall Fields', jp: '星降る野', song: 'starfall', amb: 'village', kill: 'void',
    sky: { top: '#141844', mid: '#8a4a7a', bot: '#ffa878', fog: '#9a6a84', near: 34, far: 120 },
    light: { sky: '#ffd6c4', ground: '#3a3050', hemi: 1.1, sun: '#ffb890', sunI: 1.1, dir: [0.2, 0.32, 0.92] },
    floors: [rect(-26, -30, 26, 26), rect(-2.3, 26, 2.3, 31.5)],
    solids: [], exits: [], npcs: [], enemies: [['fox', 7, -11], ['fox', -15, -3], ['moth', 9, 15], ['samurai', -13, 12], ['fox', -9, 19], ['tanuki', -17, 17]], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -20.5, 0], stars: true, starfall: true
  };
  const S = Z.solids, B = new Builder(), R = rng(4242), lights = [];
  // the edges of the meadow: a low dry-stone wall, broken by a gap at each road
  S.push(box(-26.6, 0, 0.6, 31, 3), box(26.6, 0, 0.6, 31, 3), box(-14.4, -30.6, 12, 0.6, 3), box(14.4, -30.6, 12, 0.6, 3), box(-14.4, 26.6, 12, 0.6, 3), box(14.4, 26.6, 12, 0.6, 3), box(-2.9, 29, 0.6, 2.6, 3), box(2.9, 29, 0.6, 2.6, 3));
  for (const [x0, z0, x1, z1] of [[-26, -30, -26, 26], [26, -30, 26, 26], [-26, -30, -2.6, -30], [2.6, -30, 26, -30], [-26, 26, -2.6, 26], [2.6, 26, 26, 26]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.7);
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, s = 0.32 + R() * 0.22; B.sph(R() < 0.5 ? '#7a7066' : '#6a6058', x + (R() - 0.5) * 0.3, s * 0.6, z + (R() - 0.5) * 0.3, s, s * 0.8, 6); if (R() < 0.6) B.sph('#857a70', x + (R() - 0.5) * 0.3, s * 1.3, z + (R() - 0.5) * 0.3, s * 0.7, s * 0.55, 6); }
  }
  Z.exits.push({ x0: -2.6, z0: -31.2, x1: 2.6, z1: -29.6, to: 'village', at: [-12, 20.5, Math.PI] });
  Z.exits.push({ x0: -2.3, z0: 30.4, x1: 2.3, z1: 31.6, to: 'observatory', at: [0, -14.2, 0], flag: 'shardsAll' });
  Z.gates.push({ flag: 'shardsAll', x: 0, z: 26.4, hw: 2.4, hd: 0.35, h: 3, style: 'seal' });
  // the three star shards: one lying free, one behind a star seal, one watched by guards
  Z.shards = [{ id: 'shard1', x: -9, z: -8 }, { id: 'shard2', x: 16, z: 7, seal: true }, { id: 'shard3', x: -13, z: 16.5, guard: true }];
  // the ring of standing stones round the second shard, open only on the south side where the star seal hangs
  for (let i = 0; i < 13; i++) { const a = Math.PI / 2 + 0.42 + i * (2 * Math.PI - 0.84) / 12, x = 16 + Math.cos(a) * 2.7, z = 7 - Math.sin(a) * 2.7; standingStone(B, R, x, z, 1.6 + R() * 0.8, -a); S.push(circ(x, z, 0.42, 3)); }
  Z.gates.push({ flag: 'starSeal', x: 16, z: 4.35, hw: 1.15, hd: 0.25, h: 3, style: 'starseal' });
  Z.starSeal = { x: 16, z: 4.35 };
  // the guards' camp: a tattered banner, a cold fire and a stone where the third shard rests
  B.cyl('#5a4a3a', -13, 0.3, 16.5, 0.7, 0.6, 10); B.cyl('#6a5a48', -13, 0.62, 16.5, 0.6, 0.06, 10);
  S.push(circ(-13, 16.5, 0.75, 1));
  for (const [x, z] of [[-16.5, 13.5], [-9.5, 13.5]]) { B.cyl('#3a2a22', x, 1.6, z, 0.07, 3.2, 6); B.box('#5a2a34', x + 0.45, 2.6, z, 0.8, 1.2, 0.04); S.push(circ(x, z, 0.2, 3)); }
  B.cyl('#2a2420', -11, 0.05, 13.5, 0.6, 0.08, 10); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; B.add(G.cyl(5), '#3a2a20', -11 + Math.cos(a) * 0.3, 0.12, 13.5 + Math.sin(a) * 0.3, 0.06, 0.6, 0.06, Math.PI / 2, a, 0); }
  // craters everywhere, a few still glowing
  const craters = [[-9, -8, 2.2, 1], [6, -16, 1.6, 1], [-18, -18, 2.4, 0], [19, -20, 1.8, 1], [-4, 4, 1.4, 0], [10, -2, 2.0, 1], [-20, 4, 1.7, 1], [4, 15, 2.2, 1], [21, 18, 1.5, 0], [-5, 20, 1.3, 1], [-21, 22, 1.6, 0], [14, 22, 1.2, 1], [-13, -24, 1.3, 1], [0, -12, 1.1, 0]];
  for (const [x, z, r, g] of craters) crater(B, R, x, z, r, g && !(x === -9 && z === -8));
  // the ground: dusk meadow grass, pale flowers and the bare earth of the roads
  B.add(new THREE.PlaneGeometry(56, 64, 1, 1), '#6e8a5c', 0, 0, -2, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.add(new THREE.PlaneGeometry(320, 320, 1, 1), '#5f7a52', 0, -0.05, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.box('#c2a67c', 0, 0.02, -24, 4.4, 0.04, 14); B.box('#c2a67c', 0, 0.021, 22, 4.2, 0.04, 20);
  for (let i = 0; i < 14; i++) { const z = -16 + i * 2.6, x = Math.sin(i * 0.7) * 1.2; B.box('#c8ae86', x, 0.019, z, 2.2, 0.03, 2.8, Math.sin(i) * 0.3); }
  const nearCrater = (x, z) => craters.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.6);
  grassField(B, R, -25.5, -29.5, 25.5, 25.5, 900, ['#6f9a58', '#7fa860', '#5f8a4e', '#8aa866'], (x, z) => Math.abs(x) < 2.4 || nearCrater(x, z) || Math.hypot(x - 16, z - 7) < 3.3 || Math.hypot(x + 13, z - 16) < 2);
  for (let i = 0; i < 220; i++) { const x = -25 + R() * 50, z = -29 + R() * 54; if (Math.abs(x) < 2.6 || nearCrater(x, z)) continue; B.sph(['#f4eeff', '#ffd6e6', '#c8d4ff', '#fff0b0'][i % 4], x, 0.12, z, 0.07, null, 5); }
  // lone trees and a few pines along the walls, kept low so the sky stays big
  for (const [x, z, s] of [[-22, -12, 1], [22, -6, 0.9], [-22, 12, 1.1], [22, 10, 0.95], [-10, -26, 0.8], [11, -27, 0.85]]) { cherry(B, x, z, s, R); S.push(circ(x, z, 0.35 * s + 0.1, 5)); }
  for (let i = 0; i < 40; i++) { const a = R() * 6.283, d = 34 + R() * 20, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 30 && Math.abs(x) < 12) continue; pine(B, x, z, 1.3 + R() * 0.9, true); }
  B.geo(mountainRing(80, 170, 30, 17, 4), '#4a4466');
  // stone lanterns along the road, and the seal gate up to the observatory
  for (const [x, z] of [[-3.4, -22], [3.4, -22], [-3.4, -8], [3.4, 2], [-3.4, 12], [3.4, 22], [-3.8, 25.2], [3.8, 25.2]]) { stoneLantern(B, x, z, lights); S.push(circ(x, z, 0.4, 2)); }
  torii(B, 0, -29.4, 0, 0.9); S.push(circ(-1.45, -29.4, 0.25, 4), circ(1.45, -29.4, 0.25, 4));
  // the stair up the hill to the Silent Observatory, and the tower itself far up behind the seal
  for (let i = 0; i < 9; i++) B.box(i % 2 ? '#a89a8a' : '#9a8c7c', 0, 0.06 + i * 0.02, 27 + i * 0.55, 4.4, 0.12, 0.55);
  { const ox = 0, oz = 62, oy = 10; B.add(G.cone(20), '#4a4a5c', ox, oy * 0.45, oz, 26, oy * 1.2, 22, 0, 0, 0);
    B.cyl('#8a8494', ox, oy + 6, oz, 6, 12, 20); B.cyl('#6e6878', ox, oy + 12.2, oz, 6.4, 0.6, 20);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; if (i === 2) continue; B.add(G.box(), '#9a94a4', ox + Math.cos(a) * 4.4, oy + 15, oz + Math.sin(a) * 4.4, 0.5, 5.5, 0.5, Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
    for (let i = 0; i < 6; i++) B.box('#ffe0a0', ox + (i - 2.5) * 1.6, oy + 4 + (i % 2) * 3, oz - 6.05, 0.5, 1.1, 0.1, 0, { emissive: '#ffb050' }); }
  Z.signs.push({ x: 3.6, z: -26, yaw: Math.PI, text: 'Starfall Fields. When a ring of light opens on the grass, a star is about to land there.' },
    { x: -3.6, z: 24.6, yaw: 0, text: 'The Silent Observatory, up the hill. Its door is sealed with three star shards.' });
  Z.static = B; Z.glows = lights;
  return Z;
}

/* The Silent Observatory: a broken stone dome on the hill, open to the stars, with three great star dials and murals all round */
function observatory(F) {
  const Z = {
    id: 'observatory', name: 'The Silent Observatory', jp: '静寂の天文台', song: 'starfall', amb: 'chamber', kill: 'void',
    sky: { top: '#040616', mid: '#141c48', bot: '#3a3a7a', fog: '#101634', near: 30, far: 110 },
    light: { sky: '#a8b8ff', ground: '#181828', hemi: 0.9, sun: '#c8d4ff', sunI: 0.8, dir: [0.25, 0.85, -0.4] },
    floors: [{ t: 'c', x: 0, z: 0, r: 12.4 }, rect(-2.2, -16, 2.2, -11.5), rect(-1.7, 11.8, 1.7, 15.2)],
    solids: [], exits: [], npcs: [], enemies: [['moth', -6, 6], ['moth', 6, 6], ['lantern', 0, -4]], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -14.2, 0], stars: true, night: true
  };
  const S = Z.solids, B = new Builder(), R = rng(8812), lights = [];
  Z.exits.push({ x0: -2.2, z0: -16.6, x1: 2.2, z1: -15.6, to: 'fields', at: [0, 28.6, Math.PI] });
  Z.exits.push({ x0: -1.7, z0: 14.6, x1: 1.7, z1: 15.6, to: 'skybridge', at: [0, -29.5, 0], flag: 'dialsAll' });
  Z.gates.push({ flag: 'dialsAll', x: 0, z: 12.4, hw: 1.7, hd: 0.3, h: 3.2, style: 'seal' });
  S.push(box(-2.5, -13.8, 0.3, 2.3, 3), box(2.5, -13.8, 0.3, 2.3, 3), box(-2.0, 13.5, 0.3, 1.8, 3), box(2.0, 13.5, 0.3, 1.8, 3));
  // the round wall: tall where it still stands, broken low where it fell, with a doorway south and north
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, x = Math.sin(a) * 13, z = Math.cos(a) * 13, door = Math.abs(angd(a, 0)) < 0.16 || Math.abs(angd(a, Math.PI)) < 0.2;
    if (door) continue; const h = 2 + Math.abs(Math.sin(i * 1.7) * 5) + (i % 7 === 0 ? 3 : 0);
    B.add(G.box(), i % 3 ? '#8a8496' : '#7c7688', x, h / 2, z, 1.75, h, 1.1, 0, a, 0); S.push(circ(x, z, 0.95, 4)); if (h > 5) B.add(G.box(), '#9a94a8', x, h + 0.1, z, 1.8, 0.2, 1.2, 0, a, 0); }
  for (let i = 0; i < 16; i++) { const a = R() * 6.283, d = 13.6 + R() * 2; B.add(G.box(), '#7c7688', Math.sin(a) * d, 0.3, Math.cos(a) * d, 0.8 + R(), 0.6, 0.6 + R(), R(), R() * 3, R()); }
  // the dome's ribs, cracked, meeting high overhead round an open eye
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; if (i === 3 || i === 7) continue;
    for (let k = 0; k < 7; k++) { const t0 = k / 7, t1 = (k + 1) / 7, ph0 = t0 * Math.PI * 0.42, ph1 = t1 * Math.PI * 0.42, r0 = 13 * Math.cos(ph0), r1 = 13 * Math.cos(ph1), y0 = 9 + 9 * Math.sin(ph0), y1 = 9 + 9 * Math.sin(ph1);
      if (i === 5 && k > 3) break; const mx = Math.sin(a) * (r0 + r1) / 2, mz = Math.cos(a) * (r0 + r1) / 2, my = (y0 + y1) / 2, L = Math.hypot(r1 - r0, y1 - y0);
      const g = new THREE.BoxGeometry(0.5, L + 0.12, 0.55); g.rotateX(-Math.atan2(r0 - r1, y1 - y0)); g.rotateY(a); g.translate(mx, my, mz); B.geo(g, '#6e687c'); } }
  B.add(G.torus(0.06, 40), '#8a84a0', 0, 17.7, 0, 3.6, 3.6, 3.6, Math.PI / 2, 0, 0);
  // the floor: a great star chart inlaid in pale stone, with gold lines that glow faintly
  B.cyl('#5a566a', 0, -0.2, 0, 12.6, 0.4, 48); B.cyl('#76728a', 0, 0.005, 0, 12.3, 0.02, 48);
  for (const r of [3, 6.2, 9.6]) B.add(G.torus(0.012, 64), '#c8a860', 0, 0.02, 0, r, r, r, Math.PI / 2, 0, 0, { emissive: '#6a4a10' });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; B.add(G.box(), '#c8a860', Math.sin(a) * 6.4, 0.018, Math.cos(a) * 6.4, 0.05, 0.01, 6.4, 0, a, 0, { emissive: '#6a4a10' }); }
  B.box('#76728a', 0, 0.02, -13.8, 4.4, 0.04, 4.6); B.box('#76728a', 0, 0.02, 13.5, 3.4, 0.04, 3.4);
  // the great telescope in the middle, still pointed at the hole in the sky
  B.cyl('#4a4458', 0, 0.5, 0, 1.4, 1.0, 16); B.cyl('#5a5468', 0, 1.2, 0, 0.9, 0.4, 16); S.push(circ(0, 0, 1.5, 4));
  B.add(G.cyl(14), '#a8884a', 0, 3.4, 0.6, 0.42, 5.2, 0.42, -0.55, 0, 0); B.add(G.cyl(14), '#6a5434', 0, 5.6, 2.0, 0.55, 0.6, 0.55, -0.55, 0, 0); B.add(G.cyl(10), '#3a2a1a', 0, 1.5, -0.9, 0.2, 1.4, 0.2, -0.55, 0, 0);
  // three star dials on pedestals: west, east, and before the north door
  Z.dials = [{ id: 'dialW', x: -7.6, z: 1.5, ry: Math.PI / 2 - 0.2, start: 1, shape: 'bird' }, { id: 'dialE', x: 7.6, z: 1.5, ry: -Math.PI / 2 + 0.2, start: 3, shape: 'fish' }, { id: 'dialN', x: 0, z: 7.6, ry: Math.PI, start: 2, shape: 'ladder' }];
  for (const d of Z.dials) { B.cyl('#5a5468', d.x, 0.45, d.z, 0.75, 0.9, 10); S.push(circ(d.x, d.z, 0.8, 2)); }
  // the murals, one behind each dial, telling the fallen star's story (the third stands to the left of the north door, so the doorway stays clear)
  Z.murals = [{ id: 'mur1', x: -11.2, z: 1.8, ry: Math.PI / 2, dial: 'dialW' }, { id: 'mur2', x: 11.2, z: 1.8, ry: -Math.PI / 2, dial: 'dialE' }, { id: 'mur3', x: -5.86, z: 9.55, ry: 2.5916, dial: 'dialN' }];
  for (const m of Z.murals) { const sx = Math.sin(m.ry), sz = Math.cos(m.ry);
    B.add(G.box(), '#3a3650', m.x - sx * 0.25, 1.9, m.z - sz * 0.25, 3.6, 3.0, 0.3, 0, m.ry, 0); B.add(G.box(), '#a8884a', m.x - sx * 0.2, 3.5, m.z - sz * 0.2, 3.9, 0.18, 0.4, 0, m.ry, 0); B.add(G.box(), '#a8884a', m.x - sx * 0.2, 0.32, m.z - sz * 0.2, 3.9, 0.18, 0.4, 0, m.ry, 0);
    S.push(circ(m.x - sx * 0.3, m.z - sz * 0.3, 0.6, 3), circ(m.x - sx * 0.3 + sz * 1.2, m.z - sz * 0.3 - sx * 1.2, 0.6, 3), circ(m.x - sx * 0.3 - sz * 1.2, m.z - sz * 0.3 + sx * 1.2, 0.6, 3)); }
  // braziers of blue star-fire by the doors
  for (const [x, z] of [[-3, -11.2], [3, -11.2], [-2.6, 10.6], [2.6, 10.6]]) { B.cyl('#4a4458', x, 0.5, z, 0.3, 1.0, 8); B.cyl('#5a5468', x, 1.05, z, 0.45, 0.12, 10); B.sph('#cfe0ff', x, 1.25, z, 0.25, 0.18, 8, { emissive: '#6a8aff' }); lights.push([x, 1.5, z, '#8fa8ff', 2.4]); S.push(circ(x, z, 0.4, 2)); }
  // the hill falls away outside: dark trees, the meadow far below
  B.add(new THREE.PlaneGeometry(300, 300, 1, 1), '#2a3040', 0, -0.4, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, d = 18 + R() * 30; pine(B, Math.sin(a) * d, Math.cos(a) * d, 1.4 + R(), true); }
  Z.signs.push({ x: -2.6, z: -12.4, yaw: 0, text: 'Here the old stargazers turned the great dials to match the sky. The door opens when the stars are set right.' });
  Z.static = B; Z.glows = lights;
  return Z;
}

/* The Sky Bridge: a long stone bridge over the sea of cloud, out to a round floating stage under the falling stars */
function skybridge(F) {
  const clear = !!(F && F.ch4boss);
  const Z = {
    id: 'skybridge', name: 'The Sky Bridge', jp: '天の橋', song: clear ? 'starfall' : null, amb: 'chamber', kill: 'void',
    sky: { top: '#02040e', mid: '#101a44', bot: '#3a3a86', fog: '#121a40', near: 50, far: 220 },
    light: { sky: '#c8d4ff', ground: '#1a1a34', hemi: 1.0, sun: '#e0e6ff', sunI: 1.0, dir: [-0.3, 0.75, 0.6] },
    floors: [{ t: 'c', x: 0, z: 0, r: 13 }, rect(-2, -31, 2, -12.5), rect(-3.6, -33, 3.6, -29)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -30.5, 0], arena: { x: 0, z: 0, r: 13 }, stars: true, night: true
  };
  const S = Z.solids, B = new Builder(), R = rng(9091), lights = [];
  Z.exits.push({ x0: -3.6, z0: -33.6, x1: 3.6, z1: -32.6, to: 'observatory', at: [0, 13.2, Math.PI] });
  S.push(box(-3.8, -31, 0.2, 2.2, 1), box(3.8, -31, 0.2, 2.2, 1));
  for (const sd of [-1, 1]) S.push(box(sd * 2.2, -21.5, 0.2, 9.4, 1));
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -12.9, hw: 2.2, hd: 0.4, h: 3, style: 'veil' });
  Z.signs.push({ x: 3.0, z: -30.2, yaw: -Math.PI / 2, text: clear ? 'The Sky Bridge. Up above, one new star shines brighter than the rest.' : 'The Sky Bridge. At its end, a light is crying.' });
  // the stage: pale star-stone with a gold compass rose, ringed by five short pillars with star lamps
  B.cyl('#a8a4bc', 0, -0.5, 0, 13, 1.0, 56); B.cyl('#cfcade', 0, 0.0, 0, 12.8, 0.04, 56); B.add(G.cone(20), '#7a7690', 0, -6, 0, 12.6, 11, 12.6, Math.PI, 0, 0);
  for (const r of [4.2, 8.6, 12.4]) B.add(G.torus(0.012, 72), '#c8a860', 0, 0.03, 0, r, r, r, Math.PI / 2, 0, 0, { emissive: '#6a4a10' });
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; B.add(G.box(), '#c8a860', Math.sin(a) * 6, 0.025, Math.cos(a) * 6, 0.08, 0.01, 12, 0, a, 0, { emissive: '#6a4a10' }); }
  Z.pillars = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + Math.PI / 5, x = Math.sin(a) * 12, z = Math.cos(a) * 12; if (z < -9) continue; Z.pillars.push({ x, z });
    B.cyl('#8a86a0', x, 0.8, z, 0.45, 1.6, 8); B.cyl('#6e6a84', x, 1.65, z, 0.6, 0.12, 8); B.sph('#fff2c8', x, 1.95, z, 0.28, null, 10, { emissive: '#ffc860' }); lights.push([x, 2, z, '#ffe0a0', 2.6]); S.push(circ(x, z, 0.55, 3)); }
  // the bridge, with lamps all along it, and stones crumbling off into the cloud
  B.box('#a8a4bc', 0, -0.35, -22, 4.2, 0.7, 19); B.box('#cfcade', 0, 0.01, -22, 4.2, 0.04, 19); B.box('#a8a4bc', 0, -0.35, -31, 7.2, 0.7, 4.4);
  for (let z = -30; z <= -14; z += 2) for (const sd of [-1, 1]) B.box('#8a86a0', sd * 2.1, 0.35, z, 0.16, 0.7, 0.16);
  for (const sd of [-1, 1]) B.box('#8a86a0', sd * 2.1, 0.72, -22, 0.12, 0.08, 17);
  for (const z of [-28, -22, -16]) for (const sd of [-1, 1]) { B.sph('#fff2c8', sd * 2.1, 0.95, z, 0.16, null, 8, { emissive: '#ffc860' }); lights.push([sd * 2.1, 1.0, z, '#ffe0a0', 1.6]); }
  for (let i = 0; i < 20; i++) { const z = -30 + R() * 17, sd = R() < 0.5 ? -1 : 1; B.add(G.box(), '#8a86a0', sd * (2.6 + R() * 3), -2 - R() * 10, z, 0.4 + R() * 0.6, 0.3 + R() * 0.4, 0.4 + R() * 0.6, R(), R(), R()); }
  for (let i = 0; i < 30; i++) { const a = R() * 6.283, d = 14 + R() * 10; B.add(G.box(), '#8a86a0', Math.sin(a) * d, -3 - R() * 14, Math.cos(a) * d, 0.5 + R(), 0.4 + R() * 0.5, 0.5 + R(), R(), R(), R()); }
  // a torii at the start of the bridge
  torii(B, 0, -29, 0, 1); S.push(circ(-1.6, -29, 0.25, 4), circ(1.6, -29, 0.25, 4));
  // the sea of cloud far below
  for (let i = 0; i < 90; i++) { const a = R() * 6.283, d = 30 + R() * 200; B.sph(i % 3 ? '#2a3466' : '#3a4480', Math.cos(a) * d, -40 - R() * 25, Math.sin(a) * d, 16 + R() * 22, 5, 8); }
  Z.static = B; Z.glows = lights;
  return Z;
}
/* ================= Chapter 5: The Shadow That Stayed ================= */
// Every place inside Master Jijo's old scroll is painted: warm paper underfoot, black ink for everything else, a red seal here and
// there. Popo-Jijo is the only colour in it. The blank paper between the islands is the void: step off and you fall through the page.
const INK = '#1c1a1e', INK2 = '#2c2a30', WASH = '#6a6670', WASH2 = '#9a96a0', PAPER = '#efe6d2', PAPER2 = '#e4d9c0', VERM = '#c63a28';
// an island of paper with a ragged brush outline round its edge
function inkIsle(B, R, x0, z0, x1, z1) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  B.box(PAPER2, cx, -0.6, cz, w, 1.2, d); B.box(PAPER, cx, 0.005, cz, w - 0.06, 0.02, d - 0.06);
  // the brush stroke round the rim: overlapping dabs that swell and thin like a real brush
  const rim = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]];
  for (const [a, b, c, e] of rim) { const L = Math.hypot(c - a, e - b), n = Math.max(3, Math.round(L / 0.55));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a + (c - a) * t, z = b + (e - b) * t, s = 0.11 + Math.sin(t * Math.PI) * 0.07 + R() * 0.05; B.add(G.box(), INK, x, 0.02, z, Math.abs(c - a) > 0.01 ? L / n * 1.15 : s * 2, 0.02, Math.abs(e - b) > 0.01 ? L / n * 1.15 : s * 2, 0, (R() - 0.5) * 0.06, 0); } }
  // ink drips down the paper cliff
  for (let i = 0; i < Math.round((w + d) * 0.5); i++) { const sd = R(); let x, z; if (sd < 0.25) { x = x0 + R() * w; z = z0 - 0.01; } else if (sd < 0.5) { x = x0 + R() * w; z = z1 + 0.01; } else if (sd < 0.75) { x = x0 - 0.01; z = z0 + R() * d; } else { x = x1 + 0.01; z = z0 + R() * d; }
    const h = 0.3 + R() * 0.9; B.box(INK2, x, -h / 2, z, 0.06 + R() * 0.06, h, 0.06 + R() * 0.06); }
}
// a mountain in ink wash: dark at the peak, fading into the paper below, the way a brush runs dry
function inkPeak(B, R, x, z, r, h, y0) {
  y0 = y0 || -14; B.cone(WASH2, x, y0 + h * 0.3, z, r, h * 0.6, 7, R() * 6); B.cone(WASH, x, y0 + h * 0.62, z, r * 0.62, h * 0.55, 7, R() * 6); B.cone(INK2, x, y0 + h * 0.86, z, r * 0.3, h * 0.32, 6, R() * 6);
}
// a pine in a few quick strokes: a crooked trunk and flat ink clouds of needles
function inkPine(B, R, x, z, s) {
  let px = x, pz = z, py = 0; for (let i = 0; i < 4; i++) { const nx = px + (R() - 0.5) * 0.4 * s, nz = pz + (R() - 0.5) * 0.4 * s, ny = py + 0.9 * s; B.add(G.cyl(6), INK, (px + nx) / 2, (py + ny) / 2, (pz + nz) / 2, 0.09 * s, 0.95 * s, 0.09 * s, (nz - pz) * 0.5, 0, -(nx - px) * 0.5); px = nx; pz = nz; py = ny; }
  for (let i = 0; i < 4; i++) { const a = R() * 6.283, d = (0.3 + R() * 0.6) * s, y = (1.6 + i * 0.6) * s; B.sph(i % 2 ? INK2 : INK, px + Math.cos(a) * d, y, pz + Math.sin(a) * d, (0.75 - i * 0.1) * s, 0.16 * s, 9); }
}
// a red paper lantern on an ink post: the light that throws Popo's shadow
function swapLantern(B, x, z, y) { B.cyl(INK, x, y / 2, z, 0.06, y, 6); B.box(INK, x, y + 0.02, z, 0.5, 0.05, 0.05); B.sph(VERM, x, y - 0.35, z, 0.32, 0.42, 10, { emissive: '#ff5a2a' }); B.cyl(INK, x, y - 0.02, z, 0.16, 0.06, 8); B.cyl(INK, x, y - 0.68, z, 0.14, 0.06, 8); }
// a red seal stamp, the painter's mark
function sealStamp(B, x, z, s, ry) { B.add(G.box(), VERM, x, 0.012, z, s, 0.01, s, 0, ry || 0, 0); B.add(G.box(), PAPER, x, 0.016, z, s * 0.62, 0.01, s * 0.12, 0, ry || 0, 0); B.add(G.box(), PAPER, x, 0.016, z, s * 0.12, 0.01, s * 0.62, 0, ry || 0, 0); }

function inkvale(F) {
  const Z = {
    id: 'inkvale', name: 'Inkwash Vale', jp: '墨の谷', song: 'inkvale', amb: 'ink', kill: 'void', ink: true,
    sky: { top: '#efe4cc', mid: '#f3ead8', bot: '#e9dcc2', fog: '#efe6d2', near: 26, far: 120 },
    light: { sky: '#fff6e6', ground: '#cfc4ae', hemi: 1.35, sun: '#fff2dc', sunI: 1.25, dir: [-0.35, 0.8, 0.45] },
    floors: [rect(-6, -34, 6, -22), rect(-5, -15.5, 5, -6), rect(8.5, -2, 16, 8), rect(-4, 13, 14, 24), rect(-2.4, 27, 2.4, 34.5)],
    solids: [], exits: [], npcs: [], enemies: [['crow', -2, -10], ['ink', 3, -9], ['fox', 12, 3], ['samurai', 6, 19], ['crow', 2, 17], ['ink', -1, 21]], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -31, 0], noLeap: true
  };
  const S = Z.solids, B = new Builder(), R = rng(5151), lights = [];
  for (const f of Z.floors) inkIsle(B, R, f.x0, f.z0, f.x1, f.z1);
  // the lanterns that throw Popo-Jijo's shadow across the blank paper (k: how far the shadow reaches for each step away from the light)
  Z.swapL = [{ id: 'L1', x: 0, z: -26, y: 2.6, k: 2.7, r: 6 }, { id: 'L2', x: -3.4, z: -14.2, y: 2.6, k: 2.4, r: 6.5 }, { id: 'L2b', x: 0, z: -10.2, y: 2.6, k: 2.2, r: 6.5 }, { id: 'L3', x: 12.2, z: -0.6, y: 3.0, k: 2.4, r: 6.5, swing: { ax: 'x', amp: 2.6, sp: 0.55 } }];
  for (const L of Z.swapL) { if (!L.swing) { swapLantern(B, L.x, L.z, L.y); S.push(circ(L.x, L.z, 0.2, 3)); } lights.push([L.x, L.y - 0.35, L.z, '#ff6a3a', 2.2]); }
  // the swinging lantern hangs from a tall ink gallows
  B.cyl(INK, 9.2, 2.1, -0.6, 0.1, 4.2, 6); B.cyl(INK, 15.2, 2.1, -0.6, 0.1, 4.2, 6); B.box(INK, 12.2, 4.2, -0.6, 6.4, 0.12, 0.12); S.push(circ(9.2, -0.6, 0.2, 4), circ(15.2, -0.6, 0.2, 4));
  // a wall of living ink on the second island: Popo can't pass it, but a shadow can
  Z.inkWall = { x: 0, z: -11.2, hw: 5, hd: 0.25 };
  S.push(box(0, -11.2, 5, 0.25, 3, 'inkwall'));
  // the start: a torii of two brush strokes, and the painter's sign
  { const x = 0, z = -28.5; for (const sd of [-1, 1]) { B.add(G.cyl(6), INK, x + sd * 1.7, 1.6, z, 0.13, 3.2, 0.13); S.push(circ(x + sd * 1.7, z, 0.2, 4)); } B.add(G.box(), INK, x, 3.25, z, 4.6, 0.22, 0.26, 0, 0, 0.03); B.add(G.box(), INK2, x, 2.7, z, 3.8, 0.12, 0.18); }
  Z.signs.push({ x: 3.6, z: -30.5, yaw: -Math.PI / 2, text: 'Inside Master Jijo\'s old scroll. Everything here is painted in ink... everything except Popo-Jijo.' });
  Z.signs.push({ x: -2.2, z: -23.2, yaw: 0, text: 'Stand in the red lantern\'s light. Your shadow stretches away from it. Where it falls on paper, you can Swap places with it.' });
  sealStamp(B, -4.2, -32.6, 0.9, 0.2); sealStamp(B, 13.8, 21.8, 0.8, -0.3);
  // the ink paintings that tell the shadow's story
  Z.inkMurals = [{ id: 'km1', x: -4.2, z: -14.6, ry: 0 }, { id: 'km2', x: 15.3, z: 6.5, ry: -Math.PI / 2 }, { id: 'km3', x: -3.3, z: 22.6, ry: Math.PI / 2 }];
  for (const m of Z.inkMurals) S.push(circ(m.x, m.z, 0.6, 3));
  // a hidden chest on the far corner of the third island, reached by the swinging lantern's shadow
  Z.chests.push({ id: 'ink1', x: 15.2, z: 7.2, yaw: Math.PI, reward: 'ramen' });
  // the painted bridge to the last island appears when its guards are gone
  Z.bridges.push({ flag: 'inkBridge', x0: -1.6, z0: 23.8, x1: 1.6, z1: 27.2 });
  // ink scenery round the islands: far mountains, pines on the rims, mist
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + R() * 0.3, d = 48 + R() * 30; inkPeak(B, R, Math.cos(a) * d, Math.sin(a) * d, 9 + R() * 9, 26 + R() * 22); }
  for (const [x, z, s] of [[-5, -33, 1.1], [5.2, -24, 0.9], [4.3, -7, 0.8], [15.4, -1.5, 0.9], [-3.4, 23.4, 1.0], [13.2, 14, 1.1], [-3.2, 14, 0.8]]) { inkPine(B, R, x, z, s); S.push(circ(x, z, 0.3, 3)); }
  for (let i = 0; i < 22; i++) { const x = -30 + R() * 60, z = -40 + R() * 80; if (Z.floors.some(f => x > f.x0 - 4 && x < f.x1 + 4 && z > f.z0 - 4 && z < f.z1 + 4)) continue; B.sph(R() < 0.5 ? WASH2 : '#b8b2a8', x, -6 - R() * 8, z, 3 + R() * 4, 0.6, 8); }
  Z.exits.push({ x0: -2.4, z0: 34, x1: 2.4, z1: 35.2, to: 'echoes', at: [0, -24, 0] });
  Z.exits.push({ x0: -6, z0: -35, x1: 6, z1: -34, to: 'village', at: [-2.6, -4.2, Math.PI] });
  Z.static = B; Z.glows = lights;
  return Z;
}

function echoes(F) {
  const Z = {
    id: 'echoes', name: 'Hall of Echoes', jp: '残響の間', song: 'inkvale', amb: 'ink', kill: 'void', ink: true,
    sky: { top: '#e2d6bc', mid: '#ece2cc', bot: '#ddd0b4', fog: '#e6dcc6', near: 22, far: 90 },
    light: { sky: '#fff2dc', ground: '#bfb39c', hemi: 1.25, sun: '#ffeccc', sunI: 1.15, dir: [0.3, 0.85, 0.3] },
    floors: [{ t: 'c', x: 0, z: 0, r: 13 }, rect(-2.2, -26.5, 2.2, -12.4), rect(-2.2, 12.4, 2.2, 26.5)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -24, 0], arena: { x: 0, z: 0, r: 12.4 }
  };
  const S = Z.solids, B = new Builder(), R = rng(6161), lights = [];
  B.cyl(PAPER2, 0, -0.6, 0, 13, 1.2, 64); B.cyl(PAPER, 0, 0.004, 0, 12.92, 0.02, 64);
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, s = 0.2 + Math.abs(Math.sin(i * 1.7)) * 0.12; B.add(G.box(), INK, Math.sin(a) * 12.9, 0.02, Math.cos(a) * 12.9, s, 0.02, 0.62, 0, a, 0); }
  // an enso on the floor, the brush circle with its open gap
  for (let i = 0; i < 70; i++) { const a = 0.35 + i / 70 * 5.7, w = 0.18 + Math.sin(i / 70 * Math.PI) * 0.22; B.add(G.box(), INK2, Math.sin(a) * 6.2, 0.015, Math.cos(a) * 6.2, w, 0.01, 0.62, 0, a, 0); }
  for (const z0 of [-26.5, 12.4]) { inkIsle(B, R, -2.2, z0, 2.2, z0 + 14.1); }
  // four alcoves round the hall, each with the ink painting of an old foe on a stone, and a seal ring to step into
  Z.echoes = [{ id: 'eEmber', kind: 'ember', name: 'Emberfang', a: -Math.PI / 2 - 0.55 }, { id: 'eStorm', kind: 'storm', name: 'Kurogumo', a: Math.PI / 2 + 0.55 }, { id: 'eWeave', kind: 'weave', name: 'Oboro', a: -0.6 }, { id: 'eStar', kind: 'star', name: 'Sora', a: 0.6 }];
  for (const e of Z.echoes) { e.x = Math.sin(e.a) * 10.6; e.z = Math.cos(e.a) * 10.6; e.ry = e.a + Math.PI;
    B.add(G.box(), INK2, Math.sin(e.a) * 12.1, 1.5, Math.cos(e.a) * 12.1, 2.6, 3.0, 0.3, 0, e.a, 0); B.add(G.box(), PAPER2, Math.sin(e.a) * 11.92, 1.55, Math.cos(e.a) * 11.92, 2.2, 2.5, 0.04, 0, e.a, 0);
    S.push(circ(Math.sin(e.a) * 12.1, Math.cos(e.a) * 12.1, 1.3, 3)); lights.push([e.x, 2.8, e.z, '#ff7040', 1.6]); }
  // pillars of ink round the rim
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.26; if (Z.echoes.some(e => Math.abs(Math.atan2(Math.sin(a - e.a), Math.cos(a - e.a))) < 0.4) || Math.abs(Math.cos(a)) > 0.92) continue; const x = Math.sin(a) * 12.4, z = Math.cos(a) * 12.4; B.cyl(INK, x, 2.2, z, 0.34, 4.4, 8); B.cyl(INK2, x, 4.45, z, 0.55, 0.14, 8); S.push(circ(x, z, 0.4, 4)); }
  Z.signs.push({ x: 2.9, z: -22.5, yaw: -Math.PI / 2, text: 'The Hall of Echoes. Four old foes, painted from the darkness the shadow held. Step into a red ring to face one.' });
  Z.gates.push({ flag: 'echoAll', x: 0, z: 12.6, hw: 2.4, hd: 0.35, h: 3, style: 'seal' });
  Z.gates.push({ flag: 'echoFight', invert: true, x: 0, z: -12.6, hw: 2.4, hd: 0.35, h: 3, style: 'veil' });
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, d = 40 + R() * 24; inkPeak(B, R, Math.cos(a) * d, Math.sin(a) * d, 10 + R() * 8, 30 + R() * 20); }
  Z.exits.push({ x0: -2.2, z0: -27, x1: 2.2, z1: -26.2, to: 'inkvale', at: [0, 32.5, Math.PI] });
  Z.exits.push({ x0: -2.2, z0: 26.2, x1: 2.2, z1: 27, to: 'kseal', at: [0, -30, 0], flag: 'echoAll' });
  Z.static = B; Z.glows = lights;
  return Z;
}

function kseal(F) {
  const clear = !!(F && F.ch5boss);
  const Z = {
    id: 'kseal', name: 'The Last Panel', jp: '最後の一枚', song: clear ? 'inkvale' : null, amb: 'ink', kill: 'void', ink: true,
    sky: { top: '#d8cbb0', mid: '#e8dcc2', bot: '#d4c6a8', fog: '#e2d6bc', near: 34, far: 160 },
    light: { sky: '#fff0d8', ground: '#b8aa90', hemi: 1.2, sun: '#ffe6c4', sunI: 1.2, dir: [0.2, 0.7, 0.68] },
    floors: [{ t: 'c', x: 0, z: 0, r: 15 }, rect(-2.2, -32.5, 2.2, -14.4)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -30, 0], arena: { x: 0, z: 0, r: 15 }
  };
  const S = Z.solids, B = new Builder(), R = rng(7171), lights = [];
  B.cyl(PAPER2, 0, -0.6, 0, 15, 1.2, 72); B.cyl(PAPER, 0, 0.004, 0, 14.92, 0.02, 72);
  for (let i = 0; i < 110; i++) { const a = i / 110 * 6.283, s = 0.22 + Math.abs(Math.sin(i * 2.3)) * 0.14; B.add(G.box(), INK, Math.sin(a) * 14.9, 0.02, Math.cos(a) * 14.9, s, 0.02, 0.66, 0, a, 0); }
  inkIsle(B, R, -2.2, -32.5, 2.2, -14.4);
  // the great red moon painted on the sky behind the arena, and the ink branch that crosses it
  { const moon = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshBasicMaterial({ color: '#d2442c', fog: false, toneMapped: false })); moon.position.set(0, 26, 95); moon.rotation.y = Math.PI; B.obj(moon);
    for (let i = 0; i < 9; i++) { const t = i / 8; B.add(G.cyl(6), INK, -40 + t * 46, 30 + Math.sin(t * 3) * 6 - t * 8, 90, 0.9 - t * 0.6, 7, 0.9 - t * 0.6, 0, 0, 1.2 + Math.sin(t * 4) * 0.3); } }
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, d = 46 + R() * 30; inkPeak(B, R, Math.cos(a) * d, Math.sin(a) * d, 10 + R() * 10, 30 + R() * 26); }
  // six stone lanterns round the rim: Hotaru can light them in the dark
  Z.kLamps = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + Math.PI / 6, x = Math.sin(a) * 13.4, z = Math.cos(a) * 13.4; if (z < -12) continue; Z.kLamps.push({ x, z }); B.cyl(INK, x, 0.6, z, 0.32, 1.2, 6); B.box(INK2, x, 1.3, z, 0.8, 0.5, 0.8); B.cone(INK, x, 1.75, z, 0.7, 0.45, 4, Math.PI / 4); S.push(circ(x, z, 0.5, 3)); lights.push([x, 1.35, z, '#ff7a4a', 2]); }
  Z.signs.push({ x: 2.9, z: -29.5, yaw: -Math.PI / 2, text: clear ? 'The last panel of the scroll. A painted moon, and two shadows that walked home together.' : 'The last panel of the scroll. Here the paper ends... and something large is waiting on it.' });
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -14.6, hw: 2.4, hd: 0.4, h: 3, style: 'veil' });
  Z.exits.push({ x0: -2.2, z0: -33, x1: 2.2, z1: -32.2, to: 'echoes', at: [0, 24.6, Math.PI] });
  Z.static = B; Z.glows = lights;
  return Z;
}

// the Lantern Festival: strings of paper lanterns across the plaza, stalls, and a scroll on a stand by the canal shrine
function villageFestival(Z, B, lights) {
  Object.assign(Z, { night: true, festival: true, song: 'festival', amb: 'festival', stars: true, fireflies: true,
    sky: { top: '#050616', mid: '#1a1640', bot: '#3a2450', fog: '#1a1530', near: 28, far: 95 },
    light: { sky: '#ffc8a0', ground: '#201830', hemi: 1.05, sun: '#ffb080', sunI: 0.55, dir: [-0.3, 0.8, 0.5] } });
  const cols = ['#ff6a3a', '#ffb040', '#ff4a6a', '#ffd060'];
  const strings = [[-9, 2, 9, 2], [-9, 12.5, 9, 12.5], [-9, 2, -9, 12.5], [9, 2, 9, 12.5], [-4, -3.5, 4, -3.5]];
  for (const [x0, z0, x1, z1] of strings) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.3);
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = 3.4 - Math.sin(t * Math.PI) * 0.6, c = cols[i % 4];
      B.sph(c, x, y, z, 0.2, 0.26, 8, { emissive: c }); if (i % 3 === 0) lights.push([x, y, z, c, 1.2]); }
    for (const [x, z] of [[x0, z0], [x1, z1]]) { B.cyl('#4a3224', x, 1.75, z, 0.08, 3.5, 6); Z.solids.push(circ(x, z, 0.15, 3)); } }
  // the scroll on its stand: Master Jijo's oldest painting
  B.box('#4a3224', -2.6, 0.45, -6.9, 1.4, 0.9, 0.5); B.cyl('#e9dcc0', -2.6, 1.0, -6.9, 0.12, 1.3, 10); B.add(G.cyl(10), '#e9dcc0', -2.6, 1.0, -6.9, 0.12, 1.3, 0.12, 0, 0, Math.PI / 2);
  B.box('#f2e8d2', -2.6, 1.3, -6.75, 1.2, 0.55, 0.02); B.box(VERM, -2.25, 1.15, -6.73, 0.14, 0.14, 0.01);
  Z.solids.push(box(-2.6, -6.9, 0.75, 0.3, 1.2)); Z.scroll = { x: -2.6, z: -6.9, use: [-2.6, -5.9] };
  lights.push([-2.6, 1.6, -6.4, '#ffd8a0', 1.4]);
  Z.festivalSign = true;
}

/* ================= Chapter 6: The Winter Bell ================= */
const clamp6 = (v, a, b) => v < a ? a : v > b ? b : v;
// the first night of winter comes early: snow over the whole village, and the brazier of the first flame by the elder's shrine
function villageWinter(Z, B, lights) {
  Object.assign(Z, { night: true, winter: true, snow: true, song: 'winter', amb: 'snow', stars: true,
    sky: { top: '#050918', mid: '#18264a', bot: '#4e5e86', fog: '#2e3a5a', near: 24, far: 88 },
    light: { sky: '#b8ccff', ground: '#3a4058', hemi: 1.1, sun: '#c8d8ff', sunI: 0.7, dir: [-0.3, 0.8, 0.5] } });
  // a blanket of early snow; the paths stay trodden
  B.add(new THREE.PlaneGeometry(59, 39.5), '#e9eff7', 0, 0.012, 9.75, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.add(new THREE.PlaneGeometry(59, 15.5), '#e9eff7', 0, 0.012, -21.75, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.add(new THREE.PlaneGeometry(258, 258), '#dfe6ef', 0, -0.035, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  const R = rng(66);
  for (let i = 0; i < 70; i++) { const x = -28 + R() * 56, z = -9 + R() * 38; if (Math.abs(x) < 3 || Math.hypot(x, z - 3) < 8) continue; B.sph('#f4f7fb', x, 0.02, z, 0.4 + R() * 0.9, 0.08 + R() * 0.08, 7); }
  // the brazier of the first flame, cold and dark until Popo brings the flame home
  B.cyl('#5a5a62', 0, 0.35, -3.4, 0.5, 0.7, 10); B.cyl('#3a3a42', 0, 0.78, -3.4, 0.78, 0.16, 14); B.cyl('#26262c', 0, 0.86, -3.4, 0.66, 0.04, 14);
  for (const a of [0, 2.1, 4.2]) B.add(G.cyl(6), '#3a3a42', Math.sin(a) * 0.56, 0.18, -3.4 + Math.cos(a) * 0.56, 0.07, 0.36, 0.07);
  B.cone('#f4f7fb', 0, 0.94, -3.4, 0.5, 0.12, 10);
  Z.solids.push(circ(0, -3.4, 0.85, 1.2)); Z.brazier = { x: 0, z: -3.4, y: 0.95 };
  Z.signs.push({ x: 1.6, z: -2.2, yaw: Math.PI, text: 'The brazier of the first flame. Every winter it is lit on the first night of snow, and the flame keeps the valley warm until spring.' });
  for (const x of [-14, -6, 9, 20]) lights.push([x, 1.4, -12, '#9fc0ff', 1.4]);
}

/* ---------- Wolfsnow Slope: the sled run down the mountain, with an avalanche close behind ---------- */
export const SLOPE = { len: 470, half: 5, x0: 5 * Math.sin(1) };
export function slopeAt(s) {
  const x = 9 * Math.sin(s * 0.018) + 5 * Math.sin(s * 0.041 + 1) - SLOPE.x0, y = -0.16 * s, z = s;
  let tx = 0.162 * Math.cos(s * 0.018) + 0.205 * Math.cos(s * 0.041 + 1), ty = -0.16, tz = 1; const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l;
  const rl = Math.hypot(tz, tx); return { x, y, z, tx, ty, tz, rx: tz / rl, rz: -tx / rl };
}
function slopePt(s, u, h) { const f = slopeAt(s); return [f.x + f.rx * u, f.y + (h || 0), f.z + f.rz * u]; }
function pineAt(B, x, y0, z, s, R) {
  B.cyl('#4a3426', x, y0 + 0.9 * s, z, 0.2 * s, 1.8 * s, 6);
  const c = ['#1f4a3e', '#24574a', '#2c6656'], L = [[2.2, 1.5, 2.2], [3.3, 1.15, 1.9], [4.3, 0.75, 1.5]];
  L.forEach(([y, r, h], i) => { B.cone(c[i], x, y0 + y * s, z, r * s * 0.72, h * s * 0.95, 7); B.cone('#f4f7fb', x, y0 + (y + h * 0.18) * s, z, r * s * 0.6, h * s * 0.62, 7, R() * 3); });
}
function snowpath() {
  const L = SLOPE.len, H = SLOPE.half;
  const Z = {
    id: 'snowpath', name: 'Wolfsnow Slope', jp: '狼雪の坂', song: 'sled', amb: 'snow', kill: 'void', snow: true, stars: true,
    sky: { top: '#071026', mid: '#24366a', bot: '#8a9cc4', fog: '#56679a', near: 40, far: 150 },
    light: { sky: '#cfdcff', ground: '#6a7290', hemi: 1.2, sun: '#d8e4ff', sunI: 1.0, dir: [-0.3, 0.7, -0.6] },
    floors: [rect(-7, -14, 7, 6)], solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -6, 0]
  };
  const B = new Builder(), R = rng(606), lights = [];
  // the run itself: a white ribbon down the mountain with banks either side
  { const pos = [], idx = [], us = [-H - 12, -H - 5, -H - 1.4, -H, -H * 0.5, 0, H * 0.5, H, H + 1.4, H + 5, H + 12], ds = 2;
    let rows = 0;
    for (let s = -24; s <= L + 30; s += ds, rows++) { const f = slopeAt(s);
      for (const u of us) { const e = Math.max(0, Math.abs(u) - H); pos.push(f.x + f.rx * u, f.y + e * 0.55 + (e > 6 ? (e - 6) * 0.7 : 0), f.z + f.rz * u); } }
    const W = us.length; for (let r = 0; r < rows - 1; r++) for (let c = 0; c < W - 1; c++) { const a = r * W + c, b = a + 1, d = a + W, e = d + 1; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); B.geo(g, '#eef3fa'); }
  // two blue grooves from earlier sleds, and lantern posts every so often
  for (let s = 0; s < L; s += 3) for (const u of [-1.1, 1.1]) { const [x, y, z] = slopePt(s, u, 0.012); const f = slopeAt(s); B.add(G.box(), '#d4dff0', x, y, z, 0.18, 0.01, 3.05, 0, Math.atan2(f.tx, f.tz), 0); }
  for (let s = 20; s < L; s += 26) for (const sd of [-1, 1]) { const [x, y, z] = slopePt(s, sd * (H + 1.0)); B.cyl('#4a3224', x, y + 0.9, z, 0.07, 1.8, 6); B.sph('#ffcf8a', x, y + 1.9, z, 0.18, 0.22, 8, { emissive: '#ff9a40' }); B.cone('#f4f7fb', x, y + 2.12, z, 0.24, 0.12, 6); if ((s / 26 | 0) % 2 === 0) lights.push([x, y + 1.9, z, '#ffb060', 1.5]); }
  // the forest either side, and the rocks and pines and ice ridges on the run
  for (let s = -20; s < L + 20; s += 3.2) for (const sd of [-1, 1]) { if (R() < 0.35) continue; const u = sd * (H + 2.6 + R() * 11), [x, y, z] = slopePt(s, u); const e = Math.abs(u) - H; pineAt(B, x, y + e * 0.55 + (e > 6 ? (e - 6) * 0.7 : 0) - 0.1, z, 1.0 + R() * 0.9, R); }
  const obs = [], coins = [], checks = [0, 160, 320];
  const clearAt = s => checks.some(c => s > c - 6 && s < c + 18);
  let s = 34, n = 0;
  while (s < L - 16) {
    if (clearAt(s)) { s += 10; continue; }
    n++;
    if (n % 6 === 0) { obs.push({ k: 'ridge', s, u: 0 }); const [x, y, z] = slopePt(s, 0); const f = slopeAt(s); B.add(G.box(), '#bfe2f4', x, y + 0.25, z, H * 2 + 1.5, 0.5, 0.6, 0.2, Math.atan2(f.tx, f.tz), 0, { emissive: '#3a6a8a' }); B.add(G.box(), '#f4f7fb', x, y + 0.52, z, H * 2 + 1.4, 0.08, 0.5, 0, Math.atan2(f.tx, f.tz), 0); s += 16; continue; }
    const k = R() < 0.55 ? 'rock' : 'pine', u = (R() * 2 - 1) * (H - 1.4); obs.push({ k, s, u });
    const [x, y, z] = slopePt(s, u);
    if (k === 'rock') { B.sph('#7d8596', x, y + 0.35, z, 1.0, 0.7, 7); B.sph('#f4f7fb', x, y + 0.72, z, 0.8, 0.3, 7); }
    else pineAt(B, x, y - 0.05, z, 0.85 + R() * 0.4, R);
    if (R() < 0.45) { const u2 = clamp6(-u + (R() - 0.5) * 2, -(H - 1.4), H - 1.4), s2 = s + 4 + R() * 3, k2 = R() < 0.6 ? 'rock' : 'pine'; obs.push({ k: k2, s: s2, u: u2 }); const p2 = slopePt(s2, u2); if (k2 === 'rock') { B.sph('#7d8596', p2[0], p2[1] + 0.35, p2[2], 1.0, 0.7, 7); B.sph('#f4f7fb', p2[0], p2[1] + 0.72, p2[2], 0.8, 0.3, 7); } else pineAt(B, p2[0], p2[1] - 0.05, p2[2], 0.9, R); }
    // a little row of lantern coins in the safe lane
    if (R() < 0.6) { const cu = clamp6(u > 0 ? u - 3 : u + 3, -(H - 1), H - 1); for (let j = 0; j < 4; j++) coins.push({ s: s - 8 + j * 1.6, u: cu }); }
    s += 9 + R() * 8;
  }
  // the checkpoint lanterns: tall stone lanterns either side of the run
  for (const c of checks.slice(1)) for (const sd of [-1, 1]) { const [x, y, z] = slopePt(c, sd * (H + 0.6)); B.cyl('#8a8f99', x, y + 0.8, z, 0.3, 1.6, 6); B.box('#6a6e78', x, y + 1.85, z, 0.8, 0.6, 0.8); B.cone('#f4f7fb', x, y + 2.35, z, 0.7, 0.4, 4, Math.PI / 4); lights.push([x, y + 1.85, z, '#9fd0ff', 2.2]); }
  // the end of the run: a snowy torii over a ramp, and the mouth of the ice cave beyond
  { const [x, y, z] = slopePt(L, 0), f = slopeAt(L), ry = Math.atan2(f.tx, f.tz);
    for (const sd of [-1, 1]) { const p = slopePt(L, sd * 3.2); B.cyl('#b8402e', p[0], p[1] + 2.2, p[2], 0.22, 4.4, 8); }
    B.add(G.box(), '#b8402e', x, y + 4.3, z, 7.6, 0.35, 0.5, 0, ry, 0); B.add(G.box(), '#2a2a30', x, y + 4.65, z, 8.4, 0.25, 0.7, 0, ry, 0); B.add(G.box(), '#f4f7fb', x, y + 4.85, z, 8.4, 0.18, 0.7, 0, ry, 0);
    const e = slopePt(L + 26, 0); B.sph('#8fa6c0', e[0], e[1] + 6, e[2] + 8, 16, 11, 9); B.sph('#1a2a3a', e[0], e[1] + 2.4, e[2] - 4.5, 5, 4, 10); B.sph('#f4f7fb', e[0], e[1] + 14, e[2] + 8, 13, 4, 9); lights.push([e[0], e[1] + 2, e[2] - 4, '#7fd8ff', 4]); }
  // the start: a little shelf of snow under the pass, where Kazane's sled waits
  B.add(new THREE.PlaneGeometry(16, 22), '#eef3fa', 0, 0.0, -4, 1, 1, 1, -Math.PI / 2, 0, 0);
  for (const [x, z] of [[-4.5, -9], [4.5, -9], [-5, -2], [5, -2]]) { pineAt(B, x, 0, z, 1.1, R); }
  // the white mountains all round, and Kumogami far behind
  farPeak(B, 140, -80, 160, 70, 150, 3, '#4a4e60', '#dfe6ef', '#3a4460', 0.45);
  farPeak(B, -150, -90, 280, 80, 170, 8, '#4a4e60', '#dfe6ef', '#3a4460', 0.45);
  farPeak(B, 130, -110, 420, 90, 160, 13, '#4a4e60', '#dfe6ef', '#3a4460', 0.45);
  farPeak(B, -40, -120, 640, 140, 210, 17, '#4a4e60', '#dfe6ef', '#3a4460', 0.45);
  farPeak(B, 0, 0, -200, 100, 200, 5, '#4a4e60', '#dfe6ef', '#3a4460', 0.5);
  Z.sled = { obs, coins, checks, len: L, half: H };
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ---------- the Ice Mirror Cave: three ice mirrors carry a beam of the northern lights to the frozen gate ---------- */
function frostcave(F) {
  const open = !!(F && F.ch6cave);
  const Z = {
    id: 'frostcave', name: 'Ice Mirror Cave', jp: '氷鏡の洞', song: 'winter', amb: 'cave', kill: 'void', snow: false, cave: true,
    sky: { top: '#02040a', mid: '#0a1426', bot: '#16304a', fog: '#0c1a2c', near: 20, far: 70 },
    light: { sky: '#8fd0ff', ground: '#1a2a40', hemi: 1.0, sun: '#a8e0ff', sunI: 0.8, dir: [0.3, 0.9, 0.2] },
    floors: [rect(-14, -16, 14, 16), rect(-2.2, -21, 2.2, -16), rect(-2.2, 16, 2.2, 23), rect(10, -13, 14.5, -7)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -18.5, 0]
  };
  const S = Z.solids, B = new Builder(), R = rng(818), lights = [];
  // the walls of ice, the floor of frozen water
  S.push(box(-15, 0, 1, 17, 9), box(15, -15.5, 1, 1.5, 9), box(15, 4.5, 1, 11.5, 9), box(-8.6, -16.6, 6.4, 0.6, 9), box(8.6, -16.6, 6.4, 0.6, 9), box(-8.6, 16.6, 6.4, 0.6, 9), box(8.6, 16.6, 6.4, 0.6, 9),
    box(-2.8, -18.8, 0.5, 2.4, 9), box(2.8, -18.8, 0.5, 2.4, 9), box(-2.8, 19.8, 0.5, 3.4, 9), box(2.8, 19.8, 0.5, 3.4, 9), box(12.2, -13.6, 2.6, 0.5, 9), box(12.2, -6.4, 2.6, 0.5, 9), box(15.2, -10, 0.5, 4, 9));
  B.add(new THREE.PlaneGeometry(29, 33), '#9ec4da', 0, 0, 0, 1, 1, 1, -Math.PI / 2, 0, 0, { emissive: '#0e2a3c' });
  B.add(new THREE.PlaneGeometry(4.4, 6), '#bcd6e6', 0, 0.002, -18.5, 1, 1, 1, -Math.PI / 2, 0, 0); B.add(new THREE.PlaneGeometry(4.4, 7), '#bcd6e6', 0, 0.002, 19.5, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.add(new THREE.PlaneGeometry(4.5, 6), '#bcd6e6', 12.25, 0.002, -10, 1, 1, 1, -Math.PI / 2, 0, 0);
  const wall = (x, z, w, d, h) => { B.box('#5f8eaa', x, h / 2, z, w, h, d, 0, { emissive: '#0a2234' }); for (let i = 0; i < Math.max(w, d) / 1.4; i++) { const t = (i + 0.5) / (Math.max(w, d) / 1.4) - 0.5; const px = x + (w > d ? t * w : 0), pz = z + (w > d ? 0 : t * d); B.add(G.cone(5), '#bfe6f6', px + (R() - 0.5) * 0.4, h * (0.3 + R() * 0.5), pz + (R() - 0.5) * 0.4, 0.4 + R() * 0.6, 2 + R() * 3, 0.4 + R() * 0.6, 0, R() * 3, 0, { emissive: '#1c4a66' }); } };
  wall(-15, 0, 2, 34, 9); wall(15, -15.5, 2, 3, 9); wall(15, 4.5, 2, 23, 9); wall(-8.6, -16.6, 12.8, 1.2, 9); wall(8.6, -16.6, 12.8, 1.2, 9); wall(-8.6, 16.6, 12.8, 1.2, 9); wall(8.6, 16.6, 12.8, 1.2, 9);
  wall(12.2, -13.6, 5.2, 1, 7); wall(12.2, -6.4, 5.2, 1, 7); wall(15.2, -10, 1, 8, 7);
  // icicles hanging from the top of the walls, crystals glowing on the floor
  for (let i = 0; i < 70; i++) { const a = R(), side = i % 4; let x, z; if (side === 0) { x = -13.8; z = -15 + a * 30; } else if (side === 1) { x = 13.8; z = -2 + a * 16; } else if (side === 2) { x = -14 + a * 28; z = 15.4; } else { x = -14 + a * 28; z = -15.4; } if (Math.abs(x) < 3 && Math.abs(z) > 14) continue; B.add(G.cone(5), '#d8f2ff', x, 7.6, z, 0.18 + R() * 0.2, 1.4 + R() * 2.4, 0.18 + R() * 0.2, Math.PI, 0, 0, { emissive: '#2a5a7a' }); }
  for (const [x, z, c] of [[-12.4, 12.6, '#7fe0ff'], [12.6, 13.4, '#b0a0ff'], [-12.6, -13.6, '#7fe0ff'], [9, -14.4, '#9ff0d8'], [-7, 14.2, '#9ff0d8'], [13.4, -11.8, '#ffd08a']]) {
    for (let j = 0; j < 5; j++) B.add(G.cone(5), c, x + (R() - 0.5) * 1.2, 0.5 + R() * 0.5, z + (R() - 0.5) * 1.2, 0.18 + R() * 0.12, 1 + R() * 1.4, 0.18 + R() * 0.12, (R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5, { emissive: c }); lights.push([x, 1.2, z, c, 2.6]); }
  // the crack in the roof where the northern lights pour in, and the beam's stone
  B.box('#2a4a60', -12.6, 0.6, -4, 1.4, 1.2, 1.4); B.cyl('#a8f0ff', -12.6, 1.3, -4, 0.45, 0.2, 10, { emissive: '#40c0e0' });
  // the three ice mirrors on their stone feet (the mirrors themselves turn, so they are built in the game)
  Z.mirrors = [{ id: 'm1', x: 6, z: -4, st: 0, want: 1 }, { id: 'm2', x: 6, z: 9, st: 1, want: 0 }, { id: 'm3', x: 0, z: 9, st: 0, want: 1 }];
  for (const m of Z.mirrors) { B.cyl('#5a6a7a', m.x, 0.2, m.z, 0.75, 0.4, 10); S.push(circ(m.x, m.z, 0.85, 3)); }
  Z.beam = { x: -12.6, z: -4, dx: 1, dz: 0, y: 1.3 };
  // an icicle curtain hangs across the beam's path, and another hides a little alcove; a big enough bark shakes them down
  Z.icicles = [{ id: 'ic1', x0: 4.2, z0: 3.0, x1: 7.8, z1: 3.0 }, { id: 'ic2', x0: 10.3, z0: -12.9, x1: 10.3, z1: -7.1 }];
  for (const c of Z.icicles) if (!(F && F[c.id])) { const minx = Math.min(c.x0, c.x1), maxx = Math.max(c.x0, c.x1), minz = Math.min(c.z0, c.z1), maxz = Math.max(c.z0, c.z1); S.push(Object.assign(box((minx + maxx) / 2, (minz + maxz) / 2, Math.max(0.3, (maxx - minx) / 2), Math.max(0.3, (maxz - minz) / 2), 6), { tag: c.id })); }
  // the frozen gate, sealed in ice until the beam reaches its crystal
  B.box('#3a5a74', -2.6, 3, 16.6, 0.7, 6, 1.2); B.box('#3a5a74', 2.6, 3, 16.6, 0.7, 6, 1.2); B.box('#3a5a74', 0, 6.2, 16.6, 6, 0.6, 1.2);
  B.sph('#c8f4ff', 0, 5.2, 16.0, 0.55, 0.55, 10, { emissive: '#2a7a9a' }); Z.gateGem = { x: 0, y: 5.2, z: 16.0 };
  Z.gates.push({ flag: 'ch6cave', x: 0, z: 16.6, hw: 2.2, hd: 0.5, h: 5.6, style: 'ice' });
  Z.exits.push({ x0: -2.2, z0: -21.5, x1: 2.2, z1: -20.6, to: 'pass', at: [-6.4, -2.6, Math.PI] }, { x0: -2.2, z0: 22.4, x1: 2.2, z1: 23.4, to: 'aurora', at: [0, -30, 0], flag: 'ch6cave' });
  Z.chests.push({ id: 'icecache', x: 13.4, z: -10, yaw: -Math.PI / 2, item: 'cache' });
  Z.enemies.push(['wisp', -6, 4, { ice: true }], ['wisp', 8, -10, { ice: true }], ['wisp', -4, 12, { ice: true }]);
  Z.signs.push({ x: -10.6, z: -5.6, yaw: Math.PI / 2, text: 'The northern lights pour in through a crack in the roof. Old monks turned these ice mirrors to carry the light to the gate.' });
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ---------- Aurora Peak: the very top of the north mountain, the Winter Bell, and the great wolf asleep round the stolen flame ---------- */
function aurora(F) {
  const done = !!(F && F.ch6boss);
  const Z = {
    id: 'aurora', name: 'Aurora Peak', jp: '極光の峰', song: done ? 'winter' : null, amb: 'snow', kill: 'void', snow: true, stars: true,
    sky: { top: '#020614', mid: '#0c2040', bot: '#2a5a7a', fog: '#1a3048', near: 34, far: 140 },
    light: { sky: '#bfe8ff', ground: '#2a3a50', hemi: 1.15, sun: '#b8f0e0', sunI: 0.9, dir: [0.1, 0.75, 0.65] },
    floors: [{ t: 'c', x: 0, z: 0, r: 15 }, rect(-2.2, -32.5, 2.2, -14.4)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -30, 0], arena: { x: 0, z: 0, r: 15 }
  };
  const S = Z.solids, B = new Builder(), R = rng(9393), lights = [];
  B.cyl('#dfe8f2', 0, -1.5, 0, 15, 3, 64); B.cyl('#eef3fa', 0, 0.004, 0, 14.92, 0.02, 64);
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283; iceRock(B, Math.sin(a) * (15.4 + R() * 1.2), Math.cos(a) * (15.4 + R() * 1.2), 0.7 + R() * 0.9, R); }
  // the path up from the cave
  B.box('#dfe8f2', 0, -0.5, -23.4, 4.4, 1, 18.2); B.box('#eef3fa', 0, 0.005, -23.4, 4.2, 0.01, 18.2);
  for (const z of [-30, -25, -20]) for (const x of [-2.9, 2.9]) { snowLantern(B, x, z, lights, 0.8); S.push(circ(x, z, 0.35, 2)); }
  // the Winter Bell in its frame on the north edge
  B.cyl('#4a3224', -2.4, 2.6, 12.8, 0.24, 5.2, 8); B.cyl('#4a3224', 2.4, 2.6, 12.8, 0.24, 5.2, 8); B.box('#5a3a26', 0, 5.3, 12.8, 6.2, 0.4, 0.6); B.box('#2a2a30', 0, 5.75, 12.8, 7.2, 0.3, 1.1); B.box('#f4f7fb', 0, 5.95, 12.8, 7.2, 0.18, 1.1);
  B.box('#7a7f88', 0, 0.2, 12.8, 3.2, 0.4, 2.0); S.push(circ(-2.4, 12.8, 0.3, 6), circ(2.4, 12.8, 0.3, 6), box(0, 12.8, 1.6, 1.0, 1.0));
  Z.winterBell = { x: 0, y: 3.4, z: 12.8 };
  // far below, the whole snowy valley; above, the northern lights (drawn in the game)
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, d = 60 + R() * 40; farPeak(B, Math.cos(a) * d, -40 - R() * 30, Math.sin(a) * d, 18 + R() * 16, 50 + R() * 40, i, '#4a4e60', '#dfe6ef', '#2a3a58', 0.4); }
  B.geo(mountainRing(110, 230, 30, 23, 9), '#c8d4e4');
  Z.signs.push({ x: 2.9, z: -28.5, yaw: -Math.PI / 2, text: done ? 'Aurora Peak. The Winter Bell hangs here, and now it rings every first night of snow.' : 'Aurora Peak. The Winter Bell has not rung in a long time. Something very big is breathing up there.' });
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -14.6, hw: 2.4, hd: 0.4, h: 3, style: 'ice' });
  Z.exits.push({ x0: -2.2, z0: -33, x1: 2.2, z1: -32.2, to: 'frostcave', at: [0, 20.5, Math.PI] });
  Z.static = B; Z.glows = lights;
  return Z;
}

const angd = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

const lerp = (a, b, t) => a + (b - a) * t;

/* ---- Chapter 7: the Hundred Steps. One stone stair climbs from the village to the Moon Shrine, and each of its six landings
   remembers one road Popo-Jijo has walked. Every landing is built on its own (F.c7at says which): the stair rises ahead to
   the next landing and falls away behind to the last, so climbing them feels like one long walk up into the sky. ---- */
/* Version 48.2: every stair Popo can walk on records its steps here while its zone is built (the game reads them as Z.ramps),
   so Popo stands on each step instead of sinking into the stair or floating over it */
export const RAMPQ = [];
export function rampAdd(x0, x1, z0, dir, y0, n, rise, run) { RAMPQ.push({ x0, x1, z0, dir, y0, n, rise: rise || 0.26, run: run || 0.52 }); }
export const STEPS = [
  { name: 'Landing of Ash', jp: '灰の段', sky: { top: '#3a2f5a', mid: '#e07a5a', bot: '#ffc890', fog: '#d89078' }, ground: '#b8a88a', stone: '#9a8f86', tint: '#ffb070', petal: '#ffd0dc' },
  { name: 'Landing of Storms', jp: '嵐の段', sky: { top: '#26314c', mid: '#71829f', bot: '#c2cbd8', fog: '#93a0b4' }, ground: '#a6ab9e', stone: '#8a8f99', tint: '#b8c8ff', petal: '#f2e4ee' },
  { name: 'Landing of the Moon', jp: '月の段', sky: { top: '#060a1c', mid: '#18224a', bot: '#3a4a7a', fog: '#1a2240' }, ground: '#7c8296', stone: '#6e7488', tint: '#9fb4ff', petal: '#e8e0ff', night: true },
  { name: 'Landing of Stars', jp: '星の段', sky: { top: '#0a0620', mid: '#2a1a50', bot: '#6a4a8a', fog: '#30204a' }, ground: '#857c96', stone: '#776e8c', tint: '#ffe6a8', petal: '#ffe6f6', night: true },
  { name: 'Landing of Shadows', jp: '影の段', sky: { top: '#2a2430', mid: '#8a6a6a', bot: '#e8d0b0', fog: '#b09a8a' }, ground: '#c8b8a0', stone: '#9a9088', tint: '#ffd8b0', petal: '#f6dcd6' },
  { name: 'Landing of Snow', jp: '雪の段', sky: { top: '#5a7aa8', mid: '#b8cce0', bot: '#eef2f8', fog: '#c8d4e4' }, ground: '#e9eff7', stone: '#a8b0bc', tint: '#d8e8ff', petal: '#ffffff', snow: true },
  { name: 'The Moon Shrine', jp: '月の社', sky: { top: '#2a3a7a', mid: '#f0a070', bot: '#ffe0a8', fog: '#f0b890' }, ground: '#c8b48e', stone: '#a89a88', tint: '#ffd890', petal: '#ffd6e2' }
];
function steps(F) {
  const i = Math.max(0, Math.min(6, (F && F.c7at) | 0)), L = STEPS[i], top = i === 6, R = rng(7100 + i * 31), lights = [];
  const RAD = top ? 10.5 : 8, done = !!(F && F['c7d' + i]);
  const Z = {
    id: 'steps', c7i: i, name: L.name, jp: L.jp, song: 'steps', amb: L.snow ? 'snow' : 'heights', kill: 'void', snow: !!L.snow, stars: !!L.night, night: !!L.night,
    sky: Object.assign({ near: 30, far: 120 }, L.sky),
    light: { sky: L.night ? '#9fb0e8' : '#ffe8d0', ground: L.night ? '#1a1c30' : '#6a5a6a', hemi: L.night ? 1.0 : 1.2, sun: L.tint, sunI: L.night ? 0.7 : 1.25, dir: [-0.4, 0.62, 0.45] },
    floors: [{ t: 'c', x: 0, z: 0, r: RAD }, rect(-1.8, -RAD - 3.2, 1.8, -RAD + 0.6)].concat(top ? [] : [rect(-1.8, RAD - 0.6, 1.8, RAD + 3.2)]),
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -RAD - 1.8, 0], arena: top ? { x: 0, z: 0, r: RAD - 0.5 } : null
  };
  const S = Z.solids, B = new Builder();
  // the landing: a disc of old paving, its rim of stones, moss and fallen petals
  B.cyl(L.stone, 0, -1.6, 0, RAD + 0.4, 3.2, 64); B.cyl(L.ground, 0, 0.004, 0, RAD, 0.02, 64);
  for (let k = 0; k < 3; k++) B.cyl(k % 2 ? L.ground : L.stone, 0, 0.008 + k * 0.001, 0, RAD * (0.82 - k * 0.27), 0.012, 48);
  const gap = a => { const s = Math.sin(a), c = Math.cos(a); return Math.abs(s) < 2.4 / RAD && (c < 0 || !top); };
  for (let k = 0; k < 56; k++) { const a = k / 56 * 6.283, x = Math.sin(a) * (RAD + 0.15), z = Math.cos(a) * (RAD + 0.15); if (gap(a)) continue;
    B.box(L.stone, x, 0.32, z, 0.9, 0.64, 0.5, a); if (k % 4 === 0) { B.box('#6e6a66', x, 0.78, z, 0.26, 0.3, 0.26, a); } S.push(circ(x * 0.99, z * 0.99, 0.55, 1)); }
  for (let k = 0; k < (L.snow ? 0 : 90); k++) { const a = R() * 6.283, r = Math.sqrt(R()) * (RAD - 0.4); B.box(L.petal, Math.sin(a) * r, 0.016, Math.cos(a) * r, 0.12, 0.01, 0.08, R() * 6); }
  for (let k = 0; k < 26; k++) { const a = R() * 6.283, r = RAD - 0.6 - R() * 1.2; if (gap(a)) continue; B.sph(L.snow ? '#f4f7fb' : '#6f9a5a', Math.sin(a) * r, 0.05, Math.cos(a) * r, 0.25 + R() * 0.25, 0.08, 6); }
  // cherry trees and stone lanterns stand round the landing
  for (const [x, z, s] of [[-RAD + 1.6, 2.6, 0.95], [RAD - 1.6, 3.6, 0.85], [-RAD + 2.1, -3.8, 0.8]]) { if (L.snow) { pine(B, x, z, s * 1.1, false); B.cone('#f4f7fb', x, 3.2 * s, z, 0.9 * s, 0.7 * s, 8); } else cherry(B, x, z, s, R); S.push(circ(x, z, 0.4 * s + 0.1, 5)); }
  for (const [x, z] of [[-2.9, -RAD + 1.4], [2.9, -RAD + 1.4]].concat(top ? [] : [[-2.9, RAD - 1.4], [2.9, RAD - 1.4]])) { (L.snow ? snowLantern : stoneLantern)(B, x, z, lights, 0.9); S.push(circ(x, z, 0.36, 2)); }
  // the stair down, back the way Popo came, into the mist
  const stair = (dir, n, y0, z0, w) => { rampAdd(-w / 2, w / 2, z0, dir, y0, n); for (let k = 0; k < n; k++) { const y = y0 + dir * k * 0.26, z = z0 + dir * k * 0.52; B.box(L.stone, 0, y - 0.6, z, w, 1.2, 0.56); B.box(k % 2 ? L.ground : '#b0a698', 0, y + 0.005, z - dir * 0.22, w - 0.1, 0.01, 0.1);
      if (k % 2 === 0) for (const s of [-1, 1]) B.box('#7a6e66', s * (w / 2 + 0.14), y + 0.35, z, 0.22, 0.7, 0.56); if (k % 10 === 5) for (const s of [-1, 1]) { stoneLantern(B, s * (w / 2 + 0.9), z, lights, 0.75); B.box(L.stone, s * (w / 2 + 0.9), y - 0.9, z, 1.1, 1.8, 1.1); } } };
  stair(-1, 40, -0.26, -RAD - 0.3, 3.6);
  torii(B, 0, -RAD - 1.0, 0, 0.95); S.push(circ(-1.52, -RAD - 1.0, 0.25, 4), circ(1.52, -RAD - 1.0, 0.25, 4));
  // and the stair up, to the landing above, its lanterns already lit
  if (!top) {
    stair(1, 40, 0.0, RAD + 0.3, 3.6);
    const ty = 40 * 0.26, tz = RAD + 0.3 + 40 * 0.52 + 7.4, N = STEPS[i + 1];
    B.cyl(N.stone, 0, ty - 1.6, tz, 8.4, 3.2, 48); B.cyl(N.ground, 0, ty + 0.004, tz, 8, 0.02, 48);
    torii(B, 0, tz - 8.2, 0, 1.0);
    for (const x of [-3.2, 3.2]) { stoneLantern(B, x, tz - 6.8, null, 0.9); B.box(N.stone, x, ty - 0.01, tz - 6.8, 0.01, 0.01, 0.01); }
    for (const x of [-3.2, 3.2]) lights.push([x, ty + 1.3, tz - 6.8, '#ffb870', 3.2, 1]);
    if (i + 1 === 6) shrineHall(B, 0, ty, tz + 4, 1); else { if (N.snow) pine(B, -4.5, tz + 1, 1.2, false); else cherry(B, -4.5, tz + 1, 1.1, R); }
    for (const s of [-1, 1]) B.box(L.stone, s * 1.3, 0.5, RAD + 0.2, 0.4, 1, 0.4);
  } else {
    // the Moon Shrine itself, with the great round window that the moon rises through
    shrineHall(B, 0, 0, RAD + 5.5, 1.25); S.push(box(0, RAD + 5.5, 7.2, 3.4, 6));
    B.cyl('#e9e2d0', 0, 0.01, 0, 3.0, 0.01, 40); B.cyl(L.stone, 0, 0.012, 0, 2.6, 0.012, 40);
  }
  // the memory lantern of this landing: lit once its trial is done (the game brightens it)
  if (!top) { B.box(L.stone, 0, 0.25, 4.6, 1.6, 0.5, 1.6); B.box('#7a6e66', 0, 0.62, 4.6, 1.2, 0.24, 1.2); S.push(box(0, 4.6, 0.85, 0.85, 2.6)); Z.memLamp = { x: 0, z: 4.6, y: 1.9 };
    Z.signs.push({ x: 3.2, z: 4.9, yaw: Math.PI, tablet: true, text: L.name + '. ' + ['The first road: the ash dragon on Ember Peak, and a little ninja who would not run.', 'The second road: the storm over Mount Kumogami, and the Wind Bell that rang it away.', 'The third road: the night the moon did not rise, and the firefly who lit the way.', 'The fourth road: the stars that fell like rain, and the lost star who only wanted to go home.', 'The fifth road: the festival, and the shadow who stayed because it was lonely.', 'The sixth road: the first snow, the Winter Bell, and the wolf who waited alone.'][i] }); }
  else Z.signs.push({ x: 4.2, z: RAD - 2.6, yaw: Math.PI, tablet: true, text: 'The Moon Shrine. Every hundred years, one who has walked all the roads of the valley climbs here, and is named its guardian.' });
  // far below, the valley; around, the mountains; a little higher each landing
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + i * 0.2, d = 70 + R() * 40; farPeak(B, Math.cos(a) * d, -46 - R() * 20 - i * 3, Math.sin(a) * d, 16 + R() * 14, 46 + R() * 30, k + i * 3, L.night ? '#2a2e48' : '#6a6680', L.snow ? '#f4f7fb' : '#e6e2ee', L.sky.fog, 0.45); }
  B.geo(mountainRing(110, 230, 26, 41 + i, 7), L.night ? '#22264a' : '#7a7496');
  // ways on: back down, and (once the landing's memory is lit) on up
  if (i === 0) Z.exits.push({ x0: -1.8, z0: -RAD - 3.4, x1: 1.8, z1: -RAD - 2.6, to: 'village', at: [16, 27.6, Math.PI] });
  else Z.exits.push({ x0: -1.8, z0: -RAD - 3.4, x1: 1.8, z1: -RAD - 2.6, to: 'steps', at: [0, (i - 1 === 6 ? 10.5 : 8) + 1.6, Math.PI], c7at: i - 1 });
  if (!top) { Z.exits.push({ x0: -1.8, z0: RAD + 2.6, x1: 1.8, z1: RAD + 3.4, to: 'steps', at: [0, -(i + 1 === 6 ? 10.5 : 8) - 1.6, 0], c7at: i + 1, flag: 'c7d' + i });
    Z.gates.push({ flag: 'c7d' + i, x: 0, z: RAD + 0.9, hw: 1.9, hd: 0.4, h: 2.6, style: 'seal' }); }
  if (top) Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -RAD + 0.2, hw: 1.9, hd: 0.4, h: 2.6, style: 'seal' });
  Z.static = B; Z.glows = lights;
  return Z;
}
function shrineHall(B, x, y, z, s) {
  B.box('#8a8078', x, y + 0.4 * s, z, 15 * s, 0.8 * s, 7 * s); B.box('#9a9088', x, y + 0.85 * s, z, 14 * s, 0.1 * s, 6.4 * s);
  for (const px of [-6, -3, 0, 3, 6]) for (const pz of [-2.6, 2.6]) B.cyl('#b0322a', x + px * s, y + 3.2 * s, z + pz * s, 0.24 * s, 4.8 * s, 8);
  B.box('#f2ead8', x, y + 3.0 * s, z + 2.5 * s, 12.4 * s, 4.0 * s, 0.2 * s);
  B.box('#2a2226', x, y + 6.0 * s, z, 16.6 * s, 0.5 * s, 8.6 * s); B.cone('#2a2a34', x, y + 7.6 * s, z, 9.6 * s, 2.8 * s, 4, Math.PI / 4); B.box('#d0a040', x, y + 9.1 * s, z, 6 * s, 0.24 * s, 0.4 * s);
  // the round moon window, open to the sky
  B.cyl('#fff2c8', x, y + 3.4 * s, z - 2.6 * s, 1.6 * s, 0.05 * s, 32, { emissive: '#ffd890' });
  B.box('#c8b48e', x, y + 0.2 * s, z - 4.2 * s, 5 * s, 0.4 * s, 1.8 * s);
}

/* Chapter 8: Sasanami, a river town on stilts beyond the mountains. A slow river runs north to south through the middle;
   the east bank is where the Lantern Road comes down, the west bank holds the old town and the water gate to Heron Lake.
   Nanashi has left three grey patches here, and the town has forgotten its lantern-boat festival. */
const SASA_PADS = [[1.8, 1.6, 1.15], [-1.6, -0.6, 1.15], [3.6, 8.4, 0.9], [0, -20.5, 0.85], [3.4, -24.5, 0.85], [-2.6, -27.2, 0.85]];
function stiltHouse(B, x, z, w, d, ry, R, wall) {
  house(B, x, z, w, d, ry, { roof: R() < 0.5 ? '#3a3e52' : '#4a3a48', wall: wall || '#ece2cc', h: 2.9 });
  // a little veranda on posts, out over the water side
  const fx = Math.sin(ry), fz = Math.cos(ry), px = x + fx * (d / 2 + 0.9), pz = z + fz * (d / 2 + 0.9), sw = Math.abs(fx) > 0.5;
  B.box('#7a5a40', px, -0.05, pz, sw ? 1.8 : w, 0.16, sw ? w : 1.8);
  for (const s of [-1, 1]) { const qx = px + (sw ? 0 : s * (w / 2 - 0.2)) + fx * 0.7, qz = pz + (sw ? s * (w / 2 - 0.2) : 0) + fz * 0.7; B.cyl('#4a3426', qx, -0.9, qz, 0.12, 1.8, 6); }
}
function paperLantern(B, x, y, z, col, s) { s = s || 1; B.cyl('#2a2226', x, y + 0.36 * s, z, 0.1 * s, 0.06 * s, 8); B.sph(col, x, y, z, 0.26 * s, 0.33 * s, 10); B.cyl('#2a2226', x, y - 0.36 * s, z, 0.1 * s, 0.06 * s, 8); }
function sasanami(F) {
  const Z = {
    id: 'sasanami', name: 'Sasanami', jp: 'さざなみ', song: 'sasanami', amb: 'river', kill: 'water', noLeap: true,
    noLeapHint: 'The river is too wide to dash across. Nagi the ferry otter knows a trick for running on water.',
    sky: { top: '#3a3f78', mid: '#d88a72', bot: '#ffc89a', fog: '#c89a8a', near: 34, far: 110 },
    light: { sky: '#ffe0c8', ground: '#5a5a6a', hemi: 1.2, sun: '#ffc890', sunI: 1.2, dir: [0.55, 0.42, 0.4] },
    floors: [rect(6, -29, 29.5, 29), rect(-29.5, -29, -6, 29), rect(4.4, -0.6, 6.2, 2.6), rect(-6.2, -1.8, -4.4, 1.4),
      rect(2.0, -13.2, 6.2, -11.0), rect(-6.2, -13.2, -2.2, -11.0), rect(-22, 28, -16, 31.2)].concat(SASA_PADS.map(p => ({ t: 'c', x: p[0], z: p[1], r: p[2] })), [{ t: 'c', x: -0.6, z: 13.4, r: 2.4 }]),
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [27, 0, -Math.PI / 2]
  };
  const S = Z.solids, B = new Builder(), R = rng(8080), lights = [];
  S.push(box(30, -16, 0.6, 14, 3), box(30, 16, 0.6, 14, 3), box(-30, 0, 0.6, 30, 3), box(0, -30, 31, 0.6, 3), box(-26, 30, 4, 0.6, 3), box(5, 30, 21, 0.6, 3));
  // the two banks, raised a little over the river on old stone, with wooden boardwalks along the water
  for (const sd of [-1, 1]) {
    B.box('#6a6458', sd * 18, -0.8, 0, 24, 1.6, 60); B.box('#7f8a5e', sd * 18.4, 0.005, 0, 23.2, 0.02, 59);
    B.box('#8a6a4a', sd * 7.6, 0.02, 0, 3.2, 0.06, 59); for (let z = -29; z <= 29; z += 0.8) B.box('#6e5238', sd * 7.6, 0.05, z, 3.2, 0.02, 0.06);
    for (let z = -28; z <= 28; z += 2.2) { B.cyl('#4a3426', sd * 6.2, -0.7, z, 0.14, 1.6, 6); }
  }
  B.add(new THREE.PlaneGeometry(320, 320, 1, 1), '#5a7a58', 0, -1.7, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  B.box('#2a3a44', 0, -1.5, 0, 12.4, 0.2, 60);
  // the ferry piers and the stepping pads across
  B.box('#8a6a4a', 5.3, -0.04, 1.0, 1.8, 0.14, 3.2); B.box('#8a6a4a', -5.3, -0.04, -0.2, 1.8, 0.14, 3.2);
  for (const [x, z] of [[4.5, -0.5], [4.5, 2.5], [-4.5, -1.7], [-4.5, 1.3]]) B.cyl('#4a3426', x, 0.1, z, 0.12, 1.6, 6);
  for (const p of SASA_PADS) { const big = p[2] > 1; B.cyl(big ? '#4f8a52' : '#6a5a48', p[0], -0.12, p[1], p[2], 0.16, 18); if (big) { B.cyl('#5f9a5e', p[0], -0.02, p[1], p[2] * 0.82, 0.02, 18); B.sph('#ffd0e0', p[0] + 0.4, 0.12, p[1] - 0.3, 0.18, 0.12, 8); } else { B.cyl('#8a6a4a', p[0], -0.02, p[1], p[2] * 0.9, 0.04, 12); B.cyl('#4a3426', p[0], 0.5, p[1], 0.06, 1.0, 6); } }
  // the raft in the middle of the river, where one of the grey patches sits
  for (let i = -2; i <= 2; i++) B.box('#7a5a40', -0.6 + i * 0.95, -0.08, 13.4, 0.85, 0.22, 4.6);
  B.box('#5a4030', -0.6, 0.06, 11.4, 4.8, 0.12, 0.2); B.box('#5a4030', -0.6, 0.06, 15.4, 4.8, 0.12, 0.2);
  // the broken bridge: its middle washed away, a gap only a running pup could cross
  for (const [x0, x1] of [[2.0, 6.2], [-6.2, -2.2]]) { const cx = (x0 + x1) / 2, w = x1 - x0;
    B.box('#8a5a3a', cx, -0.05, -12.1, w, 0.18, 2.2); for (const z of [-13.3, -10.9]) { B.box('#5a3a2a', cx, 0.55, z, w, 0.08, 0.08); for (let x = x0 + 0.2; x <= x1; x += 1.2) B.box('#5a3a2a', x, 0.3, z, 0.1, 0.6, 0.1); }
    B.cyl('#4a3426', x0 + (x0 > 0 ? 0.2 : w - 0.2), -0.8, -12.1, 0.18, 1.8, 6); }
  for (const [x, z, ry] of [[1.2, -12.4, 0.5], [-1.1, -11.8, -0.4]]) B.box('#6a4a32', x, -0.42, z, 1.4, 0.12, 0.6, ry);
  S.push(box(4.1, -13.35, 2.1, 0.1, 1), box(4.1, -10.85, 2.1, 0.1, 1), box(-4.2, -13.35, 2.0, 0.1, 1), box(-4.2, -10.85, 2.0, 0.1, 1));
  // stilt houses along both banks
  const HS = [[13, 14, 6, 5, -Math.PI / 2], [13, -8, 5, 5, -Math.PI / 2], [21, 21, 6, 6, Math.PI], [22, -19, 7, 6, 0], [23, 7, 5, 5, -Math.PI / 2],
    [-13, 14, 6, 5, Math.PI / 2], [-13, -19, 6, 5, Math.PI / 2], [-23, 4, 6, 6, Math.PI / 2], [-21, -25, 6, 5, 0], [-24, 17, 6, 5, Math.PI / 2]];
  for (const h of HS) { stiltHouse(B, h[0], h[1], h[2], h[3], h[4], R); const sw = Math.abs(Math.sin(h[4])) > 0.5; S.push(box(h[0], h[1], (sw ? h[3] : h[2]) / 2 + 0.15, (sw ? h[2] : h[3]) / 2 + 0.15, 5)); }
  // lantern poles: the lanterns themselves are hung by the game, grey until the town remembers
  Z.c8lamps = [];
  const pole = (x, z, g) => { B.cyl('#4a3426', x, 1.4, z, 0.08, 2.8, 6); B.box('#4a3426', x, 2.75, z, 0.9, 0.08, 0.08); S.push(circ(x, z, 0.2, 3)); Z.c8lamps.push([x + 0.35, 2.3, z, g], [x - 0.35, 2.3, z, g]); };
  for (const z of [-24, -16, -4, 8, 20]) pole(9.4, z, 0);
  for (const z of [-24, -15, -4, 8, 22]) pole(-9.4, z, 2);
  for (const [x, z] of [[0.4, -20.5], [3.8, -24.5], [-2.2, -27.2], [3.6, 8.4]]) Z.c8lamps.push([x, 1.0, z, 1]);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4; Z.c8lamps.push([-0.6 + Math.sin(a) * 1.9, 0.55, 13.4 + Math.cos(a) * 1.9, 1]); }
  // reeds, flowers and willows
  for (let i = 0; i < 70; i++) { const sd = R() < 0.5 ? -1 : 1, x = sd * (6.2 + R() * 0.5), z = -29 + R() * 58; if (Math.abs(z - 1) < 3 || Math.abs(z + 12) < 2.2) continue; for (let k = 0; k < 4; k++) B.cyl(k % 2 ? '#6a8a4a' : '#7a9a52', x + (R() - 0.5) * 0.5, -0.1, z + (R() - 0.5) * 0.5, 0.025, 1.2 + R() * 0.8, 4); }
  for (const [x, z, s] of [[17, -3, 1.1], [-17, 7, 1.0], [-18, -12, 1.2], [26, 14, 0.9]]) { cherry(B, x, z, s, R); S.push(circ(x, z, 0.45 * s, 5)); }
  grassField(B, R, 10, -28, 29, 28, 120, ['#6f9a5e', '#7fa864'], (x, z) => Math.abs(z) < 2.5 || Math.hypot(x - 9.5, z - 2.5) < 4);
  grassField(B, R, -29, -28, -10, 28, 120, ['#6f9a5e', '#7fa864'], (x, z) => Math.hypot(x + 15, z + 5) < 4);
  // the paths, the road down from the pass, the ferry landing
  B.box('#c8b08a', 18, 0.02, 0, 22, 0.04, 3.4); B.box('#c8b08a', -18, 0.02, 0, 22, 0.04, 3.2); B.box('#c8b08a', -19, 0.021, 15, 3, 0.04, 30);
  B.box('#c8b08a', 40, 0.02, 0, 22, 0.04, 3.4);
  Z.exits.push({ x0: 29.2, z0: -2, x1: 31, z1: 2, to: 'village', at: [-28.4, 22, Math.PI / 2] });
  torii(B, 28.8, 0, Math.PI / 2, 0.9); S.push(circ(28.8, -1.45, 0.25, 4), circ(28.8, 1.45, 0.25, 4));
  for (const z of [-3, 3]) { stoneLantern(B, 26.2, z, lights, 0.9); S.push(circ(26.2, z, 0.36, 2)); }
  Z.signs.push({ x: 24.6, z: -3.4, yaw: -Math.PI / 2, text: 'Sasanami, the river town. Ferry to the west bank: ask for Nagi.' },
    { x: -9, z: 26, yaw: Math.PI / 2, text: 'The water gate to Heron Lake. Long ago, the lantern boats sailed out through here every summer. Nobody can remember why they stopped.' },
    { x: 8.4, z: -9.8, yaw: -Math.PI / 2, text: 'Danger: the bridge is out. Do not try to cross. (Someone has scratched underneath: unless you are very, very quick.)' });
  // the water gate at the north end of the river, and the path round it to the lake
  for (const x of [-6.4, 6.4]) { B.box('#5a4030', x, 2.6, 28.2, 1.0, 5.4, 1.0); B.box('#3a2a20', x, -0.6, 28.2, 1.4, 1.2, 1.4); }
  B.box('#3a2a20', 0, 5.5, 28.2, 15.4, 0.5, 1.4); B.box('#4a3a30', 0, 4.9, 28.2, 13.4, 0.3, 0.6);
  for (let x = -5.4; x <= 5.4; x += 0.9) B.box('#5a4434', x, 1.2, 28.2, 0.16, 3.6, 0.16);
  torii(B, -19, 28.4, 0, 0.85); S.push(circ(-20.36, 28.4, 0.25, 4), circ(-17.64, 28.4, 0.25, 4));
  Z.gates.push({ flag: 'c8hush', x: -19, z: 29.2, hw: 3.0, hd: 0.4, h: 2.4, style: 'barrier' });
  Z.exits.push({ x0: -22, z0: 30.4, x1: -16, z1: 31.4, to: 'heronlake', at: [0, -17.2, 0], flag: 'c8hush' });
  // three grey patches where Nanashi passed: the game draws the grey and the lantern post in each
  Z.c8patch = [{ k: 'A', x: 9.6, z: 2.6 }, { k: 'B', x: -0.6, z: 13.4 }, { k: 'C', x: -15, z: -5 }];
  // Chapter 9: the floating tea house's anchor rope, caught on the south end of the west bank, and the tea house far overhead
  if (F && F.ch9) {
    B.add(G.cyl(8), '#b89a68', -12.5, 30, -43, 0.11, 66, 0.11, -0.47, 0, 0); B.box('#4a4644', -12.5, 0.2, -28.4, 1.2, 0.4, 0.5); B.box('#4a4644', -12.5, 0.3, -28.4, 0.2, 0.6, 1.4);
    for (const s of [-1, 1]) B.add(G.torus(0.08, 12), '#5a5654', -12.5 + s * 0.55, 0.5, -28.4, 0.32, 0.32, 0.32, Math.PI / 2, 0, 0);
    S.push(circ(-12.5, -28.4, 0.6, 1)); if (!F.c9land) farTeaHouse(B, -12.5, 58, -58, 2.2);
    Z.exits.push({ x0: -14.2, z0: -29.2, x1: -10.8, z1: -27.1, to: 'teahouse', at: [0, -27.4, 0] });
    Z.signs.push({ x: -10.4, z: -26.6, yaw: Math.PI, text: 'A thick rope hangs down out of the sky. Someone has tied a tag to it: Kumo no Chaya, tea house. Climb up for tea!' });
  }
  // Chapter 10: the cliff path up to Hayate Cliffs, at the south end of the east bank
  if (F && F.ch10) {
    torii(B, 14.5, -27.4, 0, 0.85); S.push(circ(13.14, -27.4, 0.24, 4), circ(15.86, -27.4, 0.24, 4));
    for (let i = 0; i < 4; i++) B.box('#bdb6a8', 14.5, 0.1 + i * 0.22, -28.4 - i * 0.3, 2.4, 0.2, 0.32);
    Z.exits.push({ x0: 13.0, z0: -29.2, x1: 16.0, z1: -28.3, to: 'kitecliffs', at: [0, -31, 0] });
    Z.signs.push({ x: 17.2, z: -26.4, yaw: Math.PI, text: 'The cliff path to Hayate Cliffs, home of the Kite Clan. Up the steps and over the ridge.' });

    // far to the south, the rock stacks of Hayate Cliffs rise over the ridge
    for (const [x, z, r, h] of [[8, -58, 4, 26], [20, -64, 5, 34], [32, -56, 3.5, 22], [-4, -70, 4.5, 30], [14, -78, 6, 40], [28, -82, 4, 28]]) {
      // each stack is built up in uneven, narrowing layers of rock, with a grassy cap, a few boulders clinging on, and a limp grey kite on a pole
      let y = -8, rr = r * 1.18, ox = 0, oz = 0; const n = 4, cols = ['#6e665a', '#7e7466', '#746b5e', '#857a6a'];
      for (let i = 0; i < n; i++) { const hh = (h / n) * (0.8 + R() * 0.4), r2 = rr * (0.9 - R() * 0.06); B.cyl(cols[i % 4], x + ox, y + hh / 2, z + oz, r2, hh, 9); B.cyl('#5f584e', x + ox, y + hh - 0.15, z + oz, r2 * 1.04, 0.3, 9); y += hh; rr = r2; ox += (R() - 0.5) * 0.5; oz += (R() - 0.5) * 0.5; }
      for (let i = 0; i < 5; i++) { const a = R() * 6.283, yy = -4 + R() * (y + 2); B.sph(i % 2 ? '#6a6256' : '#776e60', x + Math.cos(a) * rr * 1.05, yy, z + Math.sin(a) * rr * 1.05, 0.9 + R() * 1.2, 1.3, 7); }
      B.cyl('#7fa864', x + ox, y + 0.05, z + oz, rr * 1.02, 0.12, 12); for (let i = 0; i < 4; i++) { const a = R() * 6.283; B.sph('#6f9a5e', x + ox + Math.cos(a) * rr * 0.9, y + 0.15, z + oz + Math.sin(a) * rr * 0.9, 0.7, 0.4, 7); }
      B.cyl('#5a4a3a', x + ox + rr * 0.4, y + 1.4, z + oz, 0.08, 2.8, 5); B.box('#b4b2b8', x + ox + rr * 0.4 + 0.5, y + 2.0, z + oz + 0.3, 1.2, 1.6, 0.04, 0.4); }
  }
  Z.npcs.push({ id: 'nagi', kind: 'nagi', name: 'Nagi', x: 8.2, z: 1.6, yaw: -Math.PI / 2 });
  Z.enemies.push(['wisp', -12.5, -7.5], ['kasa', -17.5, -2.5], ['wisp', -15, -8.8]);
  // far away: the mountains Popo crossed, and the evening haze over the river
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, d = 80 + R() * 40; farPeak(B, Math.cos(a) * d, -14, Math.sin(a) * d, 18 + R() * 12, 40 + R() * 26, 800 + k, '#5a5a78', '#e6e2ee', '#c89a8a', 0.5); }
  B.geo(mountainRing(120, 240, 30, 81, 7), '#6a6488');
  Z.water = { x: 0, z: 0, w: 12.6, d: 62, y: -0.42, color: '#4a7a8a', mirror: true, lake: true };
  Z.static = B; Z.glows = lights;
  return Z;
}
/* Heron Lake: a round fishing pier in the middle of still water at dusk, and three lantern rafts out on the lake. */
function heronlake(F) {
  const Z = {
    id: 'heronlake', name: 'Heron Lake', jp: '鷺の湖', song: 'sasanami', amb: 'river', kill: 'water', noLeap: true,
    noLeapHint: 'The water is too wide to dash across. Run at it and Ripple Skip!',
    sky: { top: '#2a2c5a', mid: '#b8708a', bot: '#f0a888', fog: '#a08098', near: 40, far: 130 },
    light: { sky: '#ffd8c8', ground: '#4a4a62', hemi: 1.15, sun: '#ffb890', sunI: 1.1, dir: [-0.3, 0.32, 0.7] },
    floors: [{ t: 'c', x: 0, z: 0, r: 10 }, rect(-1.5, -17, 1.5, -9.6), rect(-4, -20.5, 4, -16.5)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -17.6, 0], arena: { x: 0, z: 0, r: 9.5 }
  };
  const S = Z.solids, B = new Builder(), R = rng(8181), lights = [];
  // the pier: a great round deck of planks on posts, with a low rail and gaps where the lantern rafts can be reached
  B.cyl('#6a4a34', 0, -0.2, 0, 10.2, 0.3, 64); B.cyl('#8a6a4a', 0, -0.02, 0, 10, 0.04, 64);
  for (let k = 0; k < 10; k++) B.cyl(k % 2 ? '#7e5e42' : '#8e6c4c', 0, 0.0 + k * 0.0004, 0, 9.6 - k * 0.95, 0.012, 48);
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; B.cyl('#3a2a20', Math.sin(a) * 9.8, -1.0, Math.cos(a) * 9.8, 0.2, 2, 6); }
  B.cyl('#e8dcc4', 0, 0.03, 0, 2.6, 0.01, 40); B.cyl('#8a6a4a', 0, 0.035, 0, 2.2, 0.01, 40);
  // the boardwalk from the shore
  B.box('#8a6a4a', 0, -0.04, -13.3, 3, 0.14, 7.4); for (let z = -16.6; z <= -9.8; z += 0.7) B.box('#6e5238', 0, 0.04, z, 3, 0.02, 0.06);
  for (const x of [-1.6, 1.6]) for (let z = -16.5; z <= -10; z += 1.6) B.cyl('#3a2a20', x, -0.5, z, 0.12, 1.6, 6);
  B.box('#6a6458', 0, -0.8, -18.5, 8, 1.6, 4.2); B.box('#c8b08a', 0, 0.01, -18.5, 8, 0.02, 4); torii(B, 0, -16.8, 0, 0.95); S.push(circ(-1.52, -16.8, 0.25, 4), circ(1.52, -16.8, 0.25, 4));
  Z.exits.push({ x0: -4, z0: -21, x1: 4, z1: -20.2, to: 'sasanami', at: [-19, 27.2, Math.PI] });
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -10.3, hw: 1.6, hd: 0.4, h: 2.6, style: 'seal' });
  // three lantern rafts out on the lake, and lotus pads on the way to each
  Z.c8rafts = [];
  for (const a of [0, 2.15, -2.15]) {
    const x = Math.sin(a) * 17, z = Math.cos(a) * 17, px = Math.sin(a) * 12.8, pz = Math.cos(a) * 12.8;
    Z.floors.push({ t: 'c', x, z, r: 1.8 }, { t: 'c', x: px, z: pz, r: 0.8 });
    for (let i = -1; i <= 1; i++) B.box('#7a5a40', x + Math.cos(a) * i * 1.1, -0.1, z - Math.sin(a) * i * 1.1, 1.0, 0.22, 3.4, a);
    B.cyl('#4f8a52', px, -0.12, pz, 0.8, 0.14, 16); B.cyl('#5f9a5e', px, -0.03, pz, 0.66, 0.02, 16);
    B.cyl('#4a3426', x, 1.0, z, 0.1, 2.0, 6); Z.c8rafts.push({ x, z, a });
  }
  // reeds round the shore, and lotus flowers on the water
  for (let i = 0; i < 160; i++) { const a = R() * 6.283, d = 26 + R() * 8, x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x) < 6 && z < 0) continue; for (let k = 0; k < 3; k++) B.cyl(k % 2 ? '#5a7a4a' : '#6a8a52', x + (R() - 0.5) * 0.6, 0.4, z + (R() - 0.5) * 0.6, 0.03, 1.6 + R() * 1.2, 4); }
  for (let i = 0; i < 40; i++) { const a = R() * 6.283, d = 11 + R() * 13, x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x) < 3 && z < 0) continue; B.cyl('#4f7a4c', x, -0.38, z, 0.4 + R() * 0.3, 0.02, 10); if (R() < 0.4) B.sph('#f4c8d8', x, -0.25, z, 0.16, 0.12, 8); }
  // the far shore: a ring of hills and pines, and old Sasanami's roofs to the south
  B.add(new THREE.PlaneGeometry(400, 400, 1, 1), '#4a6a52', 0, -1.8, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  for (let i = 0; i < 40; i++) { const a = R() * 6.283, d = 36 + R() * 14; pine(B, Math.sin(a) * d, Math.cos(a) * d, 1.4 + R() * 1.0, true); }
  for (const [x, z] of [[-10, -42], [6, -44], [18, -40]]) house(B, x, z, 6, 5, 0, { roof: '#3a3e52', h: 2.8 });
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, d = 90 + R() * 40; farPeak(B, Math.cos(a) * d, -14, Math.sin(a) * d, 18 + R() * 12, 44 + R() * 26, 900 + k, '#4a4a6a', '#e6e2ee', '#a08098', 0.5); }
  B.geo(mountainRing(130, 250, 34, 91, 7), '#5a5478');
  Z.water = { x: 0, z: 0, w: 90, d: 90, y: -0.42, color: '#3e6a80', mirror: true, lake: true };
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ===================== Chapter 9: Kumo no Chaya, the tea house in the clouds ===================== */
// a round wooden deck on a puff of cloud: planks on top, white cloud billowing underneath and round the rim
function cloudDeck(B, x, z, r, R) {
  B.cyl('#6a4a34', x, -0.2, z, r + 0.12, 0.34, 40); B.cyl('#a8805a', x, -0.01, z, r, 0.04, 40);
  for (let k = 1; k < 6; k++) B.cyl(k % 2 ? '#9a7450' : '#a8805a', x, 0.0 + k * 0.0004, z, r * (1 - k * 0.16), 0.012, 36);
  // the big puff under the deck stays below the boards, so it never bulges up through the floor
  B.sph('#f4f2f6', x, -0.42 - r * 0.42, z, r * 1.02, r * 0.42, 16);
  // small puffs hug the rim from outside, a little below the boards
  for (let i = 0; i < Math.round(r * 3.2); i++) { const a = R() * 6.283, s = 0.9 + R() * 1.4, d = r + s * 0.55 + R() * 0.35 * s; B.sph(i % 3 ? '#f8f6fa' : '#ece8f2', x + Math.cos(a) * d, -0.55 - R() * 1.1, z + Math.sin(a) * d, s, s * 0.7, 10); }
}
// a steam vent sunk in the deck: an iron ring and grate over a boiling kettle below
function steamVent(B, x, z) {
  B.cyl('#3a3634', x, 0.03, z, 0.72, 0.06, 20); B.cyl('#2a2624', x, 0.05, z, 0.56, 0.05, 20);
  for (let i = -2; i <= 2; i++) { B.box('#4a4644', x + i * 0.2, 0.08, z, 0.05, 0.03, 1.0 - Math.abs(i) * 0.18); B.box('#4a4644', x, 0.081, z + i * 0.2, 1.0 - Math.abs(i) * 0.18, 0.03, 0.05); }
}
// the floating tea house as seen from far below: a little roofed house on a puff of cloud
function farTeaHouse(B, x, y, z, s) {
  B.sph('#f6f4f8', x, y - 1.2 * s, z, 4.2 * s, 1.6 * s, 14); for (const [dx, dz, r] of [[-3, 1, 2.2], [3.2, -0.6, 2.4], [0.6, 2.8, 2], [-1.4, -2.6, 2.1]]) B.sph('#eeeaf2', x + dx * s, y - 1 * s, z + dz * s, r * s, r * s * 0.7, 10);
  B.box('#efe4cc', x, y + 0.9 * s, z, 3.6 * s, 1.8 * s, 2.6 * s); B.cone('#5a3a32', x, y + 2.4 * s, z, 3.0 * s, 1.4 * s, 4, Math.PI / 4);
  B.box('#ffd98a', x, y + 1.0 * s, z + 1.32 * s, 1.2 * s, 0.6 * s, 0.05 * s, 0, { emissive: '#d9822b' });
}
function teahouse(F) {
  const landed = !!(F && F.c9land);
  const Z = {
    id: 'teahouse', name: 'Kumo no Chaya', jp: '雲の茶屋', song: 'ch9', amb: 'heights', kill: 'void', noLeap: true,
    noLeapHint: 'The sky between the decks is too wide to dash across. Look for a steam vent!',
    sky: landed ? { top: '#3a5aa8', mid: '#a8c8e8', bot: '#f4e8d0', fog: '#dce4ee', near: 50, far: 220 } : { top: '#2f5cb0', mid: '#93bfee', bot: '#fff1dc', fog: '#e6eef8', near: 55, far: 240 },
    light: { sky: '#fff4e4', ground: '#9aa0b8', hemi: 1.2, sun: '#fff0d0', sunI: 1.45, dir: [0.45, 0.55, -0.6] },
    floors: [{ t: 'c', x: 0, z: -24, r: 5.5 }, rect(-1.4, -30.4, 1.4, -26), rect(-1.4, -19.4, 1.4, -15.2), { t: 'c', x: 0, z: -8, r: 8 },
      { t: 'c', x: 20, z: -6, r: 6 }, { t: 'c', x: -20, z: -2, r: 6 }, { t: 'c', x: 0, z: 13, r: 4.5 }, rect(-1.4, 16, 1.4, 18.6)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -27.4, 0]
  };
  const S = Z.solids, B = new Builder(), R = rng(9090), lights = [];
  // the decks: the landing, the tea room, the kettle kitchen, the chime tower and the little roof stair
  cloudDeck(B, 0, -24, 5.5, R); cloudDeck(B, 0, -8, 8, R); cloudDeck(B, 20, -6, 6, R); cloudDeck(B, -20, -2, 6, R); cloudDeck(B, 0, 13, 4.5, R);
  // the anchor rope: tied to a great bollard at the landing, running down through the clouds to the Lantern Road
  B.box('#8a6a4a', 0, -0.06, -28.2, 2.8, 0.12, 4.4); B.cyl('#4a3426', 0, 0.6, -29.6, 0.42, 1.2, 10); B.cyl('#3a2a20', 0, 1.25, -29.6, 0.5, 0.12, 10);
  B.add(G.cyl(8), '#b89a68', 0, -10, -31.6, 0.13, 21, 0.13, -0.2, 0, 0); B.add(G.torus(0.1, 16), '#b89a68', 0, 0.75, -29.6, 0.5, 0.5, 0.5, Math.PI / 2, 0, 0);
  S.push(circ(0, -29.6, 0.5, 2));
  Z.exits.push({ x0: -1.4, z0: -31, x1: 1.4, z1: -30.2, to: 'sasanami', at: [-12.5, -26.4, 0] });
  for (const x of [-2.6, 2.6]) { stoneLantern(B, x, -21.2, lights, 0.85); S.push(circ(x, -21.2, 0.34, 2)); }
  // a little arched bridge to the tea room deck
  B.box('#9a6a44', 0, 0.02, -17.3, 2.8, 0.1, 4.4);
  for (const sd of [-1, 1]) { B.box('#b8322a', sd * 1.45, 0.85, -17.3, 0.1, 0.1, 4.4); for (let z = -19.3; z <= -15.3; z += 1) B.box('#b8322a', sd * 1.45, 0.45, z, 0.1, 0.9, 0.1); S.push(box(sd * 1.5, -17.3, 0.1, 2.1, 1)); }
  // the tea room: an open pavilion on posts, low tables and cushions, paper lanterns under the eaves
  for (const [x, z] of [[-4.2, -12], [4.2, -12], [-4.2, -4], [4.2, -4]]) { B.cyl('#5a3a2a', x, 1.7, z, 0.16, 3.4, 8); S.push(circ(x, z, 0.24, 4)); }
  B.box('#5a3a2a', 0, 3.45, -12, 8.8, 0.18, 0.2); B.box('#5a3a2a', 0, 3.45, -4, 8.8, 0.18, 0.2); B.box('#5a3a2a', -4.2, 3.45, -8, 0.2, 0.18, 8.2); B.box('#5a3a2a', 4.2, 3.45, -8, 0.2, 0.18, 8.2);
  B.cone('#7a3a3a', 0, 4.5, -8, 7.4, 2.0, 4, Math.PI / 4);
  // keep the camera out from under the tea room roof: it pulls in below the eaves instead
  CAMOCC.push({ x: 0, z: -8, hw: 5.3, hd: 5.3, y0: 3.4, h: 6.4 }); B.cone('#8a4a44', 0, 5.6, -8, 1.2, 0.8, 4, Math.PI / 4);
  for (const [x, z] of [[1.6, -6.4], [-1.8, -11.2]]) { B.box('#4a3020', x, 0.32, z, 1.4, 0.08, 0.9); for (const sx of [-0.55, 0.55]) for (const sz of [-0.32, 0.32]) B.box('#3a2418', x + sx, 0.15, z + sz, 0.08, 0.3, 0.08); S.push(box(x, z, 0.72, 0.48, 0.5));
    B.cyl('#e8e2d4', x, 0.4, z, 0.12, 0.12, 10); for (const [cx, cz] of [[0, 0.95], [0, -0.95]]) B.box('#c86a6a', x + cx, 0.08, z + cz, 0.7, 0.12, 0.6); }
  // the kettle kitchen: a little cookhouse, a stack of tea bowls, and a woodpile
  house(B, 23.4, -6, 5, 3.6, -Math.PI / 2, { roof: '#5a3a32', h: 2.6 }); S.push(box(23.4, -6, 1.95, 2.65, 5));
  for (let i = 0; i < 5; i++) B.cyl('#e8e2d4', 20.4 + (i % 3) * 0.3, 0.1 + Math.floor(i / 3) * 0.16, -9.4, 0.14, 0.12, 10);
  B.box('#7a5a3a', 17.6, 0.35, -2.2, 1.2, 0.7, 0.8); S.push(box(17.6, -2.2, 0.62, 0.42, 0.8));
  // the chime tower: three storeys of red pillars and swept roofs, with chimes ringing in the eaves
  for (let k = 0; k < 3; k++) { const y = k * 2.4, w = 2.8 - k * 0.5; B.box(k === 0 ? '#efe4cc' : '#b8322a', -22.4, 1.1 + y, 1.6, w, 2.2, w); B.cone('#3e3a52', -22.4, 2.55 + y, 1.6, w * 0.95 + 0.6, 0.9, 4, Math.PI / 4);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.sph('#d8c890', -22.4 + sx * (w / 2 + 0.25), 2.05 + y, 1.6 + sz * (w / 2 + 0.25), 0.1, 0.12, 6); }
  B.cone('#d8a83a', -22.4, 8.2, 1.6, 0.18, 1.2, 6); S.push(box(-22.4, 1.6, 1.5, 1.5, 9));
  // three grey patches where Nanashi passed: the game draws the grey and the lantern post in each
  Z.c9patch = [{ k: 'A', x: -2.0, z: -8.6 }, { k: 'B', x: 19.2, z: -2.6 }, { k: 'C', x: -18.4, z: -4.8 }];
  // paper lanterns on poles round the decks, grey until the tea house remembers its song
  Z.c9lamps = [];
  const pole = (x, z, g) => { B.cyl('#4a3426', x, 1.2, z, 0.07, 2.4, 6); B.box('#4a3426', x, 2.35, z, 0.7, 0.07, 0.07); S.push(circ(x, z, 0.18, 3)); Z.c9lamps.push([x + 0.28, 1.95, z, g], [x - 0.28, 1.95, z, g]); };
  for (const [x, z] of [[-5.6, -13.4], [5.6, -13.4], [-6.4, -3.4], [6.4, -3.4]]) pole(x, z, 0);
  for (const [x, z] of [[17.2, -10.2], [24.4, -1.2]]) pole(x, z, 1);
  for (const [x, z] of [[-24.6, -4.4], [-16.4, 2.6]]) pole(x, z, 2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; Z.c9lamps.push([Math.sin(a) * 3.2, 3.15, -8 + Math.cos(a) * 3.2, 0]); }
  // the steam vents: each one throws Popo across the sky to the deck its gold arrow points at
  Z.c9vents = [{ x: 6.4, z: -8, lx: 15.8, lz: -6.4 }, { x: 15.0, z: -8.6, lx: 4.6, lz: -6.0 }, { x: -6.4, z: -8, lx: -16.0, lz: -2.6 }, { x: -15.2, z: 0.6, lx: -4.6, lz: -6.0 },
    { x: 0, z: -1.2, lx: 0, lz: 11.2, need: 'c9hush' }, { x: 2.8, z: 14.6, lx: 2.6, lz: -2.6 }];
  for (const v of Z.c9vents) steamVent(B, v.x, v.z);
  // the roof stair: a red gate and steps up into the clouds to the Chime Roof
  torii(B, 0, 16.4, 0, 0.9); S.push(circ(-1.37, 16.4, 0.24, 4), circ(1.37, 16.4, 0.24, 4));
  for (let i = 0; i < 8; i++) B.box('#bdb6a8', 0, 0.12 + i * 0.36, 18.9 + i * 0.6, 2.8, 0.3, 0.62);
  Z.exits.push({ x0: -1.4, z0: 17.8, x1: 1.4, z1: 18.6, to: 'cloudroof', at: [0, -17.6, 0], flag: 'c9hush' });
  for (const x of [-2.6, 2.6]) { stoneLantern(B, x, 12.6, lights, 0.8); S.push(circ(x, 12.6, 0.32, 2)); }
  Z.npcs.push({ id: 'kiri', kind: 'kiri', name: 'Kiri', x: 2.6, z: -9.6, yaw: -Math.PI / 2 });
  Z.enemies.push(['crow', 18.2, -8.4], ['crow', 21.6, -1.2], ['wisp', -21.6, -5.2], ['kasa', -16.8, -1.4], ['ink', -19.6, -6.6]);
  Z.signs.push({ x: 2.6, z: -27.8, yaw: Math.PI, text: 'Kumo no Chaya. Tea for travellers, high above the Lantern Road. Please mind the edge.' },
    { x: 6.8, z: -10.4, yaw: -Math.PI / 2, text: 'East: the kettle kitchen. West: the chime tower. (The kettles do the carrying. Just step on.)' });
  // the sky: a sea of clouds far below, more clouds drifting past, and far mountain tops poking through
  for (let i = 0; i < 240; i++) { const a = R() * 6.283, d = 12 + Math.sqrt(R()) * 200, x = Math.cos(a) * d, z = Math.sin(a) * d, r = 9 + R() * 16; B.sph(i % 3 ? '#f6f4f8' : '#fbeee2', x, (landed ? -26 : -30) - R() * 6, z, r, r * (0.35 + R() * 0.2), 10); }
  for (let i = 0; i < 30; i++) { const a = R() * 6.283, d = 60 + R() * 110, r = 6 + R() * 10; B.sph('#f8f6fa', Math.cos(a) * d, -4 + R() * 26, Math.sin(a) * d, r, r * 0.45, 10); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, d = 150 + R() * 40; farPeak(B, Math.cos(a) * d, -40, Math.sin(a) * d, 20 + R() * 12, 50 + R() * 26, 990 + k, '#5a6488', '#f2f4fa', '#c8d4ea', 0.5); }
  if (landed) {
    // set down at last on the windy cliffs: a green clifftop just under the clouds
    B.add(new THREE.PlaneGeometry(400, 400, 1, 1), '#6f9a5e', 0, -6, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
    for (let i = 0; i < 26; i++) { const a = R() * 6.283, d = 30 + R() * 60; B.add(G.cone(7), '#8a8478', Math.cos(a) * d, -6 + 2, Math.sin(a) * d, 2 + R() * 3, 4 + R() * 6, 2 + R() * 3, 0, R() * 3, 0); }
  }
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The Chime Roof: the tea house's round roof garden, three wind chimes on red frames, and the Grey Kettle boiling over in the middle. */
function cloudroof(F) {
  const landed = !!(F && F.c9land);
  const Z = {
    id: 'cloudroof', name: 'The Chime Roof', jp: '風鈴の屋根', song: 'ch9', amb: 'heights', kill: 'void', noLeap: true,
    noLeapHint: 'The sky is too wide to dash across.',
    sky: { top: '#2a4ea4', mid: '#8ab6ea', bot: '#ffe8d4', fog: '#e4ecf8', near: 55, far: 240 },
    light: { sky: '#fff2e0', ground: '#9aa0b8', hemi: 1.2, sun: '#ffecd0', sunI: 1.5, dir: [-0.4, 0.5, 0.6] },
    floors: [{ t: 'c', x: 0, z: 0, r: 10 }, rect(-1.5, -17, 1.5, -9.6), rect(-4, -20.5, 4, -16.5)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -17.6, 0], arena: { x: 0, z: 0, r: 9.5 }
  };
  const S = Z.solids, B = new Builder(), R = rng(9191), lights = [];
  cloudDeck(B, 0, 0, 10, R); cloudDeck(B, 0, -18.5, 4.2, R);
  // the roof garden: a ring of grey-green tiles and a tea-stone circle in the middle
  B.cyl('#7a8a7a', 0, 0.025, 0, 9.4, 0.01, 48); B.cyl('#a8805a', 0, 0.03, 0, 8.2, 0.01, 48); B.cyl('#d8ccb4', 0, 0.035, 0, 3, 0.01, 36);
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; B.sph('#7a7468', Math.sin(a) * 9.7, 0.15, Math.cos(a) * 9.7, 0.32, 0.22, 6); }
  // the walk in from the roof stair
  B.box('#9a6a44', 0, -0.04, -13.3, 3, 0.14, 7.4); for (let z = -16.6; z <= -9.8; z += 0.7) B.box('#7e5638', 0, 0.04, z, 3, 0.02, 0.06);
  torii(B, 0, -16.8, 0, 0.95); S.push(circ(-1.52, -16.8, 0.25, 4), circ(1.52, -16.8, 0.25, 4));
  Z.exits.push({ x0: -4, z0: -21, x1: 4, z1: -20.2, to: 'teahouse', at: [0, 15.4, Math.PI] });
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -10.3, hw: 1.6, hd: 0.4, h: 2.6, style: 'seal' });
  // three wind chimes on red frames round the rim: the game hangs the chimes themselves
  Z.c9chimes = [];
  for (const [k, a] of [[0, 2.3], [1, -0.35], [2, -2.3]]) {
    const x = Math.sin(a) * 8.4, z = Math.cos(a) * 8.4, ry = a + Math.PI / 2;
    for (const s of [-1, 1]) { const px = x + Math.sin(ry) * s * 0.9, pz = z + Math.cos(ry) * s * 0.9; B.cyl('#b8322a', px, 1.6, pz, 0.1, 3.2, 8); S.push(circ(px, pz, 0.18, 4)); }
    B.box('#3a2a22', x, 3.25, z, 2.2, 0.14, 0.18, ry); B.box('#b8322a', x, 3.4, z, 2.4, 0.1, 0.24, ry);
    Z.c9chimes.push({ k, x, z, y: 3.15 });
  }
  // three steam vents in the roof: they only boil while the Grey Kettle is dizzy
  Z.c9bvents = [{ x: 6.4, z: 0.4 }, { x: -6.4, z: 0.4 }, { x: 0, z: 6.6 }];
  for (const v of Z.c9bvents) steamVent(B, v.x, v.z);
  for (const x of [-2.8, 2.8]) { stoneLantern(B, x, -18.6, lights, 0.85); S.push(circ(x, -18.6, 0.34, 2)); }
  for (let i = 0; i < 240; i++) { const a = R() * 6.283, d = 14 + Math.sqrt(R()) * 200, x = Math.cos(a) * d, z = Math.sin(a) * d, r = 9 + R() * 16; B.sph(i % 3 ? '#f6f4f8' : '#fbeee2', x, (landed ? -26 : -32) - R() * 6, z, r, r * (0.35 + R() * 0.2), 10); }
  for (let i = 0; i < 30; i++) { const a = R() * 6.283, d = 60 + R() * 110, r = 6 + R() * 10; B.sph('#f8f6fa', Math.cos(a) * d, -2 + R() * 26, Math.sin(a) * d, r, r * 0.45, 10); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, d = 150 + R() * 40; farPeak(B, Math.cos(a) * d, -40, Math.sin(a) * d, 20 + R() * 12, 50 + R() * 26, 995 + k, '#5a6488', '#f2f4fa', '#c8d4ea', 0.5); }
  if (landed) B.add(new THREE.PlaneGeometry(400, 400, 1, 1), '#6f9a5e', 0, -8, 0, 1, 1, 1, -Math.PI / 2, 0, 0);
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ===================== Chapter 10: Hayate Cliffs, home of the Kite Clan ===================== */
// a pillar of cliff rock built up in uneven layers, each a little narrower and nudged sideways, with dark seams and a few ledges of loose rock
function rockPillar(B, R, x, z, r, y0, y1, seg) {
  const n = Math.max(3, Math.min(6, Math.round((y1 - y0) / 9))), cols = ['#6e665a', '#7e7466', '#746b5e', '#857a6a'];
  let y = y0, rr = r * 1.12, ox = 0, oz = 0;
  for (let i = 0; i < n; i++) {
    const hh = i === n - 1 ? y1 - y : ((y1 - y0) / n) * (0.85 + R() * 0.3), r2 = i === 0 ? rr : rr * (0.93 + R() * 0.1);
    B.cyl(cols[(i + Math.floor(x)) & 3], x + ox, y + hh / 2, z + oz, r2, hh, seg || 9);
    if (i < n - 1) B.cyl('#5f584e', x + ox, y + hh - 0.15, z + oz, r2 * 1.05, 0.3, seg || 9);
    y += hh; rr = r2; ox += (R() - 0.5) * r * 0.12; oz += (R() - 0.5) * r * 0.12;
  }
  for (let i = 0; i < 3; i++) { const a = R() * 6.283, yy = y0 + (y1 - y0) * (0.35 + R() * 0.6), s = r * (0.25 + R() * 0.2); B.sph(i % 2 ? '#6a6256' : '#776e60', x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr, s, s * 0.8, 7); }
  return [x + ox, y, z + oz, rr];
}
// a tall stack of cliff rock rising out of the gorge, with a grassy top to stand on
function rockStack(B, x, z, r, R, top) {
  rockPillar(B, R, x, z, r * 0.82, -44, -2.4, 14); B.cyl('#7e7466', x, -1.4, z, r + 0.2, 2.6, 26); B.cyl('#8a8070', x, -0.15, z, r + 0.08, 0.3, 28);
  B.cyl(top || '#7fa864', x, 0.005, z, r, 0.02, 28);
  for (let i = 0; i < Math.round(r * 2.2); i++) { const a = R() * 6.283, d = r * (0.8 + R() * 0.2), s = 0.6 + R() * 1.1; B.sph(i % 2 ? '#6a6256' : '#776e60', x + Math.cos(a) * d, -1.2 - R() * 6, z + Math.sin(a) * d, s, s * 1.3, 8); }
  for (let i = 0; i < Math.round(r * 1.6); i++) { const a = R() * 6.283, d = r * (0.88 + R() * 0.1); B.sph('#6f9a5e', x + Math.cos(a) * d, 0.08, z + Math.sin(a) * d, 0.3 + R() * 0.25, 0.18, 7); }
}
// a launch pad for Kite Wing: a round wooden platform with a gold-edged wind mark (the game draws the gold ring on top)
function kitePad(B, x, z) {
  B.cyl('#5a3a2a', x, 0.03, z, 0.86, 0.06, 22); B.cyl('#a8805a', x, 0.065, z, 0.74, 0.02, 22);
  for (let i = 0; i < 4; i++) B.box('#d8a83a', x, 0.08, z, 1.1, 0.012, 0.06, i * Math.PI / 4);
}
// a plank rope bridge between two points
function ropeBridge(B, x0, z0, x1, z1, w) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), n = Math.round(L / 0.5);
  for (let i = 0; i <= n; i++) { const t = i / n; B.box(i % 2 ? '#8a6a4a' : '#7a5a40', x0 + (x1 - x0) * t, -0.04, z0 + (z1 - z0) * t, w, 0.08, 0.42, ry); }
  for (const s of [-1, 1]) { const ox = Math.cos(ry) * s * w / 2, oz = -Math.sin(ry) * s * w / 2;
    B.add(G.cyl(5), '#b89a68', (x0 + x1) / 2 + ox, 0.75, (z0 + z1) / 2 + oz, 0.03, L, 0.03, Math.PI / 2, ry, 0);
    for (let i = 0; i <= n; i += 3) { const t = i / n; B.cyl('#4a3426', x0 + (x1 - x0) * t + ox, 0.4, z0 + (z1 - z0) * t + oz, 0.05, 0.8, 5); } }
}
function kitecliffs(F) {
  const windy = !!(F && F.c10hush);
  const Z = {
    id: 'kitecliffs', name: 'Hayate Cliffs', jp: '疾風の崖', song: 'ch10', amb: 'heights', kill: 'void', noLeap: true,
    noLeapHint: 'The gorge is far too wide to dash across. Look for a gold launch pad!',
    sky: { top: '#2e62b8', mid: '#8ec0f0', bot: '#f6ecd8', fog: '#c8d8ea', near: 50, far: 200 },
    light: { sky: '#fff4e4', ground: '#8a9070', hemi: 1.2, sun: '#fff2d8', sunI: 1.45, dir: [0.5, 0.6, -0.45] },
    floors: [rect(-1.6, -35, 1.6, -26.6), { t: 'c', x: 0, z: -20, r: 7.5 }, rect(-1.2, -13.2, 1.2, -8.4), { t: 'c', x: 0, z: -5, r: 3.8 },
      { t: 'c', x: 17, z: -17, r: 5 }, { t: 'c', x: -17, z: -14, r: 5 }, { t: 'c', x: -2, z: 44, r: 6.2 }, rect(-3.2, 49, -0.8, 54.2)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -31, 0]
  };
  const S = Z.solids, B = new Builder(), R = rng(1010), lights = [];
  // the cliff path in from Sasanami, the clan's village stack, the race deck, the drying racks, the wind shrine and the summit deck
  rockStack(B, 0, -20, 7.5, R); rockStack(B, 0, -5, 3.8, R); rockStack(B, 17, -17, 5, R); rockStack(B, -17, -14, 5, R); rockStack(B, -2, 44, 6.2, R);
  B.box('#7e7466', 0, -1.2, -30.8, 3.6, 2.4, 8.6); B.box('#7fa864', 0, 0.005, -30.8, 3.2, 0.02, 8.4); B.box('#c8b08a', 0, 0.02, -30.8, 1.6, 0.02, 8.4);
  for (const sd of [-1, 1]) for (let z = -34.4; z <= -27; z += 1.2) B.sph('#6a6256', sd * 1.9, 0.2, z + R() * 0.4, 0.35 + R() * 0.2, 0.3, 7);
  torii(B, 0, -33.2, 0, 0.85); S.push(circ(-1.36, -33.2, 0.24, 4), circ(1.36, -33.2, 0.24, 4));
  Z.exits.push({ x0: -1.6, z0: -35.6, x1: 1.6, z1: -34.6, to: 'sasanami', at: [14.5, -26.2, 0] });
  ropeBridge(B, 0, -13.4, 0, -8.2, 2.4); S.push(box(-1.3, -10.8, 0.08, 2.6, 1), box(1.3, -10.8, 0.08, 2.6, 1));
  Z.gates.push({ flag: 'c10hush', x: 0, z: -12.2, hw: 1.3, hd: 0.3, h: 2.4, style: 'barrier' });
  // Tobi's kite workshop, and the clan's houses round the village stack
  house(B, -4.4, -23.6, 4.4, 3.4, Math.PI / 4, { roof: '#7a3a3a', h: 2.6 }); S.push(circ(-4.4, -23.6, 2.6, 5)); CAMOCC.push({ x: -4.4, z: -23.6, hw: 2.9, hd: 2.9, y0: 1.7, h: 4.8 });
  house(B, 4.6, -24.4, 3.6, 3.2, -Math.PI / 4, { roof: '#3e5a7a', h: 2.4 }); S.push(circ(4.6, -24.4, 2.3, 5)); CAMOCC.push({ x: 4.6, z: -24.4, hw: 2.6, hd: 2.6, y0: 1.6, h: 4.4 });
  B.box('#6a4a32', -1.4, 0.4, -19.2, 1.8, 0.08, 1.0); for (const sx of [-0.8, 0.8]) for (const sz of [-0.4, 0.4]) B.box('#4a3020', -1.4 + sx, 0.2, -19.2 + sz, 0.08, 0.4, 0.08); S.push(box(-1.4, -19.2, 0.95, 0.55, 0.6));
  for (let i = 0; i < 4; i++) B.box(['#e8c8a0', '#d8e0ea', '#f0d898', '#e8b0a0'][i], -1.8 + i * 0.3, 0.46, -19.2, 0.22, 0.02, 0.5, 0.3 * i);
  // the drying racks: bamboo frames hung with half-made kites, on the east stack
  for (const [x, z, ry] of [[19.4, -19.6, 0.6], [15.0, -20.0, -0.4]]) { for (const s of [-1, 1]) { B.cyl('#c9b27a', x + Math.cos(ry) * s * 1.2, 1.1, z - Math.sin(ry) * s * 1.2, 0.05, 2.2, 6); S.push(circ(x + Math.cos(ry) * s * 1.2, z - Math.sin(ry) * s * 1.2, 0.12, 3)); }
    B.box('#c9b27a', x, 2.2, z, 2.6, 0.06, 0.06, ry); for (let k = -1; k <= 1; k++) B.box(['#e8e4dc', '#d8d4cc', '#e0dcd4'][k + 1], x + Math.cos(ry) * k * 0.8, 1.6, z - Math.sin(ry) * k * 0.8, 0.6, 0.9, 0.02, ry); }
  // the wind shrine on the west stack: a little roofed shrine with a ring of prayer streamers
  B.box('#8a8070', -19.6, 0.3, -11.4, 2.2, 0.6, 1.8); B.box('#efe4cc', -19.6, 1.3, -11.4, 1.6, 1.4, 1.2); B.cone('#3e3a52', -19.6, 2.5, -11.4, 1.6, 0.9, 4, Math.PI / 4); S.push(box(-19.6, -11.4, 1.15, 0.95, 3));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; B.cyl('#b8322a', -17 + Math.sin(a) * 4.3, 0.9, -14 + Math.cos(a) * 4.3, 0.04, 1.8, 5); }
  // three grey patches where Nanashi passed: the game draws the grey and the lantern post in each
  Z.c10patch = [{ k: 'A', x: -2.6, z: -16.6 }, { k: 'B', x: 18.6, z: -15.0 }, { k: 'C', x: -16.6, z: -12.2 }];
  // paper lanterns on kite poles, grey until the cliffs remember the wind
  Z.c10lamps = [];
  const pole = (x, z, g) => { B.cyl('#4a3426', x, 1.3, z, 0.07, 2.6, 6); B.box('#4a3426', x, 2.55, z, 0.7, 0.07, 0.07); S.push(circ(x, z, 0.18, 3)); Z.c10lamps.push([x + 0.28, 2.1, z, g], [x - 0.28, 2.1, z, g]); };
  for (const [x, z] of [[-5.6, -15.4], [5.8, -16.2], [-2.6, -26.4], [2.6, -26.4]]) pole(x, z, 0);
  for (const [x, z] of [[20.6, -13.8], [13.8, -14.6]]) pole(x, z, 1);
  for (const [x, z] of [[-13.8, -11.6], [-20.2, -16.2]]) pole(x, z, 2);
  // the kite poles where the clan flies its kites: the game hangs the kites, limp and grey until the wind comes back
  Z.c10kpoles = [[-6.4, -20.6], [6.6, -19.6], [3.2, -14.2], [21.2, -17.6], [-21.4, -14.2]];
  for (const [x, z] of Z.c10kpoles) { B.cyl('#c9b27a', x, 1.6, z, 0.06, 3.2, 6); B.cyl('#8a6a42', x, 0.15, z, 0.2, 0.3, 8); S.push(circ(x, z, 0.16, 3)); }
  // Kite Wing launch pads: each one points across the gorge to another stack
  Z.c10pads = [{ x: 5.4, z: -19.4, lx: 17, lz: -17.4 }, { x: 13.0, z: -18.4, lx: 2.4, lz: -19.8 }, { x: -5.4, z: -17.4, lx: -17, lz: -14.2 }, { x: -13.0, z: -15.2, lx: -2.4, lz: -19.0 },
    { x: 0, z: -4.4, lx: 1.5, lz: 4.0, race: true }];
  for (const p of Z.c10pads) kitePad(B, p.x, p.z);
  // the Gale Race: gold rings and warm updrafts over the gorge, all the way north to the Summit Deck
  Z.c10course = [{ x: 0, z: -4.4, y: 3.2 }, { x: 1.5, z: 4.0, y: 2.6, ring: 1 }, { x: 3.6, z: 10.6, y: 2.0, up: 2.4 }, { x: 5.2, z: 17.4, y: 5.2, ring: 1 }, { x: 2.6, z: 24.4, y: 4.4, ring: 1 },
    { x: -1.2, z: 29.6, y: 3.6, up: 2.4 }, { x: -3.4, z: 35.6, y: 5.2, ring: 1 }, { x: -2, z: 42.4, y: 2.0, fin: 1 }];
  for (const q of Z.c10course) if (q.up) { B.cyl('#6e665a', q.x, -9, q.z, 1.6, 12, 10); B.cyl('#7e7466', q.x, -2.9, q.z, 2.0, 0.6, 14); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; B.sph('#8a8070', q.x + Math.cos(a) * 1.6, -2.7, q.z + Math.sin(a) * 1.6, 0.4, 0.3, 6); } }
  for (const [x, z, r, y] of [[6, 2, 1.4, -6], [-3, 16, 1.8, -8], [8, 26, 1.2, -5], [-6, 24, 1.6, -9], [4, 34, 1.3, -7], [-8, 38, 1.5, -6], [10, 12, 1.1, -10]]) { const t = rockPillar(B, R, x, z, r, y - 28, y, 9); B.sph('#7e7466', t[0], y, t[2], t[3] * 1.1, r * 0.6, 9); B.sph('#6f9a5e', t[0], y + r * 0.45, t[2], t[3] * 0.8, r * 0.25, 9); }
  // the Summit Deck where the race ends, and the path up to the Gale Summit
  B.cyl('#d8ccb4', -2, 0.03, 44, 2.6, 0.01, 30); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; B.box(k % 2 ? '#ffffff' : '#2a2226', -2 + Math.sin(a) * 2.7, 0.035, 44 + Math.cos(a) * 2.7, 0.6, 0.01, 0.3, a); }
  B.box('#7e7466', -2, -1.2, 51.6, 2.8, 2.4, 5.4); B.box('#c8b08a', -2, 0.02, 51.6, 2.0, 0.02, 5.2);
  for (let i = 0; i < 4; i++) B.box('#bdb6a8', -2, 0.12 + i * 0.3, 52.4 + i * 0.5, 2.4, 0.26, 0.52);
  torii(B, -2, 50.2, 0, 0.8); S.push(circ(-3.28, 50.2, 0.22, 4), circ(-0.72, 50.2, 0.22, 4));
  Z.gates.push({ flag: 'c10race', x: -2, z: 50.8, hw: 1.3, hd: 0.3, h: 2.4, style: 'barrier' });
  Z.exits.push({ x0: -3.2, z0: 53.4, x1: -0.8, z1: 54.4, to: 'galepeak', at: [0, -17.6, 0], flag: 'c10race' });
  // the clan's carry kite: a big red kite on a post that flies travellers back to the village
  B.cyl('#4a3426', 2.6, 1.4, 41.4, 0.1, 2.8, 6); B.box('#b8322a', 2.6, 2.9, 41.4, 1.6, 1.2, 0.05); B.box('#ffd27a', 2.6, 2.9, 41.43, 0.9, 0.2, 0.05);
  Z.exits.push({ x0: 2.0, z0: 40.6, x1: 3.2, z1: 41.0, to: 'kitecliffs', at: [0, -11.2, Math.PI] });
  // Chapter 11: a blue Clan kite that flies travellers down the coast to Shiose Cove
  if (F && F.ch11) { B.cyl('#4a3426', -6.4, 1.4, 41.4, 0.1, 2.8, 6); B.box('#2a6aa8', -6.4, 2.9, 41.4, 1.6, 1.2, 0.05); B.box('#f2ecdc', -6.4, 2.9, 41.43, 0.9, 0.2, 0.05); S.push(circ(-6.4, 41.4, 0.16, 3));
    Z.exits.push({ x0: -7.0, z0: 40.6, x1: -5.8, z1: 41.0, to: 'shiose', at: [-12.2, -18.6, 0.6], flag: 'ch11' }); }
  for (const x of [-4.6, 0.6]) { stoneLantern(B, x, 47.2, lights, 0.8); S.push(circ(x, 47.2, 0.32, 2)); }
  Z.npcs.push({ id: 'tobi', kind: 'tobi', name: 'Tobi', x: 1.6, z: -18.0, yaw: -Math.PI / 2 }, { id: 'kaze', kind: 'clanA', name: 'Kaze', x: 4.4, z: -21.4, yaw: -2.2 }, { id: 'momiji', kind: 'clanB', name: 'Momiji', x: -3.2, z: -21.0, yaw: 1.6 });
  Z.enemies.push(['crow', 16.2, -19.4], ['crow', 19.6, -13.6], ['wisp', -18.6, -15.4], ['tanuki', -15.2, -12.6], ['wisp', -17.4, -10.8]);
  Z.signs.push({ x: 2.4, z: -28.4, yaw: Math.PI, text: 'Hayate Cliffs, home of the Kite Clan. Mind the gorge. (If you fall, a kite string is never far away.)' },
    { x: 1.8, z: -12.8, yaw: Math.PI, text: 'The Gale Race. From the race deck to the Summit Deck: fly through the gold rings and ride the warm winds. First to land wins.' });
  // the gorge: a river far below, mist drifting past, and far mountains all round
  B.add(new THREE.PlaneGeometry(500, 500, 1, 1), '#4a6a52', 0, -44, 0, 1, 1, 1, -Math.PI / 2, 0, 0); B.box('#3a6a7a', 0, -43.8, 10, 14, 0.2, 400);
  for (let i = 0; i < 70; i++) { const a = R() * 6.283, d = 30 + Math.sqrt(R()) * 160, r = 6 + R() * 12; B.sph('#f4f6fa', Math.cos(a) * d, -14 - R() * 20, Math.sin(a) * d, r, r * 0.3, 10); }
  for (let i = 0; i < 22; i++) { const a = R() * 6.283, d = 26 + R() * 40; const pr = 2 + R() * 4, ph = 50 + R() * 20, px = Math.cos(a) * d, pz = 10 + Math.sin(a) * d;
    // keep the tall background pillars clear of the stacks and the race course, so none stands in front of the camera
    if (Z.floors.some(q => q.t === 'c' && Math.hypot(px - q.x, pz - q.z) < q.r + pr + 7) || Z.c10course.some(q => Math.hypot(px - q.x, pz - q.z) < pr + 6)) continue;
    const t = rockPillar(B, R, px, pz, pr, -20 - ph / 2, -20 + ph / 2, 10); B.cyl('#7fa864', t[0], t[1] + 0.05, t[2], t[3] * 1.02, 0.12, 12); if (R() < 0.6) pine(B, t[0], t[2], 0.8 + R() * 0.6); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, d = 140 + R() * 40; farPeak(B, Math.cos(a) * d, -40, Math.sin(a) * d, 22 + R() * 12, 60 + R() * 30, 1010 + k, '#5a6488', '#f2f4fa', '#c8d4ea', 0.5); }
  for (const [x, z, s] of [[-6.4, -24.2, 1.0], [6.6, -22.4, 0.9], [-19.6, -17.6, 0.8], [20.4, -20.6, 0.8], [-5.8, 46.4, 0.9], [2.4, 47.6, 0.8]]) { pine(B, x, z, s); S.push(circ(x, z, 0.3 * s, 4)); }
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The Gale Summit: a round windswept summit above the clouds, where the Clan's great kite is tied. Its string has snapped, and the Grey Kite flies wild. */
function galepeak(F) {
  const Z = {
    id: 'galepeak', name: 'The Gale Summit', jp: '疾風の頂', song: 'ch10', amb: 'heights', kill: 'void', noLeap: true,
    noLeapHint: 'The sky is too wide to dash across.',
    sky: { top: '#24529e', mid: '#88b6e8', bot: '#fbe6cc', fog: '#d4e0f0', near: 55, far: 220 },
    light: { sky: '#fff2e0', ground: '#8a9070', hemi: 1.2, sun: '#ffecd0', sunI: 1.5, dir: [-0.4, 0.55, 0.6] },
    floors: [{ t: 'c', x: 0, z: 0, r: 10.5 }, rect(-1.5, -17, 1.5, -9.8), rect(-4, -20.6, 4, -16.4)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -17.6, 0], arena: { x: 0, z: 0, r: 9.8 }
  };
  const S = Z.solids, B = new Builder(), R = rng(1111), lights = [];
  rockStack(B, 0, 0, 10.5, R, '#86a86a'); rockStack(B, 0, -18.5, 4.2, R);
  B.box('#7e7466', 0, -1.2, -13.4, 3.4, 2.4, 7.6); B.box('#c8b08a', 0, 0.02, -13.4, 2.4, 0.02, 7.4);
  B.cyl('#d8ccb4', 0, 0.02, 0, 3.2, 0.01, 36); B.cyl('#8a8070', 0, 0.025, 0, 2.4, 0.01, 30);
  for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283; B.sph('#7a7468', Math.sin(a) * 10.2, 0.16, Math.cos(a) * 10.2, 0.34, 0.24, 6); }
  // the great spool where the Clan ties its dragon kite: the string has snapped, and the frayed end flaps in the wind
  B.cyl('#5a3a2a', 0, 1.2, 8.6, 0.9, 2.4, 14); B.cyl('#b89a68', 0, 1.2, 8.6, 1.0, 1.6, 14); B.cyl('#4a3426', 0, 2.5, 8.6, 1.1, 0.16, 14); B.cyl('#4a3426', 0, -0.0, 8.6, 1.1, 0.16, 14);
  B.add(G.cyl(5), '#b89a68', 0.6, 2.2, 7.4, 0.03, 1.6, 0.03, 0.9, 0, 0.4); S.push(circ(0, 8.6, 1.1, 3));
  torii(B, 0, -16.8, 0, 0.95); S.push(circ(-1.52, -16.8, 0.25, 4), circ(1.52, -16.8, 0.25, 4));
  Z.exits.push({ x0: -4, z0: -21.2, x1: 4, z1: -20.4, to: 'kitecliffs', at: [-2, 46.6, Math.PI] });
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -10.4, hw: 1.6, hd: 0.4, h: 2.6, style: 'seal' });
  // three Kite Wing pads round the rim: they only catch the wind while the Grey Kite is dizzy
  Z.c10bpads = [{ x: 6.6, z: -1.4 }, { x: -6.6, z: -1.4 }, { x: 0, z: -6.8 }];
  for (const p of Z.c10bpads) kitePad(B, p.x, p.z);
  for (const x of [-2.8, 2.8]) { stoneLantern(B, x, -18.6, lights, 0.85); S.push(circ(x, -18.6, 0.34, 2)); }
  for (let i = 0; i < 160; i++) { const a = R() * 6.283, d = 16 + Math.sqrt(R()) * 190, r = 9 + R() * 14; B.sph(i % 3 ? '#f6f4f8' : '#fbeee2', Math.cos(a) * d, -24 - R() * 8, Math.sin(a) * d, r, r * (0.3 + R() * 0.2), 10); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, d = 150 + R() * 40; farPeak(B, Math.cos(a) * d, -40, Math.sin(a) * d, 22 + R() * 12, 60 + R() * 30, 1111 + k, '#5a6488', '#f2f4fa', '#c8d4ea', 0.5); }
  Z.static = B; Z.glows = lights;
  return Z;
}
/* ===================== Chapter 11: Shiose Cove and the Drowned Shrine ===================== */
// a torii standing in the sea: the same red gate, started from a sunken base height y0
function seaTorii(B, x, y0, z, s) {
  for (const d of [-1.6, 1.6]) { B.cyl('#b8392b', x + d * s, y0 + 2 * s, z, 0.2 * s, 4 * s, 8); B.cyl('#2a1a1a', x + d * s, y0 + 0.2 * s, z, 0.26 * s, 0.4 * s, 8); }
  B.box('#b8392b', x, y0 + 3.3 * s, z, 4.0 * s, 0.25 * s, 0.3 * s); B.box('#2a1a1a', x, y0 + 4.05 * s, z, 4.8 * s, 0.3 * s, 0.45 * s); B.box('#b8392b', x, y0 + 3.75 * s, z, 0.3 * s, 0.6 * s, 0.2 * s);
}
// a little shrine hall: stone base, red posts, white walls and a sweeping dark roof, built from base height y0
function seaHall(B, x, y0, z, w, d, h, wall, roof) {
  B.box('#8a8476', x, y0 + 0.3, z, w + 0.8, 0.6, d + 0.8);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl('#a8392e', x + sx * w / 2, y0 + 0.6 + h / 2, z + sz * d / 2, 0.16, h, 8);
  B.box(wall || '#ece4d2', x, y0 + 0.6 + h / 2, z, w - 0.2, h, d - 0.2);
  B.box('#3a2a22', x, y0 + 0.6 + h * 0.4, z - d / 2 + 0.08, w * 0.34, h * 0.8, 0.08);
  B.add(G.cone(4), roof || '#2e3a48', x, y0 + 0.6 + h + 0.9, z, w * 0.86, 1.8, d * 0.86, 0, Math.PI / 4, 0);
  B.box('#c8a860', x, y0 + 0.6 + h + 1.82, z, 0.5, 0.12, d * 0.9);
}
// a bubble vent: a ring of pale stones round a crack in the sea floor, where fresh air bubbles up
function ventRing(B, x, z) {
  B.cyl('#5a6a68', x, 0.03, z, 0.95, 0.06, 18); B.cyl('#1e3238', x, 0.05, z, 0.5, 0.04, 14);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; B.sph(i % 2 ? '#9aa8a4' : '#b8c4c0', x + Math.cos(a) * 0.78, 0.1, z + Math.sin(a) * 0.78, 0.2, 0.14, 7); }
}
// a cluster of coral and anemones on a rock
function coral(B, x, z, s, R) {
  const C = ['#e86a7a', '#f0a050', '#c86ab8', '#ffd27a', '#6ac8b8', '#ff8a6a'];
  B.sph('#5e6a6a', x, 0.1 * s, z, 0.7 * s, 0.4 * s, 8);
  for (let i = 0; i < 5; i++) { const a = R() * 6.283, d = R() * 0.5 * s, c = C[Math.floor(R() * C.length)];
    if (i % 2) { B.cyl(c, x + Math.cos(a) * d, 0.3 * s + 0.2, z + Math.sin(a) * d, 0.07 * s, 0.6 * s + R() * 0.4, 5); B.sph(c, x + Math.cos(a) * d, 0.62 * s + 0.4, z + Math.sin(a) * d, 0.14 * s, 0.1 * s, 6); }
    else B.sph(c, x + Math.cos(a) * d, 0.3 * s, z + Math.sin(a) * d, 0.26 * s, 0.32 * s, 7); }
}
function shiose(F) {
  const risen = !!(F && (F.c11end || F.c11rise));
  const Z = {
    id: 'shiose', name: 'Shiose Cove', jp: '潮瀬の入り江', song: 'ch11', amb: 'river', kill: 'water', noLeap: true,
    noLeapHint: 'The sea is far too wide to dash across.',
    sky: { top: '#3a74bc', mid: '#9ccaee', bot: '#fbeedc', fog: '#d2e2ee', near: 50, far: 210 },
    light: { sky: '#fff4e6', ground: '#9a9478', hemi: 1.2, sun: '#fff0d8', sunI: 1.45, dir: [0.4, 0.55, 0.6] },
    floors: [rect(-15, -26, 15, -9), rect(-1.1, -9.4, 1.1, 15.4), { t: 'c', x: 0, z: 17, r: 2.6 }],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -20, 0]
  };
  const S = Z.solids, B = new Builder(), R = rng(1121), lights = [];
  // the beach: a crescent of pale sand under the cliffs, wet and dark where the sea meets it
  B.box('#e6d4a6', 0, -0.6, -17.5, 30.6, 1.2, 17); B.box('#d2bc8e', 0, 0.006, -9.7, 30.6, 0.012, 1.3); B.box('#c8b088', 0, risen ? -0.75 : -0.9, -6.8, 34, 0.5, 5);
  if (risen) for (let i = 0; i < 18; i++) B.sph(i % 2 ? '#8a8070' : '#a89a86', -14 + R() * 28, -0.5, -7 + R() * 3, 0.3 + R() * 0.4, 0.18, 7);
  for (let i = 0; i < 46; i++) { const x = -14 + R() * 28, z = -25 + R() * 15; B.sph(['#f4ece0', '#e8c8b8', '#d8d0c0', '#c8b8a0'][i % 4], x, 0.03, z, 0.06 + R() * 0.08, 0.03, 6); }
  for (let i = 0; i < 9; i++) B.box('#dcc89c', -12 + i * 3 + R(), 0.008, -14 + R() * 6, 2.4, 0.01, 0.08, R() * 0.4 - 0.2);
  // the cliffs of Hayate behind, and two rocky arms running out to sea round the cove
  B.box('#6e665a', 0, 16, -30, 92, 34, 6);
  for (let i = 0; i < 24; i++) { const x = -40 + i * 3.6 + R(); B.sph(i % 2 ? '#6a6256' : '#776e60', x, 1 + R() * 2, -26.8 - R(), 1 + R() * 1.4, 1.6 + R(), 8); }
  for (const sx of [-1, 1]) { B.box('#7a7062', sx * 19, 5, -14, 7, 12, 26); for (let z = -2; z < 30; z += 3.2) { const r = 2.2 + R() * 2.4; B.sph(z % 2 ? '#7a7062' : '#6e665a', sx * (18 + R() * 3 + z * 0.12), -0.6, z, r, r * (0.8 + R() * 0.6), 9); } }
  S.push(box(-15.6, -17.5, 0.5, 9, 3), box(15.6, -17.5, 0.5, 9, 3), box(0, -26.4, 16, 0.4, 3));
  // a zigzag stair cut into the cliff, and the Clan's carry kite that flies travellers back up to Hayate Cliffs
  for (let i = 0; i < 9; i++) { const up = i * 1.3; B.box('#8a8070', -12.4 + (i % 2 ? 1.6 : -1.6), 0.4 + up, -26.6, 3.2, 0.3, 1.2); }
  B.cyl('#4a3426', -12.6, 1.5, -23.4, 0.1, 3, 6); B.box('#3e7ab8', -12.6, 3.0, -23.4, 1.6, 1.2, 0.05); B.box('#ffffff', -12.6, 3.0, -23.37, 0.9, 0.2, 0.05); S.push(circ(-12.6, -23.4, 0.16, 3));
  Z.exits.push({ x0: -13.4, z0: -24.4, x1: -11.8, z1: -23.8, to: 'kitecliffs', at: [-4.6, 42.2, Math.PI * 0.5] });
  // the fishing huts, boats pulled up on the sand and nets drying on racks
  house(B, -9.5, -20.6, 4, 3.2, 0.3, { roof: '#4a6a7a', h: 2.4 }); S.push(circ(-9.5, -20.6, 2.4, 5));
  house(B, 9.8, -21.4, 3.6, 3, -0.3, { roof: '#7a4a3a', h: 2.3 }); S.push(circ(9.8, -21.4, 2.2, 5));
  for (const [x, z, ry, c] of [[-6.2, -12.6, 0.4, '#8a5a3a'], [11.8, -13.2, -0.6, '#5a6a8a']]) {
    B.box(c, x, 0.3, z, 1.3, 0.5, 3.4, ry); B.box('#d8c8a8', x, 0.58, z, 1.0, 0.06, 3.0, ry); B.add(G.cone(4), c, x + Math.sin(ry) * 1.9, 0.32, z + Math.cos(ry) * 1.9, 0.6, 0.8, 0.3, Math.PI / 2, ry, Math.PI / 4);
    B.box('#6a4a32', x - Math.cos(ry) * 1.1, 0.05, z + Math.sin(ry) * 1.1, 0.12, 0.08, 2.4, ry + 0.3); S.push(circ(x, z, 1.1, 1));
  }
  for (const [x, z, ry] of [[3.4, -23.6, 0], [-2.8, -24.2, 0.2]]) { for (const s of [-1, 1]) { B.cyl('#6a4a32', x + Math.cos(ry) * s * 1.3, 0.9, z - Math.sin(ry) * s * 1.3, 0.06, 1.8, 6); S.push(circ(x + Math.cos(ry) * s * 1.3, z - Math.sin(ry) * s * 1.3, 0.12, 2)); }
    B.box('#6a4a32', x, 1.75, z, 2.8, 0.06, 0.06, ry); B.box('#7a8a7a', x, 1.2, z, 2.4, 1.0, 0.02, ry); }
  // the pier: a long plank walk out over the water to a round landing, where divers go down
  for (let z = -9.2, i = 0; z < 15.4; z += 0.5, i++) B.box(i % 2 ? '#8a6a4a' : '#7a5a40', 0, -0.04, z, 2.2, 0.08, 0.44);
  for (let z = -8; z < 15; z += 2.4) for (const s of [-1, 1]) B.cyl('#4a3426', s * 1.15, -1.4, z, 0.12, 2.8, 6);
  B.cyl('#7a5a40', 0, -0.06, 17, 2.6, 0.12, 24); B.cyl('#8a6a4a', 0, -0.0, 17, 2.45, 0.02, 24);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; B.cyl('#4a3426', Math.sin(a) * 2.45, -1.0, 17 + Math.cos(a) * 2.45, 0.13, 2.4, 6); }
  for (const a of [0.9, -0.9, 2.2, -2.2]) { B.cyl('#4a3426', Math.sin(a) * 2.3, 0.4, 17 + Math.cos(a) * 2.3, 0.08, 0.8, 6); S.push(circ(Math.sin(a) * 2.3, 17 + Math.cos(a) * 2.3, 0.12, 1)); }
  B.box('#8a8476', 1.6, 0.18, 15.9, 0.6, 0.36, 0.4); B.box('#5aa8a0', 1.6, 0.37, 15.9, 0.42, 0.02, 0.24);
  for (const x of [-2.2, 2.2]) { stoneLantern(B, x, -10.4, lights, 0.75); S.push(circ(x, -10.4, 0.3, 2)); }
  // the tide stones: painted marks that show where the evening tide should stand. The sea is far above them.
  for (let i = 0; i < 5; i++) { const x = 4.4 + i * 2.2, z = -7.4 + i * 1.6, y = risen ? -0.2 : -0.6; B.cyl('#8a8070', x, y, z, 0.2, 2.0, 7); B.cyl('#f2ece0', x, y + 0.55, z, 0.21, 0.08, 7); }
  // the shrine out at sea: only its torii and the tip of its roof show above the tide, until the tide song is sung
  if (!risen) {
    seaTorii(B, 0, -3.4, 38, 1.4); B.add(G.cone(4), '#2e3a48', 0, 0.2, 47, 4.6, 2.4, 3.8, 0, Math.PI / 4, 0); B.box('#c8a860', 0, 1.4, 47, 0.4, 0.12, 3.4);
    B.add(G.cone(4), '#2e3a48', 6.6, -0.2, 44.6, 1.6, 1.2, 1.6, 0, Math.PI / 4, 0);
    for (let i = 0; i < 10; i++) B.sph('#6a7a7a', -8 + R() * 18, -0.3, 36 + R() * 14, 0.4 + R() * 0.5, 0.2, 7);
  } else {
    // the risen island is its own piece, so the tide song can lift it out of the sea
    const I = Z.c11isle = new Builder(), B = I;
    B.cyl('#7e7466', 0, -1.2, 46, 10, 2.6, 26); B.cyl('#86a86a', 0, 0.1, 46, 9.6, 0.02, 26); B.cyl('#c8b8a0', 0, 0.12, 42, 1.2, 0.02, 12);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; B.sph(i % 2 ? '#6a6256' : '#776e60', Math.sin(a) * 9.8, -0.4, 46 + Math.cos(a) * 9.8, 1.2 + R(), 0.9, 8); }
    seaTorii(B, 0, 0.1, 38.4, 1.4); seaHall(B, 0, 0.1, 47.6, 6, 4.4, 2.6); seaHall(B, 6.4, 0.1, 44.6, 2.4, 2.4, 2.2, '#e8dcc4');
    for (const x of [-2.4, 2.4]) stoneLantern(B, x, 41.2, null, 0.8);
    for (let i = 0; i < 12; i++) B.sph('#4a7a5a', -6 + R() * 12, 0.3, 42 + R() * 9, 0.3, 0.4, 6);
  }
  // far islands on the horizon
  for (const [x, z, r] of [[-60, 110, 14], [40, 130, 20], [90, 90, 10], [-110, 70, 18]]) { B.sph('#5a6488', x, -4, z, r, r * 0.5, 12); B.sph('#6a7a5a', x, 2, z, r * 0.7, r * 0.3, 10); }
  Z.npcs.push({ id: 'isa', kind: 'isa', name: 'Isa', x: 5.6, z: -11.4, yaw: 0.5 }, { id: 'ama', kind: 'ama', name: 'Ama', x: -4.8, z: -18.6, yaw: 0.9 });
  S.push(circ(5.6, -11.4, 1.0, 1.4));
  Z.enemies.push(['crow', -11.4, -15.4], ['tanuki', 12.4, -17.6]);
  Z.signs.push({ x: -2.2, z: -11.4, yaw: Math.PI, text: 'Shiose Cove. Mind the tide. (The tide stones say it should have gone out hours ago.)' });
  Z.c11dive = { x: 0, z: 18.2 };
  if (F && F.ch12) { B.cyl('#4a3426', -4.7, 0.9, -10.6, 0.05, 1.8, 6); B.box('#2a2226', -4.7, 1.78, -10.45, 0.04, 0.04, 0.34); B.sph('#ffb860', -4.7, 1.55, -10.3, 0.16, 0.22, 10, { emissive: '#ff8a2a' }); lights.push([-4.7, 1.55, -10.3, '#ffae5a', 2.4, 1]); S.push(circ(-4.7, -10.6, 0.12, 2));
    Z.exits.push({ x0: -6.4, z0: -10.4, x1: -5.0, z1: -9.9, to: 'kamibi', at: [0, -27.6, 0], flag: 'ch12' }); }
  Z.exits.push({ x0: -0.9, z0: 17.6, x1: 0.9, z1: 18.8, to: 'seabed', at: [0, -21.4, 0], flag: 'c11bub' });
  Z.water = { x: 0, z: 40, w: 220, d: 110, y: risen ? -0.9 : -0.42, color: '#2a7896', mirror: true, lake: true };
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The Drowned Shrine: the shrine's front courtyard, under the tide. Popo walks the sea floor inside Hotaru's air bubble. */
function seabed(F) {
  const Z = {
    id: 'seabed', name: 'The Drowned Shrine', jp: '沈みの社', song: 'ch11', amb: 'cave', kill: 'void', noLeap: true, under: true,
    noLeapHint: 'Too far to dash underwater. Jump, and press jump again to kick upward.',
    sky: { top: '#0c3850', mid: '#1a6680', bot: '#2a8890', fog: '#1d6478', near: 7, far: 62 },
    light: { sky: '#9ae0ea', ground: '#2a4a4a', hemi: 1.15, sun: '#c8f4ff', sunI: 1.25, dir: [0.25, 1, 0.3] },
    floors: [{ t: 'c', x: 0, z: 0, r: 17 }, rect(-2.2, -24.4, 2.2, -16), rect(-1.4, 12, 1.4, 16.8)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -21.4, 0]
  };
  const S = Z.solids, B = new Builder(), R = rng(1131), lights = [];
  // the sea floor: pale sand with rippled ridges, and the old stone path up to the shrine
  B.cyl('#c8b894', 0, -0.4, 0, 19, 0.8, 40); B.box('#c8b894', 0, -0.4, -20, 5, 0.8, 9);
  for (let i = 0; i < 40; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 16; B.box('#b8a884', Math.cos(a) * d, 0.006, Math.sin(a) * d, 1.6 + R(), 0.01, 0.07, R() * 3); }
  for (let z = -23, i = 0; z < 12; z += 1.1, i++) B.box(i % 3 ? '#9aa4a0' : '#8a9490', (R() - 0.5) * 0.2, 0.02, z, 2.2, 0.04, 0.95, (R() - 0.5) * 0.08);
  // the rocky rim that walls in the courtyard
  for (let i = 0; i < 52; i++) { const a = i / 52 * 6.283, x = Math.sin(a) * 18.2, z = Math.cos(a) * 18.2; if (Math.abs(x) < 3.4 && z < 0) continue; if (Math.abs(x) < 2.4 && z > 0) continue;
    const r = 1.6 + R() * 1.4; B.sph(i % 2 ? '#4e5e60' : '#5a6a6a', x, r * 0.5, z, r, r * (1 + R()), 9); S.push(circ(Math.sin(a) * 17.6, Math.cos(a) * 17.6, 1.5, 6)); }
  for (const s of [-1, 1]) { S.push(box(s * 2.7, -20.2, 0.4, 4.4, 6)); for (let z = -24; z < -16; z += 1.6) B.sph('#4e5e60', s * 3.2, 0.6, z, 1.1, 1.4, 8); }
  // the way back up: an anchor chain and a rope to the pier far above
  B.cyl('#c8b080', 0.6, 8, -23.6, 0.05, 16, 5); B.box('#5a5a60', 0.6, 0.3, -23.6, 1.0, 0.6, 0.2); B.add(G.torus(0.1, 14), '#5a5a60', 0.6, 0.6, -23.6, 0.4, 0.4, 0.4);
  Z.exits.push({ x0: -1.4, z0: -24.4, x1: 1.4, z1: -23.8, to: 'shiose', at: [0, 15.8, Math.PI] });
  // the sunken torii at the courtyard gate
  seaTorii(B, 0, 0, -13, 1.1); S.push(circ(-1.76, -13, 0.26, 4), circ(1.76, -13, 0.26, 4));
  // patch A: a garden of stone lanterns, west
  for (const [x, z] of [[-10.6, -7.6], [-11.4, -3.6], [-6.2, -9.6]]) { stoneLantern(B, x, z, null, 0.9); S.push(circ(x, z, 0.34, 2)); }
  // patch B: the old offering hall, east, fallen in and grown over with coral
  B.box('#8a8476', 10.4, 0.2, 1.6, 6.4, 0.4, 5); for (const [x, z] of [[7.6, -0.4], [13.2, -0.4], [13.2, 3.6]]) { B.cyl('#a8392e', x, 1.2, z, 0.18, 2.4, 8); S.push(circ(x, z, 0.24, 3)); }
  B.cyl('#a8392e', 7.6, 0.5, 3.6, 0.18, 1.0, 8); B.box('#3a3a40', 11.6, 0.3, 4.6, 2.6, 0.5, 0.3, 0.3); B.box('#e8dcc4', 13.4, 1.0, 1.6, 0.2, 1.6, 3.2); S.push(box(13.4, 1.6, 0.15, 1.6, 2));
  B.add(G.cone(4), '#2e3a48', 15.4, 0.6, 5.2, 2.6, 1.2, 2.2, 0.5, Math.PI / 4, 0.3);
  // patch C: the empty bell tower, north-west, its great bell gone
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { B.cyl('#a8392e', -7.6 + sx * 1.3, 2.0, 8.6 + sz * 1.3, 0.16, 4, 8); S.push(circ(-7.6 + sx * 1.3, 8.6 + sz * 1.3, 0.22, 4)); }
  B.box('#3a2a22', -7.6, 4.0, 8.6, 3.2, 0.2, 0.3); B.add(G.cone(4), '#2e3a48', -7.6, 4.8, 8.6, 2.6, 1.2, 2.6, 0, Math.PI / 4, 0); B.box('#8a8476', -7.6, 0.15, 8.6, 3.4, 0.3, 3.4);
  // the inner hall, north: two seal stones in the path hold its door shut
  seaHall(B, 0, 0, 20.2, 10, 7.6, 3.4); S.push(box(-3.2, 16.6, 2.1, 0.6, 5), box(3.2, 16.6, 2.1, 0.6, 5), box(0, 20.2, 5.4, 3.4, 5));
  B.box('#0e1a20', 0, 1.6, 16.42, 2.6, 3.2, 0.04);
  Z.gates.push({ flag: 'c11seal', x: 0, z: 14.4, hw: 1.5, hd: 0.3, h: 2.6, style: 'seal' });
  Z.exits.push({ x0: -1.4, z0: 15.6, x1: 1.4, z1: 16.6, to: 'bellhall', at: [0, -14.6, 0], flag: 'c11seal' });
  Z.c11seals = [{ k: 'L', x: -2.8, z: 11.2 }, { k: 'R', x: 2.8, z: 11.2 }];
  for (const x of [-4.6, 4.6]) { stoneLantern(B, x, 13.6, null, 0.9); S.push(circ(x, 13.6, 0.34, 2)); }
  Z.c11patch = [{ k: 'A', x: -8.6, z: -6.0 }, { k: 'B', x: 9.6, z: 1.8 }, { k: 'C', x: -7.6, z: 8.6 }];
  Z.c11clams = { A: [-7.0, -7.4], B: [9.0, 3.8], C: [-5.6, 9.4] };
  Z.c11vents = [[0, -19.4], [-4.4, -6.8], [5.6, -3.2], [0, 4.6], [-11.4, 3.4], [11.6, 8.0], [0, 9.2]];
  for (const [x, z] of Z.c11vents) ventRing(B, x, z);
  // coral, sea rocks, shells and starfish all round the courtyard
  for (const [x, z, s] of [[-13.4, -9.4, 1.2], [-4.4, -14.4, 0.9], [6.2, -12.6, 1.1], [13.6, -7.4, 1.3], [-14.6, 6.2, 1.1], [3.6, -8.2, 0.7], [-2.6, 6.6, 0.7], [13.2, 9.8, 1.0], [-11.6, 12.4, 1.2], [7.4, 12.8, 0.9], [-9.6, 0.4, 0.8], [15.0, 1.4, 0.9]]) { coral(B, x, z, s, R); S.push(circ(x, z, 0.55 * s, 1.4)); }
  for (let i = 0; i < 30; i++) { const a = R() * 6.283, d = 4 + Math.sqrt(R()) * 12, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 1.6) continue;
    if (i % 3 === 0) { for (let k = 0; k < 5; k++) { const q = k / 5 * 6.283; B.box('#f08a5a', x + Math.sin(q) * 0.12, 0.03, z + Math.cos(q) * 0.12, 0.08, 0.03, 0.22, q); } }
    else B.sph(['#e8dcd0', '#d8b8c0', '#c8c0b0'][i % 3], x, 0.04, z, 0.12, 0.06, 6); }
  // kelp and fish: the game sways the kelp and swims the fish
  Z.c11kelp = []; for (let i = 0; i < 26; i++) { const a = R() * 6.283, d = 12 + R() * 4.6, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 3.6 && (z < -10 || z > 10)) continue; Z.c11kelp.push([x, z, 2.4 + R() * 3.6]); }
  for (const [x, z] of [[-3.6, -10.4], [3.8, -16.2], [-12.4, -1.2], [10.4, -5.8], [6.4, 7.4]]) Z.c11kelp.push([x, z, 2 + R() * 1.6]);
  // only a few kelp sway (the ones near the path); the rest are drawn once as still fronds
  Z.c11kelp = Z.c11kelp.filter((k, i) => { if (i < 7 || i >= Z.c11kelp.length - 5) return true; const [x, z, h] = k; for (let y = 0; y < h; y += 0.6) B.add(G.box(), i % 2 ? '#3a7a4a' : '#4a8a3a', x + Math.sin(y * 1.3 + i) * 0.12, y + 0.3, z, 0.22, 0.6, 0.06, 0, i, Math.sin(y + i) * 0.2); return false; });
  Z.c11fish = [[-6, -2, 4.4, 2.2], [7, -8, 3.8, 2.6], [-2, 9, 5.6, 2.0], [10, 6, 4.8, 1.8]];
  Z.enemies.push(['wisp', 11.2, -1.6], ['tanuki', 7.2, 5.2], ['wisp', 12.2, 5.0], ['wisp', -10.4, 10.8], ['kasa', -4.6, 11.6]);
  Z.signs.push({ x: 2.2, z: -15.4, yaw: Math.PI, text: 'Shiose Shrine. Each evening, the tide is sung home from here. The inner hall opens only while both seal stones are pressed at once.' });
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The Bell Chamber: a round stone chamber under the inner hall, where the shrine's great bell hangs. Six dark holes in its wall. */
function bellhall(F) {
  const Z = {
    id: 'bellhall', name: 'The Bell Chamber', jp: '鐘の間', song: 'ch11', amb: 'chamber', kill: 'void', noLeap: true, under: true,
    noLeapHint: 'Too far to dash underwater.',
    sky: { top: '#0a2a3e', mid: '#14506a', bot: '#1e6a7a', fog: '#174f62', near: 9, far: 54 },
    light: { sky: '#8ad0e0', ground: '#1e3a40', hemi: 1.05, sun: '#b8ecff', sunI: 1.15, dir: [0.15, 1, 0.25] },
    floors: [{ t: 'c', x: 0, z: 0, r: 10.2 }, rect(-1.6, -17.4, 1.6, -9.6)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -14.6, 0], arena: { x: 0, z: 0, r: 9.6 }
  };
  const S = Z.solids, B = new Builder(), R = rng(1141), lights = [];
  B.cyl('#7a8480', 0, -0.4, 0, 11, 0.8, 44); B.cyl('#8a9490', 0, 0.01, 0, 10.4, 0.02, 44);
  for (let k = 0; k < 4; k++) B.add(G.torus(0.02, 60), '#5a6a68', 0, 0.03, 0, 2.4 + k * 2.2, 2.4 + k * 2.2, 1, Math.PI / 2, 0, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; B.box('#6a7470', Math.sin(a) * 5.6, 0.025, Math.cos(a) * 5.6, 0.08, 0.01, 7.6, a); }
  // the round wall, with six dark holes where something long and grey lives
  Z.c11holes = [];
  for (const deg of [30, 90, 145, 215, 270, 330]) { const a = deg * Math.PI / 180; Z.c11holes.push({ x: Math.sin(a) * 10.5, z: Math.cos(a) * 10.5, a }); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, x = Math.sin(a) * 11.2, z = Math.cos(a) * 11.2; if (Math.abs(x) < 2 && z < 0) continue;
    B.box(i % 2 ? '#5e6866' : '#56605e', x, 4.4, z, 1.9, 8.8, 1.2, a); S.push(circ(Math.sin(a) * 10.9, Math.cos(a) * 10.9, 0.95, 9)); }
  for (const h of Z.c11holes) { const ix = Math.sin(h.a) * 10.56, iz = Math.cos(h.a) * 10.56;
    B.add(G.disc(), '#04080a', ix, 1.2, iz, 1.15, 1.25, 1, 0, h.a + Math.PI, 0, { basic: true }); B.add(G.torus(0.14, 20), '#8a8476', Math.sin(h.a) * 10.48, 1.2, Math.cos(h.a) * 10.48, 1.2, 1.3, 1.2, 0, h.a, 0);
    for (let k = 0; k < 4; k++) B.sph('#4a7a5a', Math.sin(h.a + 0.12 * (k - 1.5)) * 10.4, 0.1, Math.cos(h.a + 0.12 * (k - 1.5)) * 10.4, 0.2, 0.3, 6); }
  B.cyl('#3e4846', 0, 9.2, 0, 11.6, 0.6, 44);
  B.box('#3a2a22', 0, 8.4, 0, 0.5, 0.5, 21); B.box('#3a2a22', 0, 8.4, 0, 21, 0.5, 0.5);
  // the corridor down from the inner hall
  B.box('#7a8480', 0, -0.4, -13.6, 3.6, 0.8, 8); for (const s of [-1, 1]) { B.box('#56605e', s * 2.2, 3, -13.6, 1, 6, 8); S.push(box(s * 2.0, -13.6, 0.3, 4, 6)); }
  Z.exits.push({ x0: -1.6, z0: -17.4, x1: 1.6, z1: -16.9, to: 'seabed', at: [0, 13.2, Math.PI] });
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -10.4, hw: 1.6, hd: 0.4, h: 2.6, style: 'seal' });
  Z.c11vents = [[0, -13.4], [4.4, 4.4], [-4.4, 4.4], [4.4, -4.4], [-4.4, -4.4]];
  for (const [x, z] of Z.c11vents) ventRing(B, x, z);
  for (const x of [-1.2, 1.2]) { stoneLantern(B, x, -16.2, lights, 0.7); S.push(circ(x, -16.2, 0.28, 2)); }
  for (let i = 0; i < 10; i++) { const a = R() * 6.283, d = 8.6 + R() * 1.2; coral(B, Math.sin(a) * d, Math.cos(a) * d, 0.6, R); }
  Z.c11kelp = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.3, d = 9.8; if (Math.abs(Math.sin(a) * d) < 2.4 && Math.cos(a) < 0) continue; Z.c11kelp.push([Math.sin(a) * d, Math.cos(a) * d, 2 + R() * 2]); }
  Z.c11fish = [[0, 0, 7.4, 4.6]];
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ===================== Chapter 12: Kamibi Market and the Lantern Tower ===================== */
// a market stall facing direction ry: wooden counter in front, a paper screen behind, posts and a striped awning, goods and a lantern
function kStall(B, x, z, w, d, ry, cloth, R, lights) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  B.box('#5e4230', x, 0.04, z, w, 0.08, d, ry);
  let p = at(0, d / 2 - 0.3); B.box('#7e5636', p[0], 0.48, p[1], w - 0.3, 0.96, 0.5, ry); B.box('#a8784a', p[0], 1.0, p[1], w - 0.1, 0.06, 0.66, ry);
  p = at(0, -d / 2 + 0.06); B.box('#efe4cc', p[0], 1.15, p[1], w - 0.2, 2.1, 0.06, ry);
  for (let i = -1; i <= 1; i++) { const q = at(i * (w - 0.3) / 3, -d / 2 + 0.1); B.box('#4a3426', q[0], 1.15, q[1], 0.05, 2.1, 0.03, ry); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const q = at(sx * (w / 2 - 0.12), sz * (d / 2 - 0.12)); B.cyl('#4a3426', q[0], 1.3, q[1], 0.07, 2.6, 6); }
  p = at(0, 0.15); B.box('#5a3a2a', p[0], 2.62, p[1], w + 0.3, 0.08, d + 0.5, ry);
  const n = Math.max(3, Math.round(w / 0.5));
  for (let i = 0; i < n; i++) { const q = at(-w / 2 - 0.15 + (i + 0.5) * (w + 0.3) / n, d / 2 + 0.38); B.box(i % 2 ? cloth : '#f4ecdc', q[0], 2.42, q[1], (w + 0.3) / n, 0.36, 0.04, ry); }
  // goods on the counter: masks, jars, folded paper, little lanterns
  for (let i = 0; i < Math.round(w / 0.6); i++) { const q = at(-w / 2 + 0.45 + i * 0.6 + R() * 0.1, d / 2 - 0.3), k = R();
    if (k < 0.3) { B.sph('#f6f0e4', q[0], 1.18, q[1], 0.15, 0.13, 8); B.box('#d8483a', q[0], 1.22, q[1], 0.16, 0.02, 0.02, ry); }
    else if (k < 0.55) B.cyl(['#7a9a8a', '#c8a060', '#8a7aa8'][i % 3], q[0], 1.15, q[1], 0.11, 0.24, 8);
    else if (k < 0.8) B.box(['#f2e6c8', '#e8c8c0', '#c8d8e8'][i % 3], q[0], 1.07, q[1], 0.3, 0.08, 0.22, ry + R() * 0.4);
    else B.sph('#ffcf7a', q[0], 1.18, q[1], 0.1, 0.13, 8, { emissive: '#ff9a3a' }); }
  const q = at(w / 2 + 0.05, d / 2 + 0.3); B.cyl('#2a2226', q[0], 2.2, q[1], 0.015, 0.3, 4); B.sph('#ffcf7a', q[0], 1.88, q[1], 0.22, 0.3, 10, { emissive: '#ff8a2a' });
  if (lights) lights.push([q[0], 1.9, q[1], '#ffae5a', 2.2, 1]);
}
// a block of stalls between two market lanes: a raised wooden island with stalls facing out on both long sides
function kBlock(B, cx, cz, w, d, R, lights, along) {
  const cols = ['#c8403a', '#3a6a9a', '#d89a3a', '#4a8a5a', '#8a4a8a', '#c86a4a'];
  B.box('#4e3828', cx, 0.1, cz, w, 0.2, d);
  if (along === 'x') { const n = Math.max(1, Math.round(w / 2.6)), sw = w / n;
    for (let i = 0; i < n; i++) { const x = cx - w / 2 + sw * (i + 0.5); kStall(B, x, cz + d / 4, sw, d / 2, 0, cols[Math.floor(R() * 6)], R, i % 2 ? null : lights); kStall(B, x, cz - d / 4, sw, d / 2, Math.PI, cols[Math.floor(R() * 6)], R, i % 2 ? lights : null); } }
  else { const n = Math.max(1, Math.round(d / 2.6)), sd = d / n;
    for (let i = 0; i < n; i++) { const z = cz - d / 2 + sd * (i + 0.5); kStall(B, cx + w / 4, z, sd, w / 2, Math.PI / 2, cols[Math.floor(R() * 6)], R, i % 2 ? null : lights); kStall(B, cx - w / 4, z, sd, w / 2, -Math.PI / 2, cols[Math.floor(R() * 6)], R, i % 2 ? lights : null); } }
  CAMOCC.push({ x: cx, z: cz, hw: w / 2 + 0.2, hd: d / 2 + 0.3, y0: 2.4, h: 3.2 });
}
// a string of paper lanterns between two points, sagging in the middle (laid out as short straight pieces)
function kString(B, x0, y0, z0, x1, y1, z1, n, R, lights, sag) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), m = Math.max(6, Math.round(L / 0.45)); sag = sag == null ? 0.5 : sag;
  const at = k => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * sag, z0 + (z1 - z0) * k];
  for (let i = 0; i < m; i++) { const a = at(i / m), b = at((i + 1) / m); B.box('#2a2226', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0.02, 0.02, L / m + 0.02, ry); }
  const cols = ['#ffcf7a', '#ffb07a', '#ffe0a0', '#ff9a8a'];
  for (let i = 1; i <= n; i++) { const p = at(i / (n + 1)); const c = cols[Math.floor(R() * 4)]; B.box('#2a2226', p[0], p[1] - 0.12, p[2], 0.01, 0.2, 0.01, 0); B.sph(c, p[0], p[1] - 0.36, p[2], 0.17, 0.22, 10, { emissive: '#ff8a2a' }); if (lights && i % 2) lights.push([p[0], p[1] - 0.36, p[2], '#ffae5a', 1.6, 1]); }
}
// a stone lantern post with a fox face carved on it
function kFoxPost(B, x, z, s) {
  s = s || 1; B.box('#8a8476', x, 0.2 * s, z, 0.6 * s, 0.4 * s, 0.6 * s); B.box('#9a9486', x, 0.9 * s, z, 0.36 * s, 1.0 * s, 0.36 * s);
  B.add(G.cone(3), '#9a9486', x - 0.12 * s, 1.52 * s, z, 0.1 * s, 0.24 * s, 0.06 * s); B.add(G.cone(3), '#9a9486', x + 0.12 * s, 1.52 * s, z, 0.1 * s, 0.24 * s, 0.06 * s);
  B.box('#c8483a', x, 1.1 * s, z + 0.19 * s, 0.2 * s, 0.03 * s, 0.01 * s); B.sph('#ffcf7a', x, 1.62 * s, z, 0.16 * s, 0.16 * s, 8, { emissive: '#ff8a2a' });
}
// the misty drop below the market: soft mist banks, and far-off lanterns drifting in it
function kMist(B, R, x0, z0, x1, z1, y) {
  for (let i = 0; i < 18; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), r = 3 + R() * 5; B.sph(i % 2 ? '#3a3e66' : '#46487a', x, y - R() * 3, z, r, r * 0.3, 10); }
  for (let i = 0; i < 12; i++) B.sph('#ffcf7a', x0 + R() * (x1 - x0), y + 1 + R() * 3, z0 + R() * (z1 - z0), 0.12, 0.15, 6, { emissive: '#ff8a2a' });
}
// stilts under a deck, going down into the mist
function kStilts(B, x0, z0, x1, z1, step) {
  for (let x = x0; x <= x1 + 0.01; x += step) for (const z of [z0, z1]) B.cyl('#3e2c20', x, -4, z, 0.16, 8, 6);
  for (let z = z0 + step; z < z1 - 0.01; z += step) for (const x of [x0, x1]) B.cyl('#3e2c20', x, -4, z, 0.16, 8, 6);
  B.box('#3e2c20', (x0 + x1) / 2, -0.35, z0, x1 - x0, 0.3, 0.2); B.box('#3e2c20', (x0 + x1) / 2, -0.35, z1, x1 - x0, 0.3, 0.2);
}
// the Lantern Tower: a tall pagoda of red wood and paper, every roof hung with lanterns
function kTower(B, x, z, s, lights) {
  B.box('#6a5a4a', x, 0.3 * s, z, 7 * s, 0.6 * s, 7 * s);
  for (let i = 0; i < 5; i++) { const y = 0.6 * s + i * 3.2 * s, w = (6 - i * 0.8) * s;
    B.box('#efe4cc', x, y + 1.3 * s, z, w * 0.8, 2.6 * s, w * 0.8); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl('#a8392e', x + sx * w * 0.4, y + 1.3 * s, z + sz * w * 0.4, 0.14 * s, 2.6 * s, 6);
    B.add(G.cone(4), '#2e2a3a', x, y + 2.9 * s, z, w * 0.85, 0.9 * s, w * 0.85, 0, Math.PI / 4, 0);
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + Math.PI / 4; B.sph('#ffcf7a', x + Math.sin(a) * w * 0.58, y + 2.3 * s, z + Math.cos(a) * w * 0.58, 0.28 * s, 0.36 * s, 8, { emissive: '#ff8a2a' }); } }
  B.cyl('#c8a860', x, 17.4 * s, z, 0.06 * s, 2.4 * s, 6); B.sph('#ffe0a0', x, 18.8 * s, z, 0.5 * s, 0.6 * s, 10, { emissive: '#ffb040' });
  if (lights) lights.push([x, 18.8 * s, z, '#ffc070', 6 * s, 0]);
}
function kamibi(F) {
  const Z = {
    id: 'kamibi', name: 'Kamibi Market', jp: '紙火の市', song: 'ch12', amb: 'roofs', kill: 'void', noLeap: true,
    noLeapHint: 'The mist is far too wide to dash across.',
    sky: { top: '#080a24', mid: '#1c2052', bot: '#4a3a6a', fog: '#2a2a58', near: 30, far: 120 },
    light: { sky: '#b8b0ff', ground: '#3a2a3a', hemi: 1.2, sun: '#d8d8ff', sunI: 0.9, dir: [-0.3, 0.75, 0.5] },
    floors: [rect(-1.7, -31.6, 1.7, -24), rect(-6.2, -24.2, 6.2, -1.6), rect(-9.4, 4.4, 9.4, 24.4), rect(9.2, 13.8, 12.2, 16.2), { t: 'c', x: 21.4, z: 15, r: 4 }, rect(-1.8, 24.2, 1.8, 30)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -27.6, 0], moon: true, stars: true
  };
  const S = Z.solids, B = new Builder(), R = rng(1211), lights = [];
  // the dock where the boats tie up, on stilts over the misty water
  for (let z = -31.4, i = 0; z < -24; z += 0.5, i++) B.box(i % 2 ? '#7a5a40' : '#6a4a32', 0, -0.04, z, 3.4, 0.08, 0.44);
  kStilts(B, -1.6, -31.4, 1.6, -24.4, 1.4);
  for (const sx of [-1, 1]) { if (sx > 0 && F.ch13) { // Chapter 13: a gap in the east rail and a plank out to the bell boat
      S.push(box(1.85, -29.3, 0.12, 2.3, 1), box(1.85, -24.9, 0.12, 0.9, 1)); B.box('#4a3426', 1.75, 0.45, -29.3, 0.08, 0.08, 4.6); B.box('#4a3426', 1.75, 0.45, -24.9, 0.08, 0.08, 1.8);
      for (let z = -31.2; z < -24; z += 1.6) if (Math.abs(z + 26.4) > 0.5) B.cyl('#4a3426', 1.75, 0.25, z, 0.06, 0.5, 6);
      Z.floors.push(rect(1.7, -27.0, 2.7, -25.8)); B.box('#7a5a40', 2.2, -0.08, -26.4, 1.2, 0.08, 1.1); for (const sz of [-1, 1]) S.push(box(2.2, -26.4 + sz * 0.68, 0.55, 0.08, 1));
      continue; }
    S.push(box(sx * 1.85, -27.8, 0.12, 3.8, 1)); B.box('#4a3426', sx * 1.75, 0.45, -27.8, 0.08, 0.08, 7.2); for (let z = -31.2; z < -24; z += 1.6) B.cyl('#4a3426', sx * 1.75, 0.25, z, 0.06, 0.5, 6); }
  S.push(box(0, -31.75, 1.8, 0.15, 1)); B.box('#4a3426', 0, 0.45, -31.7, 3.5, 0.08, 0.08);
  // the boats: Ama's little boat that brought Popo, and another, already tied up
  for (const [x, z, c] of [[-2.7, -29.8, '#8a5a3a'], [3.0, -26.4, '#5a3a4a']]) { B.box(c, x, -0.3, z, 1.2, 0.4, 3.2); B.box('#d8c8a8', x, -0.08, z, 0.9, 0.04, 2.8); B.add(G.cone(4), c, x, -0.28, z + 1.8, 0.6, 0.6, 0.3, Math.PI / 2, 0, Math.PI / 4); B.cyl('#4a3426', x, 0.6, z - 1.2, 0.04, 1.4, 5); B.sph('#ffcf7a', x, 1.35, z - 1.2, 0.14, 0.18, 8, { emissive: '#ff8a2a' }); }
  // the market gate: a paper torii with fox statues either side
  for (const sx of [-1, 1]) { B.cyl('#e8dcc4', sx * 2.4, 2.0, -23.2, 0.2, 4, 8); B.cyl('#2a2226', sx * 2.4, 0.2, -23.2, 0.26, 0.4, 8); S.push(circ(sx * 2.4, -23.2, 0.28, 4)); kFoxPost(B, sx * 3.6, -23.6, 1.1); S.push(circ(sx * 3.6, -23.6, 0.4, 2)); }
  B.box('#e8dcc4', 0, 3.3, -23.2, 6.0, 0.25, 0.3); B.box('#2a2226', 0, 4.05, -23.2, 6.8, 0.3, 0.45); B.box('#e8dcc4', 0, 3.75, -23.2, 0.3, 0.6, 0.2); B.box('#c8483a', 0, 3.75, -23.05, 0.22, 0.4, 0.02);
  CAMOCC.push({ x: 0, z: -23.2, hw: 3.4, hd: 0.3, y0: 3.15, h: 4.2 });
  kString(B, -2.4, 3.6, -23.2, -5.8, 2.9, -20.6, 4, R, lights, 0.3); kString(B, 2.4, 3.6, -23.2, 5.8, 2.9, -20.6, 4, R, lights, 0.3);
  // the lower market street: stalls both sides, strings of lanterns overhead
  B.box('#5a4434', 0, -0.2, -12.9, 12.4, 0.4, 22.6); for (let z = -23.8, i = 0; z < -1.6; z += 0.55, i++) B.box(i % 2 ? '#6a4e38' : '#634834', 0, 0.006, z, 6.6, 0.012, 0.5);
  kStilts(B, -6.2, -24.2, 6.2, -1.6, 3.1);
  const cols = ['#c8403a', '#3a6a9a', '#d89a3a', '#4a8a5a', '#8a4a8a', '#c86a4a'];
  for (const z of [-19.4, -14.6, -9.8, -5.0]) for (const sx of [-1, 1]) { if (sx < 0 && z === -5.0) continue; kStall(B, sx * 4.7, z, 2.6, 2.6, -sx * Math.PI / 2, cols[Math.floor(R() * 6)], R, lights); S.push(box(sx * 4.75, z, 1.35, 1.35, 3)); CAMOCC.push({ x: sx * 4.7, z, hw: 1.5, hd: 1.5, y0: 2.5, h: 3 }); }
  for (const sx of [-1, 1]) { S.push(box(sx * 3.95, -24.35, 2.25, 0.15, 1.2)); B.box('#4a3426', sx * 3.95, 1.0, -24.3, 4.5, 0.06, 0.06); }
  for (const sx of [-1, 1]) { S.push(box(sx * 6.35, -12.9, 0.15, 11.3, 1.2)); for (let z = -23.6; z < -1.6; z += 1.4) B.cyl('#4a3426', sx * 6.3, 0.5, z, 0.05, 1.0, 5); B.box('#4a3426', sx * 6.3, 1.0, -12.9, 0.06, 0.06, 22.4); }
  for (const z of [-21.8, -17, -12.2, -7.4]) kString(B, -3.5, 2.8, z, 3.5, 2.8, z + 0.6, 5, R, lights, 0.45);
  // the hidden corner stall (only the Fox Mask shows it), west at the top of the street
  const HS = Z.c12hsB = new Builder(); kStall(HS, -4.7, -5.0, 2.6, 2.6, Math.PI / 2, '#6a8ac8', R, null); HS.sph('#bfe6ff', -3.4, 1.9, -3.8, 0.2, 0.28, 10, { emissive: '#6ab8ff' });
  S.push(box(-4.75, -5.0, 1.35, 1.35, 3)); Z.c12hstall = { x: -4.7, z: -5.0 };
  // the end of the street: a broken bridge over the mist gap
  for (const sx of [-1, 1]) { S.push(box(sx * 3.9, -1.75, 2.3, 0.15, 1.2)); B.box('#4a3426', sx * 3.9, 1.0, -1.7, 4.6, 0.06, 0.06); for (let x = 1.6; x < 6.2; x += 1.1) B.cyl('#4a3426', sx * x, 0.5, -1.7, 0.05, 1.0, 5); }
  for (const sx of [-1, 1]) { B.cyl('#4a3426', sx * 1.1, 0.7, -1.6, 0.12, 1.8, 6); B.cyl('#4a3426', sx * 1.1, 0.7, 4.4, 0.12, 1.8, 6); S.push(circ(sx * 1.1, -1.6, 0.16, 2), circ(sx * 1.1, 4.4, 0.16, 2));
    B.box('#c8b080', sx * 1.1, 1.2, -1.0, 0.03, 0.03, 1.0, 0.3 * sx); B.box('#c8b080', sx * 1.1, 1.1, 3.9, 0.03, 0.03, 0.9, -0.3 * sx); }
  B.box('#6a4a32', 0, -0.04, -1.2, 2.2, 0.08, 0.6); B.box('#6a4a32', 0.2, -0.1, -0.6, 1.4, 0.08, 0.5, 0.15); B.box('#6a4a32', 0, -0.04, 4.0, 2.2, 0.08, 0.6);
  Z.c12bridges = [{ k: 1, x0: -1.0, z0: -1.8, x1: 1.0, z1: 4.6, ax: 'z' }, { k: 2, x0: 12.0, z0: 14.2, x1: 17.6, z1: 15.8, ax: 'x' }];
  kMist(B, R, -20, -6, 20, 10, -6); kMist(B, R, -24, -34, -8, 30, -7); kMist(B, R, 8, -34, 26, 30, -7); kMist(B, R, -20, 26, 26, 44, -7);
  // the upper lanes: a maze of stall blocks with narrow lanes between them
  B.box('#5a4434', 0, -0.2, 14.4, 18.8, 0.4, 20); kStilts(B, -9.4, 4.4, 9.4, 24.4, 3.3);
  for (let z = 4.6, i = 0; z < 24.4; z += 0.55, i++) B.box(i % 2 ? '#6a4e38' : '#634834', 0, 0.006, z, 18.6, 0.012, 0.5);
  const blocks = [[-5.5, 8.0, 2.6, 1.6, 'x'], [0, 8.0, 3.6, 1.6, 'x'], [5.5, 8.0, 2.6, 1.6, 'x'], [-5.5, 12.3, 2.6, 2.2, 'x'], [0, 12.3, 3.6, 2.2, 'x'], [5.5, 12.3, 2.6, 2.2, 'x'],
    [-5.5, 17.0, 2.6, 2.4, 'x'], [0, 17.0, 3.6, 2.4, 'x'], [5.5, 17.0, 2.6, 2.4, 'x'], [-5.5, 21.9, 2.6, 2.6, 'x'], [5.5, 21.9, 2.6, 2.6, 'x']];
  Z.c12blocks = [];
  for (const [x, z, w, d, al] of blocks) { kBlock(B, x, z, w, d, R, lights, al); S.push(box(x, z, w / 2, d / 2, 3)); Z.c12blocks.push([x, z, w / 2, d / 2]); }
  // the edges of the upper lanes: rails and stall backs, leaving the bridge, the east ledge and the tower stair open
  for (const sx of [-1, 1]) { const ex = sx * 9.55; if (sx < 0) S.push(box(ex, 14.4, 0.15, 10, 1.2)); else S.push(box(ex, 9.1, 0.15, 4.7, 1.2), box(ex, 20.3, 0.15, 4.1, 1.2));
    for (let z = 4.8; z < 24.4; z += 1.3) { if (sx > 0 && z > 13.6 && z < 16.4) continue; B.cyl('#4a3426', ex, 0.5, z, 0.05, 1.0, 5); } }
  B.box('#4a3426', -9.55, 1.0, 14.4, 0.06, 0.06, 20); B.box('#4a3426', 9.55, 1.0, 9.1, 0.06, 0.06, 9.4); B.box('#4a3426', 9.55, 1.0, 20.3, 0.06, 0.06, 8.2);
  for (const sx of [-1, 1]) { S.push(box(sx * 5.4, 4.25, 4.0, 0.15, 1.2), box(sx * 5.9, 24.55, 3.9, 0.15, 1.2)); B.box('#4a3426', sx * 5.4, 1.0, 4.25, 8.0, 0.06, 0.06); B.box('#4a3426', sx * 5.9, 1.0, 24.55, 7.4, 0.06, 0.06); }
  for (const [x, z] of [[-8.8, 5.2], [8.8, 5.2], [-8.8, 23.6], [8.8, 23.6], [-2.4, 23.8], [2.4, 23.8]]) { kFoxPost(B, x, z, 0.9); S.push(circ(x, z, 0.34, 2)); }
  for (const z of [10.0, 14.6, 19.4]) kString(B, -9.4, 3.0, z, 9.4, 3.0, z, 9, R, lights, 0.6);
  for (const x of [-8.0, -3.0, 3.0, 8.0]) kString(B, x, 3.1, 5.0, x, 3.1, 23.6, 7, R, null, 0.5);
  // the east ledge, where the rail is broken and the mist starts
  B.box('#5a4434', 10.7, -0.2, 15, 3.0, 0.4, 2.4); for (let x = 9.6; x < 12.2; x += 0.55) B.box('#6a4e38', x, 0.006, 15, 0.5, 0.012, 2.3);
  for (const sz of [-1, 1]) { S.push(box(10.7, 15 + sz * 1.3, 1.5, 0.12, 1.2)); B.box('#4a3426', 10.7, 1.0, 15 + sz * 1.25, 3.0, 0.06, 0.06); B.cyl('#4a3426', 12.1, 0.5, 15 + sz * 1.0, 0.08, 1.0, 6); }
  // the hidden deck, east, out in the mist: only the Fox Mask shows it (the game fades it in near Popo)
  const H = Z.c12deck = new Builder();
  H.cyl('#4e3a2c', 21.4, -0.2, 15, 4.1, 0.4, 24); for (let i = 0; i < 9; i++) H.box('#5e4636', 17.8 + i * 0.85, 0.006, 15, 0.78, 0.012, 7.0 - Math.abs(i - 4) * 0.9);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; H.cyl('#3e2c20', 21.4 + Math.sin(a) * 3.9, -4, 15 + Math.cos(a) * 3.9, 0.16, 8, 6); }
  kStall.call(null, H, 23.2, 15, 2.8, 2.4, -Math.PI / 2, '#6e6c78', R, null);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; H.cyl('#4a4652', 21.4 + Math.sin(a) * 3.6, 0.5, 15 + Math.cos(a) * 3.6, 0.05, 1.0, 5); }
  S.push(box(23.25, 15, 1.25, 1.45, 3));
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; if (Math.sin(a) < -0.86) continue; S.push(circ(21.4 + Math.sin(a) * 4.15, 15 + Math.cos(a) * 4.15, 0.5, 1.2)); }
  Z.c12greyStall = { x: 23.2, z: 15 };
  // the tower stair, north, and the Lantern Tower above the market
  for (let i = 0; i < 9; i++) B.box('#6a5a4a', 0, -0.1 + i * 0.02, 24.6 + i * 0.6, 3.6, 0.2, 0.6);
  for (const sx of [-1, 1]) { B.box('#4a3426', sx * 1.95, 0.9, 27.2, 0.12, 1.8, 5.6); S.push(box(sx * 2.0, 27.2, 0.15, 2.9, 2)); }
  Z.gates.push({ flag: 'c12seen', x: 0, z: 26.0, hw: 1.8, hd: 0.3, h: 2.6, style: 'seal' });
  Z.exits.push({ x0: -1.8, z0: 29.4, x1: 1.8, z1: 30.0, to: 'foxtower', at: [0, -14.6, 0], flag: 'c12seen' });
  kTower(B, 0, 37, 1.25, lights);
  // the far shore and the moonlit sea beyond the mist
  for (const [x, z, r] of [[-70, 60, 16], [60, 90, 22], [90, -40, 14], [-90, -60, 18]]) { B.sph('#2a2c50', x, -6, z, r, r * 0.55, 12); B.sph('#3a3a5a', x, 1, z, r * 0.7, r * 0.3, 10); }
  // Chapter 13: the other boat carries a bell for a lantern now, and goes to the Archive of Bells
  if (F.ch13) { B.cyl('#4a3426', 3.0, 1.1, -25.4, 0.05, 2.2, 5); B.box('#4a3426', 3.0, 2.2, -25.2, 0.06, 0.06, 0.5); B.add(bell13Geo(), '#d8b050', 3.0, 2.12, -25.0, 0.2, 0.2, 0.2, 0, 0, 0, { emissive: '#7a4a10' }); lights.push([3.0, 1.8, -25.0, '#ffd08a', 1.6, 0]);
    Z.exits.push({ x0: 2.5, z0: -27.0, x1: 2.7, z1: -25.8, to: 'archive', at: [0, -42.4, 0], flag: 'ch13' });
    Z.signs.push({ x: 1.4, z: -27.4, yaw: -Math.PI / 2, text: 'A boat with a little bell for a lantern. Step aboard to sail to the Archive of Bells.' }); }
  // the way home: Ama's boat at the dock goes back to Shiose Cove
  Z.exits.push({ x0: -1.6, z0: -31.6, x1: 1.6, z1: -31.0, to: 'shiose', at: [-4.2, -12.0, Math.PI], flag: 'ch12' });
  Z.npcs.push({ id: 'kon', kind: 'kon', name: 'Kon', x: 1.6, z: -20.6, yaw: Math.PI + 0.4 }, { id: 'kiku', kind: 'kiku', name: 'Kiku', x: 3.1, z: -9.8, yaw: -Math.PI / 2 },
    { id: 'tsumugi', kind: 'tsumugi', name: 'Tsumugi', x: 3.1, z: -19.4, yaw: -Math.PI / 2 }, { id: 'koyomi', kind: 'koyomi', name: 'Koyomi', x: -3.1, z: -14.6, yaw: Math.PI / 2 },
    { id: 'fuyu', kind: 'fuyu', name: 'Fuyu', x: -3.1, z: -5.0, yaw: Math.PI / 2, hidden: 1 });
  Z.signs.push({ x: -1.4, z: -25.6, yaw: Math.PI, text: 'Kamibi Market. Opens at moonrise. Memories bought and sold, fairly folded.' }, { x: 2.6, z: 24.0, yaw: Math.PI, text: 'The Lantern Tower. Every memory traded at Kamibi is kept up here, safe and warm.' });
  for (const g of lights) g[4] *= g[1] > 10 ? 0.8 : 0.5; // softer halos: the market has a great many lanterns
  Z.static = B; Z.glows = lights;
  Z.water = { x: 0, z: -44, w: 60, d: 36, y: -0.6, color: '#1c2a52' };
  return Z;
}
/* The roof of the Lantern Tower: a round deck high above the market, three lantern posts strung to a tall centre pole */
function foxtower(F) {
  const Z = {
    id: 'foxtower', name: 'The Lantern Tower', jp: '灯の塔', song: 'ch12', amb: 'roofs', kill: 'void', noLeap: true,
    noLeapHint: 'Far too high to dash off the tower.',
    sky: { top: '#060820', mid: '#181c4a', bot: '#3a2e5e', fog: '#24244e', near: 30, far: 130 },
    light: { sky: '#b8b0ff', ground: '#3a2a3a', hemi: 1.15, sun: '#d8d8ff', sunI: 0.95, dir: [-0.3, 0.8, 0.4] },
    floors: [{ t: 'c', x: 0, z: 0, r: 9.9 }, rect(-1.6, -17.4, 1.6, -9.6)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -14.6, 0], arena: { x: 0, z: 0, r: 9.6 }, moon: true, stars: true
  };
  const S = Z.solids, B = new Builder(), R = rng(1221), lights = [];
  // the round roof deck, with a painted fox-fire ring
  B.cyl('#5a4434', 0, -0.4, 0, 10.4, 0.8, 48); B.cyl('#6a4e38', 0, 0.01, 0, 9.9, 0.02, 48);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; B.box('#5e4632', Math.sin(a) * 5, 0.02, Math.cos(a) * 5, 0.06, 0.01, 9.8, a); }
  for (let k = 0; k < 3; k++) B.add(G.torus(0.025, 64), k === 1 ? '#c8a860' : '#4a3628', 0, 0.03, 0, 3 + k * 3, 3 + k * 3, 1, Math.PI / 2, 0, 0);
  // the eaves below the deck edge and a low rail all round, open only at the south stair
  for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283; B.add(G.cone(4), '#2e2a3a', Math.sin(a) * 10.9, -0.9, Math.cos(a) * 10.9, 1.6, 0.7, 1.2, 0, a + Math.PI / 4, 0); }
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, x = Math.sin(a) * 10.1, z = Math.cos(a) * 10.1; if (Math.abs(x) < 1.8 && z < 0) continue;
    B.cyl('#a8392e', x, 0.55, z, 0.07, 1.1, 6); B.box('#a8392e', x, 1.1, z, 0.1, 0.08, 1.5, a + Math.PI / 2); S.push(circ(Math.sin(a) * 10.3, Math.cos(a) * 10.3, 0.75, 1.4)); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2; if (Math.cos(a) < -0.9) continue; B.sph('#ffcf7a', Math.sin(a) * 10.1, 1.35, Math.cos(a) * 10.1, 0.16, 0.2, 8, { emissive: '#ff8a2a' }); }
  // the centre pole with its great lantern, and three lantern posts strung to it
  B.cyl('#a8392e', 0, 3.4, 0, 0.22, 6.8, 10); B.cyl('#2a2226', 0, 0.2, 0, 0.5, 0.4, 12); S.push(circ(0, 0, 0.55, 7));
  B.cyl('#2a2226', 0, 6.9, 0, 0.5, 0.1, 10); B.sph('#ffe0a0', 0, 7.6, 0, 0.75, 0.95, 12, { emissive: '#ffb040' }); B.cyl('#2a2226', 0, 8.6, 0, 0.5, 0.1, 10); lights.push([0, 7.6, 0, '#ffc070', 4.4, 0]);
  Z.c12posts = [];
  for (const deg of [0, 120, 240]) { const a = deg * Math.PI / 180, x = Math.sin(a) * 6.4, z = Math.cos(a) * 6.4;
    B.cyl('#a8392e', x, 1.9, z, 0.14, 3.8, 8); B.cyl('#2a2226', x, 0.15, z, 0.3, 0.3, 8); B.box('#2a2226', x, 3.85, z, 0.7, 0.1, 0.12, a); S.push(circ(x, z, 0.3, 4));
    kString(B, x, 3.8, z, 0, 6.6, 0, 5, R, null, 0.35);
    Z.c12posts.push({ x, z, a }); }
  // the stair down, south
  B.box('#5a4434', 0, -0.4, -13.6, 3.6, 0.8, 8); for (let z = -17.2, i = 0; z < -9.8; z += 0.55, i++) B.box(i % 2 ? '#6a4e38' : '#634834', 0, 0.006, z, 3.2, 0.012, 0.5);
  for (const s of [-1, 1]) { B.box('#efe4cc', s * 1.9, 1.3, -13.6, 0.12, 2.6, 7.6); B.box('#2e2a3a', s * 2.1, 2.8, -13.6, 0.9, 0.2, 8); S.push(box(s * 1.9, -13.6, 0.25, 3.8, 3)); }
  Z.exits.push({ x0: -1.6, z0: -17.4, x1: 1.6, z1: -16.9, to: 'kamibi', at: [0, 27.6, Math.PI] });
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: -10.4, hw: 1.6, hd: 0.4, h: 2.6, style: 'seal' });
  for (const x of [-1.2, 1.2]) { kFoxPost(B, x, -16.2, 0.8); S.push(circ(x, -16.2, 0.3, 2)); }
  // far below: the market's lanterns in the mist, and the sea under the moon
  for (let i = 0; i < 70; i++) { const a = R() * 6.283, r = 16 + R() * 40; B.sph('#ffcf7a', Math.sin(a) * r, -14 - R() * 6, Math.cos(a) * r - 30, 0.25, 0.3, 6, { emissive: '#ff8a2a' }); }
  for (let i = 0; i < 16; i++) { const a = R() * 6.283, r = 20 + R() * 30, s = 4 + R() * 6; B.sph(i % 2 ? '#2a2c58' : '#34366a', Math.sin(a) * r, -10 - R() * 4, Math.cos(a) * r, s, s * 0.3, 10); }
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ===================== Chapter 13: The Archive of Bells ===================== */
// a tall shelf bay of the Archive: a dark wooden case, four shelf boards and rows of small bells, every bell a sound someone once made
function bellShelf(B, x, z, w, h, face, R, bells) {
  const along = Math.abs(face) < 0.01 || Math.abs(Math.abs(face) - Math.PI) < 0.01; // shelves facing +-z run along x
  B.box('#3a2a22', x, h / 2, z, along ? w : 0.5, h, along ? 0.5 : w);
  const fx = Math.sin(face) * 0.3, fz = Math.cos(face) * 0.3, cols = ['#b8904e', '#c8a060', '#9a7a48', '#d0b070'];
  for (let k = 0; k < 4; k++) { const y = 0.9 + k * (h - 1.4) / 3;
    B.box('#5a4030', x + fx, y, z + fz, along ? w : 0.24, 0.08, along ? 0.24 : w);
    if (!bells) continue;
    const n = Math.max(2, Math.floor(w / 0.75));
    for (let i = 0; i < n; i++) { const u = -w / 2 + (i + 0.5) * w / n + (R() - 0.5) * 0.12, s = 0.28 + R() * 0.12;
      B.add(bell13Geo(), cols[Math.floor(R() * 4)], x + fx + (along ? u : 0), y + 0.05 + s * 0.93, z + fz + (along ? 0 : u), s, s, s); } }
}
/* Chapter 13: where the bell arches stand on the bridge (in line with the railing posts) */
const C13ARCH = [-38.8, -34.0, -29.2, -24.4];
/* a mountain peak: a main cone with two shoulders and a lighter, moonlit tip, so it reads as rock rather than a flat triangle */
function peak13(B, col, x, y, z, r, h, R, o) {
  const ry = R(), c = new THREE.Color(col), lite = '#' + c.clone().lerp(new THREE.Color('#8a96c0'), 0.35).getHexString(), dark = '#' + c.clone().multiplyScalar(0.78).getHexString();
  B.cone(col, x, y, z, r, h, 9, ry, o); B.cone(lite, x, y + h * 0.5 - h * 0.15, z, r * 0.3 * 1.04, h * 0.3 * 1.01, 9, ry, o);
  B.cone(dark, x + r * 0.5, y - h * 0.2, z + r * 0.25, r * 0.66, h * 0.6, 8, R(), o); B.cone(col, x - r * 0.48, y - h * 0.26, z - r * 0.18, r * 0.58, h * 0.48, 8, R(), o);
}
function archive(F) {
  const Z = {
    id: 'archive', name: 'The Archive of Bells', jp: '鐘の書庫', song: 'ch13', amb: 'chamber', kill: 'void', noLeap: true,
    noLeapHint: 'The sea fog is far too wide to dash across.',
    sky: { top: '#040a1e', mid: '#122248', bot: '#2e3c66', fog: '#1c2a50', near: 26, far: 110 },
    light: { sky: '#b8c4ff', ground: '#3a2e2a', hemi: 1.15, sun: '#e0e4ff', sunI: 0.9, dir: [0.35, 0.8, -0.45] },
    floors: [rect(-1.7, -44.2, 1.7, -23.6), rect(-5, -24, 5, -17.6), rect(-7.8, -18, 7.8, 15.8), rect(-1.7, 15.6, 1.7, 22.4)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -42.4, 0], moon: true, stars: true
  };
  const S = Z.solids, B = new Builder(), R = rng(1311), lights = [];
  // the boat landing at the south end, and the long bell bridge over the sea fog
  B.box('#6a4a32', 0, -0.2, -42.8, 3.6, 0.4, 3.0); B.box('#8a5a3a', -2.6, -0.5, -42.6, 1.2, 0.4, 3.2); B.box('#d8c8a8', -2.6, -0.28, -42.6, 0.9, 0.04, 2.8);
  B.cyl('#4a3426', -2.6, 0.5, -43.8, 0.04, 1.6, 5); B.add(bell13Geo(), '#d0a858', -2.6, 1.32, -43.8, 0.22, 0.22, 0.22); lights.push([-2.6, 1.1, -43.8, '#ffd08a', 1.6, 0]);
  { const PL = ['#76624f', '#725f4d', '#796452', '#735f4e']; for (let z = -41.2, i = 0; z < -23.6; z += 0.6, i++) B.box(PL[(i * 7 + (i >> 1)) % 4], 0, -0.06, z, 3.4, 0.12, 0.59); }
  B.box('#5a4838', 0, -0.6, -33.6, 2.8, 0.8, 19.6); for (const z of [-40, -34, -28]) { B.cyl('#3a2e28', -1.2, -12.6, z, 0.45, 24, 8); B.cyl('#3a2e28', 1.2, -12.6, z, 0.45, 24, 8); /* Version 47.1: the piers' tops stop inside the deck; level with the planks they showed through as dark round holes */ B.box('#3a2e28', 0, -1.4, z, 3.2, 0.5, 0.6); }
  for (const sx of [-1, 1]) { if (sx < 0 && F.ch14) { S.push(box(-1.85, -32.2, 0.12, 8.6, 1)); B.box('#5a3a2a', -1.8, 0.95, -32.2, 0.12, 0.1, 17.2); } else { S.push(box(sx * 1.85, -33.9, 0.12, 10.3, 1)); B.box('#5a3a2a', sx * 1.8, 0.95, -33.9, 0.12, 0.1, 20.6); }
    for (let z = -43.6; z < -23.6; z += 2.4) { if (C13ARCH.some(a => Math.abs(a - z) < 0.5)) continue; B.cyl('#a8392e', sx * 1.8, 1.1, z, 0.08, 2.2, 6); B.box('#2a1a1a', sx * 1.8, 2.25, z, 0.2, 0.12, 0.5); } }
  S.push(box(0, -44.35, 1.8, 0.15, 1)); B.box('#5a3a2a', 0, 0.95, -44.3, 3.6, 0.1, 0.12);
  // arches over the bridge every few steps, a bell hanging from each (the game swings these)
  Z.c13bridgeBells = [];
  // Version 47.1: each arch is a whole gate now. Its two posts stand on the bridge in the railing line, on dark feet, and run up to the beams
  for (const z of C13ARCH) { for (const sx of [-1, 1]) { B.cyl('#a8392e', sx * 1.8, 2.45, z, 0.14, 4.9, 10); B.cyl('#2a1a1a', sx * 1.8, 0.12, z, 0.2, 0.24, 10); B.box('#2a1a1a', sx * 1.8, 0.95, z, 0.32, 0.14, 0.32); }
    B.box('#4a2620', 0, 4.98, z, 4.5, 0.18, 0.34); B.box('#a8392e', 0, 4.82, z, 4.2, 0.14, 0.26); B.box('#a8392e', 0, 4.36, z, 3.6, 0.14, 0.2);
    Z.c13bridgeBells.push([0, 4.3, z]); }
  // the sea fog far below, and dark sea rocks
  for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 90, z = -70 + R() * 60; if (Math.abs(x) < 6) continue; const r = 3 + R() * 6; B.sph(i % 2 ? '#2a3458' : '#323c62', x, -12 - R() * 3, z, r, r * 0.3, 10); }
  for (const [x, z, r, h] of [[-26, -40, 4, 16], [30, -52, 6, 22], [-40, -12, 5, 26], [44, -20, 7, 30], [-18, -62, 3, 12]]) { peak13(B, '#22283c', x, -14 + h / 2, z, r, h, R); B.cone('#2c3350', x + 1, -14 + h * 0.3, z + 1, r * 1.3, h * 0.5, 9, R()); }
  Z.water = { x: 0, z: -40, w: 160, d: 90, y: -14, color: '#1a2850' };
  // the court and the great gate of the Archive
  B.box('#6e6a70', 0, -0.25, -20.8, 10.4, 0.5, 6.8); for (let z = -23.8, i = 0; z < -17.6; z += 0.8, i++) for (let x = -4.6, j = 0; x < 5; x += 0.92, j++) B.box((i + j) % 2 ? '#8a868c' : '#807c84', x, 0.006, z, 0.88, 0.012, 0.76);
  for (const sx of [-1, 1]) { S.push(box(sx * 5.15, -20.8, 0.15, 3.3, 1.2)); B.box('#5a5660', sx * 5.1, 0.6, -20.8, 0.2, 1.2, 6.6); stoneLantern(B, sx * 3.6, -22.6, lights, 0.95); S.push(circ(sx * 3.6, -22.6, 0.4, 2)); }
  for (const sx of [-1, 1]) S.push(box(sx * 3.4, -24.1, 1.6, 0.15, 1.2));
  for (const sx of [-1, 1]) { B.cyl('#a8392e', sx * 2.7, 3.0, -18.2, 0.32, 6, 10); B.cyl('#2a1a1a', sx * 2.7, 0.25, -18.2, 0.42, 0.5, 10); S.push(circ(sx * 2.7, -18.2, 0.42, 6)); }
  B.box('#a8392e', 0, 5.4, -18.2, 6.6, 0.4, 0.5); B.box('#2a1a1a', 0, 6.3, -18.2, 8.6, 0.35, 1.4); B.add(G.cone(4), '#2e3040', 0, 7.1, -18.2, 6.6, 1.3, 1.6, 0, Math.PI / 4, 0); B.box('#d8b050', 0, 6.0, -17.85, 1.6, 0.7, 0.06, 0, { emissive: '#8a5a1a' });
  CAMOCC.push({ x: 0, z: -18.2, hw: 4.4, hd: 0.8, y0: 5.0, h: 8 });
  B.add(bell13Geo(), '#d0a858', 0, 5.12, -18.2, 0.55, 0.55, 0.55);
  // the hall: stone floor, red pillars, tall bell shelves on both sides, open beams to the stars
  B.box('#5e5a62', 0, -0.25, -1.1, 15.8, 0.5, 33.8);
  for (let z = -17.6, i = 0; z < 15.8; z += 1.1, i++) for (let x = -7.4, j = 0; x < 7.8; x += 1.1, j++) if ((i + j) % 2 === 0) B.box('#6a666e', x, 0.006, z, 1.06, 0.012, 1.06);
  B.box('#7a2a24', 0, 0.012, -1.1, 2.4, 0.012, 33.4); for (const sx of [-1, 1]) B.box('#c8a050', sx * 1.25, 0.016, -1.1, 0.08, 0.012, 33.4);
  for (const sx of [-1, 1]) {
    S.push(box(sx * 8.15, -1.1, 0.3, 16.9, 6));
    for (let z = -16.2; z < 15.6; z += 3.6) bellShelf(B, sx * 8.4, z + 1.6, 3.0, 7.6, -sx * Math.PI / 2, R, true);
    for (let z = -17.8; z < 16; z += 3.6) { B.cyl('#a8392e', sx * 7.95, 4.2, z, 0.26, 8.4, 10); B.cyl('#2a1a1a', sx * 7.95, 0.2, z, 0.34, 0.4, 10); }
    B.box('#2a1a1a', sx * 8.2, 8.5, -1.1, 1.4, 0.4, 34); B.box('#a8392e', sx * 7.95, 8.15, -1.1, 0.4, 0.3, 34);
    // high up: the shelves go on and on above the hall, out of reach
    for (let z = -16.2; z < 15.6; z += 3.6) bellShelf(B, sx * 9.0, z + 1.6, 3.0, 6, -sx * Math.PI / 2, R, false);
  }
  for (let z = -16; z < 16; z += 3.6) { B.box('#2a1a1a', 0, 8.7, z, 17, 0.3, 0.36); B.box('#3a2a22', 0, 9.3, z, 0.3, 0.9, 0.3); } B.box('#2a1a1a', 0, 8.7, -1.1, 0.3, 0.3, 33); // Version 47.1: a ridge beam down the middle, so the hanging lanterns hang from something
  // the sea cliff the Archive is cut into: dark rock rising on both sides and behind, and the rock it stands on (no shadows, so the hall keeps its moonlight)
  { const RK = { emissive: '#04050a' };
    for (const sx of [-1, 1]) { B.box('#262a3c', sx * 16.2, 3, -1, 12.8, 32, 42, 0, RK); peak13(B, '#2c3046', sx * 13.4, 18, 6, 7, 14, R, RK); peak13(B, '#22263a', sx * 17, 16, -12, 8, 12, R, RK); peak13(B, '#2a2e44', sx * 12.2, 17, -19, 4.5, 8, R, RK);
      B.box('#2a2e42', sx * 9.4, -1.5, -21, 7, 9, 8, sx * 0.2, RK); }
    B.box('#262a3c', 0, 5, 36, 44, 38, 22, 0, RK); peak13(B, '#2c3046', -5, 26, 31, 12, 16, R, RK); peak13(B, '#22263a', 9, 24, 29, 10, 14, R, RK);
    B.box('#22263a', 0, -9, -3, 20, 17, 46, 0, RK); B.cone('#22263a', 0, -10, -24, 9, 12, 8, R(), RK); }
  // lanterns hung down the middle of the hall
  for (let z = -14; z < 15; z += 5.5) { B.cyl('#2a1a1a', 0, 7.7, z, 0.02, 1.8, 4); B.sph('#ffd8a0', 0, 6.6, z, 0.38, 0.5, 10, { emissive: '#ff9a3a' }); B.cyl('#2a1a1a', 0, 7.12, z, 0.24, 0.08, 8); lights.push([0, 6.6, z, '#ffc070', 3.6, 0]); }
  // Fumi's desk, west of the first room: a low desk with scrolls and a lamp
  B.box('#5a3e2a', 5.6, 0.45, -14.6, 1.2, 0.9, 2.2); B.box('#6e4c32', 5.6, 0.92, -14.6, 1.4, 0.08, 2.4); B.box('#efe4cc', 5.5, 0.98, -15.1, 0.5, 0.04, 0.7, 0.2); B.cyl('#efe4cc', 5.7, 1.0, -13.9, 0.06, 0.5, 8);
  B.sph('#ffe0a0', 5.8, 1.25, -15.6, 0.16, 0.2, 8, { emissive: '#ff9a3a' }); lights.push([5.8, 1.3, -15.6, '#ffc070', 1.8, 0]); S.push(box(5.6, -14.6, 0.65, 1.15, 1.2));
  for (let i = 0; i < 6; i++) B.cyl(i % 2 ? '#efe4cc' : '#e4d6b8', 6.6 + (i % 2) * 0.3, 0.2 + Math.floor(i / 2) * 0.26, -12.8 + (i % 3) * 0.1, 0.12, 0.9, 8);
  // the three Echo Doors: a wall across the hall with a great round door, a bell mark above, and a singer bell beside it
  Z.c13doors = [];
  const DZ = [-6, 4.5, 15.4];
  for (let k = 0; k < 3; k++) { const z = DZ[k];
    for (const sx of [-1, 1]) { S.push(box(sx * 4.8, z, 3.2, 0.4, 6)); B.box(k === 2 ? '#3a2a22' : '#4a3426', sx * 4.85, 3.0, z, 6.3, 6, 0.6); B.box('#2a1a1a', sx * 4.85, 6.1, z, 6.6, 0.3, 0.8); }
    B.box('#2a1a1a', 0, 6.1, z, 3.4, 0.3, 0.8); B.box('#4a3426', 0, 5.2, z, 3.2, 1.6, 0.6);
    for (const sx of [-1, 1]) { B.cyl('#a8392e', sx * 1.75, 2.6, z, 0.22, 5.2, 8); S.push(circ(sx * 1.75, z, 0.24, 5)); }
    B.add(G.torus(0.08, 40), '#d8b050', 0, 5.2, z - 0.32, 0.7, 0.7, 0.7, 0, 0, 0, { emissive: '#6a4410' }); B.add(bell13Geo(), '#d8b050', 0, 5.55, z - 0.36, 0.5, 0.5, 0.18);
    Z.gates.push({ flag: 'c13d' + (k + 1), x: 0, z, hw: 1.6, hd: 0.3, h: 4, style: 'bdoor' });
    Z.c13doors.push({ k, z, sx: 2.9, sz: z - 0.9 });
    B.box('#2a1a1a', 2.9, 2.5, z - 0.5, 0.12, 0.12, 0.8); S.push(circ(2.9, z - 0.9, 0.35, 3)); }
  // the five floor bells in each room
  const NOTE_X = [-5.2, -2.6, 0, 2.6, 5.2], PZ = [-9.6, 1.0, 11.6];
  Z.c13pads = [];
  for (let k = 0; k < 3; k++) for (let n = 0; n < 5; n++) { const x = NOTE_X[n], z = PZ[k]; Z.c13pads.push({ room: k, n, x, z }); S.push(circ(x, z, 0.5, 2)); }
  // the corridor north, to the Bell Stair
  B.box('#5e5a62', 0, -0.25, 19, 3.6, 0.5, 6.8); for (const sx of [-1, 1]) { B.box('#3a2a22', sx * 2.2, 3, 19, 0.6, 6, 6.8); S.push(box(sx * 2.0, 19, 0.3, 3.4, 6)); }
  B.box('#2a1a1a', 0, 6.1, 19, 5, 0.4, 7); for (let z = 16.4; z < 22.4; z += 1.6) { B.sph('#ffd8a0', 0, 4.4, z, 0.2, 0.26, 8, { emissive: '#ff9a3a' }); B.cyl('#2a1a1a', 0, 5.3, z, 0.015, 1.6, 4); B.cyl('#2a1a1a', 0, 4.66, z, 0.12, 0.06, 8); }
  lights.push([0, 4.4, 19, '#ffc070', 2.6, 0]);
  Z.exits.push({ x0: -1.7, z0: 21.9, x1: 1.7, z1: 22.4, to: 'bellstair', at: C13S.entry, flag: 'c13d3' });
  Z.exits.push({ x0: -1.7, z0: -44.2, x1: 1.7, z1: -43.7, to: 'kamibi', at: [1.2, -26.4, -Math.PI / 2] });
  // Chapter 14: the bell boat, tied up west of the landing, sails on to Tomoshi Isle
  if (F.ch14) { Z.floors.push(rect(-3.3, -44.0, -1.6, -41.2)); Z.exits.push({ x0: -3.3, z0: -44.0, x1: -2.9, z1: -41.2, to: 'tomoshi', at: [0, -36.6, 0], flag: 'c14met' }); }
  Z.npcs.push({ id: 'fumi', kind: 'fumi', name: 'Fumi', x: 4.2, z: -14.6, yaw: -Math.PI / 2 - 0.3 });
  Z.signs.push({ x: -1.4, z: -22.6, yaw: Math.PI, text: 'The Archive of Bells. Every sound the valley ever made is kept here. Please ring gently.' });
  for (const g of lights) g[4] *= 0.8;
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The Bell Stair: a path that coils up the inside of a deep well of bells, from landing to landing, to the Great Bell at the centre */
export const C13S = (() => {
  const a0 = Math.PI - 5.4, da = 1.08, RR = [25, 23, 21.5, 20, 18, 16.5];
  const ang = (k, u) => a0 + (k + u) * da, rad = (k, u) => RR[k] + (RR[Math.min(5, k + 1)] - RR[k]) * u;
  const ex = RR[0] * Math.sin(a0), ez = -RR[0] * Math.cos(a0), ea = Math.atan2(ex, ez);
  return { a0, da, RR, x: (k, u) => rad(k, u) * Math.sin(ang(k, u)), z: (k, u) => -rad(k, u) * Math.cos(ang(k, u)),
    // where Popo comes in from the Archive: on the pier, a little way out from landing 0, facing in
    entry: [ex + Math.sin(ea) * 4.2, ez + Math.cos(ea) * 4.2, ea + Math.PI], ea,
    // the points of the path from landing k to landing k+1, every step about 1.6 apart
    path(k) { const L = []; const n = 22; for (let i = 0; i <= n; i++) { const u = i / n; L.push([rad(k, u) * Math.sin(ang(k, u)), -rad(k, u) * Math.cos(ang(k, u))]); } return L; } };
})();
function bellstair(F) {
  const Z = {
    id: 'bellstair', name: 'The Bell Stair', jp: '鐘の螺旋', song: 'ch13', amb: 'chamber', kill: 'void', noLeap: true,
    noLeapHint: 'The well is far too wide to dash across.',
    sky: { top: '#02040e', mid: '#0a1230', bot: '#1a2450', fog: '#101a3a', near: 30, far: 120 },
    light: { sky: '#aab8ff', ground: '#2a2230', hemi: 1.1, sun: '#dfe2ff', sunI: 0.85, dir: [0.2, 0.9, 0.3] },
    floors: [], solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: C13S.entry.slice(), arena: { x: 0, z: 0, r: 9.2 }, moon: true, stars: true, camR: 29.6 /* Version 47.6h: the camera stays inside the well */
  };
  const S = Z.solids, B = new Builder(), R = rng(1321), lights = [];
  // the landings: round stone platforms with a bronze rim. Landing 0 is where Popo comes in; 1 to 5 hold the memory bells.
  Z.c13land = [];
  for (let k = 0; k < 6; k++) { const x = C13S.x(k, 0), z = C13S.z(k, 0), r = k ? 3 : 3.6;
    Z.floors.push({ t: 'c', x, z, r }); Z.c13land.push({ k, x, z, r });
    B.cyl('#5a5662', x, -0.45, z, r + 0.1, 0.9, 28); B.cyl('#6a6670', x, 0.006, z, r - 0.05, 0.012, 28); B.add(G.torus(0.06, 40), '#b8904e', x, 0.03, z, r - 0.25, r - 0.25, 1, Math.PI / 2, 0, 0);
    B.cone('#3e3a46', x, -2.6, z, r * 0.95, 3.4, 12, 0); B.cyl('#2e2a36', x, -12, z, 0.5, 20, 8);
    if (k) { const a = Math.atan2(x, z) - 0.75, bx = x + Math.sin(a) * 2.2, bz = z + Math.cos(a) * 2.2; lights.push([x, 1.6, z, '#ffd08a', 2.2, 0]); Z.c13land[k].mb = { x: bx, z: bz, a: a + Math.PI }; S.push(circ(bx, bz, 0.4, 3)); } } // the memory bell stands off to one side of the landing, clear of the paths and the camera
  // a short pier from landing 0 out to the well wall, where the corridor from the Archive comes in
  { const x = C13S.x(0, 0), z = C13S.z(0, 0), a = Math.atan2(x, z), dx = Math.sin(a), dz = Math.cos(a);
    Z.floors.push({ t: 'o', x0: x, z0: z, dx, dz, L: 6.6, hw: 1.4 });
    for (let i = 0; i < 12; i++) B.box(i % 2 ? '#6e5c4e' : '#7a6656', x + dx * (3.2 + i * 0.5), -0.06, z + dz * (3.2 + i * 0.5), 2.8, 0.12, 0.48, a);
    for (const s of [-1, 1]) S.push({ t: 'b', x: x + dx * 5.4 + dz * s * 1.55, z: z + dz * 5.4 - dx * s * 1.55, hw: 0.15, hd: 0.15, h: 1 });
    Z.exits.push({ x0: x + dx * 6.3 - 0.9, z0: z + dz * 6.3 - 0.9, x1: x + dx * 6.3 + 0.9, z1: z + dz * 6.3 + 0.9, to: 'archive', at: [0, 20.6, Math.PI] });
    // the doorway in the well wall, and the dark passage behind it back to the Archive
    const wx = dx * 30.5, wz = dz * 30.5; for (const s of [-1, 1]) B.cyl('#a8392e', wx + dz * s * 1.8, 2.6, wz - dx * s * 1.8, 0.24, 5.2, 8); B.box('#2a1a1a', wx, 5.3, wz, 4.6, 0.4, 0.6, a); B.box('#a8392e', wx, 4.9, wz, 3.9, 0.24, 0.4, a);
    B.box('#06060c', dx * 34, 2.6, dz * 34, 3.4, 5.4, 6, a); CAMOCC.push({ x: dx * 34, z: dz * 34, hw: 2.4, hd: 3.4, y0: -1, h: 6, a }); /* Version 47.6h: the camera never backs into the dark passage */ for (const s of [-1, 1]) B.box('#2e2420', dx * 33 + dz * s * 2.2, 2.6, dz * 33 - dx * s * 2.2, 0.8, 5.6, 5, a);
    Z.c13gapA = a; }
  // the path between landings: drawn and made solid by the game, one stretch at a time (Z.c13path holds the points)
  Z.c13path = []; for (let k = 0; k < 5; k++) Z.c13path.push(C13S.path(k));
  // the centre: a round floor under the Grey Bell, a short bridge from landing 5, and the bell hanging from the dark
  Z.floors.push({ t: 'c', x: 0, z: 0, r: 9.4 }, rect(-1.3, 9.0, 1.3, 13.8));
  B.cyl('#4e4a56', 0, -0.5, 0, 9.6, 1.0, 56); B.cyl('#5c5864', 0, 0.006, 0, 9.4, 0.012, 56);
  for (let k = 0; k < 4; k++) B.add(G.torus(0.025, 64), k % 2 ? '#8a7a5a' : '#6a5e48', 0, 0.03, 0, 2.2 + k * 2.2, 2.2 + k * 2.2, 1, Math.PI / 2, 0, 0);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; B.box('#56525e', Math.sin(a) * 4.8, 0.02, Math.cos(a) * 4.8, 0.06, 0.012, 8.8, a); }
  B.cone('#363240', 0, -4.5, 0, 9.2, 7, 24, 0);
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, x = Math.sin(a) * 9.65, z = Math.cos(a) * 9.65; if (Math.abs(x) < 1.6 && z > 0) continue;
    B.cyl('#a8392e', x, 0.55, z, 0.07, 1.1, 6); B.box('#a8392e', x, 1.1, z, 0.1, 0.08, 1.5, a + Math.PI / 2); S.push(circ(Math.sin(a) * 9.9, Math.cos(a) * 9.9, 0.72, 1.4)); }
  for (const deg of [45, 135, 225, 315]) { const a = deg * Math.PI / 180; stoneLantern(B, Math.sin(a) * 8.4, Math.cos(a) * 8.4, lights, 0.9); S.push(circ(Math.sin(a) * 8.4, Math.cos(a) * 8.4, 0.4, 2)); }
  B.box('#5a5662', 0, -0.3, 11.4, 2.8, 0.6, 5); for (let z = 9.2, i = 0; z < 13.8; z += 0.55, i++) B.box(i % 2 ? '#6e5c4e' : '#7a6656', 0, 0.006, z, 2.5, 0.012, 0.5);
  for (const sx of [-1, 1]) { S.push(box(sx * 1.45, 11.4, 0.12, 2.4, 1)); B.box('#5a3a2a', sx * 1.42, 0.95, 11.4, 0.1, 0.1, 4.8); B.cyl('#a8392e', sx * 1.42, 0.5, 9.4, 0.07, 1.0, 6); B.cyl('#a8392e', sx * 1.42, 0.5, 13.4, 0.07, 1.0, 6); }
  Z.gates.push({ flag: 'fighting', invert: true, x: 0, z: 9.9, hw: 1.3, hd: 0.3, h: 2.6, style: 'seal' });
  Z.gates.push({ flag: 'c13m5', x: 0, z: 13.4, hw: 1.3, hd: 0.3, h: 2.6, style: 'veil' });
  // the frame the Great Bell hangs from: four tall red posts round the floor and a great beam across the top
  for (const deg of [0, 90, 180, 270]) { const a = deg * Math.PI / 180 + Math.PI / 4, x = Math.sin(a) * 11.4, z = Math.cos(a) * 11.4; B.cyl('#a8392e', x, 4, z, 0.4, 24, 10); }
  for (const s of [-1, 1]) { B.box('#2a1a1a', 0, 15.6, s * 8.06, 17, 0.7, 0.9); B.box('#2a1a1a', s * 8.06, 16.4, 0, 0.9, 0.7, 17); }
  B.cyl('#3a2e28', 0, 20, 0, 0.12, 8, 6);
  lights.push([0, 1.2, 0, '#c8d0ff', 6, 0]);
  Z.c13boss = { x: 0, z: 0, y: 6.4 };
  // the well wall: rings of shelves full of bells, deep below and high above. Built on its own so the game can sink it as Popo climbs.
  const W = Z.c13wellB = new Builder(), cols = ['#b8904e', '#c8a060', '#9a7a48'];
  const gapI = ((Math.round(Z.c13gapA / (6.283 / 44)) % 44) + 44) % 44;
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, x = Math.sin(a) * 31, z = Math.cos(a) * 31; if (i === gapI) continue;
    W.box(i % 2 ? '#2e2420' : '#34282a', x, -10, z, 4.6, 80, 1.2, a);
    for (let row = 0; row < 15; row++) { const y = -46 + row * 5.2;
      W.box('#4a3628', x - Math.sin(a) * 0.5, y, z - Math.cos(a) * 0.5, 4.3, 0.18, 0.8, a);
      for (let j = -1; j <= 1; j++) { const px = x - Math.sin(a) * 0.55 + Math.cos(a) * j * 1.3, pz = z - Math.cos(a) * 0.55 - Math.sin(a) * j * 1.3; W.add(G.cone(6), cols[(i + row + j + 3) % 3], px, y + 0.55, pz, 0.38, 0.8, 0.38); W.sph(cols[(i + j + 3) % 3], px, y + 0.98, pz, 0.12, 0.12, 5); } }
    if (i % 4 === 0) W.box('#a8392e', x - Math.sin(a) * 0.7, -10, z - Math.cos(a) * 0.7, 0.4, 80, 0.4, a); }
  // tiny star-bells: thousands of faint lights all down the well, and the glow at the bottom where the oldest sounds sleep
  { const n = PHONE ? 700 : 1500, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c1 = new THREE.Color('#ffd890'), c2 = new THREE.Color('#9ab8ff'), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = R() * 6.283, r = 27 + R() * 3.4, y = -48 + Math.pow(R(), 0.8) * 70; pos[i * 3] = Math.sin(a) * r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.cos(a) * r; c.copy(c1).lerp(c2, R()); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pm = new THREE.PointsMaterial({ size: 0.55, map: haloTex(), vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const pts = new THREE.Points(g, pm); pts.frustumCulled = false; W.obj(pts); Z.c13stars = pm; }
  { const disc = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshBasicMaterial({ color: '#3a4a8a', transparent: true, opacity: 0.8, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = -50; W.obj(disc);
    const h = halo('#8ab0ff', 60, 0.35); h.position.y = -46; W.obj(h); }
  Z.static = B; Z.glows = lights;
  return Z;
}

/* Chapter 14: Tomoshi Isle, the first of the Forgotten Isles. A cove and a pier, Kamo's hut and hearth, a cliff path that
   zigzags up past three old beacon braziers, and the dark lighthouse at the top. Grey gusts blow across the path from the
   sea side; the stone walls along it give shelter (the game reads C14S.shel). */
export const C14S = (() => {
  const N = [[0, -17.2], [-6.6, -8.4], [5.6, 0.6], [-4.6, 10.2], [0, 17.6]];
  const BZ = [[-8.6, -7.4], [7.7, 1.8], [-6.7, 11.4]];
  const segs = [], shel = [];
  for (let i = 0; i < 4; i++) { const [x0, z0] = N[i], [x1, z1] = N[i + 1], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; let nx = uz, nz = -ux; if (nx > 0) { nx = -nx; nz = -nz; }
    segs.push({ x0, z0, x1, z1, ux, uz, L, nx, nz });
    for (const t of [0.36, 0.72]) { const px = x0 + dx * t, pz = z0 + dz * t; shel.push({ s: i, x: px + nx * 1.6, z: pz + nz * 1.6, lx: px + nx * 0.25, lz: pz + nz * 0.25, nx, nz, ux, uz }); } }
  return { N, BZ, segs, shel, hearth: [2.3, -23.2], plaza: [0, 21.8], door: [0, 25.9], tower: [0, 29.7], pier: [0, -38.6] };
})();
function tomoshi(F) {
  const mem = !!F.c14memOn, lit = !!F.c14win || mem && !!F.c14memLit;
  const Z = {
    id: 'tomoshi', name: 'Tomoshi Isle', jp: '灯島', song: 'ch14', amb: 'wind', kill: 'void', noLeap: true,
    noLeapHint: 'The drop to the sea is far too deep to dash across.',
    sky: mem ? { top: '#2a1c10', mid: '#7a5228', bot: '#d8a868', fog: '#a87a48', near: 30, far: 120 } : { top: '#0a1020', mid: '#26324c', bot: '#4a5670', fog: '#36425c', near: 24, far: 100 },
    light: mem ? { sky: '#ffd8a0', ground: '#4a3020', hemi: 1.1, sun: '#ffd8a0', sunI: 1.0, dir: [-0.5, 0.6, 0.4] } : { sky: '#b8c8e8', ground: '#3a3430', hemi: 1.1, sun: '#d8e2ff', sunI: 0.9, dir: [-0.5, 0.75, 0.35] },
    floors: [rect(-1.3, -39.6, 1.3, -26.4), rect(-7.2, -27, 8.2, -18.6), rect(-1.4, -19, 1.4, -16.6), { t: 'c', x: 0, z: -17.2, r: 1.5 }],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -36.6, 0], moon: !mem, stars: !mem
  };
  const S = Z.solids, B = new Builder(), R = rng(1401), lights = [], RK = { emissive: '#05060a' };
  const rock = mem ? '#6a5040' : '#3a3e48', rock2 = mem ? '#7a5c48' : '#464a56', rock3 = mem ? '#58402e' : '#30343e', grass = mem ? '#8a7a40' : '#3e5440';
  for (const g of C14S.segs) Z.floors.push({ t: 'o', x0: g.x0, z0: g.z0, dx: g.ux, dz: g.uz, L: g.L, hw: 1.25 });
  for (let k = 1; k <= 3; k++) Z.floors.push({ t: 'c', x: C14S.N[k][0], z: C14S.N[k][1], r: 2.7 });
  Z.floors.push({ t: 'c', x: 0, z: 17.6, r: 1.6 }, { t: 'c', x: 0, z: 21.8, r: 4.3 });
  // the sea far below, and the black rocks of the other isles out in the rain
  Z.water = { x: 0, z: 0, w: 240, d: 240, y: -16, color: mem ? '#8a6a40' : '#1a2840' };
  for (let i = 0; i < 30; i++) { const a = R() * 6.283, r = 34 + R() * 50, x = Math.sin(a) * r, z = Math.cos(a) * r, rr = 2 + R() * 5; B.cone(i % 2 ? rock3 : rock, x, -16 + rr * 0.6, z, rr, rr * (1.2 + R()), 6, R(), RK); }
  for (const [x, z, s] of [[-70, 40, 1], [64, 70, 0.8], [-40, -80, 0.7], [88, -20, 0.9]]) { B.cone(rock3, x, -16 + 8 * s, z, 12 * s, 18 * s, 7, R(), RK); B.cone(rock, x + 4 * s, -16 + 5 * s, z - 3 * s, 9 * s, 10 * s, 7, R(), RK); }
  // the island itself: a great black rock, its top cut into ledges; the walkable path sits on the ledges and drops away between them
  B.box(rock3, 0, -9.5, -22.6, 17.6, 17, 9.6, 0, RK); B.box(rock, 0, -8.6, 4, 26, 15, 46, 0, RK); B.box(rock3, 0, -10, -33, 4.6, 12, 14, 0, RK);
  for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 24, z = -14 + R() * 38; B.cone(i % 3 ? rock2 : rock3, x, -2.4 + R() * 0.8, z, 1.4 + R() * 2, 1.6 + R() * 2.4, 6, R(), RK); }
  for (let i = 0; i < 40; i++) { const x = (R() - 0.5) * 24, z = -14 + R() * 38; B.sph(grass, x, -1.4 + R() * 0.5, z, 0.5 + R() * 0.7, 0.3 + R() * 0.3, 7); }
  for (const g of C14S.segs) { const mx = (g.x0 + g.x1) / 2, mz = (g.z0 + g.z1) / 2, ry = Math.atan2(g.ux, g.uz);
    B.box(rock2, mx, -1.6, mz, 3.0, 3.2, g.L + 0.6, ry, RK);
    for (let t = 0.4; t < g.L; t += 0.9) { const x = g.x0 + g.ux * t, z = g.z0 + g.uz * t; B.box((Math.round(t / 0.9) % 2) ? '#7a7468' : '#706a60', x, 0.005, z, 2.3, 0.012, 0.84, ry); } }
  for (let k = 1; k <= 3; k++) { const [x, z] = C14S.N[k]; B.cyl(rock2, x, -1.6, z, 2.9, 3.2, 14, RK); B.cyl('#7a7468', x, 0.005, z, 2.62, 0.012, 20); }
  B.cyl(rock2, 0, -1.6, 17.6, 1.7, 3.2, 12, RK);
  // the uphill side: rock outcrops behind the bends, and the lighthouse hill rising at the north end
  for (const [x, z, r, h] of [[-11.5, -4, 3.5, 7], [11, 6, 3.8, 8], [-10.5, 15, 3.2, 6], [9, -12, 3, 5], [7, 16, 4, 9], [-6, 20, 3.4, 7], [6, 24, 3.2, 8]]) { B.cone(rock, x, h / 2 - 1.6, z, r, h, 7, R(), RK); B.cone(rock2, x + 0.8, h * 0.3 - 1.6, z - 0.6, r * 1.2, h * 0.6, 7, R(), RK); }
  B.cyl(rock2, 0, -1.6, 21.8, 4.6, 3.2, 20, RK); B.cyl(rock, 0, -5, 30, 7.4, 10, 18, RK);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; B.box('#7a7468', Math.sin(a) * 3.0, 0.005, 21.8 + Math.cos(a) * 3.0, 1.9, 0.012, 1.2, a); } B.cyl('#847e72', 0, 0.006, 21.8, 2.1, 0.012, 18);
  // the stone walls that give shelter from the gusts: one on the sea side of each stretch, twice per stretch
  for (const q of C14S.shel) { const ry = Math.atan2(q.ux, q.uz); B.box('#6e6a64', q.x, 0.7, q.z, 0.55, 1.4, 2.0, ry); B.box('#7c776e', q.x, 1.45, q.z, 0.7, 0.14, 2.2, ry);
    for (const t of [-0.6, 0.6]) S.push(circ(q.x + q.ux * t, q.z + q.uz * t, 0.48, 1.6)); }
  // rope railings along the inland edge of each stretch, so the path reads as a ledge
  for (const g of C14S.segs) { const ox = -g.nx * 1.3, oz = -g.nz * 1.3; for (let t = 0.8; t < g.L - 0.4; t += 2.2) { B.cyl('#5a4030', g.x0 + g.ux * t + ox, 0.45, g.z0 + g.uz * t + oz, 0.06, 0.9, 6); } }
  // the pier and the cove
  for (let z = -39.4, i = 0; z < -26.4; z += 0.55, i++) B.box(i % 2 ? '#6e5644' : '#7a604c', 0, -0.06, z, 2.6, 0.12, 0.5);
  for (const sx of [-1, 1]) for (let z = -39; z < -26; z += 2.6) { B.cyl('#4a3426', sx * 1.35, -7, z, 0.2, 14.4, 8); }
  B.box('#7a7468', 0.5, -0.1, -22.8, 15.4, 0.2, 8.4); for (let i = 0; i < 18; i++) B.sph(i % 2 ? '#8a8476' : '#7e786c', -6 + R() * 13, 0.0, -26.4 + R() * 7.4, 0.22 + R() * 0.3, 0.06, 6);
  for (const sx of [-1, 1]) S.push(box(sx * 1.45, -33, 0.1, 6.6, 1)); B.box('#5a4030', -1.45, 0.7, -33, 0.08, 0.08, 13.2); B.box('#5a4030', 1.45, 0.7, -33, 0.08, 0.08, 13.2);
  for (const sx of [-1, 1]) for (const z of [-39.55, -37.3, -34.7, -32.1, -29.5, -26.9]) B.cyl('#5a4030', sx * 1.45, 0.37, z, 0.05, 0.74, 6); // Version 47.1: posts under the pier rails
  stoneLantern(B, -2.2, -26.2, lights, 0.9); S.push(circ(-2.2, -26.2, 0.4, 2));
  if (!mem) { B.box('#4a3426', 2.4, -0.3, -38.8, 1.4, 0.3, 2.4); }
  // Kamo's hut: a low stone hut with a turf roof, a round window, and the hearth beside the door
  { const hx = 5.6, hz = -22.0; B.box(mem ? '#a89070' : '#8a8478', hx, 1.3, hz, 3.4, 2.6, 3.4); B.add(G.cone(4), mem ? '#8a7a40' : '#4a5a3a', hx, 3.25, hz, 3.1, 1.4, 3.1, 0, Math.PI / 4, 0);
    B.box('#3a2a1e', hx - 1.72, 1.0, hz + 0.4, 0.06, 1.9, 1.0); B.cyl('#ffd8a0', hx - 1.71, 1.7, hz - 0.9, 0.24, 0.04, 12, { emissive: mem ? '#ffb060' : '#c07a2a' }); lights.push([hx - 2.2, 1.6, hz - 0.9, '#ffc070', 1.6, 0]);
    B.box('#6e6a64', hx + 1.0, 3.4, hz + 1.0, 0.5, 1.6, 0.5); S.push(box(hx, hz, 1.75, 1.75, 3)); }
  { const [x, z] = C14S.hearth; B.cyl('#5e5a56', x, 0.25, z, 0.62, 0.5, 10); B.cyl('#2a2420', x, 0.5, z, 0.5, 0.04, 10); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283; B.box('#4a3a2e', x + Math.sin(a) * 0.18, 0.56, z + Math.cos(a) * 0.18, 0.08, 0.08, 0.5, 0.4, a); }
    S.push(circ(x, z, 0.62, 1)); }
  // the three beacon braziers: built by the game (so their fires can light)
  Z.c14bz = C14S.BZ.map(([x, z], i) => ({ k: i + 1, x, z })); for (const [x, z] of C14S.BZ) S.push(circ(x, z, 0.5, 2));
  // the lighthouse: a tall white tower with red bands, a gallery, and the dark lamp room at the top
  { const [tx, tz] = C14S.tower, W = mem ? '#f4ead8' : '#d8d6d0', RD = mem ? '#c84a2a' : '#9a3a30';
    for (let i = 0; i < 8; i++) { const y = i * 2, r0 = 3.4 - i * 0.12; B.add(new THREE.CylinderGeometry(r0 - 0.12, r0, 2.0, 24), i % 3 === 1 ? RD : W, tx, y + 1.0, tz, 1, 1, 1); }
    for (let i = 0; i < 4; i++) B.box('#2a2a30', tx + Math.sin(i * 1.4 + 0.8) * 2.9, 4 + i * 3, tz + Math.cos(i * 1.4 + 0.8) * 2.9, 0.5, 0.8, 0.12, i * 1.4 + 0.8, { emissive: lit ? '#6a4a1a' : '#000000' });
    B.cyl('#3a3a40', tx, 16.15, tz, 3.4, 0.3, 24); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; B.cyl('#2a2a30', tx + Math.sin(a) * 3.25, 16.8, tz + Math.cos(a) * 3.25, 0.04, 1.0, 4); } B.add(G.torus(0.04, 40), '#2a2a30', tx, 17.3, tz, 3.25, 3.25, 3.25, Math.PI / 2);
    B.cyl('#2a2a30', tx, 16.4, tz, 2.0, 0.2, 18); B.add(new THREE.CylinderGeometry(1.9, 1.9, 2.4, 16, 1, true), lit ? '#ffe6a8' : '#5a6070', tx, 17.6, tz, 1, 1, 1, 0, 0, 0, lit ? { emissive: '#ffb050' } : { transparent: true, opacity: 0.55 });
    B.add(G.cone(16), '#2a2a30', tx, 19.5, tz, 2.3, 1.4, 2.3); B.sph('#2a2a30', tx, 20.4, tz, 0.3, 0.3, 8); B.cyl('#2a2a30', tx, 20.9, tz, 0.04, 1.0, 4);
    if (lit) lights.push([tx, 17.6, tz, '#ffc870', 9, 0]);
    // the door: a stone porch and a heavy wooden door (the game opens it once the three beacons burn)
    B.box('#8a8478', tx, 1.6, tz - 3.4, 3.6, 3.2, 0.8); B.box('#3a2a1e', tx, 1.5, tz - 3.82, 2.8, 3.0, 0.1); B.add(G.cone(4), '#4a4a52', tx, 3.6, tz - 3.5, 2.8, 0.8, 1.2, 0, Math.PI / 4, 0);
    S.push(circ(tx, tz, 3.3, 20)); for (const sx of [-1, 1]) S.push(box(tx + sx * 1.6, tz - 3.4, 0.2, 0.4, 3));
    CAMOCC.push({ x: tx, z: tz - 3.4, hw: 1.9, hd: 0.5, y0: 3.0, h: 2 });
    Z.gates.push({ flag: mem ? 'c14never' : 'c14b3', x: tx, z: tz - 4.2, hw: 1.6, hd: 0.3, h: 4, style: 'bdoor' }); }
  if (!mem) Z.exits.push({ x0: -1.1, z0: 25.75, x1: 1.1, z1: 26.0, to: 'lamproom', at: [0, 6.2, Math.PI], flag: 'c14b3' });
  // stone lanterns at the plaza
  for (const sx of [-1, 1]) { stoneLantern(B, sx * 3.2, 19.4, lights, 0.85); S.push(circ(sx * 3.2, 19.4, 0.38, 2)); }
  if (!mem) { Z.exits.push({ x0: -1.2, z0: -39.6, x1: 1.2, z1: -39.2, to: 'archive', at: [-2.4, -42.6, -Math.PI / 2], flag: 'c14met' });
    Z.npcs.push({ id: 'kamo', kind: 'kamo', name: 'Kamo', x: 1.4, z: -20.6, yaw: Math.PI * 0.85 });
    Z.npcs.push({ id: 'tora14', kind: 'tora', name: 'Tora-Sen', x: 1.9, z: 23.4, yaw: Math.PI + 0.4 });
    if (F.ch15) { Z.exits.push({ x0: 7.9, z0: -26.0, x1: 8.2, z1: -24.4, to: 'narushima', at: [0, -36.6, 0], flag: 'ch15' }); B.box('#6e5644', 9.0, -0.3, -25.2, 2.6, 0.3, 1.3); B.box('#5a4030', 9.0, -0.05, -25.2, 2.4, 0.2, 0.08); B.cyl('#5a4030', 9.6, 0.9, -25.2, 0.05, 1.8, 6); B.box('#f0e4c8', 9.3, 1.1, -25.2, 0.6, 1.1, 0.03); B.sph('#ffb060', 8.4, 0.5, -25.2, 0.14, 0.18, 8, { emissive: '#ff8a30' }); lights.push([8.4, 0.6, -25.2, '#ffb060', 1.6, 0]); }
    Z.signs.push({ x: -1.8, z: -18.6, yaw: Math.PI, text: 'Tomoshi Light. Keeper\'s rule: three beacons up the path, then the lamp. Never let her go dark.' }); }
  for (const g of lights) g[4] *= 0.85;
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The Lamp Room: the round gallery at the top of the lighthouse, rail all round, the great lens in the middle. The boss arena. */
function lamproom(F) {
  const lit = !!F.c14win;
  const Z = {
    id: 'lamproom', name: 'The Lamp Room', jp: '灯室', song: 'ch14', amb: 'wind', kill: 'void', noLeap: true,
    noLeapHint: 'The sea is a long, long way down.',
    sky: lit ? { top: '#040a1e', mid: '#14244a', bot: '#2e4068', fog: '#1e2c50', near: 40, far: 160 } : { top: '#080c18', mid: '#1e2638', bot: '#3a4458', fog: '#2a3448', near: 30, far: 130 },
    light: { sky: '#b8c4e8', ground: '#2a2a30', hemi: 1.05, sun: '#d8e2ff', sunI: 0.8, dir: [-0.4, 0.8, 0.3] },
    floors: [{ t: 'c', x: 0, z: 0, r: 8.6 }],
    solids: [circ(0, 0, 2.3, 6)], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, 6.2, Math.PI], arena: { x: 0, z: 0, r: 8.2 }, moon: lit, stars: lit
  };
  const S = Z.solids, B = new Builder(), R = rng(1411), lights = [], RK = { emissive: '#05060a' };
  Z.water = { x: 0, z: 0, w: 300, d: 300, y: -40, color: '#16223a' };
  // the gallery floor: iron plates in rings, a warm wooden walkway round the lens
  B.cyl('#3a3a42', 0, -0.2, 0, 8.7, 0.4, 40); for (let r = 3.2; r < 8.6; r += 1.35) B.add(G.torus(0.025, 48), '#2a2a30', 0, 0.01, 0, r, r, r, Math.PI / 2);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; B.box('#2a2a30', Math.sin(a) * 5.6, 0.008, Math.cos(a) * 5.6, 0.05, 0.012, 6.0, a); }
  B.cyl('#6a5040', 0, 0.01, 0, 3.1, 0.02, 32);
  // the rail: posts close enough together to keep Popo on the gallery, and a brass top rail
  for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, x = Math.sin(a) * 8.95, z = Math.cos(a) * 8.95; B.cyl('#2a2a30', x, 0.55, z, 0.05, 1.1, 5); S.push(circ(x, z, 0.38, 1.4)); }
  B.add(G.torus(0.05, 64), '#b8904e', 0, 1.1, 0, 8.95, 8.95, 8.95, Math.PI / 2); B.add(G.torus(0.03, 64), '#2a2a30', 0, 0.6, 0, 8.95, 8.95, 8.95, Math.PI / 2);
  // the tower below, falling away to the sea
  for (let i = 0; i < 9; i++) B.add(new THREE.CylinderGeometry(7.6 + i * 0.12, 7.7 + i * 0.12, 4, 28), i % 3 === 1 ? '#9a3a30' : '#d8d6d0', 0, -2.4 - i * 4, 0, 1, 1, 1, 0, 0, 0, RK);
  B.box('#3a3e48', 0, -40, 0, 30, 6, 30, 0, RK);
  // the lens house: brass frame and glass panes round the great lens; the crank on its north side turns the lamp
  B.cyl('#5a4a3a', 0, 0.35, 0, 2.35, 0.7, 20); B.cyl('#b8904e', 0, 0.74, 0, 2.4, 0.08, 20);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; B.cyl('#b8904e', Math.sin(a) * 2.15, 2.4, Math.cos(a) * 2.15, 0.07, 3.3, 6); }
  B.add(new THREE.CylinderGeometry(2.12, 2.12, 3.2, 16, 1, true), '#c8d4e0', 0, 2.4, 0, 1, 1, 1, 0, 0, 0, { transparent: true, opacity: 0.22, depthWrite: false });
  B.cyl('#2a2a30', 0, 4.1, 0, 2.5, 0.2, 20); B.add(G.cone(20), '#2a2a30', 0, 5.0, 0, 2.7, 1.7, 2.7); B.sph('#2a2a30', 0, 6.0, 0, 0.3, 0.3, 8);
  Z.c14crank = { x: 0, z: -2.9 }; S.push(circ(0, -2.9, 0.42, 1.4));
  B.box('#5a4a3a', 0, 0.45, -2.75, 0.8, 0.9, 0.5);
  // the hatch down the stair, on the south side, opened after the fight
  B.box('#4a3426', 0, 0.02, 7.6, 1.6, 0.04, 1.0); B.box('#2a2a30', 0, 0.05, 7.6, 1.7, 0.02, 0.06);
  Z.exits.push({ x0: -0.8, z0: 7.6, x1: 0.8, z1: 8.2, to: 'tomoshi', at: [0, 24.4, Math.PI], flag: 'c14boss' });
  // the other isles far out at sea, and storm clouds low over the water
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, r = 60 + R() * 90, rr = 3 + R() * 8; B.cone(i % 2 ? '#2a2e38' : '#30343e', Math.sin(a) * r, -40 + rr * 0.8, Math.cos(a) * r, rr, rr * 2, 6, R(), RK); }
  Z.c14far = [-96, -14, -120]; // where the second light answers, far out to the west
  lights.push([0, 3, 0, '#ffc870', lit ? 6 : 2.4, 0]);
  Z.static = B; Z.glows = lights;
  return Z;
}


/* Chapter 15: Narushima, the Island of Sleeping Drums. A cove and Hibiki's drum hut, then three drum terraces on sea stacks,
   one above the other to the north, joined by plank bridges that only come back when a drum wakes; the Thunder Hall at the
   top. The game builds the drums (C15S.drums) so their grey can fall away and their heads can glow. */
export const C15S = { drums: [[-2.5, -12.6, 0.9], [2.5, 3.4, 1.0], [-2.5, 19.4, 1.1]], T: [[0, -12], [0, 4], [0, 20]], hall: [0, 34.6], hut: [-6.6, -25.4] };
function narushima(F) {
  const won = !!F.c15win;
  const Z = {
    id: 'narushima', name: 'Narushima', jp: '鳴島', song: 'ch15', amb: 'wind', kill: 'void', noLeap: true,
    noLeapHint: 'The gap between the sea stacks is far too wide to dash across. Wake a drum and its bridge comes back.',
    sky: { top: '#3a4a78', mid: '#9a8ab0', bot: '#f0b890', fog: '#b8a0b0', near: 34, far: 130 },
    light: { sky: '#ffe0c8', ground: '#4a3a38', hemi: 1.15, sun: '#ffd0a0', sunI: 1.25, dir: [0.55, 0.42, -0.5] },
    floors: [rect(-1.3, -40, 1.3, -30.4), { t: 'c', x: 0, z: -26, r: 6.4 }, rect(-1.5, -21, 1.5, -16.2)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -36.6, 0]
  };
  const S = Z.solids, B = new Builder(), R = rng(1501), lights = [], RK = { emissive: '#05060a' };
  const rock = '#5a4e50', rock2 = '#6a5c5a', rock3 = '#463c40', sand = '#d8c49a', pave = '#8a8078', pave2 = '#7c736c', moss = '#5a7448';
  for (const [x, z] of C15S.T) Z.floors.push({ t: 'c', x, z, r: 4.8 });
  Z.floors.push({ t: 'c', x: 0, z: 34.6, r: 3.0 });
  Z.bridges.push({ flag: 'c15d1', x0: -1.2, z0: -7.5, x1: 1.2, z1: -0.5, rails: true }, { flag: 'c15d2', x0: -1.2, z0: 8.5, x1: 1.2, z1: 15.5, rails: true }, { flag: 'c15d3', x0: -1.2, z0: 24.5, x1: 1.2, z1: 31.9, rails: true });
  Z.water = { x: 0, z: 0, w: 260, d: 260, y: -18, color: '#3a5a78' };
  B.geo(mountainRing(90, 190, 40, 15, 6), '#7a6a8a');
  // sea stacks out in the bay, and a far volcano-shaped isle with a plume of cloud
  for (let i = 0; i < 34; i++) { const a = R() * 6.283, r = 30 + R() * 55, rr = 1.6 + R() * 4.5; B.cone(i % 2 ? rock3 : rock, Math.sin(a) * r, -18 + rr * 1.4, Math.cos(a) * r, rr, rr * (2 + R() * 1.6), 7, R(), RK);
    if (R() < 0.4) B.sph(moss, Math.sin(a) * r, -18 + rr * 3.2, Math.cos(a) * r, rr * 0.5, rr * 0.25, 7); }
  B.cone(rock3, -74, -2, 86, 26, 36, 9, 0, RK); B.cone('#8a7a80', -74, 14, 86, 8, 6, 9, 0, RK);
  for (let i = 0; i < 8; i++) B.sph('#f2e6e0', -74 + (R() - 0.5) * 10, 20 + i * 2.2, 86 + (R() - 0.5) * 8, 4 + R() * 3, 2.2, 8, { basic: true });
  // the cove: a crescent of sand under a black cliff, the pier, the boats
  B.cyl(rock, 0, -9.3, -26, 7.0, 18, 22, RK); B.cyl(sand, 0, -0.04, -26, 6.5, 0.1, 30);
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, r = 2 + R() * 4.2; B.sph(i % 2 ? '#c8b48a' : '#e0d0aa', Math.sin(a) * r, 0, -26 + Math.cos(a) * r, 0.2 + R() * 0.3, 0.05, 6); }
  for (let z = -39.8, i = 0; z < -30.4; z += 0.55, i++) B.box(i % 2 ? '#6e5644' : '#7a604c', 0, -0.06, z, 2.6, 0.12, 0.5);
  for (const sx of [-1, 1]) for (let z = -39.4; z < -30.6; z += 2.4) B.cyl('#4a3426', sx * 1.35, -9, z, 0.2, 18, 8);
  for (const sx of [-1, 1]) S.push(box(sx * 1.45, -35.2, 0.1, 4.8, 1)); B.box('#5a4030', -1.45, 0.7, -35.2, 0.08, 0.08, 9.6); B.box('#5a4030', 1.45, 0.7, -35.2, 0.08, 0.08, 9.6);
  for (const sx of [-1, 1]) for (const z of [-39.6, -37.2, -34.8, -32.4, -30.6]) B.cyl('#5a4030', sx * 1.45, 0.37, z, 0.05, 0.74, 6);
  // Hibiki's drum hut: a little thatched house with drums of every size stacked on the porch, and a red paper lantern
  { const [hx, hz] = C15S.hut; B.box('#c8b08a', hx, 1.2, hz, 3.4, 2.4, 3.0, 0.3); B.add(G.cone(4), '#8a6a3a', hx, 3.2, hz, 3.0, 1.6, 2.7, 0, Math.PI / 4 + 0.3, 0);
    B.box('#3a2a1e', hx + 1.6, 0.95, hz + 0.6, 0.06, 1.8, 0.9, 0.3); S.push(box(hx, hz, 1.8, 1.7, 3));
    for (const [dx, dz, r] of [[2.2, -0.9, 0.42], [2.5, 0.4, 0.3], [1.9, 1.6, 0.36], [2.0, 1.6, 0.22]]) { B.cyl('#9a4a2a', hx + dx, r, hz + dz, r, r * 1.4, 14); B.cyl('#efe2c4', hx + dx, r * 1.71, hz + dz, r * 0.96, 0.02, 14); }
    S.push(circ(hx + 2.2, hz + 0.3, 0.9, 1.2));
    B.sph('#ff6a3a', hx + 1.8, 2.2, hz - 1.2, 0.26, 0.34, 10, { emissive: '#ff5a2a' }); lights.push([hx + 1.8, 2.2, hz - 1.2, '#ff9a5a', 2.2, 0]); }
  stoneLantern(B, 3.6, -21.6, lights, 0.85); S.push(circ(3.6, -21.6, 0.38, 2));
  // the path up from the cove: stone steps between two banners
  B.box(rock2, 0, -1.6, -18.6, 3.2, 3.2, 5.2, 0, RK);
  for (let z = -20.8; z < -16.2; z += 0.6) B.box(Math.round(z / 0.6) % 2 ? pave : pave2, 0, 0.005, z, 2.8, 0.012, 0.54);
  nobori(B, -1.9, -19.6, Math.PI / 2, '#c8402a'); nobori(B, 1.9, -19.6, -Math.PI / 2, '#2a5a8a');
  // the three drum terraces: each a sea stack with a paved top, a red drum tower, pines and stone lanterns
  C15S.T.forEach(([x, z], i) => {
    B.cyl(i % 2 ? rock : rock2, x, -9.6, z, 5.1, 19, 24, RK); B.cyl(rock3, x, -19, z, 5.8, 3, 20, RK);
    B.cyl(pave, x, 0.004, z, 4.75, 0.012, 34); for (let j = 0; j < 20; j++) { const a = j / 20 * 6.283; B.box(pave2, x + Math.sin(a) * 3.6, 0.009, z + Math.cos(a) * 3.6, 1.6, 0.012, 1.0, a); }
    B.add(G.torus(0.011, 44), '#5a4a40', x, 0.02, z, 4.75, 4.75, 4.75, Math.PI / 2);
    // the drum tower (yagura) behind the drum: four red posts, a roof, and lanterns
    const [dx, dz] = C15S.drums[i], side = dx < 0 ? -1 : 1, tx = dx + side * 1.2, tz = dz;
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { B.cyl('#a83228', tx + px * 0.9, 1.6, tz + pz * 1.2, 0.1, 3.2, 8); }
    B.box('#3a2a22', tx, 3.3, tz, 2.6, 0.18, 3.2); B.add(G.cone(4), '#2a2a32', tx, 3.9, tz, 2.1, 1.0, 2.5, 0, Math.PI / 4, 0);
    for (const pz of [-1.3, 1.3]) { B.sph('#ff7a3a', tx, 2.7, tz + pz, 0.2, 0.26, 10, { emissive: '#ff5a2a' }); lights.push([tx, 2.7, tz + pz, '#ffa060', 1.8, 0]); }
    S.push(box(tx, tz, 1.05, 1.35, 3));
    // pines and lanterns round the edge
    for (const a of [0.8, 2.4, 3.9, 5.4]) { const px = x + Math.sin(a) * 4.2, pz = z + Math.cos(a) * 4.2; if (Math.abs(pz - z) > 3.2 && Math.abs(px) < 1.6) continue; if (Math.hypot(px - tx, pz - tz) < 2.2) continue; pine(B, px, pz, 0.7, true); S.push(circ(px, pz, 0.32, 3)); }
    for (const sx of [-1, 1]) { const lx = x - side * 3.4, lz = z + sx * 2.2; stoneLantern(B, lx, lz, lights, 0.75); S.push(circ(lx, lz, 0.34, 2)); }
    for (let j = 0; j < 10; j++) { const a = R() * 6.283, r = 3.9 + R() * 0.8; B.grass(x + Math.sin(a) * r, z + Math.cos(a) * r, moss, 0.8); }
  });
  for (const [x, z, s] of C15S.drums) S.push(circ(x, z, 0.82 * s, 2));
  // the Thunder Hall at the top: a great gate with a curved roof and a shimenawa rope over the door
  { const [hx, hz] = C15S.hall; B.cyl(rock2, hx, -9.6, hz, 3.3, 19, 20, RK); B.cyl(pave, hx, 0.004, hz, 2.95, 0.012, 28);
    for (const sx of [-1, 1]) { B.cyl('#2a1e1a', hx + sx * 1.9, 2.4, hz + 2.2, 0.28, 4.8, 10); S.push(circ(hx + sx * 1.9, hz + 2.2, 0.32, 5)); }
    B.box('#2a1e1a', hx, 4.9, hz + 2.2, 5.6, 0.4, 0.6); B.box('#3a2a22', hx, 5.4, hz + 2.2, 6.6, 0.24, 1.6); B.add(G.cone(4), '#2a2a32', hx, 6.2, hz + 2.6, 4.6, 1.4, 2.4, 0, Math.PI / 4, 0);
    B.add(G.torus(0.13, 30), '#d8c890', hx, 4.4, hz + 2.0, 1.7, 0.4, 1, 0, 0, 0); for (let i = 0; i < 4; i++) B.box('#f4f0e6', hx - 1.0 + i * 0.66, 4.0, hz + 1.96, 0.12, 0.44, 0.01);
    B.box('#2a2a30', hx, 2.4, hz + 2.6, 3.4, 4.8, 0.3); CAMOCC.push({ x: hx, z: hz + 2.2, hw: 2.8, hd: 0.5, y0: 4.2, h: 6.0 });
    Z.exits.push({ x0: -1.2, z0: hz + 1.8, x1: 1.2, z1: hz + 2.1, to: 'raijinden', at: [0, -6.4, 0], flag: 'c15d3' });
    lights.push([hx, 3, hz + 1.6, '#ffc080', 3.4, 0]); }
  // grey-touched foxes and lanterns on the upper terraces (the first terrace stays quiet)
  if (!won) Z.enemies.push(['fox', 2.6, 5.6], ['lantern', -2.4, 6.0], ['samurai', 2.2, 21.6], ['fox', -2.8, 22.2], ['wisp', 2.8, 17.8]);
  Z.exits.push({ x0: -1.2, z0: -40, x1: 1.2, z1: -39.6, to: 'tomoshi', at: [6.6, -25.2, -Math.PI / 2], flag: 'c15met' });
  if (F.ch16) { Z.exits.push({ x0: 5.4, z0: -29.2, x1: 6.0, z1: -27.6, to: 'harusono', at: [0, -36.6, 0], flag: 'ch16' }); B.box('#6e5644', 6.6, -0.2, -28.4, 1.4, 0.3, 2.6); B.sph('#d8b060', 6.6, 0.9, -27.6, 0.18, 0.22, 8, { emissive: '#8a6a20' }); }
  Z.npcs.push({ id: 'hibiki', kind: 'hibiki', name: 'Hibiki', x: -3.4, z: -23.2, yaw: 2.4 });
  if (!F.c15end) Z.npcs.push({ id: 'tora15', kind: 'tora', name: 'Tora-Sen', x: 1.8, z: -15.2, yaw: Math.PI + 0.3 });
  Z.signs.push({ x: 1.9, z: -21.4, yaw: Math.PI, text: 'Narushima, the Island of Drums. When the drums sing, the sea is calm. When they are quiet, listen.' });
  for (const g of lights) g[4] *= 0.9;
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The Thunder Hall: a round stone plateau above the clouds, ringed by pillars, the great Odaiko at its north end and three
   echo drums round the edge. Danmari's arena. In Sen's memory the same hall, a hundred years ago, in gold. */
export const C15H = { odaiko: [0, 7.6], echo: [[6.6, 3.0], [-6.6, 3.0], [-3.4, -6.8]] };
function raijinden(F) {
  const mem = !!F.c15memOn, won = !!F.c15win;
  const Z = {
    id: 'raijinden', name: 'The Thunder Hall', jp: '雷殿', song: 'ch15', amb: 'wind', kill: 'void', noLeap: true,
    noLeapHint: 'Only clouds down there.',
    sky: mem ? { top: '#3a2410', mid: '#9a6a30', bot: '#f0c880', fog: '#c89a5a', near: 36, far: 140 } : won ? { top: '#2a3a6a', mid: '#8a8ab8', bot: '#f4c8a0', fog: '#b0a0b8', near: 40, far: 150 } : { top: '#1e2232', mid: '#4a4a5a', bot: '#7a7480', fog: '#5a5664', near: 26, far: 110 },
    light: mem ? { sky: '#ffd8a0', ground: '#4a3020', hemi: 1.15, sun: '#ffd8a0', sunI: 1.1, dir: [-0.4, 0.6, -0.5] } : { sky: '#c8c4d8', ground: '#3a3438', hemi: 1.1, sun: '#e8dcff', sunI: 0.95, dir: [0.4, 0.7, -0.4] },
    floors: [{ t: 'c', x: 0, z: 0, r: 9.6 }],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -6.4, 0], arena: { x: 0, z: 0, r: 9.2 }
  };
  const S = Z.solids, B = new Builder(), R = rng(1511), lights = [], RK = { emissive: '#05060a' };
  const st = mem ? '#a88a68' : '#6e6a6a', st2 = mem ? '#98785a' : '#5e5a5c', cl = mem ? '#f4d8a8' : won ? '#f0e4ea' : '#9a96a2';
  Z.water = { x: 0, z: 0, w: 300, d: 300, y: -30, color: mem ? '#c8a070' : '#4a4a5a' };
  // a sea of cloud far below
  for (let i = 0; i < 60; i++) { const a = R() * 6.283, r = 14 + R() * 70; B.sph(cl, Math.sin(a) * r, -12 - R() * 6, Math.cos(a) * r, 5 + R() * 7, 1.8 + R() * 1.2, 8, { basic: true }); }
  B.geo(mountainRing(110, 210, 50, 21, 5), mem ? '#8a6a4a' : '#6a6478');
  // the plateau: a great round stone platform on a rock pillar, rings of paving, a red ring painted round the edge
  B.cyl(st2, 0, -8, 0, 9.9, 16, 40, RK); B.cone(st2, 0, -22, 0, 9.4, 12, 14, Math.PI, RK);
  B.cyl(st, 0, 0.004, 0, 9.65, 0.012, 48); for (let r = 2.4; r < 9.4; r += 1.7) B.add(G.torus(+(0.04 / r).toFixed(4), 56), st2, 0, 0.012, 0, r, r, r, Math.PI / 2);
  for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283; B.box(st2, Math.sin(a) * 6.1, 0.01, Math.cos(a) * 6.1, 0.05, 0.012, 7.0, a); }
  B.add(G.torus(0.012, 64), mem ? '#d8642a' : '#9a3a30', 0, 0.02, 0, 9.4, 9.4, 9.4, Math.PI / 2);
  // the pillars round the edge, linked by a sacred rope with paper streamers (the gaps keep Popo on the plateau)
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.13, x = Math.sin(a) * 9.75, z = Math.cos(a) * 9.75; if (z < -8.6 && Math.abs(x) < 3) continue;
    B.cyl('#2a1e1a', x, 1.7, z, 0.28, 3.4, 10); B.cyl('#c8a050', x, 3.45, z, 0.32, 0.1, 10); S.push(circ(x, z, 0.32, 4)); }
  for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283, x = Math.sin(a) * 9.95, z = Math.cos(a) * 9.95; if (z < -8.6 && Math.abs(x) < 1.6) continue; S.push(circ(x, z, 0.3, 1.2)); }
  B.add(G.torus(0.009, 72), '#d8c890', 0, 3.0, 0, 9.75, 9.75, 9.75, Math.PI / 2);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + 0.26; B.box('#f4f0e6', Math.sin(a) * 9.75, 2.7, Math.cos(a) * 9.75, 0.14, 0.5, 0.01, a); }
  // the Odaiko itself is built by the game; its footing is solid
  { const [ox, oz] = C15H.odaiko; S.push(box(ox, oz, 3.0, 0.9, 5)); B.box(st2, ox, 0.1, oz, 7.2, 0.2, 2.6); }
  for (const [x, z] of C15H.echo) S.push(circ(x, z, 0.7, 2));
  // the stair down, on the south side
  B.box('#4a3e38', 0, 0.02, -9.4, 2.0, 0.04, 1.0);
  if (!mem) Z.exits.push({ x0: -1.0, z0: -9.95, x1: 1.0, z1: -9.6, to: 'narushima', at: [0, 32.6, Math.PI], flag: 'c15boss' });
  for (const sx of [-1, 1]) { stoneLantern(B, sx * 2.2, -8.4, lights, 0.8); S.push(circ(sx * 2.2, -8.4, 0.36, 2)); }
  lights.push([0, 4, 6.6, mem ? '#ffd080' : '#ffc890', mem ? 5 : 3, 0]);
  Z.static = B; Z.glows = lights;
  return Z;
}

/* Chapter 16: Harusono, the Garden That Forgot Spring. A walled garden that has stayed in late winter for a hundred years:
   grey lawns, a still pond, three grey cherry trees, and the inner gate to the First Cherry's courtyard. The game builds the
   trees (so they can bloom) and the buried spring buds (C16S). */
export const C16S = { trees: [[-9.6, -10.6], [9.6, -10.6], [0, 8.6]], buds: [[-11.4, 6.4], [11.6, 4.2], [6.8, -17.6]], gate: [0, 15.4], pond: [0, -2.6] };
function harusono(F) {
  const won = !!F.c16win, b3 = !!F.c16t3;
  const Z = {
    id: 'harusono', name: 'Harusono', jp: '春苑', song: 'ch16', amb: 'wind', kill: 'void', noLeap: true,
    noLeapHint: 'Too far to dash. Walk round by the path.',
    sky: won || b3 ? { top: '#5a7ab8', mid: '#b8c4e0', bot: '#ffe0e4', fog: '#e0d4dc', near: 36, far: 140 } : { top: '#4a5068', mid: '#8a8c9c', bot: '#c8c4c8', fog: '#a8a6b0', near: 30, far: 120 },
    light: { sky: won ? '#fff0f4' : '#d8dae4', ground: '#4a4440', hemi: 1.15, sun: won ? '#fff0d8' : '#e8ecf4', sunI: won ? 1.25 : 1.0, dir: [-0.5, 0.6, 0.4] },
    floors: [rect(-1.3, -40, 1.3, -30.4), { t: 'c', x: 0, z: -25.6, r: 5.4 }, rect(-1.6, -21, 1.6, -19), rect(-14, -19.4, 14, -7.2), rect(-14, 2.0, 14, 13.2), rect(-14, -7.4, -5.0, 2.2), rect(5.0, -7.4, 14, 2.2), rect(-1.6, 13, 1.6, 16.8)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -36.6, 0]
  };
  const S = Z.solids, B = new Builder(), R = rng(1601), lights = [], RK = { emissive: '#05060a' };
  const lawn = won ? '#7aa860' : '#8a8a7a', lawn2 = won ? '#6a9854' : '#7e7e70', path = '#b8ae9a', wall = '#d8d0c0', roof = '#4a4a52';
  Z.water = { x: 0, z: 0, w: 260, d: 260, y: -14, color: '#4a6a88' };
  if (F.ch17) { Z.floors.push(rect(4.6, -26.6, 7.6, -24.6)); Z.exits.push({ x0: 7.0, z0: -26.6, x1: 7.6, z1: -24.6, to: 'chochinmaru', at: [0, 9.4, Math.PI], flag: 'ch17' }); B.box('#6e5644', 6.2, -0.16, -25.6, 3.2, 0.3, 2.0); B.sph('#ffb060', 7.3, 0.9, -24.7, 0.16, 0.2, 8, { emissive: '#a85a20' }); }
  B.geo(mountainRing(80, 180, 38, 31, 5), won ? '#8a9ab8' : '#8a8a98');
  // the island under the garden, and the sea
  B.box('#5a5458', 0, -7.4, -2.6, 30, 14, 34, 0, RK); B.cyl('#5a5458', 0, -7.4, -25.6, 5.8, 14, 22, RK);
  for (let i = 0; i < 24; i++) { const a = R() * 6.283, r = 34 + R() * 50, rr = 2 + R() * 4; B.cone(i % 2 ? '#4a4448' : '#56505a', Math.sin(a) * r, -14 + rr * 0.9, Math.cos(a) * r, rr, rr * 2.2, 7, R(), RK); }
  // pier, then the gatehouse square
  for (let z = -39.8, i = 0; z < -30.4; z += 0.55, i++) B.box(i % 2 ? '#6e5644' : '#7a604c', 0, -0.06, z, 2.6, 0.12, 0.5);
  for (const sx of [-1, 1]) for (let z = -39.4; z < -30.6; z += 2.4) B.cyl('#4a3426', sx * 1.35, -7, z, 0.2, 14, 8);
  for (const sx of [-1, 1]) S.push(box(sx * 1.45, -35.2, 0.1, 4.8, 1)); B.box('#5a4030', -1.45, 0.7, -35.2, 0.08, 0.08, 9.6); B.box('#5a4030', 1.45, 0.7, -35.2, 0.08, 0.08, 9.6);
  B.cyl('#a8a090', 0, 0.004, -25.6, 5.3, 0.012, 30); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; B.box('#9a9282', Math.sin(a) * 3.8, 0.009, -25.6 + Math.cos(a) * 3.8, 1.5, 0.012, 1.0, a); }
  // the garden wall all round, with the main gate on the south side
  const wallSeg = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    B.box(wall, mx, 1.0, mz, 0.5, 2.0, L, ry); B.box(roof, mx, 2.15, mz, 0.9, 0.18, L + 0.4, ry); B.box('#8a8478', mx, 0.12, mz, 0.6, 0.24, L, ry);
    S.push(box(mx, mz, Math.abs(Math.sin(ry)) > 0.5 ? L / 2 : 0.3, Math.abs(Math.sin(ry)) > 0.5 ? 0.3 : L / 2, 3)); };
  wallSeg(-14.4, -19.8, -1.9, -19.8); wallSeg(1.9, -19.8, 14.4, -19.8); wallSeg(-14.4, -19.8, -14.4, 13.6); wallSeg(14.4, -19.8, 14.4, 13.6); wallSeg(-14.4, 13.6, -1.9, 13.6); wallSeg(1.9, 13.6, 14.4, 13.6);
  // the main gate: a roofed garden gate (kabukimon) over the path
  for (const sx of [-1, 1]) { B.cyl('#5a3a2a', sx * 1.8, 1.6, -19.8, 0.18, 3.2, 8); S.push(circ(sx * 1.8, -19.8, 0.24, 4)); }
  B.box('#4a2e22', 0, 3.1, -19.8, 4.4, 0.24, 0.4); B.add(G.cone(4), roof, 0, 3.7, -19.8, 3.4, 0.9, 1.4, 0, Math.PI / 4, 0); CAMOCC.push({ x: 0, z: -19.8, hw: 2.5, hd: 2.5, y0: 2.9, h: 4.7 });
  // the lawns, the paths between them, and moss
  B.box(lawn, 0, -0.04, -13.3, 28, 0.08, 12.2); B.box(lawn, 0, -0.04, 7.6, 28, 0.08, 11.2); B.box(lawn2, -9.5, -0.04, -2.6, 9, 0.08, 9.6); B.box(lawn2, 9.5, -0.04, -2.6, 9, 0.08, 9.6);
  const pathPts = [[0, -19.2], [0, -13], [-5.6, -9.4], [-6.2, 3.4], [0, 8], [6.2, 3.4], [5.6, -9.4], [0, -13]];
  for (let i = 0; i < pathPts.length - 1; i++) { const [ax, az] = pathPts[i], [bx, bz] = pathPts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.75);
    for (let k = 0; k <= n; k++) { const t = k / n; B.cyl(k % 2 ? path : '#aca290', ax + (bx - ax) * t, 0.006, az + (bz - az) * t, 0.46, 0.012, 9); } }
  for (let z = 8; z < 16.6; z += 0.75) B.cyl(path, 0, 0.006, z, 0.46, 0.012, 9);
  // the pond: still and dark, with a little arched bridge drawn on its far side, lily pads and a stone lantern
  { const [px, pz] = C16S.pond; B.box('#2e4a5a', px, -0.3, pz, 10, 0.1, 9.4, 0, { emissive: '#0a1a24' }); B.box('#6a6458', px, -0.2, pz, 10.4, 0.3, 9.8);
    for (let i = 0; i < 18; i++) { const x = px + (R() - 0.5) * 8.4, z = pz + (R() - 0.5) * 7.6; B.cyl(won ? '#5a8a4a' : '#6a7a62', x, -0.22, z, 0.3 + R() * 0.25, 0.02, 10); }
    for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; B.sph(i % 2 ? '#7a746a' : '#8a8478', px + Math.sin(a) * 5.1, 0.0, pz + Math.cos(a) * 4.8, 0.36 + R() * 0.2, 0.18, 7); }
    stoneLantern(B, px + 4.4, pz + 3.9, lights, 0.8); }
  // pines, clipped shrubs and rocks round the edges
  for (const [x, z, s] of [[-12.6, -17.6, 0.8], [12.6, -17.2, 0.75], [-12.8, 11.8, 0.85], [12.6, 11.4, 0.8], [-12.6, -1.4, 0.7], [12.8, -4.2, 0.7]]) { pine(B, x, z, s, false); S.push(circ(x, z, 0.3, 3)); }
  for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 26, z = -18 + R() * 30; if (Math.abs(x) < 2.2 || Math.hypot(x - C16S.pond[0], z - C16S.pond[1]) < 6.4) continue; if (C16S.trees.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 2.6) || C16S.buds.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < 1.6)) continue; B.sph(won ? '#4a7a3a' : '#5e6a5a', x, 0.3, z, 0.5 + R() * 0.4, 0.4, 8); }
  for (let i = 0; i < 40; i++) { const x = (R() - 0.5) * 27, z = -19 + R() * 32; B.grass(x, z, won ? '#6aa050' : '#7a7a68', 0.8); }
  for (const [x, z] of C16S.trees) S.push(circ(x, z, 0.4, 4));
  for (const [x, z] of [[-3.4, -17.4], [3.4, -17.4], [-3.0, 11.8], [3.0, 11.8]]) { stoneLantern(B, x, z, lights, 0.8); S.push(circ(x, z, 0.36, 2)); }
  // the inner gate to the First Cherry's courtyard (opens once the three trees bloom)
  { const [gx, gz] = C16S.gate; for (const sx of [-1, 1]) { B.cyl('#5a3a2a', gx + sx * 1.6, 1.6, gz - 1.8, 0.16, 3.2, 8); S.push(circ(gx + sx * 1.6, gz - 1.8, 0.22, 4)); }
    B.box('#4a2e22', gx, 3.0, gz - 1.8, 4.0, 0.22, 0.36); B.add(G.cone(4), roof, gx, 3.55, gz - 1.8, 3.0, 0.8, 1.2, 0, Math.PI / 4, 0); CAMOCC.push({ x: gx, z: gz - 1.8, hw: 2.2, hd: 2.2, y0: 2.8, h: 4.4 });
    Z.gates.push({ flag: 'c16t3', x: gx, z: gz - 1.8, hw: 1.4, hd: 0.25, h: 3.2, style: 'bdoor' });
    Z.exits.push({ x0: -1.1, z0: 16.4, x1: 1.1, z1: 16.8, to: 'ichiboku', at: [0, -7.2, 0], flag: 'c16t3' }); }
  if (!won) Z.enemies.push(['wisp', -6.6, 6.6, { ice: true }], ['wisp', 7.4, 6.0, { ice: true }], ['samurai', -9.6, -15.2], ['fox', 10.4, 9.8], ['lantern', 9.6, -15.6]);
  Z.exits.push({ x0: -1.2, z0: -40, x1: 1.2, z1: -39.6, to: 'narushima', at: [4.6, -27.6, -Math.PI / 2], flag: 'c16met' });
  Z.npcs.push({ id: 'tsubaki', kind: 'tsubaki', name: 'Tsubaki', x: 2.6, z: -23.4, yaw: -2.6 });
  if (!F.c16end) Z.npcs.push({ id: 'tora16', kind: 'tora', name: 'Tora-Sen', x: -2.4, z: 12.0, yaw: Math.PI - 0.4 });
  Z.signs.push({ x: -2.2, z: -21.2, yaw: Math.PI, text: 'Harusono. The spring garden. Please walk softly; everything here is waiting.' });
  for (const g of lights) g[4] *= 0.85;
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The First Cherry's courtyard: a round mossy courtyard with the great old cherry in the middle and four young cherries round
   it. Kogarashi's arena. In Sen's memory the First Cherry is only a sapling, newly planted. */
export const C16C = { first: [0, 2.4], young: [[-6.4, -2.8], [6.4, -2.8], [-5.6, 6.6], [5.6, 6.6]] };
function ichiboku(F) {
  const mem = !!F.c16memOn, won = !!F.c16win;
  const Z = {
    id: 'ichiboku', name: 'The First Cherry', jp: '一本桜', song: 'ch16', amb: 'wind', kill: 'void', noLeap: true,
    noLeapHint: 'The courtyard wall is too high.',
    sky: mem ? { top: '#3a2410', mid: '#9a6a30', bot: '#f0c880', fog: '#c89a5a', near: 30, far: 120 } : won ? { top: '#5a7ab8', mid: '#c0c8e4', bot: '#ffe4ea', fog: '#e4d8e0', near: 34, far: 130 } : { top: '#3a3e52', mid: '#7a7c8c', bot: '#b0acb4', fog: '#9a98a2', near: 24, far: 100 },
    light: mem ? { sky: '#ffd8a0', ground: '#4a3020', hemi: 1.15, sun: '#ffd8a0', sunI: 1.1, dir: [-0.4, 0.6, -0.5] } : { sky: won ? '#fff0f4' : '#d0d2dc', ground: '#3e3a38', hemi: 1.1, sun: won ? '#fff0d8' : '#e0e4f0', sunI: won ? 1.2 : 0.95, dir: [-0.45, 0.65, 0.35] },
    floors: [{ t: 'c', x: 0, z: 0, r: 9.4 }, rect(-1.2, -10.4, 1.2, -9)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -7.2, 0], arena: { x: 0, z: 0, r: 9.0 }
  };
  const S = Z.solids, B = new Builder(), R = rng(1611), lights = [];
  const moss = mem ? '#b8a060' : won ? '#6a9a50' : '#7a7c6e', st = mem ? '#c8a878' : '#a8a296', wall = mem ? '#f0dcb0' : '#d8d0c0', roof = mem ? '#6a4a2a' : '#4a4a52';
  Z.water = { x: 0, z: 0, w: 260, d: 260, y: -14, color: mem ? '#c8a070' : '#4a6a88' };
  B.box('#5a5458', 0, -7.2, 0, 22, 14, 22); B.cyl(moss, 0, 0.002, 0, 9.4, 0.012, 48);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; B.cyl(st, Math.sin(a) * 4.6, 0.008, Math.cos(a) * 4.6, 0.5, 0.012, 9); }
  B.add(G.torus(0.008, 60), st, 0, 0.01, 0, 9.3, 9.3, 9.3, Math.PI / 2);
  // the courtyard wall, a round tiled wall with a gap on the south side
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, x = Math.sin(a) * 10, z = Math.cos(a) * 10; if (z < -9 && Math.abs(x) < 1.6) continue;
    B.box(wall, x, 0.8, z, 1.62, 1.6, 0.5, a); B.box(roof, x, 1.7, z, 1.7, 0.18, 0.9, a); S.push(circ(x, z, 0.85, 3)); CAMOCC.push({ x, z, hw: 0.75, hd: 0.75, y0: 0, h: 1.85 }); }
  for (const sx of [-1, 1]) { B.cyl('#5a3a2a', sx * 1.5, 1.6, -9.8, 0.16, 3.2, 8); S.push(circ(sx * 1.5, -9.8, 0.24, 4)); }
  B.box('#4a2e22', 0, 3.0, -9.8, 3.8, 0.22, 0.36); B.add(G.cone(4), roof, 0, 3.55, -9.8, 2.8, 0.8, 1.2, 0, Math.PI / 4, 0); CAMOCC.push({ x: 0, z: -9.8, hw: 2.1, hd: 2.1, y0: 2.8, h: 4.4 });
  { const [fx, fz] = C16C.first; S.push(circ(fx, fz, mem ? 0.3 : 1.0, 5)); B.cyl(st, fx, 0.1, fz, 1.6, 0.2, 20); B.add(G.torus(0.06, 30), '#d8c890', fx, 0.25, fz, 1.6, 1.6, 1.6, Math.PI / 2); }
  for (const [x, z] of C16C.young) S.push(circ(x, z, 0.32, 4));
  for (const [x, z] of [[-3.2, -8.2], [3.2, -8.2]]) { stoneLantern(B, x, z, lights, 0.8); S.push(circ(x, z, 0.36, 2)); }
  for (let i = 0; i < 30; i++) { const a = R() * 6.283, r = 7 + R() * 2.2; B.grass(Math.sin(a) * r, Math.cos(a) * r, mem ? '#c8b070' : won ? '#6aa050' : '#7a7a68', 0.8); }
  if (!mem) Z.exits.push({ x0: -1.0, z0: -10.4, x1: 1.0, z1: -10.0, to: 'harusono', at: [0, 13.6, Math.PI], flag: 'c16boss' });
  lights.push([0, 3.6, 2.4, mem ? '#ffd080' : '#ffd0e0', 3, 0]);
  Z.static = B; Z.glows = lights;
  return Z;
}

/* ================= Chapter 17: The Ghost Ship of Lanterns (提灯丸) =================
   Chochinmaru, a great old lantern ship adrift in the night mist, every lantern on it dark. Three masts, a helm, a stern door
   wrapped in grey mist. The masts, sails, lantern lines and the stone Popo are built by the game (they light up). */
export const C17S = { masts: [[0, 6.4], [0, -0.4], [0, -7.2]], mastYaw: [Math.PI / 2, -Math.PI / 2, Math.PI / 2], foot: [[1.25, 6.4], [-1.25, -0.4], [1.25, -7.2]],
  rails: [[-3.55, 3.2], [3.55, -3.8], [-3.55, -10.4]], helm: [0, -12.4], statue: [-1.6, 9.6], door: [0, -14.1] };
function chochinmaru(F) {
  const won = !!F.c17win;
  const Z = {
    id: 'chochinmaru', name: 'The Lantern Ship', jp: '提灯丸', song: 'ch17', amb: 'wind', kill: 'void', noLeap: true,
    noLeapHint: 'Nothing out there but dark water. Stay on the deck.',
    sky: won ? { top: '#141c38', mid: '#3a3e64', bot: '#c88a60', fog: '#5a5468', near: 30, far: 140 } : { top: '#0c1020', mid: '#1e2538', bot: '#4a5266', fog: '#3e4658', near: 16, far: 88 },
    light: { sky: won ? '#ffd8b0' : '#9aa6c8', ground: '#1a1c24', hemi: 1.05, sun: won ? '#ffc890' : '#b8c6ee', sunI: won ? 1.0 : 0.85, dir: [0.4, 0.7, -0.35] },
    floors: [rect(-4.15, -14.3, 4.15, 11.4), { t: 'c', x: 0, z: 11.6, r: 2.9 }, rect(-1.3, -16.4, 1.3, -14.0)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, 9.4, Math.PI]
  };
  const S = Z.solids, B = new Builder(), R = rng(1701), lights = [], RK = { emissive: '#04050a' };
  const hull = '#241c1e', hull2 = '#30262a', plank = '#3e322c', plank2 = '#362b26', rail = '#2a201c', trim = '#8a6a3a';
  Z.water = { x: 0, z: 0, w: 300, d: 300, y: -3.2, color: won ? '#2a3a58' : '#182236' };
  B.geo(mountainRing(110, 220, 30, 41, 5), won ? '#3a3a5a' : '#262a3a');
  // the hull: dark planks, a gold trim line, a curved bow and a tall stern castle
  B.box(hull, 0, -1.6, -1.4, 9.0, 3.2, 26.4, 0, RK); B.cyl(hull, 0, -1.6, 11.6, 3.4, 3.2, 22, RK); B.box(hull2, 0, -3.0, -1.4, 7.2, 1.0, 25, 0, RK);
  for (const sx of [-1, 1]) { B.box(trim, sx * 4.52, -0.5, -1.4, 0.06, 0.12, 26.2); B.box(hull2, sx * 4.4, -1.4, -1.4, 0.24, 0.5, 26.2); }
  for (let z = -14.2, i = 0; z < 11.4; z += 0.6, i++) B.box(i % 2 ? plank : plank2, 0, 0.012, z, 8.3, 0.02, 0.56);
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI - Math.PI / 2; B.box(i % 2 ? plank : plank2, Math.sin(a) * 1.4, 0.012, 11.6 + Math.cos(a) * 1.4, 1.5, 0.02, 0.55, a); }
  B.cyl(plank, 0, 0.008, 11.6, 2.85, 0.02, 24);
  // rails down both sides (low, the deck's edge) and round the bow
  for (const sx of [-1, 1]) { B.box(rail, sx * 4.3, 0.9, -1.4, 0.14, 0.1, 25.4); B.box(rail, sx * 4.3, 0.5, -1.4, 0.08, 0.06, 25.4);
    for (let z = -14; z <= 11.2; z += 1.7) B.cyl(rail, sx * 4.3, 0.45, z, 0.06, 0.9, 6); S.push(box(sx * 4.45, -1.4, 0.15, 12.9, 1.2)); }
  for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + i / 14 * Math.PI, x = Math.sin(a) * 3.05, z = 11.6 + Math.cos(a) * 3.05; B.cyl(rail, x, 0.45, z, 0.06, 0.9, 6); if (i < 14) { const a2 = a + Math.PI / 14, mx = (x + Math.sin(a2) * 3.05) / 2, mz = (z + 11.6 + Math.cos(a2) * 3.05) / 2; B.box(rail, mx, 0.9, mz, 0.7, 0.1, 0.1, a + Math.PI / 28); } }
  // the bowsprit pointing out into the mist, with a carved tiger-fish head
  B.add(G.cyl(8), hull2, 0, 1.0, 16.2, 0.22, 4.4, 0.22, Math.PI / 2 - 0.35, 0, 0); B.sph(trim, 0, 1.7, 18.0, 0.36, 0.3, 8);
  // the stern castle: a two-storey cabin across the back, its door wrapped in grey mist until the ship remembers
  B.box(hull2, 0, 1.7, -17.4, 9.2, 3.4, 5.6, 0, RK); B.box(hull, 0, 3.6, -17.2, 9.8, 0.3, 6.2); B.box(hull2, 0, 4.8, -18.0, 6.4, 2.2, 3.8, 0, RK); B.box(hull, 0, 6.0, -18.0, 7.0, 0.26, 4.4);
  for (const sx of [-1, 1]) { B.box('#ffd890', sx * 2.6, 1.9, -14.58, 1.1, 0.8, 0.04, 0, { emissive: won ? '#ff9a3a' : '#1a1410' }); B.box('#ffd890', sx * 1.6, 4.9, -16.08, 0.9, 0.6, 0.04, 0, { emissive: won ? '#ff9a3a' : '#1a1410' }); }
  S.push(box(-3.0, -15.2, 1.6, 0.9, 4)); S.push(box(3.0, -15.2, 1.6, 0.9, 4));
  for (const sx of [-1, 1]) { B.cyl(trim, sx * 1.5, 1.4, -14.7, 0.14, 2.8, 8); S.push(circ(sx * 1.5, -14.7, 0.2, 4)); } B.box(trim, 0, 2.95, -14.7, 3.4, 0.2, 0.3);
  CAMOCC.push({ x: 0, z: -15.6, hw: 4.6, hd: 2.2, y0: 2.4, h: 7.4 });
  Z.gates.push({ flag: 'c17t3', x: 0, z: -14.4, hw: 1.3, hd: 0.25, h: 2.8, style: 'veil' });
  Z.exits.push({ x0: -1.1, z0: -16.4, x1: 1.1, z1: -16.0, to: 'tomo', at: [0, -6.8, 0], flag: 'c17t3' });
  // the helm: a big wheel on a post before the stern castle
  { const [hx, hz] = C17S.helm; B.cyl(hull2, hx, 0.6, hz, 0.22, 1.2, 8); B.add(G.torus(0.06, 24), trim, hx, 1.5, hz + 0.1, 0.7, 0.7, 0.7, 0, 0, 0);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI; B.add(G.box(), trim, hx, 1.5, hz + 0.1, 0.05, 1.6, 0.05, 0, 0, a); } B.cyl(trim, hx, 1.5, hz + 0.1, 0.12, 0.12, 10); S.push(circ(hx, hz, 0.4, 2)); }
  // hatches, coils of rope, barrels and crates along the deck
  for (const [x, z] of [[2.2, 2.8], [-2.2, -4.2], [2.4, -10.2]]) { B.box('#2a2220', x, 0.08, z, 1.4, 0.16, 1.2); for (let i = 0; i < 4; i++) B.box('#4a3a30', x - 0.5 + i * 0.33, 0.17, z, 0.06, 0.02, 1.2); }
  for (const [x, z] of [[-3.4, 7.8], [3.3, 0.6], [-3.4, -7.4], [3.4, -12.6]]) { B.cyl('#5a4a34', x, 0.3, z, 0.36, 0.6, 12); B.cyl('#3a2e22', x, 0.62, z, 0.38, 0.05, 12); S.push(circ(x, z, 0.4, 1)); }
  for (const [x, z, r] of [[3.2, 8.4, 0.4], [-3.2, 2.0, 0.44], [3.2, -6.0, 0.4]]) { B.cyl('#5a3e2a', x, 0.5, z, r, 1.0, 10); B.cyl('#3a2a1e', x, 0.5, z, r * 1.04, 0.08, 10); S.push(circ(x, z, r + 0.05, 1.2)); }
  for (const [x, z] of [[-3.3, -1.4], [3.3, 5.2]]) { B.box('#4a3a2a', x, 0.35, z, 0.7, 0.7, 0.7, R()); S.push(box(x, z, 0.4, 0.4, 1)); }
  // a few dark sea stacks out in the mist, and floating mist banks
  for (let i = 0; i < 14; i++) { const a = R() * 6.283, r = 44 + R() * 60, rr = 2 + R() * 5; B.cone(i % 2 ? '#1e2028' : '#262832', Math.sin(a) * r, -3.2 + rr * 1.2, Math.cos(a) * r, rr, rr * 2.6, 7, R(), RK); }
  if (!won) for (let i = 0; i < 16; i++) { const a = R() * 6.283, r = 14 + R() * 22; B.sph('#5a6274', Math.sin(a) * r, -2 + R() * 2, Math.cos(a) * r, 5 + R() * 5, 1.2, 8, { basic: true }); }
  if (!won) Z.enemies.push(['wisp', -2.4, 2.8], ['wisp', 2.6, -3.2], ['lantern', -2.2, -10.6]);
  Z.npcs.push({ id: 'kaji', kind: 'kaji', name: 'Captain Kaji', x: 1.7, z: -11.4, yaw: 2.6 });
  if (won) Z.npcs.push({ id: 'tora17', kind: 'tora', name: 'Tora-Sen', x: -1.4, z: 8.2, yaw: Math.PI - 0.5 });
  /* the three masts themselves are built in main.js (their lanterns light up); here only their feet block the way */
  C17S.masts.forEach(([mx, mz], i) => { const d = Math.sin(C17S.mastYaw[i]); S.push(circ(mx, mz, 0.3, 9)); S.push(circ(mx + d * 1.5, mz + 1.1, 0.16, 1.6)); });
  for (const [rx, rz] of C17S.rails) S.push(circ(rx, rz, 0.14, 1.8));
  if (F.c17end) { Z.exits.push({ x0: -1.0, z0: 14.4, x1: 1.0, z1: 14.6, to: 'harusono', at: [0, -36.6, 0], flag: 'c17end' }); Z.floors.push(rect(-0.8, 13.6, 0.8, 14.6)); }
  Z.signs.push({ x: -1.6, z: -13.4, yaw: Math.PI, text: 'Chochinmaru. A ship of lanterns. On a clear night you could see her from three islands away.' });
  if (won) for (let i = 0; i < 6; i++) lights.push([(i % 2 ? 1 : -1) * 3.8, 2.2, -12 + i * 4.4, '#ffb060', 2.0, 0]);
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The stern deck: a round raised deck behind the stern castle, three cargo hatches, the great dark stern lantern, and the
   anchor chain running down into the sea. Ikari's arena. In Tora's memory: a ruined shrine on a hill, long ago, in the rain. */
export const C17T = { hatches: [[-4.4, -1.4], [4.4, -1.4], [0, 4.4]], lamp: [0, 8.2] };
function tomo(F) {
  const mem = !!F.c17memOn, won = !!F.c17win;
  const Z = {
    id: 'tomo', name: 'The Stern Deck', jp: '艫', song: 'ch17', amb: mem ? 'rain' : 'wind', kill: 'void', noLeap: true,
    noLeapHint: 'Over the rail is only the sea.',
    sky: mem ? { top: '#22283a', mid: '#4a4e60', bot: '#b89a70', fog: '#6a6a74', near: 20, far: 100 } : won ? { top: '#141c38', mid: '#3a3e64', bot: '#c88a60', fog: '#5a5468', near: 30, far: 130 } : { top: '#0c1020', mid: '#1e2538', bot: '#4a5266', fog: '#3a4254', near: 16, far: 80 },
    light: mem ? { sky: '#d8c8a8', ground: '#2a2820', hemi: 1.1, sun: '#ffd8a0', sunI: 0.9, dir: [-0.4, 0.6, -0.5] } : { sky: won ? '#ffd8b0' : '#9aa6c8', ground: '#1a1c24', hemi: 1.05, sun: won ? '#ffc890' : '#b8c6ee', sunI: won ? 1.0 : 0.85, dir: [0.4, 0.7, -0.35] },
    floors: [{ t: 'c', x: 0, z: 0, r: 8.6 }, rect(-1.2, -9.8, 1.2, -8.2)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -6.8, 0], arena: { x: 0, z: 0, r: 8.3 }
  };
  const S = Z.solids, B = new Builder(), R = rng(1711), lights = [], RK = { emissive: '#04050a' };
  Z.water = { x: 0, z: 0, w: 300, d: 300, y: mem ? -30 : -3.2, color: won ? '#2a3a58' : '#182236' };
  if (mem) {
    // the ruined shrine on its hill: mossy flagstones, a broken hall at the back, a fallen torii, cedars dripping with rain
    B.geo(mountainRing(70, 160, 24, 17, 5), '#4a4e58'); B.box('#3a3e34', 0, -6, 0, 30, 12, 30);
    B.cyl('#7a7a6a', 0, 0.004, 0, 8.6, 0.012, 40); for (let i = 0; i < 40; i++) { const a = R() * 6.283, r = R() * 8; B.box(i % 2 ? '#8a8a78' : '#6e6e60', Math.sin(a) * r, 0.01, Math.cos(a) * r, 0.9, 0.02, 0.7, R()); }
    B.box('#4a3a2e', 0, 1.6, 9.6, 8, 3.2, 3.4, 0, RK); B.add(G.cone(4), '#3a3a3e', 0, 4.2, 9.6, 6.4, 1.8, 3.2, 0.1, Math.PI / 4, 0.06); B.box('#2a2020', 0, 1.3, 7.86, 2.4, 2.6, 0.1);
    for (const sx of [-1, 1]) { B.cyl('#4a3a2e', sx * 3.6, 1.6, 7.9, 0.16, 3.2, 8); } S.push(box(0, 9.6, 4.1, 1.8, 4)); CAMOCC.push({ x: 0, z: 9.6, hw: 4.2, hd: 2, y0: 2.6, h: 5.8 });
    B.add(G.cyl(8), '#8a3a2a', -2.2, 0.22, -7.6, 0.2, 3.4, 0.2, 0, 0.4, Math.PI / 2); B.box('#8a3a2a', 1.4, 0.3, -7.2, 4.2, 0.24, 0.3, 0.5); B.cyl('#8a3a2a', 2.6, 1.6, -8.4, 0.2, 3.2, 8); S.push(circ(2.6, -8.4, 0.28, 3));
    for (const [x, z] of [[-7.6, 3.4], [7.4, 2.6], [-6.4, -5.2], [6.8, -4.8], [-4.4, 8.6], [5.2, 8.2]]) { cedar(B, x, z, 0.8, R); S.push(circ(x, z, 0.4, 4)); }
    for (let i = 0; i < 40; i++) { const a = R() * 6.283, r = 6 + R() * 2.4; B.grass(Math.sin(a) * r, Math.cos(a) * r, '#5a6a48', 0.8); }
    for (const [x, z] of [[-3.2, 6.6], [3.2, 6.6]]) { stoneLantern(B, x, z, null, 0.8); S.push(circ(x, z, 0.36, 2)); }
    lights.push([0, 2.2, 7.4, '#ffd080', 1.6, 0]);
    Z.static = B; Z.glows = lights; return Z;
  }
  B.geo(mountainRing(110, 220, 30, 41, 5), won ? '#3a3a5a' : '#262a3a');
  B.cyl('#241c1e', 0, -1.6, 0, 9.2, 3.2, 40, RK); B.cyl('#30262a', 0, -3.0, 0, 7.8, 1.0, 32, RK);
  for (let i = 0; i < 16; i++) { const x = -8.1 + i * 1.08; const w = 2 * Math.sqrt(Math.max(0, 8.6 * 8.6 - x * x)); B.box(i % 2 ? '#3e322c' : '#362b26', x, 0.012, 0, 1.04, 0.02, w); }
  B.add(G.torus(0.012, 64), '#8a6a3a', 0, 0.02, 0, 8.6, 8.6, 8.6, Math.PI / 2);
  // a rail round the edge, with a gap at the front where the stairs come up from the main deck
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, x = Math.sin(a) * 9.0, z = Math.cos(a) * 9.0; if (z < -8 && Math.abs(x) < 1.5) continue;
    B.cyl('#2a201c', x, 0.45, z, 0.06, 0.9, 6); B.box('#2a201c', x, 0.92, z, 1.3, 0.1, 0.12, a); S.push(circ(x, z, 0.7, 1.2)); }
  // the great stern lantern on its tall post, dark until the end, and the anchor chain hawse at the back
  { const [lx, lz] = C17T.lamp; B.cyl('#30262a', lx, 3.0, lz + 0.6, 0.3, 6.0, 10); S.push(circ(lx, lz + 0.6, 0.4, 6)); B.box('#30262a', lx, 6.1, lz, 0.3, 0.3, 1.6); }
  B.cyl('#5a5a62', 6.2, 0.2, 5.6, 0.5, 0.4, 12); S.push(circ(6.2, 5.6, 0.55, 1));
  for (let i = 0; i < 10; i++) B.add(G.torus(0.04, 12), '#4a4a52', 6.2 + i * 0.35, 0.1 - i * 0.3, 5.6 + i * 0.3, 0.18, 0.18, 0.18, Math.PI / 2 * (i % 2), 0, 0);
  for (let i = 0; i < 12; i++) { const a = R() * 6.283, r = 40 + R() * 60, rr = 2 + R() * 5; B.cone(i % 2 ? '#1e2028' : '#262832', Math.sin(a) * r, -3.2 + rr * 1.2, Math.cos(a) * r, rr, rr * 2.6, 7, R(), RK); }
  if (!mem) Z.exits.push({ x0: -1.0, z0: -9.8, x1: 1.0, z1: -9.4, to: 'chochinmaru', at: [0, -13.2, 0], flag: 'c17boss' });
  if (won) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; lights.push([Math.sin(a) * 8.6, 1.6, Math.cos(a) * 8.6, '#ffb060', 1.6, 0]); }
  Z.static = B; Z.glows = lights;
  return Z;
}
/* Chapter 18: Kagamijima, the island of mirrors. A still lake like polished silver, five little islets where a misted mirror
   stands on each (Popo's bark raises stepping stones to them out of the lake), and on the north isle the Mirror Hall. */
export const C18S = { shore: [0, 13.2], anchors: [[-7, 6.6], [7.4, -0.6], [-7.4, -8.2], [7, -15.6], [-2.6, -21.4]], isleR: 2.3, isleRs: [2.3, 3.4, 2.3, 3.4, 2.3], hall: [0, -31], hallR: 5.2, door: [0, -26.6], tora: [-1.8, 16.2],
  shards: [[0, 5.8], [5.0, -2.9], [-5.0, -2.9]] };
function kagamijima(F) {
  const won = !!F.c18win;
  const Z = {
    id: 'kagamijima', name: 'Kagamijima', jp: '鏡島', song: 'ch18', amb: 'wind', kill: 'water', noLeap: true,
    noLeapHint: 'The lake is deep and cold. Bark beside the water to raise the stepping stones.',
    sky: won ? { top: '#3e5a90', mid: '#c0b8d8', bot: '#ffd8a8', fog: '#e0d4dc', near: 40, far: 190 } : { top: '#4a6694', mid: '#aab8d4', bot: '#eadfd4', fog: '#c4cede', near: 30, far: 170 },
    light: { sky: won ? '#fff0d8' : '#e4ecff', ground: '#3e4454', hemi: 1.05, sun: won ? '#ffe0b0' : '#f4f0ff', sunI: 1.15, dir: [-0.35, 0.62, -0.55] },
    floors: [rect(-7, 13.2, 7, 22), { t: 'c', x: 0, z: 13.2, r: 4.2 }, rect(-1.0, 22, 1.0, 26.2)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, 18.5, Math.PI]
  };
  const S = Z.solids, B = new Builder(), R = rng(1801), lights = [], RK = { emissive: '#05060a' };
  Z.water = { x: 0, z: -6, w: 320, d: 320, y: -0.32, color: won ? '#c8c4e0' : '#b4c6e4', mirror: true };
  B.geo(mountainRing(90, 200, 40, 23, 5), won ? '#8a84a8' : '#7c88a8');
  // the far shore: pale cliffs and a ring of tall white crystal spires standing up out of the lake
  for (let i = 0; i < 18; i++) { const a = R() * 6.283, r = 38 + R() * 46, rr = 1.2 + R() * 2.6; B.cone(i % 3 ? '#dfe8f6' : '#c4d0e6', Math.sin(a) * r, -0.3 + rr * 2.2, Math.cos(a) * r - 6, rr, rr * 5, 6, R(), { metalness: 0.5, roughness: 0.18, emissive: '#1a2438' }); }
  for (let i = 0; i < 10; i++) { const a = R() * 6.283, r = 20 + R() * 12, rr = 0.4 + R() * 0.7; const x = Math.sin(a) * r, z = Math.cos(a) * r - 6; if (Math.abs(x) < 9 && z > -34 && z < 14) continue; B.cone('#e8f0fc', x, -0.3 + rr * 2.2, z, rr, rr * 5, 6, R(), { metalness: 0.6, roughness: 0.12, emissive: '#22304a' }); }
  // the south shore: smooth white pebbles, pale reeds, two stone lanterns and a floating torii out in the shallows
  B.box('#cfcfc8', 0, -0.2, 17.6, 14.4, 0.4, 9.2, 0, RK); B.cyl('#cfcfc8', 0, -0.2, 13.2, 4.2, 0.4, 28, RK);
  for (let i = 0; i < 90; i++) { const x = (R() - 0.5) * 13.6, z = 13.6 + R() * 8.2; B.sph(i % 3 ? '#e6e4dc' : '#bdbab2', x, 0.02, z, 0.08 + R() * 0.12, 0.45, 6); }
  for (let i = 0; i < 26; i++) { const sx = R() < 0.5 ? -1 : 1, x = sx * (6.6 + R() * 0.8), z = 13.6 + R() * 8; B.grass(x, z, '#a8b098', 1.1); }
  for (const sx of [-1, 1]) { stoneLantern(B, sx * 3.0, 14.8, lights, 0.9); S.push(circ(sx * 3.0, 14.8, 0.36, 2)); }
  { const tz = 9.4; for (const sx of [-1, 1]) B.cyl('#c8402e', sx * 1.9, 1.6, tz, 0.17, 4.2, 10); B.box('#c8402e', 0, 3.4, tz, 5.2, 0.3, 0.36); B.box('#2a2222', 0, 3.75, tz, 5.8, 0.26, 0.44); B.box('#c8402e', 0, 2.7, tz, 4.2, 0.18, 0.22); }
  // the little pier where the ship's boat ties up
  B.box('#8a7060', 0, -0.02, 24.1, 2.0, 0.12, 4.2); for (const sx of [-1, 1]) for (let z = 22.4; z <= 26; z += 1.2) B.cyl('#5a4638', sx * 0.92, -0.4, z, 0.09, 1.2, 6);
  // five islets, each with a round stone dais where a misted mirror stands (the mirrors are built in main.js)
  C18S.anchors.forEach(([x, z], ai) => { const ir = C18S.isleRs[ai]; Z.floors.push({ t: 'c', x, z, r: ir });
    B.cyl('#c8c6c0', x, -0.25, z, ir + 0.1, 0.5, 26, RK); B.cyl('#a4a6ac', x, 0.06, z, 1.3, 0.12, 20); B.add(G.torus(0.03, 32), '#d8c080', x, 0.13, z, 1.3, 1.3, 1.3, Math.PI / 2);
    for (let i = 0; i < 5; i++) { const a = R() * 6.283, r = ir - 0.3; B.sph('#b8b6b0', x + Math.sin(a) * r, 0.05, z + Math.cos(a) * r, 0.2 + R() * 0.2, 0.6, 6); }
    S.push(circ(x, z, 0.55, 3)); });
  // the north isle and the Mirror Hall: an eight-sided pavilion with a silver roof and a tall mirrored door
  { const [hx, hz] = C18S.hall; Z.floors.push({ t: 'c', x: hx, z: hz, r: C18S.hallR }, rect(-1.2, hz + C18S.hallR - 0.4, 1.2, hz + C18S.hallR + 1.6));
    B.cyl('#c8c6c0', hx, -0.25, hz, C18S.hallR + 0.1, 0.5, 30, RK); B.box('#c8c6c0', 0, -0.25, hz + C18S.hallR + 0.6, 2.6, 0.5, 2.2);
    B.cyl('#e4e2dc', hx, 0.25, hz - 0.6, 3.9, 0.5, 8, { roughness: 0.4 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + Math.PI / 8; B.cyl('#f2f0ea', hx + Math.sin(a) * 3.5, 2.4, hz - 0.6 + Math.cos(a) * 3.5, 0.2, 4.0, 10); }
    B.cyl('#aab4c8', hx, 2.4, hz - 0.6, 3.3, 4.0, 8, { metalness: 0.7, roughness: 0.15, emissive: '#1a2234' });
    B.cone('#c8d0e0', hx, 5.6, hz - 0.6, 4.6, 2.4, 8, Math.PI / 8, { metalness: 0.75, roughness: 0.2, emissive: '#141a28' }); B.cone('#e8ecf4', hx, 7.2, hz - 0.6, 1.0, 1.4, 8, Math.PI / 8, { metalness: 0.8, roughness: 0.15 }); B.sph('#ffe0a0', hx, 8.05, hz - 0.6, 0.26, 1, 10, { emissive: '#c08a30' });
    B.box('#2a2a34', 0, 1.6, hz + 2.75, 2.2, 3.0, 0.12); B.box('#d8c080', 0, 3.2, hz + 2.8, 2.8, 0.22, 0.2);
    S.push(circ(hx, hz - 0.6, 3.6, 6)); CAMOCC.push({ x: hx, z: hz - 0.6, hw: 4.4, hd: 4.4, y0: 3.4, h: 9 });
    for (const sx of [-1, 1]) { stoneLantern(B, hx + sx * 2.6, hz + 4.0, lights, 0.9); S.push(circ(hx + sx * 2.6, hz + 4.0, 0.36, 2)); }
    Z.gates.push({ flag: 'c18open', x: 0, z: -27.0, hw: 1.2, hd: 0.25, h: 3.0, style: 'veil' });
    Z.exits.push({ x0: -0.9, z0: -27.9, x1: 0.9, z1: -27.3, to: 'kagaminoma', at: [0, -7.2, 0], flag: 'c18open' }); }
  Z.npcs.push({ id: 'tora18', kind: 'tora', name: 'Tora-Sen', x: C18S.tora[0], z: C18S.tora[1], yaw: Math.PI - 0.3 });
  Z.signs.push({ x: 2.2, z: 19.6, yaw: Math.PI, text: 'Kagamijima. The lake shows you as you are. Some travellers do not like that.' });
  if (won) for (const [x, z] of C18S.anchors) lights.push([x, 1.6, z, '#ffe0a8', 1.8, 0]);
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The Mirror Hall: a round hall walled with tall mirrors, a polished floor and an open roof to the moon. Nanashi waits here.
   The fight against Kage-Tora: three floating mirror shards fire beams of grey light; a bark breaks a shard that has just fired. */
function kagaminoma(F) {
  const won = !!F.c18win;
  const Z = {
    id: 'kagaminoma', name: 'The Mirror Hall', jp: '鏡の間', song: 'ch18', amb: 'chamber', kill: 'void', noLeap: true,
    noLeapHint: 'Only mirrors that way.',
    sky: won ? { top: '#1e2a50', mid: '#5a5a80', bot: '#e0b890', fog: '#5a5a74', near: 30, far: 120 } : { top: '#0e1428', mid: '#2a3454', bot: '#7a88a8', fog: '#3e4868', near: 22, far: 100 },
    light: { sky: won ? '#ffe8d0' : '#c8d8ff', ground: '#22242e', hemi: 1.0, sun: won ? '#ffd8a8' : '#d8e4ff', sunI: 1.0, dir: [0.25, 0.85, 0.3] },
    floors: [{ t: 'c', x: 0, z: 0, r: 8.8 }, rect(-1.2, -10.2, 1.2, -8.2)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -7.2, 0], arena: { x: 0, z: 0, r: 8.4 }, camR: 8.8, camWall: 8.9
  };
  const S = Z.solids, B = new Builder(), R = rng(1811), lights = [], RK = { emissive: '#04050a' };
  B.box('#1a1c26', 0, -3, 0, 60, 6, 60, 0, RK);
  // the floor: dark polished stone like still water, with a ring of gold and the two halves of a medallion inlaid at the centre
  B.cyl('#20242e', 0, 0.004, 0, 8.8, 0.012, 48, { metalness: 0.6, roughness: 0.12 });
  for (let i = 0; i < 3; i++) B.add(G.torus(0.01, 64), '#c8a860', 0, 0.02, 0, 3 + i * 2.6, 3 + i * 2.6, 3 + i * 2.6, Math.PI / 2);
  B.add(G.cyl(32), '#a88a48', 0, 0.02, 0, 1.2, 0.01, 1.2, 0, 0, 0, { metalness: 0.8, roughness: 0.3 }); B.box('#20242e', 0, 0.026, 0, 0.06, 0.01, 2.4);
  // sixteen tall mirror panels round the wall, in dark frames, with a gap at the south door
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + Math.PI / 16, x = Math.sin(a) * 9.6, z = Math.cos(a) * 9.6; if (z < -8.5 && Math.abs(x) < 2.6) continue;
    B.box('#2a2834', x, 3.2, z, 3.5, 6.4, 0.3, a); B.box('#b8c4dc', x - Math.sin(a) * 0.17, 3.2, z - Math.cos(a) * 0.17, 3.0, 5.8, 0.04, a, { metalness: 1, roughness: 0.04, emissive: '#18203a' });
    B.box('#c8a860', x - Math.sin(a) * 0.2, 6.25, z - Math.cos(a) * 0.2, 3.1, 0.12, 0.06, a); S.push(circ(x, z, 1.8, 7)); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, x = Math.sin(a) * 9.4, z = Math.cos(a) * 9.4; if (z < -8.5 && Math.abs(x) < 2) continue; B.cyl('#3a3644', x, 3.3, z, 0.26, 6.6, 10); B.sph('#ffd890', x, 6.9, z, 0.2, 1, 8, { emissive: '#a87020' }); }
  // a high ring beam and the open roof
  B.add(G.torus(0.04, 64), '#2a2834', 0, 6.8, 0, 9.6, 9.6, 9.6, Math.PI / 2);
  B.box('#2a2834', 0, 3.4, -9.9, 3.2, 0.3, 0.6); for (const sx of [-1, 1]) B.cyl('#3a3644', sx * 1.5, 1.7, -9.8, 0.2, 3.4, 10);
  Z.exits.push({ x0: -1.0, z0: -10.2, x1: 1.0, z1: -9.8, to: 'kagamijima', at: [0, -24.6, Math.PI], flag: 'c18boss' });
  if (won) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; lights.push([Math.sin(a) * 8.4, 2.4, Math.cos(a) * 8.4, '#ffd8a0', 1.8, 0]); }
  else for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4; lights.push([Math.sin(a) * 8.4, 2.4, Math.cos(a) * 8.4, '#a8c0ff', 1.6, 0]); }
  Z.static = B; Z.glows = lights;
  return Z;
}
/* Chapter 19: the Last Isle. A dark island at the western edge of the world, where Old Master Sen's memories are sealed in a
   stone bell. A stair climbs it in five landings, and each landing remembers one of the Forgotten Isles (the lighthouse, the
   drums, the garden, the ghost ship and the mirror lake). The top is the Stone Bell, guarded by two stone lion-dogs. */
export const C19L = [
  { name: 'The Last Isle', jp: '最果ての島', sky: { top: '#1c1a38', mid: '#6a4a72', bot: '#e8907a', fog: '#8a6a80' }, ground: '#3a3640', stone: '#5e5a66', tint: '#ffb48a', petal: '#d8c0d0' },
  { name: 'Landing of the Lamp', jp: '灯の段', sky: { top: '#101a38', mid: '#30507a', bot: '#c89a7a', fog: '#4a6080' }, ground: '#5a5e6a', stone: '#6e7280', tint: '#ffd08a', petal: '#e8e0d8' },
  { name: 'Landing of Drums', jp: '太鼓の段', sky: { top: '#141824', mid: '#3a4458', bot: '#8a8aa0', fog: '#4e566a' }, ground: '#5c5852', stone: '#6a6660', tint: '#d8e0ff', petal: '#e0d8cc' },
  { name: 'Landing of Blossoms', jp: '花の段', sky: { top: '#2a1a40', mid: '#a05a7a', bot: '#ffc0a8', fog: '#b07a90' }, ground: '#6a5a62', stone: '#7a6a72', tint: '#ffc8d8', petal: '#ffd0e0' },
  { name: 'Landing of Lanterns', jp: '提灯の段', sky: { top: '#0a0818', mid: '#2a1a30', bot: '#6a3a3a', fog: '#2e2030' }, ground: '#4a3a34', stone: '#5a4a44', tint: '#ffb060', petal: '#ffcf9a', night: true },
  { name: 'Landing of Mirrors', jp: '鏡の段', sky: { top: '#060c20', mid: '#1a2a50', bot: '#5a6a98', fog: '#1e2a48' }, ground: '#6a7088', stone: '#7a8098', tint: '#cfe0ff', petal: '#e8f0ff', night: true }
];
export const C19S = { rad: 8, stele: [0, 4.6], lamps: [[-4.6, -1.2], [4.6, -1.2], [0, -4.8]], drums: [[-3.8, 1.0], [3.8, 1.0], [0, -3.8]], tree: [-3.6, 1.8], pool: [0, -1.2],
  tora: [2.6, -5.6], bell: [0, 6.6], strike: [0, 3.6], dogs: [[-4.2, 3.4], [4.2, 3.4]], arenaR: 8.6 };
// Version 48: a sea of soft cloud far below a high place, lit from above (merged into the static scenery, so it costs one draw)
function cloudSea(B, y, r0, r1, n, col, col2, R) {
  for (let k = 0; k < n; k++) { const a = R() * 6.283, d = r0 + R() * (r1 - r0), s = 5 + R() * 7; B.sph(k % 3 ? col : col2, Math.cos(a) * d, y - R() * 4, Math.sin(a) * d, s * 1.6, s * 0.42, 10, { emissive: '#000000' }); }
}
// Version 48: the Last Isle itself, a black mountain out of the sea (fogged like near ground, not hazed like far peaks)
function isleRock(B, x, y, z, r, h, seed, col) { const m = new THREE.Mesh(peakGeo(r, h, seed, 0, 0.995, 1), new THREE.MeshStandardMaterial({ color: col, roughness: 1 })); m.position.set(x, y, z); B.obj(m); return m; }
function c19Stair(B, L, lights, dir, n, y0, z0, w) {
  rampAdd(-w / 2, w / 2, z0, dir, y0, n);
  for (let k = 0; k < n; k++) { const y = y0 + dir * k * 0.26, z = z0 + dir * k * 0.52; B.box(L.stone, 0, y - 0.6, z, w, 1.2, 0.56); B.box(k % 2 ? L.ground : '#8a8690', 0, y + 0.005, z - dir * 0.22, w - 0.1, 0.01, 0.1);
    if (k % 2 === 0) for (const s of [-1, 1]) B.box('#4e4a56', s * (w / 2 + 0.14), y + 0.35, z, 0.22, 0.7, 0.56);
    if (k % 10 === 5) for (const s of [-1, 1]) { stoneLantern(B, s * (w / 2 + 0.9), z, lights, 0.75); B.box(L.stone, s * (w / 2 + 0.9), y - 0.9, z, 0.9, 1.8, 0.9); } }
}
function saihate(F) {
  const i = Math.max(0, Math.min(5, (F && F.c19at) | 0)), L = C19L[i], R = rng(1900 + i * 37), lights = [], RAD = C19S.rad, first = i === 0, last = i === 5;
  const Z = {
    id: 'saihate', c19i: i, name: L.name, jp: L.jp, song: 'ch19', amb: i === 2 ? 'storm' : 'wind', kill: first ? 'water' : 'void', night: !!L.night, stars: !!L.night, noLeap: true,
    noLeapHint: 'Only mist and the sea down there. Take the stair.',
    sky: Object.assign({ near: 26, far: 130 }, L.sky),
    light: { sky: L.night ? '#9fb0e8' : '#ffe0d0', ground: L.night ? '#16182a' : '#4a4052', hemi: L.night ? 1.0 : 1.1, sun: L.tint, sunI: L.night ? 0.75 : 1.15, dir: [-0.4, 0.6, 0.5] },
    floors: [{ t: 'c', x: 0, z: 0, r: RAD }, rect(-1.8, RAD - 0.6, 1.8, RAD + 3.2)].concat(first ? [rect(-1.2, -RAD - 7.4, 1.2, -RAD + 0.6)] : [rect(-1.8, -RAD - 3.2, 1.8, -RAD + 0.6)]),
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: first ? [0, -RAD - 5.6, 0] : [0, -RAD - 1.6, 0]
  };
  const S = Z.solids, B = new Builder(), RK = { emissive: '#04050a' };
  // the landing: a disc of old dark stone, worn smooth, with a ring of paving and moss in the cracks
  B.cyl(L.stone, 0, -1.6, 0, RAD + 0.4, 3.2, 64, RK); B.cyl(L.ground, 0, 0.004, 0, RAD, 0.02, 64);
  for (let k = 0; k < 3; k++) B.cyl(k % 2 ? L.ground : L.stone, 0, 0.008 + k * 0.001, 0, RAD * (0.82 - k * 0.27), 0.012, 48);
  const gap = a => { const s = Math.sin(a); return Math.abs(s) < 2.4 / RAD; };
  for (let k = 0; k < 56; k++) { const a = k / 56 * 6.283, x = Math.sin(a) * (RAD + 0.15), z = Math.cos(a) * (RAD + 0.15); if (gap(a)) continue;
    B.box(L.stone, x, 0.32, z, 0.9, 0.64, 0.5, a); if (k % 4 === 0) B.box('#3e3a44', x, 0.78, z, 0.26, 0.3, 0.26, a); S.push(circ(x * 0.99, z * 0.99, 0.55, 1)); }
  for (let k = 0; k < 30; k++) { const a = R() * 6.283, r = RAD - 0.6 - R() * 1.4; if (gap(a)) continue; B.sph(L.night ? '#2e3a3a' : '#4e6a4a', Math.sin(a) * r, 0.05, Math.cos(a) * r, 0.22 + R() * 0.25, 0.08, 6); }
  for (let k = 0; k < 60; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * (RAD - 0.4); B.box(L.petal, Math.sin(a) * r, 0.016, Math.cos(a) * r, 0.1, 0.01, 0.07, R() * 6); }
  // the memory stone of this landing: a tall carved stele on a plinth (the game lights it when its memory wakes)
  if (!first) { const [sx, sz] = C19S.stele; B.box(L.stone, sx, 0.25, sz, 1.8, 0.5, 1.4); B.box('#4a4652', sx, 1.6, sz, 1.0, 2.6, 0.36); B.box('#3a3640', sx, 3.0, sz, 1.3, 0.18, 0.5);
    S.push(box(sx, sz, 0.9, 0.7, 3)); Z.stele = { x: sx, z: sz, y: 1.8 };
    Z.signs.push({ x: 3.0, z: 5.0, yaw: Math.PI, tablet: true, text: L.name + '. ' + ['', 'The first island: a lighthouse that forgot its light, and a pup who carried fire up its stair.', 'The second island: drums that fell asleep, and a bark that woke them.', 'The third island: a garden that forgot spring, and the friend Sen lost there.', 'The fourth island: a ghost ship of dark lanterns, lit one by one by a striped pup.', 'The fifth island: a lake of mirrors, and a choice that was Tora\'s to make.'][i] }); }
  // each landing dresses itself as the island it remembers
  if (i === 1) { // the lighthouse: three dark stone lanterns on the landing, and far out to sea a lighthouse on a stack of rock
    for (const [x, z] of C19S.lamps) { B.box('#6e727e', x, 0.18, z, 0.9, 0.36, 0.9); B.cyl('#7a7e8a', x, 0.8, z, 0.17, 0.9, 6); B.box('#6e727e', x, 1.3, z, 0.8, 0.12, 0.8); B.box('#3a3a44', x, 1.66, z, 0.56, 0.58, 0.56); B.cone('#555a66', x, 2.2, z, 0.78, 0.5, 4, Math.PI / 4); S.push(circ(x, z, 0.5, 2)); }
    B.cone('#2a2e3a', -46, -12, 60, 12, 40, 7, 0.3); B.cyl('#e8e4dc', -46, 14, 60, 1.6, 12, 12); for (let k = 0; k < 4; k++) B.cyl(k % 2 ? '#b8322a' : '#e8e4dc', -46, 8.6 + k * 2.4, 60, 1.64, 1.2, 12); B.cyl('#2a2a34', -46, 20.6, 60, 1.9, 0.4, 12); B.cyl('#ffe0a0', -46, 21.6, 60, 1.2, 1.6, 12, { emissive: '#ffb050' }); B.cone('#2a2a34', -46, 23.2, 60, 1.6, 1.6, 12);
    lights.push([-46, 21.6, 60, '#ffd080', 4, 0]); }
  if (i === 2) { // the drums: a sacred rope strung between two posts, and three drum stands (the drums are built by the game)
    for (const s of [-1, 1]) { B.cyl('#5a3a2a', s * 6.2, 1.9, 4.4, 0.18, 3.8, 8); B.sph('#d8c8a0', s * 6.2, 3.9, 4.4, 0.22, 0.22, 8); S.push(circ(s * 6.2, 4.4, 0.3, 4)); }
    for (let k = 0; k <= 16; k++) { const t = k / 16, x = -6.2 + t * 12.4, y = 3.5 - Math.sin(t * Math.PI) * 0.7; B.sph('#e8dcc0', x, y, 4.4, 0.16, 0.16, 6); if (k % 4 === 2) B.box('#f4f0e6', x, y - 0.5, 4.4, 0.1, 0.6, 0.02); }
    for (const [x, z] of C19S.drums) { B.box('#3a2a22', x, 0.4, z, 1.5, 0.8, 1.0); S.push(circ(x, z, 0.85, 2)); } }
  if (i === 3) { // the garden: a ring of low stone, moss, and a bare old cherry tree that the game brings into bloom
    const [tx, tz] = C19S.tree; B.cyl('#6a5a5a', tx, 0.15, tz, 2.0, 0.3, 24); B.cyl('#4e5a3e', tx, 0.31, tz, 1.8, 0.02, 24); S.push(circ(tx, tz, 0.6, 4));
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + 0.4, r = 5.6; cherry(B, Math.sin(a) * r * 1.2, Math.cos(a) * r - 1, 0.55 + R() * 0.2, R); } }
  if (i === 4) { // the ship: a stretch of old deck planks, a broken mast, and lantern cords strung overhead (the lanterns are built by the game)
    B.box('#6a4a34', 0, 0.03, -1.4, 7.2, 0.04, 5.4); for (let k = 0; k < 12; k++) B.box('#4a3426', -3.6 + k * 0.62 + 0.3, 0.055, -1.4, 0.03, 0.01, 5.4);
    B.cyl('#5a3e2a', 4.4, 2.6, 2.6, 0.32, 5.2, 10); B.box('#5a3e2a', 4.4, 4.2, 2.6, 3.4, 0.18, 0.18); S.push(circ(4.4, 2.6, 0.45, 5));
    for (const s of [-1, 1]) { B.cyl('#4a3426', s * 6.8, 2.4, -1, 0.16, 4.8, 8); S.push(circ(s * 6.8, -1, 0.3, 5)); } }
  if (i === 5) { // the mirrors: a still round pool like polished silver, and a ring of pale crystal stones
    const [px, pz] = C19S.pool; B.cyl('#9aa8c4', px, 0.02, pz, 3.2, 0.03, 40, { metalness: 0.95, roughness: 0.06, emissive: '#101828' }); B.add(G.torus(0.06, 48), '#c8b070', px, 0.05, pz, 3.3, 3.3, 3.3, Math.PI / 2);
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, r = 6.2 + R() * 0.6; B.cone('#dfe8f6', Math.sin(a) * r, 0.9, Math.cos(a) * r, 0.3 + R() * 0.2, 1.8 + R(), 6, R(), { metalness: 0.5, roughness: 0.2, emissive: '#1a2438' }); } }
  // stone lanterns at the stair heads
  for (const [x, z] of [[-2.9, RAD - 1.4], [2.9, RAD - 1.4]].concat(first ? [] : [[-2.9, -RAD + 1.4], [2.9, -RAD + 1.4]])) { stoneLantern(B, x, z, lights, 0.9); S.push(circ(x, z, 0.36, 2)); }
  // the stair down (or, on the shore, the black sand beach and the little pier where the boat ties up)
  if (first) {
    B.box('#2a262e', 0, -0.25, -RAD - 3.4, 13, 0.5, 6, 0, RK); for (let k = 0; k < 70; k++) B.sph(k % 3 ? '#3a3640' : '#56525e', (R() - 0.5) * 12, 0.02, -RAD - 1 - R() * 5, 0.08 + R() * 0.12, 0.45, 6);
    B.box('#6a5a50', 0, -0.02, -RAD - 5.4, 2.0, 0.12, 4.2); for (const sx of [-1, 1]) for (let z = -RAD - 7; z <= -RAD - 3.6; z += 1.2) B.cyl('#4a3a30', sx * 0.92, -0.4, z, 0.09, 1.2, 6);
    Z.floors.push(rect(-6.5, -RAD - 6.4, 6.5, -RAD + 0.6));
    Z.water = { x: 0, z: -30, w: 300, d: 300, y: -0.32, color: '#4a4a6a' };
    // wrecks of old boats half sunk in the sand, and a broken torii leaning at the foot of the stair
    for (const [x, z, ry] of [[-5.0, -RAD - 2.6, 0.6], [5.2, -RAD - 3.6, -0.4]]) { B.box('#4a3a30', x, 0.1, z, 1.2, 0.4, 3.2, ry); B.box('#3a2c24', x, 0.35, z, 1.0, 0.1, 2.8, ry); }
    torii(B, 0, RAD + 1.2, 0, 1.0);
    // the isle rising behind the shore, black against the dusk, with the stair's lanterns zigzagging up it into the clouds
    isleRock(B, 0, -8, 64, 30, 84, 191, '#2a2630'); isleRock(B, -28, -8, 48, 15, 42, 192, '#26222c'); isleRock(B, 26, -8, 54, 17, 50, 193, '#2c2832');
    for (let k = 0; k < 16; k++) { const y = 12 + k * 3.4, zz = 40 + k * 1.3, xx = Math.sin(k * 1.25) * 7 * (1 - k / 18); B.sph('#ffcf7a', xx, y, zz, 0.32, 0.4, 6, { emissive: '#ff9a3a' }); if (k % 3 === 0) lights.push([xx, y, zz, '#ffb060', 2.4, 1]); }
  } else { c19Stair(B, L, lights, -1, 40, -0.26, -RAD - 0.3, 3.6); for (const s of [-1, 1]) { B.box(L.stone, s * 1.5, 0.7, -RAD - 0.6, 0.45, 1.4, 0.45); B.cone('#3e3a44', s * 1.5, 1.55, -RAD - 0.6, 0.4, 0.3, 4, Math.PI / 4); S.push(circ(s * 1.5, -RAD - 0.6, 0.3, 2)); } }
  // the stair up, into the mist, toward the next landing (or the Stone Bell at the top)
  c19Stair(B, L, lights, 1, 40, 0.0, RAD + 0.3, 3.6);
  { const ty = 40 * 0.26, tz = RAD + 0.3 + 40 * 0.52 + 7.4, N = last ? { stone: '#5a5a66', ground: '#6a6a78' } : C19L[i + 1];
    B.cyl(N.stone, 0, ty - 1.6, tz, 8.4, 3.2, 48); B.cyl(N.ground, 0, ty + 0.004, tz, 8, 0.02, 48); torii(B, 0, tz - 8.2, 0, 1.0);
    for (const x of [-3.2, 3.2]) { stoneLantern(B, x, tz - 6.8, null, 0.9); lights.push([x, ty + 1.3, tz - 6.8, '#ffb870', 3.2, 1]); } }
  for (const s of [-1, 1]) B.box(L.stone, s * 1.3, 0.5, RAD + 0.2, 0.4, 1, 0.4);
  // far below, the sea of mist and the dark sea; around, the jagged rocks of the isle, a little higher each landing
  if (!first) cloudSea(B, -12 - i * 3, 14, 70, 34, L.night ? '#3a4058' : '#d8c8d4', L.night ? '#2e3448' : '#c8b4c4', R);
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283 + i * 0.3, d = 64 + R() * 40; farPeak(B, Math.cos(a) * d, -40 - R() * 16 - i * 4, Math.sin(a) * d, 12 + R() * 12, 40 + R() * 26, k + i * 5, L.night ? '#1e2236' : '#4a4458', L.night ? '#3a4058' : '#8a7a8a', L.sky.fog, 0.6); }
  B.geo(mountainRing(110, 230, 22, 61 + i, 7), L.night ? '#1a1e36' : '#4a4060');
  // ways on: back down (once the landing below is done) and on up (once this landing's memory has woken)
  if (!first) Z.exits.push({ x0: -1.8, z0: -RAD - 3.4, x1: 1.8, z1: -RAD - 2.6, to: 'saihate', at: [0, RAD + 1.6, Math.PI], c19at: i - 1 });
  if (!last) Z.exits.push({ x0: -1.8, z0: RAD + 2.6, x1: 1.8, z1: RAD + 3.4, to: 'saihate', at: [0, -RAD - 1.6, 0], c19at: i + 1, flag: 'c19d' + i });
  else Z.exits.push({ x0: -1.8, z0: RAD + 2.6, x1: 1.8, z1: RAD + 3.4, to: 'ishigane', at: [0, -C19S.arenaR + 0.8, 0], flag: 'c19d5' });
  Z.gates.push({ flag: 'c19d' + i, x: 0, z: RAD + 0.9, hw: 1.9, hd: 0.4, h: 2.6, style: 'seal' });
  if (first) Z.npcs.push({ id: 'tora19', kind: 'tora', name: 'Tora-Sen', x: C19S.tora[0], z: C19S.tora[1] - 2.4, yaw: 0.3 });
  else Z.npcs.push({ id: 'tora19', kind: 'tora', name: 'Tora-Sen', x: C19S.tora[0], z: C19S.tora[1], yaw: 0.3 });
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The Stone Bell: the summit of the Last Isle, a round terrace above the clouds. A huge stone bell hangs in a weathered frame,
   and two stone lion-dogs, A and Un, guard it. Nanashi has turned them grey. Ringing the bell makes them stop and listen. */
function ishigane(F) {
  const won = !!F.c19win, R = rng(1977), lights = [], AR = C19S.arenaR;
  const Z = {
    id: 'ishigane', name: 'The Stone Bell', jp: '石鐘', song: 'ch19', amb: 'wind', kill: 'void', noLeap: true,
    noLeapHint: 'Only clouds, far below.',
    sky: won ? { top: '#22305a', mid: '#a87a8a', bot: '#ffd8a8', fog: '#9a8a9a', near: 30, far: 140 } : { top: '#0c0e1c', mid: '#2a2a44', bot: '#6a5a70', fog: '#30304a', near: 22, far: 110 },
    light: { sky: won ? '#ffe8d0' : '#b8c0e8', ground: '#24222e', hemi: 1.0, sun: won ? '#ffd8a8' : '#c8d0ff', sunI: 1.05, dir: [0.3, 0.8, -0.35] },
    floors: [{ t: 'c', x: 0, z: 0, r: AR + 0.4 }, rect(-1.8, -AR - 2.4, 1.8, -AR + 0.6)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -AR + 0.8, 0], arena: { x: 0, z: 0, r: AR }, camR: AR + 0.6, night: !won, stars: true
  };
  const S = Z.solids, B = new Builder(), RK = { emissive: '#04050a' };
  B.cyl('#4a4652', 0, -2, 0, AR + 0.8, 4, 64, RK); B.cyl('#5a5662', 0, 0.004, 0, AR + 0.4, 0.02, 64);
  for (let k = 0; k < 4; k++) B.add(G.torus(0.02, 64), k % 2 ? '#7a7484' : '#a89a70', 0, 0.02, 0, 2 + k * 2, 2 + k * 2, 2 + k * 2, Math.PI / 2);
  for (let k = 0; k < 64; k++) { const a = k / 64 * 6.283, x = Math.sin(a) * (AR + 0.6), z = Math.cos(a) * (AR + 0.6); if (z < -AR + 0.4 && Math.abs(x) < 2.2) continue; B.box('#5e5a66', x, 0.4, z, 0.9, 0.8, 0.5, a); if (k % 4 === 0) B.box('#3e3a44', x, 0.96, z, 0.3, 0.32, 0.3, a); S.push(circ(x * 0.99, z * 0.99, 0.55, 1)); }
  // the bell frame: two great stone posts and a heavy beam, with a roof of old tiles
  { const [bx, bz] = C19S.bell; for (const s of [-1, 1]) { B.box('#4e4a56', bx + s * 2.6, 3.4, bz, 0.7, 6.8, 0.7); B.box('#3e3a44', bx + s * 2.6, 0.2, bz, 1.2, 0.4, 1.2); S.push(box(bx + s * 2.6, bz, 0.45, 0.45, 7)); }
    B.box('#3e3a44', bx, 6.9, bz, 6.4, 0.6, 0.9); B.cone('#2a2a34', bx, 8.0, bz, 4.6, 1.6, 4, Math.PI / 4); B.box('#a89060', bx, 8.85, bz, 2.4, 0.2, 0.3);
    CAMOCC.push({ x: bx, z: bz, hw: 3.4, hd: 1.2, y0: 5.2, h: 9.2 }); CAMOCC.push({ x: bx, z: bz, hw: 1.7, hd: 1.7, y0: 0.6, h: 7.2 }); S.push(circ(bx, bz, 1.6, 6)); } // Version 48.5: the bell body itself keeps the camera out from behind it
  // the striker: a log hung on ropes beside the bell, swung by whoever stands at the mark
  { const [sx, sz] = C19S.strike; B.cyl('#8a7a60', sx, 0.01, sz, 0.7, 0.02, 24, { emissive: '#3a2a10' }); }
  // the lion-dogs' plinths (the lion-dogs themselves are built by the game, so they can wake)
  for (const [x, z] of C19S.dogs) { B.box('#4e4a56', x, 0.45, z, 1.6, 0.9, 1.6); B.box('#5e5a66', x, 0.95, z, 1.4, 0.1, 1.4); }
  // the sea of clouds far below, and jagged dark peaks standing out of it
  cloudSea(B, -9, 12, 80, 40, won ? '#f0d8d0' : '#3a3a58', won ? '#e0c0c0' : '#2e2e48', R);
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, d = 70 + R() * 50; farPeak(B, Math.cos(a) * d, -52 - R() * 20, Math.sin(a) * d, 14 + R() * 12, 44 + R() * 30, k + 70, won ? '#5a4a60' : '#1e2236', won ? '#c8a8b0' : '#3a4058', won ? '#9a8a9a' : '#30304a', 0.6); }
  B.geo(mountainRing(120, 240, 20, 77, 7), won ? '#6a5a78' : '#1a1e36');
  Z.exits.push({ x0: -1.8, z0: -AR - 2.6, x1: 1.8, z1: -AR - 1.8, to: 'saihate', at: [0, C19S.rad + 1.6, Math.PI], c19at: 5, flag: 'c19boss' });
  Z.gates.push({ flag: 'c19boss', x: 0, z: -AR - 0.2, hw: 1.9, hd: 0.4, h: 2.6, style: 'seal' });
  if (won) { Z.npcs.push({ id: 'sen19', kind: 'sen', name: 'Old Master Sen', x: -1.4, z: 2.4, yaw: Math.PI }); Z.npcs.push({ id: 'tora19b', kind: 'tora', name: 'Tora-Sen', x: 1.6, z: 2.0, yaw: Math.PI }); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.5; lights.push([Math.sin(a) * (AR - 0.6), 1.6, Math.cos(a) * (AR - 0.6), won ? '#ffd8a0' : '#9ab0ff', 1.6, 0]); }
  Z.static = B; Z.glows = lights;
  return Z;
}

/* Chapter 20: the Quiet Comes Home. Tsukikage as Popo-Jijo knows it, but Nanashi got there first and the whole valley has gone
   grey and forgotten him. Six grey memory lanterns stand round the village; each one, barked back to light, calls a guardian from
   Act One to help. Then the road south-east leads up to the Moon Shrine courtyard, where Nukegara waits. */
export const C20S = { lan: [[-16, 12], [-10, 4], [-4, -6], [10, -8], [16, 10], [6, 20]], gate: [16, 29.2], sen: [-24.4, 19.6], tora: [-24.4, 25.4], arenaR: 9.6 };
export const C20G = [
  { k: 'ember', n: 'Emberfang', col: '#ff7a3a' }, { k: 'storm', n: 'Kurogumo', col: '#8ab0ff' }, { k: 'moon', n: 'Oboro', col: '#b894ff' },
  { k: 'star', n: 'Sora', col: '#ffd27a' }, { k: 'shadow', n: 'Kage', col: '#9a7aff' }, { k: 'snow', n: 'Kazahana', col: '#dff0ff' }
];
function tsukikage(F) {
  const won = !!F.c20win, Z = village(F);
  Z.id = 'tsukikage'; Z.name = 'Tsukikage Village'; Z.jp = '月影の里'; Z.song = 'ch20'; Z.amb = won ? 'village' : 'wind';
  Z.sky = won ? { top: '#2a3a78', mid: '#e08a6a', bot: '#ffd2a0', fog: '#e8a88a', near: 30, far: 95 } : { top: '#3a3c4a', mid: '#8a8890', bot: '#c8c4c4', fog: '#a8a6aa', near: 24, far: 90 };
  Z.light = won ? Z.light : { sky: '#e8e6ea', ground: '#5a5a62', hemi: 1.15, sun: '#e8e4e0', sunI: 1.0, dir: [-0.6, 0.55, 0.35] };
  Z.exits = []; Z.starfall = false; Z.stormMount = null;
  // every road out is closed by Nanashi's grey, except the old road to the Moon Shrine once the six lanterns are lit
  for (const [x, z, hw, hd] of [[-30, 2, 0.4, 2.2], [30, 2, 0.4, 2.2], [4, -29.7, 1.6, 0.4], [0, 29.9, 2.4, 0.4], [-12, 29.9, 2.2, 0.4], [-29.9, 22, 0.4, 2.2]])
    Z.gates.push({ flag: 'c20never', x, z, hw, hd, h: 2.6, style: 'seal' });
  Z.gates.push({ flag: 'c20lan', x: 16, z: 29.9, hw: 2.2, hd: 0.4, h: 2.6, style: 'seal' });
  Z.floors.push(rect(14, 29, 18, 32));
  Z.exits.push({ x0: 14, z0: 30.6, x1: 18, z1: 32.2, to: 'tsukiniwa', at: [0, -C20S.arenaR + 0.6, 0], flag: 'c20lan' });
  Z.npcs = Z.npcs.map(n => Object.assign({}, n, { id: n.id + '20', wander: won ? n.wander : 0 }));
  Z.npcs.push({ id: 'sen20', kind: 'sen', name: 'Old Master Sen', x: C20S.sen[0], z: C20S.sen[1], yaw: Math.PI / 2 });
  Z.npcs.push({ id: 'tora20', kind: 'tora', name: 'Tora-Sen', x: C20S.tora[0], z: C20S.tora[1], yaw: Math.PI / 2 });
  Z.signs = Z.signs.filter(s => s.tablet || !/^(North|South|East|West)/.test(s.text || ''));
  Z.spawn = [-27, 24, Math.PI / 2];
  return Z;
}
/* the Moon Shrine courtyard: a round stone yard high above the valley at night, the shrine to the north, a moon too big for the sky */
function tsukiniwa(F) {
  const won = !!F.c20win, R = rng(2020), lights = [], AR = C20S.arenaR;
  const Z = {
    id: 'tsukiniwa', name: 'The Moon Shrine', jp: '月の社', song: 'ch20', amb: 'heights', kill: 'void', noLeap: true, noLeapHint: 'Only the dark valley, far below.',
    sky: won ? { top: '#16205a', mid: '#4a4a8a', bot: '#c8a8b8', fog: '#5a5a88', near: 30, far: 150 } : { top: '#0e0e16', mid: '#2a2a34', bot: '#5a5a64', fog: '#2e2e38', near: 22, far: 120 },
    light: { sky: won ? '#dfe6ff' : '#c8c8d4', ground: '#22222c', hemi: 1.0, sun: won ? '#fff0d8' : '#d8d8e4', sunI: 1.0, dir: [0.2, 0.7, 0.6] },
    floors: [{ t: 'c', x: 0, z: 0, r: AR + 0.4 }, rect(-1.8, -AR - 2.6, 1.8, -AR + 0.6)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -AR + 0.6, 0], arena: { x: 0, z: 0, r: AR }, camR: AR + 0.6, night: true, stars: true
  };
  const S = Z.solids, B = new Builder(), RK = { emissive: '#04050a' };
  B.cyl('#55525e', 0, -2, 0, AR + 0.8, 4, 64, RK); B.cyl('#8a8694', 0, 0.004, 0, AR + 0.4, 0.02, 64);
  for (let k = 0; k < 5; k++) B.add(G.torus(0.02, 64), k % 2 ? '#6e6a7a' : '#c8b070', 0, 0.02, 0, 1.6 + k * 1.8, 1.6 + k * 1.8, 1.6 + k * 1.8, Math.PI / 2);
  B.cyl('#e9e2d0', 0, 0.012, 0, 2.4, 0.01, 40); B.cyl('#8a8694', 0, 0.014, 0, 2.0, 0.012, 40);
  for (let k = 0; k < 64; k++) { const a = k / 64 * 6.283, x = Math.sin(a) * (AR + 0.6), z = Math.cos(a) * (AR + 0.6); if (z < -AR + 0.4 && Math.abs(x) < 2.2) continue; if (z > AR - 1 && Math.abs(x) < 5) continue; B.box('#6a6676', x, 0.4, z, 0.9, 0.8, 0.5, a); if (k % 4 === 0) B.box('#4a4656', x, 0.96, z, 0.3, 0.32, 0.3, a); S.push(circ(x * 0.99, z * 0.99, 0.55, 1)); }
  // the Moon Shrine itself to the north, with the great round window the moon rises through
  shrineHall(B, 0, 0, AR + 4.6, 1.25); S.push(box(0, AR + 4.6, 7.2, 3.4, 6)); Z.floors.push(rect(-5, AR - 1, 5, AR + 1.4));
  for (const x of [-4.2, 4.2]) { stoneLantern(B, x, AR - 0.6, lights, 1.0); S.push(circ(x, AR - 0.6, 0.4, 2)); }
  torii(B, 0, -AR - 1.2, 0, 1.0); S.push(circ(-1.6, -AR - 1.2, 0.25, 4), circ(1.6, -AR - 1.2, 0.25, 4));
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.39; if (Math.cos(a) > 0.8) continue; const x = Math.sin(a) * (AR - 0.9), z = Math.cos(a) * (AR - 0.9); stoneLantern(B, x, z, lights, 0.8); S.push(circ(x, z, 0.36, 2)); }
  // a heap of grey forgotten things in the middle of the yard: what Nukegara is made of, before it stands up
  if (!F.c20boss) for (let k = 0; k < 26; k++) { const a = R() * 6.283, r = R() * 2.2; B.box(k % 3 ? '#7a7884' : '#8e8c96', Math.sin(a) * r, 0.1 + R() * 0.3, 3.4 + Math.cos(a) * r * 0.8, 0.3 + R() * 0.5, 0.2 + R() * 0.3, 0.3 + R() * 0.5, R() * 6); }
  // far below, the valley at night under a thin mist; around, the mountains
  cloudSea(B, -14, 16, 70, 28, won ? '#4a4a7a' : '#34343e', won ? '#3a3a68' : '#2a2a34', R);
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, d = 70 + R() * 45; farPeak(B, Math.cos(a) * d, -50 - R() * 20, Math.sin(a) * d, 16 + R() * 12, 46 + R() * 30, k + 90, won ? '#2a2e52' : '#24242e', won ? '#c8d0f0' : '#8a8a96', won ? '#5a5a88' : '#2e2e38', 0.5); }
  B.geo(mountainRing(120, 240, 22, 93, 7), won ? '#22265a' : '#1e1e28');
  Z.exits.push({ x0: -1.8, z0: -AR - 2.8, x1: 1.8, z1: -AR - 2.0, to: 'tsukikage', at: [16, 27.6, Math.PI], flag: 'c20boss' });
  Z.gates.push({ flag: 'c20boss', x: 0, z: -AR - 0.2, hw: 1.9, hd: 0.4, h: 2.6, style: 'seal' });
  if (won) { Z.npcs.push({ id: 'sen20b', kind: 'sen', name: 'Old Master Sen', x: -2.2, z: 5.4, yaw: Math.PI }, { id: 'tora20b', kind: 'tora', name: 'Tora-Sen', x: 2.2, z: 5.0, yaw: Math.PI }, { id: 'elder20b', kind: 'elder', name: 'Elder Hoshimi', x: -4.6, z: 2.4, yaw: 2.2 }); }
  Z.static = B; Z.glows = lights;
  return Z;
}

/* Chapter 21: the First Dojo. High on the mountain above Tsukikage, above the clouds, the little training yard where Old
   Master Sen taught a young Jijo his first scroll a hundred years ago. Master Jijo has wandered up here without knowing why.
   Nanashi's grey mist clings to the yard until Jijo remembers. Straw dummies, a footprint kata, an old practice bell. */
export const C21S = { marks: [[-5.6, -5.4], [-2.4, -2.2], [2.6, -4.2], [5.8, -0.6], [1.4, 2.6]], dummies: [[-5.4, 4.2], [0, 6.2], [5.4, 4.2]],
  jijo: [0, 0.6], sen: [-8.8, -6.6], tora: [-8.6, -4.4], bell: [8.4, 7.4], arenaR: 9.2, gate: [0, -12.6] };
function dojoHall(B, x, z, s, lights) {
  // a low raised floor of old wood, red posts, white paper walls, and a dark tiled roof with deep eaves
  B.box('#6a5442', x, 0.35 * s, z, 12 * s, 0.7 * s, 6.4 * s); B.box('#8a6a4c', x, 0.72 * s, z, 11.6 * s, 0.06 * s, 6.0 * s);
  for (let k = 0; k < 4; k++) B.box('#5a4434', x, 0.12 * s + k * 0.18 * s, z - 3.2 * s - 0.25 * s - k * 0.3 * s + 0.9 * s, 3 * s, 0.18 * s, 0.6 * s);
  for (const px of [-5.4, -2.7, 0, 2.7, 5.4]) for (const pz of [-2.8, 2.8]) B.cyl('#9a3a2a', x + px * s, 2.4 * s, z + pz * s, 0.2 * s, 3.4 * s, 8);
  for (const px of [-4.05, 4.05]) B.box('#f0e8d6', x + px * s, 2.3 * s, z - 2.82 * s, 2.5 * s, 2.6 * s, 0.08 * s);
  B.box('#f0e8d6', x, 2.3 * s, z + 2.82 * s, 10.8 * s, 2.6 * s, 0.08 * s);
  for (let k = -5; k <= 5; k++) B.box('#4a3a2e', x + k * 0.9 * s, 2.3 * s, z - 2.86 * s, 0.04 * s, 2.6 * s, 0.04 * s);
  B.box('#2a2a32', x, 4.25 * s, z, 13.6 * s, 0.4 * s, 8.0 * s); B.cone('#33333e', x, 5.6 * s, z, 8.6 * s, 2.4 * s, 4, Math.PI / 4);
  B.box('#c8a050', x, 6.85 * s, z, 5 * s, 0.2 * s, 0.34 * s);
  // the scroll board over the door: Jijo's first scroll, hung where every pupil bows to it
  B.box('#3a2a22', x, 3.85 * s, z - 3.0 * s, 2.4 * s, 0.6 * s, 0.08 * s); B.box('#f4ecd8', x, 3.85 * s, z - 3.05 * s, 2.1 * s, 0.42 * s, 0.02 * s);
  for (const px of [-1.6, 1.6]) { B.cyl('#2a2226', x + px * s, 3.6 * s, z - 3.4 * s, 0.03 * s, 0.4 * s, 6); B.cyl('#ffd890', x + px * s, 3.1 * s, z - 3.4 * s, 0.26 * s, 0.6 * s, 10, { emissive: '#ff9a3a' }); if (lights) lights.push([x + px * s, 3.1 * s, z - 3.4 * s, '#ffb060', 2.6, 1]); }
}
function hajimari(F) {
  const won = !!F.c21win, R = rng(2121), lights = [], AR = C21S.arenaR;
  const Z = {
    id: 'hajimari', name: 'The First Dojo', jp: '始まりの道場', song: 'ch21', amb: 'heights', kill: 'void', noLeap: true, noLeapHint: 'Only the sea of clouds down there.',
    sky: won ? { top: '#3a5a9a', mid: '#e8a0a0', bot: '#ffe0b0', fog: '#e8c0b8', near: 30, far: 150 } : { top: '#4a5068', mid: '#9a96a4', bot: '#d8ccc8', fog: '#a8a4b0', near: 24, far: 130 },
    light: { sky: won ? '#ffe8d8' : '#d8d4dc', ground: '#4a4250', hemi: 1.1, sun: won ? '#ffd0a0' : '#e8e0dc', sunI: won ? 1.3 : 1.0, dir: [-0.5, 0.55, -0.6] },
    floors: [rect(-11.6, -10.4, 11.6, 11.2), rect(-1.9, -15.6, 1.9, -10), rect(-6.4, 11, 6.4, 13.2)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -13.8, 0], arena: { x: 0, z: 0, r: AR }, camR: 13
  };
  const S = Z.solids, B = new Builder(), RK = { emissive: '#04050a' };
  // the yard: a shelf of mountain rock above the clouds, paved with old flagstones, moss in the cracks
  B.box('#5a5460', 0, -2.2, 0.4, 24, 4.4, 22.8, 0, RK); B.box('#8a8076', 0, 0.004, 0.4, 23.2, 0.02, 21.6);
  for (let ix = -5; ix <= 5; ix++) for (let iz = -5; iz <= 5; iz++) { if (R() < 0.25) continue; B.box(R() < 0.5 ? '#968a80' : '#7e746c', ix * 2.1 + (R() - 0.5) * 0.3, 0.012, iz * 1.95 + 0.4 + (R() - 0.5) * 0.3, 1.8 + R() * 0.3, 0.012, 1.6 + R() * 0.3, R() * 0.2); }
  for (let k = 0; k < 50; k++) B.sph(won ? '#5e8a4e' : '#6a7466', (R() - 0.5) * 22, 0.03, (R() - 0.5) * 20 + 0.4, 0.14 + R() * 0.2, 0.06, 6);
  // a low wall of stones round the edge, open at the south stair and the dojo steps
  for (let x = -11.4; x <= 11.41; x += 0.95) for (const z of [-10.6, 11.6]) { if (z < 0 && Math.abs(x) < 2.3) continue; if (z > 0 && Math.abs(x) < 6.6) continue; B.box('#6a6470', x, 0.3, z, 0.9, 0.6, 0.5); S.push(box(x, z, 0.5, 0.3, 1)); }
  for (let z = -10.1; z <= 11.2; z += 0.95) for (const x of [-11.9, 11.9]) { B.box('#6a6470', x, 0.3, z, 0.5, 0.6, 0.9); S.push(box(x, z, 0.3, 0.5, 1)); }
  // the dojo hall to the north, raised on its stone platform
  dojoHall(B, 0, 17.6, 1.0, lights); S.push(box(0, 17.6, 6.2, 3.4, 5)); Z.floors.push(rect(-1.5, 12.8, 1.5, 14.4));
  // Jijo's footprint kata: five worn round stones set into the paving (the game lights them during the lesson)
  for (const [x, z] of C21S.marks) { B.cyl('#b0a69a', x, 0.02, z, 0.62, 0.03, 20); B.cyl('#8a8076', x, 0.03, z, 0.5, 0.01, 20); }
  // the practice posts the straw dummies stand on (the dummies themselves are built by the game)
  for (const [x, z] of C21S.dummies) { B.cyl('#7a6a5a', x, 0.06, z, 0.7, 0.12, 14); }
  // the old practice bell on its frame, east of the yard
  { const [bx, bz] = C21S.bell; for (const s of [-1, 1]) { B.box('#5a3a2a', bx + s * 1.1, 1.7, bz, 0.22, 3.4, 0.22); S.push(box(bx + s * 1.1, bz, 0.16, 0.16, 4)); }
    B.box('#3a2a22', bx, 3.45, bz, 2.8, 0.24, 0.32); B.cyl('#8a6a3a', bx, 2.6, bz, 0.42, 0.9, 16, { metalness: 0.6, roughness: 0.4 }); B.cone('#7a5a2e', bx, 3.15, bz, 0.42, 0.24, 16); }
  // racks of bamboo practice staffs and a water trough along the west side
  for (const z of [1.6, 4.6]) { B.box('#5a4434', -10.4, 0.9, z, 0.3, 1.8, 2.2); for (let k = 0; k < 6; k++) B.cyl('#c8b070', -10.2, 1.0, z - 0.9 + k * 0.36, 0.035, 1.9, 6); S.push(box(-10.4, z, 0.35, 1.2, 2)); }
  B.box('#5a4a3e', -9.8, 0.35, -1.6, 1.0, 0.7, 2.4); B.box('#6a8aa8', -9.8, 0.66, -1.6, 0.8, 0.02, 2.2, 0, { metalness: 0.6, roughness: 0.15 }); S.push(box(-9.8, -1.6, 0.55, 1.25, 1));
  // an old cherry at the north-east corner and pines bent by the wind
  cherry(B, 9.6, 9.6, 0.9, R); S.push(circ(9.6, 9.6, 0.4, 4));
  for (const [x, z, s] of [[-9.8, 9.6, 0.8], [-10.4, -8.6, 0.7], [10.2, -8.4, 0.75]]) { pine(B, x, z, s); S.push(circ(x, z, 0.35, 4)); }
  for (const [x, z] of [[-3.6, 10.6], [3.6, 10.6], [-3.0, -9.8], [3.0, -9.8]]) { stoneLantern(B, x, z, lights, 0.9); S.push(circ(x, z, 0.36, 2)); }
  // the stair up from the mountain path, a torii at its head
  rampAdd(-1.8, 1.8, -10.4, -1, 0, 12, 0.24, 0.5); for (let k = 0; k < 12; k++) { const z = -10.4 - k * 0.5, y = -k * 0.24; B.box('#6e6874', 0, y - 0.5, z, 3.6, 1.0, 0.52); }
  torii(B, 0, -11.6, 0, 0.95);
  // far below, the sea of cloud at dawn; around, the high peaks of the valley
  cloudSea(B, -14, 16, 80, 40, won ? '#ffe4d0' : '#c8c4cc', won ? '#f8c8b8' : '#b4b0ba', R);
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, d = 70 + R() * 45; farPeak(B, Math.cos(a) * d, -40 - R() * 20, Math.sin(a) * d, 14 + R() * 12, 50 + R() * 30, k + 210, won ? '#5a5a7a' : '#5a5866', won ? '#fff4ec' : '#d8d6dc', won ? '#e8b8b0' : '#a8a4b0', 0.5); }
  B.geo(mountainRing(120, 240, 22, 121, 7), won ? '#6a6a8a' : '#64626e');
  Z.signs.push({ x: 2.4, z: 11.0, yaw: Math.PI, tablet: true, text: 'The First Dojo. Over the door hangs a scroll in an old, careful hand: Walk where your teacher walks. Strike true. Never be where the blow falls. Rise over the low road. Bow, and remember.' });
  Z.exits.push({ x0: -1.8, z0: -15.8, x1: 1.8, z1: -15.0, to: 'tsukiniwa', at: [0, -6.4, 0], flag: 'c21win' });
  Z.gates.push({ flag: 'c21win', x: 0, z: -14.6, hw: 1.9, hd: 0.4, h: 2.6, style: 'seal' });
  Z.npcs.push({ id: 'sen21', kind: 'sen', name: 'Old Master Sen', x: C21S.sen[0], z: C21S.sen[1], yaw: 0.9 }, { id: 'tora21', kind: 'tora', name: 'Tora-Sen', x: C21S.tora[0], z: C21S.tora[1], yaw: 1.2 });
  if (won) Z.npcs.push({ id: 'jijo21', kind: 'jijo', name: 'Master Jijo', x: 0, z: 9.6, yaw: Math.PI });
  Z.static = B; Z.glows = lights;
  return Z;
}
/* Chapter 22: the Stair of Every Road. From the First Dojo a stair of moonlight climbs into the night sky toward the moon behind
   the moon, where Nanashi waits. It climbs in landings, and each one remembers a part of the road Popo-Jijo has walked: the
   valley and its six guardians, the Lantern Road, the Forgotten Isles, and home. At the top stands Wasuremon, the Gate of
   Forgetting. */
export const C22L = [
  { name: 'The Stair of Every Road', jp: 'すべての道の階段', sky: { top: '#060818', mid: '#1a1e44', bot: '#4a4a7a', fog: '#1e2246' }, ground: '#8a8aa8', stone: '#5a5a78', tint: '#dfe6ff', glow: '#c8d4ff' },
  { name: 'Landing of the Valley', jp: '谷の段', sky: { top: '#140a1a', mid: '#4a2238', bot: '#c8704a', fog: '#4a2a3a' }, ground: '#8a7a6a', stone: '#5e5050', tint: '#ffc890', glow: '#ff9a5a' },
  { name: 'Landing of the Lantern Road', jp: '灯籠道の段', sky: { top: '#0a0a1e', mid: '#2a2244', bot: '#8a5a4a', fog: '#2a2240' }, ground: '#7a6a5a', stone: '#4e4440', tint: '#ffd8a0', glow: '#ffb060' },
  { name: 'Landing of the Isles', jp: '島々の段', sky: { top: '#040c1c', mid: '#102a48', bot: '#3a6a8a', fog: '#12283e' }, ground: '#6a7a88', stone: '#4a5666', tint: '#bfe0ff', glow: '#8ad0ff' },
  { name: 'Landing of Home', jp: '故郷の段', sky: { top: '#0c0c24', mid: '#3a2a5a', bot: '#e8a890', fog: '#3a3050' }, ground: '#9a8a7a', stone: '#6a5e64', tint: '#ffe0c0', glow: '#ffe6a8' }
];
export const C22S = { rad: 8.4, sigils: [[0, 5.6], [4.8, 2.8], [4.8, -2.8], [0, -5.6], [-4.8, -2.8], [-4.8, 2.8]],
  road: [[-5.4, -4.6], [-3.2, -5.8], [-0.6, -4.4], [1.4, -6.0], [4.2, -5.0], [5.8, -2.4], [4.4, 0.2], [1.8, -0.8], [-0.8, 1.0], [-3.6, 0.6], [-5.6, 2.8], [-3.4, 4.6], [-0.4, 3.6], [2.4, 5.2], [5.0, 4.2]],
  stele: [0, 6.2], arenaR: 10, gate: [0, 7.4], tora: [-2.6, -6.0] };
function moonStair(B, L, lights, dir, n, y0, z0, w) {
  rampAdd(-w / 2, w / 2, z0, dir, y0, n);
  for (let k = 0; k < n; k++) { const y = y0 + dir * k * 0.26, z = z0 + dir * k * 0.52; B.box(L.stone, 0, y - 0.3, z, w, 0.6, 0.56, 0, { emissive: '#0a0a18' });
    B.box('#e8ecff', 0, y + 0.005, z - dir * 0.24, w - 0.1, 0.012, 0.06, 0, { emissive: '#8a9ad8' });
    if (k % 8 === 4) for (const s of [-1, 1]) { B.cyl('#c8d0f0', s * (w / 2 + 0.25), y + 0.6, z, 0.06, 1.2, 6); B.sph(L.glow, s * (w / 2 + 0.25), y + 1.3, z, 0.18, 0.2, 8, { emissive: L.glow }); if (lights) lights.push([s * (w / 2 + 0.25), y + 1.3, z, L.glow, 2.2, 1]); } }
}
function michi(F) {
  const i = Math.max(0, Math.min(4, (F && F.c22at) | 0)), L = C22L[i], R = rng(2200 + i * 41), lights = [], RAD = C22S.rad, first = i === 0, last = i === 4;
  const Z = {
    id: 'michi', c22i: i, name: L.name, jp: L.jp, song: 'ch22', amb: 'heights', kill: 'void', night: true, stars: true, noLeap: true,
    noLeapHint: 'Only stars and clouds, a long way down. Take the stair.',
    sky: Object.assign({ near: 26, far: 140 }, L.sky),
    light: { sky: '#aab4f0', ground: '#16182a', hemi: 1.0, sun: L.tint, sunI: 0.85, dir: [-0.3, 0.7, 0.5] },
    floors: [{ t: 'c', x: 0, z: 0, r: RAD }, rect(-1.8, RAD - 0.6, 1.8, RAD + 3.2), rect(-1.8, -RAD - 3.2, 1.8, -RAD + 0.6)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -RAD - 1.6, 0]
  };
  const S = Z.solids, B = new Builder(), RK = { emissive: '#04050a' };
  // the landing: a round terrace of pale moonstone floating in the night, rings of inlaid gold, the edge open to the stars
  B.cyl(L.stone, 0, -1.2, 0, RAD + 0.4, 2.4, 64, RK); B.cone(L.stone, 0, -5.4, 0, RAD + 0.2, 6, 32, 0, RK); B.cyl(L.ground, 0, 0.004, 0, RAD, 0.02, 64);
  for (let k = 0; k < 4; k++) B.add(G.torus(0.02, 64), k % 2 ? '#c8b070' : '#e8ecff', 0, 0.02, 0, 1.8 + k * 1.9, 1.8 + k * 1.9, 1.8 + k * 1.9, Math.PI / 2);
  const gap = a => Math.abs(Math.sin(a)) < 2.4 / RAD;
  for (let k = 0; k < 60; k++) { const a = k / 60 * 6.283, x = Math.sin(a) * (RAD + 0.15), z = Math.cos(a) * (RAD + 0.15); if (gap(a)) continue;
    B.box(L.stone, x, 0.26, z, 0.85, 0.52, 0.4, a); if (k % 5 === 0) { B.cyl('#c8d0f0', x, 0.9, z, 0.05, 0.8, 6); B.sph(L.glow, x, 1.36, z, 0.12, 0.14, 6, { emissive: L.glow }); } S.push(circ(x * 0.99, z * 0.99, 0.5, 1)); }
  for (let k = 0; k < 70; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * (RAD - 0.4); B.box(i === 2 ? '#ffcf9a' : i === 3 ? '#bfe0ff' : '#e8e0f0', Math.sin(a) * r, 0.016, Math.cos(a) * r, 0.08, 0.01, 0.06, R() * 6, { emissive: '#3a3a58' }); }
  // each landing dresses itself as the part of the road it remembers
  if (i === 0) { // the foot: the dojo far below, a moonlit cloud shore, and the stair going up and up into the sky
    // Version 48.2: six crystals, none on the way in from the stair below or out to the stair above (one stood right at the top step)
    for (const a of [0.785, 1.571, 2.356, 3.927, 4.712, 5.498]) { B.cone('#e8ecff', Math.sin(a) * 6.2, 0.8, Math.cos(a) * 6.2 - 0.6, 0.24, 1.6, 6, 0, { emissive: '#4a5a9a' }); S.push(circ(Math.sin(a) * 6.2, Math.cos(a) * 6.2 - 0.6, 0.3, 2)); } }
  if (i === 1) { // the valley: six stone sigil posts in a ring, one for each guardian of Act One (lit by the game)
    for (const [x, z] of C22S.sigils) { B.box('#5a4e4e', x, 0.2, z, 0.9, 0.4, 0.9); B.box('#6a5e5a', x, 1.1, z, 0.5, 1.6, 0.5); B.cone('#4a3e3e', x, 2.1, z, 0.5, 0.4, 4, Math.PI / 4); S.push(circ(x, z, 0.5, 2)); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + 0.6; cherry(B, Math.sin(a) * (RAD + 4.6), Math.cos(a) * (RAD + 4.6), 0.7, R); } }
  if (i === 2) { // the Lantern Road: an old paved road winding across the landing, posts and cords for floating lanterns
    for (let k = 0; k < C22S.road.length - 1; k++) { const [x0, z0] = C22S.road[k], [x1, z1] = C22S.road[k + 1], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, l = Math.hypot(x1 - x0, z1 - z0); B.box('#9a8a76', mx, 0.014, mz, 1.0, 0.012, l + 0.6, Math.atan2(x1 - x0, z1 - z0)); }
    for (const [x, z] of [[-6.6, -1.2], [6.8, 1.6], [-1.4, 6.6], [2.0, -6.8]]) { B.cyl('#4a3426', x, 1.6, z, 0.12, 3.2, 8); B.box('#3a2a20', x, 3.2, z, 1.0, 0.1, 0.1); S.push(circ(x, z, 0.25, 4)); } }
  if (i === 3) { // the Isles: still dark water round little islands of stone, a far lighthouse, a ghost ship's mast
    B.cyl('#14283e', 0, 0.01, 0, RAD - 0.6, 0.01, 48, { metalness: 0.9, roughness: 0.1, emissive: '#06101c' });
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, r = 2.6 + (k % 3) * 1.7; B.cyl('#5a6676', Math.sin(a) * r, 0.04, Math.cos(a) * r, 0.9 + R() * 0.4, 0.08, 14); }
    B.cone('#1a2434', -50, -14, 66, 10, 36, 7, 0.3); B.cyl('#e8e4dc', -50, 10, 66, 1.4, 10, 12); B.cyl('#ffe0a0', -50, 15.8, 66, 1.0, 1.4, 12, { emissive: '#ffb050' }); lights.push([-50, 15.8, 66, '#ffd080', 4, 0]);
    B.cyl('#3a2e26', 44, 6, 58, 0.5, 26, 8); B.box('#3a2e26', 44, 14, 58, 8, 0.3, 0.3); }
  if (i === 4) { // home: a little Tsukikage street-corner remembered in moonlight, lanterns for every memory (built by the game)
    for (const [x, z, ry] of [[-6.0, 2.6, 0.5], [6.2, 2.0, -0.5]]) { house(B, x, z, 3.4, 2.8, ry, { roof: '#3a3a52', wall: '#e8dcc8' }); S.push(box(x, z, 2.0, 1.8, 3)); }
    cherry(B, -4.2, -4.6, 0.75, R); S.push(circ(-4.2, -4.6, 0.35, 4)); cherry(B, 4.6, -4.2, 0.7, R); S.push(circ(4.6, -4.2, 0.35, 4)); }
  // stone lanterns of moonlight at the stair heads
  for (const [x, z] of [[-2.9, RAD - 1.4], [2.9, RAD - 1.4], [-2.9, -RAD + 1.4], [2.9, -RAD + 1.4]]) { stoneLantern(B, x, z, lights, 0.9); S.push(circ(x, z, 0.36, 2)); }
  // the stair down (on the first landing, the stair back down to the First Dojo) and the stair up into the stars
  moonStair(B, L, lights, -1, 30, -0.26, -RAD - 0.3, 3.6); moonStair(B, L, lights, 1, 40, 0.0, RAD + 0.3, 3.6);
  { const ty = 40 * 0.26, tz = RAD + 0.3 + 40 * 0.52 + 7.4, N = last ? { stone: '#5a5a7a', ground: '#9a9ab8' } : C22L[i + 1];
    B.cyl(N.stone, 0, ty - 1.2, tz, 8.4, 2.4, 48, RK); B.cyl(N.ground, 0, ty + 0.004, tz, 8, 0.02, 48); torii(B, 0, tz - 8.2, 0, 1.0);
    for (const x of [-3.2, 3.2]) { stoneLantern(B, x, tz - 6.8, null, 0.9); lights.push([x, ty + 1.3, tz - 6.8, '#c8d4ff', 3.2, 1]); } }
  for (const s of [-1, 1]) B.box(L.stone, s * 1.3, 0.5, RAD + 0.2, 0.4, 1, 0.4);
  // far below, the night clouds; far away, the moon behind the moon, bigger each landing
  cloudSea(B, -18 - i * 4, 12, 80, 40, '#2a3058', '#22284a', R);
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283 + i * 0.4, d = 70 + R() * 40; farPeak(B, Math.cos(a) * d, -60 - R() * 16 - i * 6, Math.sin(a) * d, 12 + R() * 12, 40 + R() * 26, k + i * 7 + 300, '#141834', '#4a5080', L.sky.fog, 0.6); }
  B.cyl('#e8ecf8', 0, 46 + i * 6, 150, 18 + i * 4, 0.5, 48, { emissive: '#8a90b8' }); lights.push([0, 46 + i * 6, 140, '#c8d4ff', 6, 0]);
  if (!first) Z.exits.push({ x0: -1.8, z0: -RAD - 3.4, x1: 1.8, z1: -RAD - 2.6, to: 'michi', at: [0, RAD + 1.6, Math.PI], c22at: i - 1 });
  else Z.exits.push({ x0: -1.8, z0: -RAD - 3.4, x1: 1.8, z1: -RAD - 2.6, to: 'hajimari', at: [0, 9.6, Math.PI], flag: 'c22never' });
  if (!last) Z.exits.push({ x0: -1.8, z0: RAD + 2.6, x1: 1.8, z1: RAD + 3.4, to: 'michi', at: [0, -RAD - 1.6, 0], c22at: i + 1, flag: 'c22d' + i });
  else Z.exits.push({ x0: -1.8, z0: RAD + 2.6, x1: 1.8, z1: RAD + 3.4, to: 'tsukiura', at: [0, -C22S.arenaR + 0.8, 0], flag: 'c22d4' });
  Z.gates.push({ flag: 'c22d' + i, x: 0, z: RAD + 0.9, hw: 1.9, hd: 0.4, h: 2.6, style: 'seal' });
  if (first) Z.gates.push({ flag: 'c22never', x: 0, z: -RAD - 0.9, hw: 1.9, hd: 0.4, h: 2.6, style: 'seal' });
  Z.npcs.push({ id: 'tora22', kind: 'tora', name: 'Tora-Sen', x: C22S.tora[0], z: C22S.tora[1], yaw: 0.3 });
  Z.static = B; Z.glows = lights;
  return Z;
}
/* The top of the stair: a round terrace on the rim of the moon behind the moon. Across it stands Wasuremon, the Gate of
   Forgetting, a great grey gate with a blank stone face and two stone hands. Beyond it, Nanashi. */
function tsukiura(F) {
  const won = !!F.c22win, R = rng(2222), lights = [], AR = C22S.arenaR;
  const Z = {
    id: 'tsukiura', name: 'The Moon Behind the Moon', jp: '月の裏', song: 'ch22', amb: 'heights', kill: 'void', noLeap: true, noLeapHint: 'Only the night, all the way down.',
    sky: won ? { top: '#0a1030', mid: '#3a3a7a', bot: '#c8b8d8', fog: '#4a4a80', near: 30, far: 150 } : { top: '#06060e', mid: '#1a1a2a', bot: '#4a4a5e', fog: '#20202e', near: 24, far: 130 },
    light: { sky: won ? '#dfe6ff' : '#b8bccc', ground: '#1a1a24', hemi: 1.0, sun: won ? '#fff0d8' : '#d0d4e4', sunI: 1.0, dir: [0.2, 0.7, 0.6] },
    floors: [{ t: 'c', x: 0, z: 0, r: AR + 0.4 }, rect(-1.8, -AR - 2.6, 1.8, -AR + 0.6)],
    solids: [], exits: [], npcs: [], enemies: [], chests: [], signs: [], gates: [], rocks: [], shadows: [], drums: [], bridges: [],
    spawn: [0, -AR + 0.6, 0], arena: { x: 0, z: 0, r: AR }, camR: AR + 0.6, night: true, stars: true
  };
  const S = Z.solids, B = new Builder(), RK = { emissive: '#04050a' };
  // the rim of the other moon: pale grey dust and stone, craters, the edge falling away into stars
  B.cyl('#5a5a66', 0, -1.6, 0, AR + 0.8, 3.2, 64, RK); B.cone('#4a4a56', 0, -7, 0, AR + 0.6, 8, 32, 0, RK); B.cyl('#a8a8b4', 0, 0.004, 0, AR + 0.4, 0.02, 64);
  for (let k = 0; k < 9; k++) { const a = R() * 6.283, r = 2 + R() * (AR - 3); B.cyl('#8e8e9a', Math.sin(a) * r, 0.01, Math.cos(a) * r, 0.6 + R() * 1.1, 0.01, 18); B.add(G.torus(0.05, 24), '#b8b8c4', Math.sin(a) * r, 0.03, Math.cos(a) * r, 0.7 + R(), 0.7 + R(), 0.4, Math.PI / 2); }
  for (let k = 0; k < 64; k++) { const a = k / 64 * 6.283, x = Math.sin(a) * (AR + 0.6), z = Math.cos(a) * (AR + 0.6); if (z < -AR + 0.4 && Math.abs(x) < 2.2) continue; if (z > AR - 2 && Math.abs(x) < 6) continue; B.box('#6a6a78', x, 0.35, z, 0.9, 0.7, 0.5, a); S.push(circ(x * 0.99, z * 0.99, 0.55, 1)); }
  // past the gate: a grey garden, quiet, everything the colour of ash (seen through the gate when it opens)
  for (let k = 0; k < 12; k++) { const a = R() * 6.283, r = 4 + R() * 10; B.sph(won ? '#8a8aa8' : '#6a6a72', Math.sin(a) * r, 0.3, AR + 12 + Math.cos(a) * r * 0.6, 0.6 + R() * 0.8, 0.5, 8); }
  for (let k = 0; k < 4; k++) cherry(B, -10 + k * 6.6 + R(), AR + 14 + R() * 4, 0.8, R);
  Z.floors.push(rect(-4, AR - 1, 4, AR + 3)); // where Wasuremon stands, and the way through once it opens
  for (const x of [-6.2, 6.2]) { stoneLantern(B, x, AR - 1.4, lights, 1.0); S.push(circ(x, AR - 1.4, 0.4, 2)); }
  torii(B, 0, -AR - 1.2, 0, 1.0); S.push(circ(-1.6, -AR - 1.2, 0.25, 4), circ(1.6, -AR - 1.2, 0.25, 4));
  cloudSea(B, -20, 14, 80, 30, '#22243a', '#1a1c30', R);
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, d = 70 + R() * 45; farPeak(B, Math.cos(a) * d, -70 - R() * 20, Math.sin(a) * d, 14 + R() * 12, 46 + R() * 30, k + 330, '#14142a', '#4a4a6a', '#1e1e30', 0.5); }
  // the old moon, the real one, hanging huge and close behind
  B.cyl('#f0f0f8', -30, 40, -120, 34, 0.5, 64, { emissive: '#9a9ab8' }); lights.push([-30, 40, -110, '#dfe6ff', 8, 0]);
  Z.exits.push({ x0: -1.8, z0: -AR - 2.8, x1: 1.8, z1: -AR - 2.0, to: 'michi', at: [0, C22S.rad + 1.6, Math.PI], c22at: 4, flag: 'c22boss' });
  Z.gates.push({ flag: 'c22boss', x: 0, z: -AR - 0.2, hw: 1.9, hd: 0.4, h: 2.6, style: 'seal' });
  if (won) Z.npcs.push({ id: 'tora22b', kind: 'tora', name: 'Tora-Sen', x: -2.4, z: 4.6, yaw: Math.PI }, { id: 'jijo22', kind: 'jijo', name: 'Master Jijo', x: 2.4, z: 4.8, yaw: Math.PI }, { id: 'sen22', kind: 'sen', name: 'Old Master Sen', x: 4.4, z: 3.4, yaw: Math.PI });
  Z.static = B; Z.glows = lights;
  return Z;
}

export const ZONES = { village, mistwood, rooftops, peak, pass, cliffs, summit, falls, mirror, moon, fields, observatory, skybridge, inkvale, echoes, kseal, snowpath, frostcave, aurora, steps, sasanami, heronlake, teahouse, cloudroof, kitecliffs, galepeak, shiose, seabed, bellhall, kamibi, foxtower, archive, bellstair, tomoshi, lamproom, narushima, raijinden, harusono, ichiboku, chochinmaru, tomo, kagamijima, kagaminoma, saihate, ishigane, tsukikage, tsukiniwa, hajimari, michi, tsukiura };
