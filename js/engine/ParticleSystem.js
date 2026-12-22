// Havuzlanmış parçacıklar: iki Points bulutu (normal/ışıyan) + InstancedMesh kıymıklar + zemin lekeleri + dünya yazıları.
import * as THREE from 'three';
import { Tex, FONT } from '../world/TextureFactory.js';

const rnd = (a = 1) => (Math.random() - .5) * 2 * a;

class Cloud {
  constructor(n, additive) {
    this.n = n; this.i = 0; this.live = 0;
    const g = this.geo = new THREE.BufferGeometry();
    this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aSize', new THREE.BufferAttribute(this.s, 1));
    this.d = Array.from({ length: n }, () => ({ life: 0 }));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: Tex.glow() }, px: { value: 700 } },
      vertexShader: 'attribute vec4 aColor; attribute float aSize; varying vec4 vC; uniform float px; void main(){ vC=aColor; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=min(320.,aSize*px/max(.1,-m.z)); gl_Position=projectionMatrix*m; }',
      fragmentShader: `varying vec4 vC; uniform sampler2D map; void main(){ float a=texture2D(map,gl_PointCoord).a*vC.a; if(a<.004) discard; gl_FragColor=vec4(vC.rgb*${additive ? '1.7' : '1.'},a); }`,
    });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.col = new THREE.Color();
  }
  emit(x, y, z, o) {
    const d = this.d[this.i]; const i = this.i; this.i = (this.i + 1) % this.n;
    this.col.set(o.color); Object.assign(d, { life: o.life, max: o.life, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0, drag: o.drag || 0, size: o.size, grow: o.grow || 0, a: o.a ?? 1 });
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.c[i * 4] = this.col.r; this.c[i * 4 + 1] = this.col.g; this.c[i * 4 + 2] = this.col.b;
  }
  update(dt) {
    this.live = 0;
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i]; if (d.life <= 0) { this.c[i * 4 + 3] = 0; this.s[i] = 0; continue; }
      this.live++; d.life -= dt; const k = Math.max(0, d.life / d.max), f = Math.exp(-d.drag * dt);
      d.vx *= f; d.vy = d.vy * f - d.g * dt; d.vz *= f; d.size += d.grow * dt;
      this.p[i * 3] += d.vx * dt; this.p[i * 3 + 1] = Math.max(.02, this.p[i * 3 + 1] + d.vy * dt); this.p[i * 3 + 2] += d.vz * dt;
      this.s[i] = d.size; this.c[i * 4 + 3] = d.a * Math.min(1, k * 1.6);
    }
    for (const a of ['position', 'aColor', 'aSize']) this.geo.attributes[a].needsUpdate = true;
  }
  clear() { this.d.forEach(d => d.life = 0); this.update(0); }
}

// Kıymıklar: cam, porselen, krema, konfeti...
class Shards {
  constructor(n, geo, mat) {
    this.n = n; this.i = 0; this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.castShadow = true; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.d = Array.from({ length: n }, () => ({ life: 0 })); this.o = new THREE.Object3D(); this.c = new THREE.Color();
    this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, this.o.matrix); this.m.setColorAt(i, this.c); }
  }
  emit(x, y, z, vx, vy, vz, size, color, kind, life) {
    const i = this.i; this.i = (this.i + 1) % this.n;
    Object.assign(this.d[i], { x, y, z, vx, vy, vz, size, kind, life, rx: Math.random() * 6, ry: Math.random() * 6, rz: 0, wx: rnd(12), wy: rnd(12), sx: .6 + Math.random() * .8, sz: .6 + Math.random() * .8, bounced: 0, ph: Math.random() * 6 });
    this.m.setColorAt(i, this.c.set(color)); this.m.instanceColor.needsUpdate = true;
  }
  update(dt, t) {
    let any = false;
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i]; if (d.life <= 0) { if (!d.dead) { this.o.scale.setScalar(0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); d.dead = true; any = true; } continue; }
      any = true; d.dead = false; d.life -= dt;
      if (d.kind === 'confetti') { const f = Math.exp(-2.2 * dt); d.vx = d.vx * f + Math.sin(t * 3 + d.ph) * 1.3 * dt; d.vz *= f; d.vy = Math.max(d.vy * f - 5 * dt, -1.5); }
      else if (d.kind === 'snow') { const f = Math.exp(-1.6 * dt); d.vx *= f; d.vz *= f; d.vy = Math.max(d.vy - 4 * dt, -.7); }
      else d.vy -= 13 * dt;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.rx += d.wx * dt; d.ry += d.wy * dt;
      const fl = d.size * .3;
      if (d.y < fl) { d.y = fl; const b = d.kind === 'blob' || d.kind === 'drop' || d.kind === 'confetti' || d.kind === 'snow' ? 0 : d.kind === 'metal' ? .5 : .34; d.vy = Math.abs(d.vy) > .8 ? -d.vy * b : 0; d.vx *= .55; d.vz *= .55; d.wx *= .4; d.wy *= .4; if (d.kind === 'drop' && !d.bounced) d.life = Math.min(d.life, .8); d.bounced = 1; }
      const k = Math.min(1, d.life * 2.5), s = d.size * k, flat = d.bounced && (d.kind === 'blob' || d.kind === 'drop');
      this.o.position.set(d.x, d.y, d.z);
      if (flat) { this.o.rotation.set(0, d.ry, 0); this.o.scale.set(s * 1.5, s * .3, s * 1.5); } else { this.o.rotation.set(d.rx, d.ry, 0); const thin = d.kind === 'glass' || d.kind === 'shard' ? .25 : d.kind === 'confetti' ? .08 : 1; this.o.scale.set(s * d.sx, s * thin, s * d.sz); }
      this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix);
    }
    this.m.visible = any; if (any) this.m.instanceMatrix.needsUpdate = true;
  }
  clear() { this.d.forEach(d => d.life = 0); this.update(0, 0); }
}

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene; this.quality = 1; this.t = 0;
    this.soft = new Cloud(700, false); this.add = new Cloud(900, true);
    this.hard = new Shards(420, new THREE.TetrahedronGeometry(1.1), new THREE.MeshStandardMaterial({ roughness: .18, metalness: .25 }));
    this.round = new Shards(360, new THREE.SphereGeometry(.7, 8, 6), new THREE.MeshStandardMaterial({ roughness: .35 }));
    this.conf = new Shards(420, new THREE.BoxGeometry(1, 1, 1.5), new THREE.MeshStandardMaterial({ roughness: .5, side: THREE.DoubleSide }));
    scene.add(this.soft.mesh, this.add.mesh, this.hard.m, this.round.m, this.conf.m);
    // Zemin lekeleri (çay, su, krema)
    this.stains = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({ transparent: true, roughness: .08, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.x = -Math.PI / 2; m.visible = false; m.userData.life = 0; scene.add(m); return m; }); this.si = 0;
    this.texts = [];
  }
  setPixelScale(h, fov) { const px = h / (2 * Math.tan(fov * Math.PI / 360)); this.soft.mat.uniforms.px.value = this.add.mat.uniforms.px.value = px; }
  n(k) { return Math.max(1, Math.round(k * this.quality)); }

  shards(pos, list, vel = { x: 0, z: 0 }, spread = .3) {
    for (const [color, count, size, speed, kind] of list) for (let i = 0, n = this.n(count); i < n; i++) {
      const a = Math.random() * 6.283, v = speed * (.3 + Math.random() * .8), sys = kind === 'blob' || kind === 'drop' || kind === 'snow' ? this.round : this.hard;
      sys.emit(pos.x + rnd(spread), Math.max(.1, pos.y + rnd(spread)), pos.z + rnd(spread), Math.cos(a) * v + vel.x * .35, 1.2 + Math.random() * speed * 1.1, Math.sin(a) * v + vel.z * .35, size * (.6 + Math.random() * .9), color, kind, 2 + Math.random() * 2.4);
    }
  }
  dust(pos, color = '#cbb79b', n = 8, s = .5, sp = 1.2) { for (let i = 0; i < this.n(n); i++) this.soft.emit(pos.x + rnd(.25), pos.y + .1 + Math.random() * .15, pos.z + rnd(.25), { color, life: .5 + Math.random() * .5, vx: rnd(sp), vy: .3 + Math.random() * .8, vz: rnd(sp), drag: 2.5, size: s * (.5 + Math.random() * .6), grow: .9, a: .38 }); }
  sparkle(pos, color = '#ffd35c', n = 30, sp = 4, size = .16) { for (let i = 0; i < this.n(n); i++) { const a = Math.random() * 6.28, e = Math.random() * 3.14 - 1; this.add.emit(pos.x, pos.y, pos.z, { color, life: .5 + Math.random() * .7, vx: Math.cos(a) * Math.cos(e) * sp * Math.random(), vy: Math.sin(e) * sp * .8 + 1.4, vz: Math.sin(a) * Math.cos(e) * sp * Math.random(), g: 5, drag: 1, size: size * (.5 + Math.random()) }); } }
  splash(pos, color, n = 30, sp = 3) { for (let i = 0; i < this.n(n); i++) { const a = Math.random() * 6.28, v = Math.random() * sp; this.soft.emit(pos.x, pos.y + .1, pos.z, { color, life: .5 + Math.random() * .5, vx: Math.cos(a) * v, vy: 1.5 + Math.random() * sp, vz: Math.sin(a) * v, g: 11, size: .1 + Math.random() * .16, a: .85 }); } }
  confetti(pos, n = 90, up = 7, w = 3) { const C = ['#ff4d6d', '#ffd23f', '#3ddc97', '#4cc9f0', '#ff8a1f', '#f8f9fa']; for (let i = 0; i < this.n(n); i++) this.conf.emit(pos.x + rnd(.4), pos.y, pos.z + rnd(.4), rnd(w), up * (.4 + Math.random() * .7), rnd(w), .09 + Math.random() * .07, C[i % 6], 'confetti', 3.5 + Math.random() * 2.5); }
  stain(pos, color, r = 1) { const m = this.stains[this.si++ % this.stains.length]; m.material.color.set(color); m.position.set(pos.x, .012 + (this.si % 10) * .001, pos.z); m.userData.life = 9; m.userData.r = r; m.userData.t = 0; m.visible = true; m.rotation.z = Math.random() * 6; }
  // Dünya-uzayı komik yazı
  text(str, pos, o = {}) {
    if (this.texts.length > 7) this._killText(this.texts[0]);
    const c = document.createElement('canvas'), g = c.getContext('2d'), fs = 84, f = `${fs}px ${FONT}`; g.font = f; c.width = Math.ceil(g.measureText(str).width) + 44; c.height = 130;
    g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = '#14213d'; g.strokeText(str, c.width / 2, 66); g.fillStyle = o.color || '#fff'; g.fillText(str, c.width / 2, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 50;
    const h = o.size || .5; s.userData = { life: o.life || 1.5, max: o.life || 1.5, h, w: h * c.width / c.height, vy: o.vy ?? .9 }; s.position.set(pos.x, pos.y, pos.z); this.scene.add(s); this.texts.push(s); return s;
  }
  _killText(s) { s.removeFromParent(); s.material.map.dispose(); s.material.dispose(); this.texts.splice(this.texts.indexOf(s), 1); }

  update(dt) {
    this.t += dt; this.soft.update(dt); this.add.update(dt); this.hard.update(dt, this.t); this.round.update(dt, this.t); this.conf.update(dt, this.t);
    for (const m of this.stains) if (m.visible) { const u = m.userData; u.t += dt; u.life -= dt; const s = u.r * (1 - Math.exp(-u.t * 6)); m.scale.set(s, s * .82, 1); m.material.opacity = Math.min(.8, u.life * .4); if (u.life <= 0) m.visible = false; }
    for (let i = this.texts.length - 1; i >= 0; i--) { const s = this.texts[i], u = s.userData; u.life -= dt; const a = u.max - u.life, pop = a < .16 ? a / .16 * 1.25 : 1 + Math.max(0, .25 - (a - .16) * 1.6); s.scale.set(u.w * pop, u.h * pop, 1); s.position.y += u.vy * dt; s.material.opacity = Math.min(1, u.life * 3); if (u.life <= 0) this._killText(s); }
  }
  clear() { for (const c of [this.soft, this.add, this.hard, this.round, this.conf]) c.clear(); this.stains.forEach(m => m.visible = false); while (this.texts.length) this._killText(this.texts[0]); }
}
