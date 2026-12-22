// Ortak geometri/materyal kütüphanesi ve statik birleştirme (draw call azaltma).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Tex } from './TextureFactory.js';

const geos = new Map(), mats = new Map();
const cg = (k, f) => { let g = geos.get(k); if (!g) { g = f(); g.userData.shared = true; geos.set(k, g); } return g; };

export const G = {
  box: (w, h, d, r = 0.04) => { const m = Math.min(w, h, d); r = Math.min(r, m * 0.45); return cg(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r)); },
  bx: (w, h, d) => cg(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  cyl: (a, b, h, s = 24, open = false) => cg(`c${a},${b},${h},${s},${open}`, () => new THREE.CylinderGeometry(a, b, h, s, 1, open)),
  sph: (r, s = 24, t = 16) => cg(`s${r},${s},${t}`, () => new THREE.SphereGeometry(r, s, t)),
  hemi: (r, s = 24, t = 12, f = 0.5) => cg(`h${r},${s},${t},${f}`, () => new THREE.SphereGeometry(r, s, t, 0, Math.PI * 2, 0, Math.PI * f)),
  cone: (r, h, s = 20) => cg(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s)),
  tor: (r, t, s = 10, n = 32, a = Math.PI * 2) => cg(`t${r},${t},${s},${n},${a}`, () => new THREE.TorusGeometry(r, t, s, n, a)),
  cap: (r, l, s = 12) => cg(`p${r},${l},${s}`, () => new THREE.CapsuleGeometry(r, l, 6, s)),
  pl: (w, h) => cg(`q${w},${h}`, () => new THREE.PlaneGeometry(w, h)),
  oct: (r) => cg(`o${r}`, () => new THREE.OctahedronGeometry(r)),
  ico: (r, d = 0) => cg(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d)),
  ring: (a, b, s = 40) => cg(`r${a},${b},${s}`, () => new THREE.RingGeometry(a, b, s)),
  circ: (r, s = 40) => cg(`d${r},${s}`, () => new THREE.CircleGeometry(r, s)),
  lathe: (key, pts, s = 32) => cg('l' + key, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s)),
  tube: (key, pts, r, seg = 32, rs = 8) => cg('u' + key, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rs)),
  custom: cg,
};

// M('#ff0000', {r: pürüz, m: metal, e: emissive, ei: güç, map, o: opaklık, uv: dünya ölçeği})
export function M(color, o = {}) {
  const key = color + '|' + Object.entries(o).map(([k, v]) => k + ':' + (v?.uuid || v)).join(',');
  let m = mats.get(key); if (m) return m;
  m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.map) m.map = o.map;
  if (o.e) { m.emissive = new THREE.Color(o.e); m.emissiveIntensity = o.ei ?? 1; if (o.emap) m.emissiveMap = o.emap; }
  if (o.o !== undefined) { m.transparent = true; m.opacity = o.o; m.depthWrite = o.dw ?? false; m.userData.noCast = true; }
  if (o.ds) m.side = THREE.DoubleSide;
  if (o.env !== undefined) m.envMapIntensity = o.env;
  if (o.flat) m.flatShading = true;
  if (o.uv) m.userData.uv = o.uv;
  if (o.nc) m.userData.noCast = true;
  m.userData.shared = true; mats.set(key, m); return m;
}
// Işıktan etkilenmeyen parlak yüzey (bloom'a girer)
export function Glow(color, k = 2, o = 1) {
  const key = `glow${color}${k}${o}`; let m = mats.get(key); if (m) return m;
  m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), fog: false });
  if (o < 1) { m.transparent = true; m.opacity = o; m.depthWrite = false; m.blending = THREE.AdditiveBlending; }
  m.userData.noCast = true; m.userData.shared = true; mats.set(key, m); return m;
}
export function Decal(map, color = '#fff', o = 1, add = false) {
  const key = `dec${map.uuid}${color}${o}${add}`; let m = mats.get(key); if (m) return m;
  m = new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  if (add) { m.blending = THREE.AdditiveBlending; m.fog = false; }
  m.userData.noCast = true; m.userData.shared = true; mats.set(key, m); return m;
}

export const gold = () => M('#f0b53a', { r: 0.22, m: 1 });
export const chrome = () => M('#cfd8e3', { r: 0.18, m: 1 });
export const glass = (c = '#d8f1ff', o = 0.28) => M(c, { r: 0.04, m: 0.1, o, env: 1.8 });

export function mesh(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  if (Array.isArray(s)) m.scale.set(...s); else if (s !== 1) m.scale.setScalar(s);
  m.castShadow = !mat.userData.noCast; m.receiveShadow = !mat.transparent;
  return m;
}
export const group = (...c) => { const g = new THREE.Group(); if (c.length) g.add(...c); return g; };
export const at = (o, x = 0, y = 0, z = 0, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; if (s !== 1) o.scale.setScalar(s); return o; };
// Bu alt ağacı birleştirmeye katma (animasyonlu parça)
export const dyn = (o) => { o.userData.dyn = true; return o; };

export function glowSprite(color, size, o = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow(), color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size); return s;
}

const _n = new THREE.Vector3();
function worldUV(g, s) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    _n.fromBufferAttribute(n, i); const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay >= ax && ay >= az) uv.setXY(i, x / s, -z / s); else if (ax >= az) uv.setXY(i, z / s, y / s); else uv.setXY(i, x / s, y / s);
  }
}
function flip(g) { // ayna ölçekli parçalarda yüz yönünü düzelt
  for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], n = a.itemSize, r = a.array; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < n; c++) { const t = r[(i + 1) * n + c]; r[(i + 1) * n + c] = r[(i + 2) * n + c]; r[(i + 2) * n + c] = t; } }
}
// Grubu materyal başına tek mesh'e indir. userData.dyn alt ağaçları olduğu gibi korunur.
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map(), keep = [];
  (function walk(o) {
    if (o !== root && (o.userData.dyn || o.isInstancedMesh || o.isSprite || o.isLight || o.isPoints)) { keep.push(o); return; }
    if (o.isMesh) {
      const k = o.material.uuid + (o.castShadow ? 1 : 0); let b = buckets.get(k); if (!b) buckets.set(k, b = { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, order: o.renderOrder, geos: [] });
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
      const mx = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(mx); if (mx.determinant() < 0) flip(g);
      if (o.material.userData.uv) worldUV(g, o.material.userData.uv);
      g.userData = {}; b.geos.push(g);
    }
    o.children.forEach(walk);
  })(root);
  const out = new THREE.Group();
  for (const b of buckets.values()) {
    const g = b.geos.length > 1 ? mergeGeometries(b.geos) : b.geos[0]; if (b.geos.length > 1) b.geos.forEach(x => x.dispose());
    const m = new THREE.Mesh(g, b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; m.renderOrder = b.order; out.add(m);
  }
  for (const k of keep) { const mx = new THREE.Matrix4().multiplyMatrices(inv, k.matrixWorld); k.removeFromParent(); mx.decompose(k.position, k.quaternion, k.scale); out.add(k); }
  return out;
}
export function disposeTree(o) {
  o.removeFromParent();
  o.traverse(c => {
    if (c.geometry && !c.geometry.userData.shared && !c.isSprite) c.geometry.dispose();
    if (c.isInstancedMesh) c.dispose();
    if (c.material && !c.material.userData.shared) { if (c.material.userData.ownMap) c.material.map?.dispose(); c.material.dispose(); }
  });
}
