// Oyuncu ve kule için analitik çarpışma (daire ↔ döndürülmüş kutu/daire).
// Şekil: { x, z, y0, y1, hx, hz, rot } veya { x, z, y0, y1, r }; hareketliler için vx, vz ve onHit eklenebilir.
export class CollisionManager {
  constructor(physics) { this.physics = physics; this.chunks = []; this.dynamic = []; }
  clear() { this.chunks.length = 0; this.dynamic.length = 0; }
  addChunk(c) { c._cols = c.shapes.map(s => this.physics.addStatic(s)); this.chunks.push(c); }
  removeChunk(c) { c._cols?.forEach(k => this.physics.removeStatic(k)); c._cols = null; const i = this.chunks.indexOf(c); if (i >= 0) this.chunks.splice(i, 1); }
  *near(z, m = 2) { for (const c of this.chunks) if (z < c.z0 + m && z > c.z1 - m) yield c; }

  static test(s, x, z, r) { // iç içe geçme varsa {nx,nz,d}
    if (s.r !== undefined) { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), R = s.r + r; if (d >= R) return null; return d > 1e-5 ? { nx: dx / d, nz: dz / d, d: R - d } : { nx: 0, nz: 1, d: R }; }
    const c = Math.cos(s.rot || 0), n = Math.sin(s.rot || 0), dx = x - s.x, dz = z - s.z;
    const lx = dx * c - dz * n, lz = dx * n + dz * c;
    const qx = Math.max(-s.hx, Math.min(s.hx, lx)), qz = Math.max(-s.hz, Math.min(s.hz, lz));
    let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), pen;
    if (d >= r) return null;
    if (d > 1e-5) { ex /= d; ez /= d; pen = r - d; }
    else { const px = s.hx - Math.abs(lx), pz = s.hz - Math.abs(lz); if (px < pz) { ex = Math.sign(lx) || 1; ez = 0; pen = px + r; } else { ex = 0; ez = Math.sign(lz) || 1; pen = pz + r; } }
    return { nx: ex * c + ez * n, nz: -ex * n + ez * c, d: pen };
  }
  // Zemin yüksekliği: boşluk (havuz/çukur) varsa ve altında platform yoksa -Infinity
  ground(x, z, y, step = .34) {
    let g = 0;
    for (const c of this.near(z)) {
      for (const v of c.voids) if (x > v.x0 && x < v.x1 && z > v.z0 && z < v.z1) g = Math.min(g, -9);
    }
    for (const c of this.near(z)) for (const s of c.shapes) if (s.top && s.y1 <= y + step && s.y1 > g && CollisionManager.test(s, x, z, .12)) g = s.y1;
    return g;
  }
  resolve(p, radius, height, onHit) {
    const y0 = p.pos.y + .06, y1 = p.pos.y + height;
    for (let it = 0; it < 2; it++) {
      for (const c of this.near(p.pos.z)) for (const s of c.shapes) this._one(s, p, radius, y0, y1, onHit);
      for (const s of this.dynamic) if (!s.off) this._one(s, p, radius, y0, y1, onHit);
    }
  }
  _one(s, p, r, y0, y1, onHit) {
    if (y1 < s.y0 || y0 > s.y1 - (s.top ? .3 : 0)) return;
    const h = CollisionManager.test(s, p.pos.x, p.pos.z, r); if (!h) return;
    if (!s.ghost) {
      p.pos.x += h.nx * h.d; p.pos.z += h.nz * h.d;
      const vn = (p.vel.x - (s.vx || 0)) * h.nx + (p.vel.z - (s.vz || 0)) * h.nz;
      if (vn < 0) { p.vel.x -= vn * h.nx; p.vel.z -= vn * h.nz; }
      onHit(s, h, -vn);
    } else onHit(s, h, 0);
  }
  // Kulenin bir eşyası duvara/sütuna değiyor mu?
  itemHit(x, y, z, r) {
    for (const c of this.near(z)) for (const s of c.shapes) { if (y < s.y0 || y > s.y1) continue; const h = CollisionManager.test(s, x, z, r); if (h) return h; }
    return null;
  }
}
