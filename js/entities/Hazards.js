// Engeller. Kural: her tehlike önce haber verir (ses, ışık, titreme, şerit), sonra vurur.
import * as THREE from 'three';
import { G, M, Glow, Decal, mesh, group, at, bake, dyn, gold, chrome, disposeTree } from '../world/Kit.js';
import { contact, floorGlow, lightCone } from '../world/Props.js';
import { Tex } from '../world/TextureFactory.js';

const P = Math.PI, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sm = THREE.MathUtils.smoothstep;
const ownBasic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });

class Hazard {
  constructor(x, z) { this.group = group(); this.group.position.set(x, 0, z); this.x = x; this.z = z; this.shapes = []; this.cool = 0; this.t = 0; }
  shape(o) { const s = { x: this.x, z: this.z, y0: 0, y1: 2, ...o }; s.onHit = (h, v) => this.onHit?.(h, v, s); this.shapes.push(s); return s; }
  tick(dt, w) { this.t += dt; this.cool -= dt; this.w = w; this.update(dt, w); }
  hit(dx, dz, power, cause, o = {}) { if (this.cool > 0) return false; this.cool = o.cool || 1.2; const l = Math.hypot(dx, dz) || 1; this.w.bump({ dx: dx / l, dz: dz / l, power, cause, ...o }); return true; }
  dist(w) { return Math.hypot(w.player.pos.x - this.x, w.player.pos.z - this.z); }
  dispose() { this.shapes.length = 0; disposeTree(this.group); }
}
const bang = () => { // kafanın üstünde beliren ünlem
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.label('!', { w: 128, h: 128, bg: null, fg: '#ff3b30', border: null, size: 128 }), transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(.7); s.visible = false; return s;
};
const laneDecal = (w, d) => { const m = mesh(G.pl(1, 1), new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 0, .02, 0, -P / 2); m.scale.set(w, d, 1); m.castShadow = false; return m; };

// ——— Kızgın robot süpürge ———
export class Vacuum extends Hazard {
  constructor(o) {
    super(o.x || 0, o.z); this.o = { range: 3.6, mini: false, phase: 0, ...o }; const k = this.k = o.mini ? .72 : 1, body = o.mini ? '#5cc8ff' : '#e63946'; this.t = this.o.phase;
    const s = group(mesh(G.cyl(.5, .54, .2, 34), M('#2b2f45', { r: .35 }), 0, .17, 0), mesh(G.cyl(.46, .5, .08, 34), M(body, { r: .25 }), 0, .3, 0), mesh(G.tor(.5, .035, 8, 36), M('#f1f4ff', { r: .3 }), 0, .2, 0, P / 2), mesh(G.cyl(.12, .12, .03, 20), chrome(), 0, .35, -.18), mesh(G.box(.7, .1, .1, .04), M('#111', { r: .5 }), 0, .15, .47));
    for (const q of [1, -1]) s.add(mesh(G.sph(.145, 20, 16), M('#fff', { r: .15 }), .16 * q, .44, .2));
    const v = this.v = bake(s); this.pup = [1, -1].map(q => { const p = dyn(mesh(G.sph(.066, 14, 10), M('#120c0c', { r: .1 }), .16 * q, .45, .32, 0, 0, 0, [1, 1, .5])); v.add(p); return p; });
    this.brow = [1, -1].map(q => { const b = mesh(G.box(.25, .065, .07, .025), M('#ff2a1f', { r: .4, e: '#ff2a1f', ei: .5 }), .16 * q, .62, .27, 0, 0, .1 * q); v.add(b); return b; });
    this.brush = [1, -1].map(q => { const b = group(); for (let i = 0; i < 6; i++) b.add(mesh(G.box(.24, .015, .03, .005), M('#ffd23f', { r: .8 }), Math.cos(i * P / 3) * .11, 0, -Math.sin(i * P / 3) * .11, 0, i * P / 3)); b.position.set(.42 * q, .05, .32); v.add(b); return b; });
    this.scan = mesh(G.custom('scan', () => new THREE.CircleGeometry(1, 24, -P / 2 - .42, .84)), ownBasic('#ff2a1f', { transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 0, .03, .3, -P / 2); this.scan.castShadow = false; this.scan.scale.setScalar(3); v.add(this.scan);
    this.bang = bang(); this.bang.position.y = 1.25; this.group.add(contact(.75 * k), v, this.bang); v.scale.setScalar(k);
    this.s = this.shape({ r: .5 * k, y1: .42 * k }); this.state = 'patrol'; this.st = 0; this.dir = 1; this.yaw = P / 2; this.vx = 0; this.vz = 0; this.home = o.z;
  }
  update(dt, w) {
    const o = this.o, d = this.dist(w), px = w.player.pos.x, pz = w.player.pos.z; this.st += dt; let tx = 0, tz = 0;
    if (this.state === 'patrol') {
      if (o.mini) { const a = this.t * 1.15; this.x = (o.x || 0) + Math.sin(a) * o.range; tx = Math.cos(a) * o.range * 1.15; this.vx = tx; this.vz = 0; }
      else { if (Math.abs(this.x - (o.x || 0)) > o.range) this.dir = -Math.sign(this.x - (o.x || 0)); tx = this.dir * 2.1; tz = clamp(this.home - this.z, -1, 1) * 1.6; }
      if (!o.mini && d < 6.5 && this.st > 1.2) { this.state = 'alert'; this.st = 0; w.sfx('robotAlert', this.x, this.z); }
    } else if (this.state === 'alert') { this.yaw = turn(this.yaw, Math.atan2(px - this.x, pz - this.z), 9, dt); if (this.st > .7) { this.state = 'charge'; this.st = 0; const l = d || 1; this.cx = (px - this.x) / l; this.cz = (pz - this.z) / l; w.sfx('robotCharge', this.x, this.z); } }
    else if (this.state === 'charge') { tx = this.cx * 6.6; tz = this.cz * 6.6; if (this.st > .95 || Math.abs(this.x) > (o.lim || 5.1) - .1) { this.state = 'dizzy'; this.st = 0; } }
    else if (this.st > 2) { this.state = 'patrol'; this.st = 0; }
    if (!o.mini) { const k = 1 - Math.exp(-(this.state === 'charge' ? 9 : 6) * dt); this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k; this.x += this.vx * dt; this.z += this.vz * dt; this.x = clamp(this.x, -(o.lim || 5.1), o.lim || 5.1); }
    if (Math.hypot(this.vx, this.vz) > .4 && this.state !== 'alert') this.yaw = turn(this.yaw, Math.atan2(this.vx, this.vz), 8, dt);
    const g = this.group, hot = this.state === 'alert' || this.state === 'charge', dz = this.state === 'dizzy';
    g.position.set(this.x + (this.state === 'alert' ? Math.sin(this.t * 60) * .025 : 0), 0, this.z); this.v.rotation.y = this.yaw + (dz ? Math.sin(this.st * 7) * .5 : 0); this.v.rotation.z = dz ? Math.sin(this.st * 11) * .07 : 0; this.v.position.y = Math.abs(Math.sin(this.t * 14)) * .012;
    this.brush.forEach((b, i) => b.rotation.y += dt * (hot ? 30 : 12) * (i ? -1 : 1)); this.brow.forEach((b, i) => { b.rotation.z = lerp(b.rotation.z, (hot ? .55 : o.mini ? -.15 : .22) * (i ? -1 : 1), 12 * dt); b.position.y = lerp(b.position.y, hot ? .575 : .63, 12 * dt); });
    this.pup.forEach((p, i) => { p.position.x = .16 * (i ? -1 : 1) + (dz ? Math.cos(this.st * 14 + i * 3) * .05 : Math.sin(this.t * 5 + i) * .012); p.position.y = .45 + (dz ? Math.sin(this.st * 14 + i * 3) * .05 : 0); });
    this.scan.material.opacity = hot ? .42 + Math.sin(this.t * 40) * .16 : .15 + Math.sin(this.t * 4) * .05; this.scan.rotation.z = Math.sin(this.t * 2.4) * .35; this.bang.visible = this.state === 'alert'; if (this.bang.visible) this.bang.position.y = 1.25 + Math.abs(Math.sin(this.t * 12)) * .15;
    Object.assign(this.s, { x: this.x, z: this.z, vx: this.vx, vz: this.vz }); if (hot) w.danger(clamp(1 - d / 6, 0, 1)); else if (d < 2.5) w.danger(.25);
  }
  onHit(h) { const sp = Math.hypot(this.vx, this.vz); if (this.hit(h.nx + this.vx * .12, h.nz + this.vz * .12, (this.state === 'charge' ? 3.6 : 2.1) * this.k, 'robot', { sfx: 'robotHit' }) && sp > 3) { this.state = 'dizzy'; this.st = 0; this.vx *= -.3; this.vz *= -.3; } }
}

// ——— Şişman yaramaz kedi ———
export class Cat extends Hazard {
  constructor(o) {
    super(0, o.z); this.side = o.side || 1; this.state = 'wait'; this.st = 0; this.W = o.W || 6.4; const or = M('#ff9233', { r: .85 }), dk = M('#c9581a', { r: .85 }), cr = M('#ffe9cf', { r: .9 });
    const b = group(mesh(G.sph(.42, 26, 18), or, 0, .5, 0, 0, 0, 0, [.95, .92, 1.25]), mesh(G.sph(.34, 20, 14), cr, 0, .4, .1, 0, 0, 0, [.9, .85, 1.25])); for (let i = 0; i < 4; i++) b.add(mesh(G.tor(.385, .028, 6, 26, P), dk, 0, .5, -.34 + i * .2, 0, 0, 0, [.98 - Math.abs(i - 1.5) * .06, .98 - Math.abs(i - 1.5) * .06, 1.3]));
    const hd = group(mesh(G.sph(.29, 24, 18), or, 0, 0, 0, 0, 0, 0, [1.12, .95, .95]), mesh(G.sph(.12, 14, 10), cr, .075, -.08, .23), mesh(G.sph(.12, 14, 10), cr, -.075, -.08, .23), mesh(G.sph(.036, 10, 8), M('#ff6f8a', { r: .4 }), 0, -.015, .325)); for (const s of [1, -1]) { hd.add(mesh(G.cone(.11, .2, 4), or, .18 * s, .27, 0, 0, .78, -.2 * s), mesh(G.cone(.06, .12, 4), M('#ff9fb0'), .18 * s, .26, .045, 0, .78, -.2 * s), mesh(G.sph(.07, 16, 12), Glow('#c8ff3d', 1.5), .115 * s, .07, .235, 0, 0, 0, [1, 1.1, .5]), mesh(G.box(.018, .1, .02, .006), M('#111'), .115 * s, .07, .272)); for (let i = 0; i < 3; i++) hd.add(mesh(G.cyl(.004, .004, .3, 4), M('#fff'), .25 * s, -.08 + i * .03, .24, 0, .3 * s, P / 2 + (i - 1) * .2 * s)); } for (let i = 0; i < 3; i++) hd.add(mesh(G.box(.035, .035, .13, .012), dk, (i - 1) * .08, .25, .07, .5));
    this.v = group(bake(b)); this.head = bake(hd); this.head.position.set(0, .82, .46); this.v.add(this.head); this.legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, c]) => { const l = group(mesh(G.cap(.085, .16, 10), or, 0, -.1, 0), mesh(G.sph(.095, 12, 8), cr, 0, -.21, .03, 0, 0, 0, [1, .6, 1.2])); l.position.set(.2 * a, .28, .3 * c); this.v.add(l); return l; });
    this.tail = []; let p = this.v; for (let i = 0; i < 7; i++) { const s = group(mesh(G.sph(.095, 12, 10), i % 2 ? dk : or, 0, .06, 0)); s.position.set(0, i ? .12 : .62, i ? 0 : -.46); p.add(s); this.tail.push(s); p = s; } this.lane = laneDecal(this.W * 2 - 1.8, 1.1); this.group.add(this.v, this.lane, contact(.7)); this.blob = this.group.children[2];
    this.s = this.shape({ r: .5, y1: .85, off: true }); this.park();
  }
  park() { this.cx = this.side * this.W; this.v.position.x = this.cx; this.v.rotation.y = -this.side * P / 2; }
  update(dt, w) {
    this.st += dt; const pz = w.player.pos.z - this.z, near = pz < 8.5 && pz > -1.5, v = this.v, t = this.t; let run = 0;
    if (this.state === 'wait') { this.cx = this.side * this.W; if (near && this.st > 1.1) { this.state = 'warn'; this.st = 0; w.sfx('meow', this.side * 5, this.z); } }
    else if (this.state === 'warn') { this.cx = lerp(this.side * this.W, this.side * (this.W - 1.2), sm(this.st, 0, .35)); if (this.st > .95) { this.state = 'dash'; this.st = 0; w.sfx('catRun', 0, this.z); } }
    else { run = 1; this.cx -= this.side * 9.5 * dt; if (Math.random() < dt * 34) w.fx.dust({ x: this.cx + this.side * .5, y: 0, z: this.z }, '#d8c3a0', 2, .6, .9); if (this.cx * this.side < -this.W) { this.side *= -1; this.state = 'wait'; this.st = -Math.random(); this.park(); } }
    v.position.x = this.cx; this.blob.position.x = this.cx; v.position.y = run ? Math.abs(Math.sin(t * 17)) * .17 : 0; v.rotation.x = run ? Math.sin(t * 17) * .14 : 0; v.scale.y = 1 + (this.state === 'warn' ? Math.sin(t * 24) * .035 - .06 : Math.sin(t * 2.4) * .02); this.lane.material.opacity = this.state === 'warn' ? .2 + .18 * Math.sin(t * 22) : this.state === 'dash' ? .14 : 0;
    this.tail.forEach((s, i) => { s.rotation.x = i ? -.06 + Math.sin(t * 3.2 - i * .5) * .1 : -.5 - run * .5; s.rotation.z = Math.sin(t * (this.state === 'warn' ? 13 : 3.6) - i * .55) * .24; }); this.legs.forEach((l, i) => l.rotation.x = run ? Math.sin(t * 19 + (i > 1 ? 0 : 2.2) + (i % 2) * .4) * 1 : 0); this.head.rotation.z = run ? 0 : Math.sin(t * 1.4) * .12;
    Object.assign(this.s, { x: this.cx, off: this.state === 'wait', vx: run * -this.side * 9.5 }); if (this.state !== 'wait') w.danger(clamp(1 - Math.abs(pz) / 5, 0, .8));
  }
  onHit() { if (this.state !== 'wait') this.hit(-this.side, (this.w.player.pos.z - this.z) * .6, 4, 'cat', { sfx: 'catHit' }); }
}

// ——— Dev endüstriyel vantilatör ———
export class Fan extends Hazard {
  constructor(o) {
    super(o.side * (o.at || 5), o.z); this.side = o.side; this.power = o.power || 1; const y = M('#ffb703', { r: .4 }), dk = M('#2a2f3f', { r: .5, m: .4 }), g = group(contact(1.1), mesh(G.box(1, .16, 1.7, .05), dk, 0, .08, 0), mesh(G.box(.24, .8, .24, .05), dk, 0, .5, 0), mesh(G.tor(1.16, .12, 12, 44), y, 0, 1.7, 0, 0, P / 2), mesh(G.cyl(1.15, 1.15, .4, 40, true), M('#e0a100', { r: .5, ds: true }), .1 * o.side, 1.7, 0, 0, 0, P / 2), mesh(G.cyl(.2, .26, .42, 20), dk, .2 * o.side, 1.7, 0, 0, 0, P / 2));
    for (let i = 0; i < 5; i++) g.add(mesh(G.tor(.26 + i * .21, .012, 6, 36), chrome(), -.12 * o.side, 1.7, 0, 0, P / 2)); for (let i = 0; i < 8; i++) g.add(mesh(G.cyl(.012, .012, 2.24, 6), chrome(), -.12 * o.side, 1.7, 0, i * P / 8)); g.add(mesh(G.pl(.9, .26), Decal(Tex.label('RÜZGÂR 3000', { w: 512, h: 150, size: 80 })), -.505 * o.side, .16, 0, 0, -o.side * P / 2));
    this.body = bake(g); this.rot = group(); for (let i = 0; i < 5; i++) { const b = group(mesh(G.box(.05, .92, .42, .02), M('#e63946', { r: .35 }), 0, .55, 0, 0, .55)); b.rotation.x = i * P * .4; this.rot.add(b); } this.rot.position.set(0, 1.7, 0); this.lamp = mesh(G.sph(.12, 16, 12), ownBasic('#441108'), 0, 3.02, 0); this.lamp.castShadow = false; this.halo = floorGlow('#ff5a1f', 1, .8); this.halo.material = this.halo.material.clone(); this.halo.rotation.set(0, -o.side * P / 2, 0); this.halo.position.set(-.2 * o.side, 3.02, 0);
    this.group.add(this.body, this.rot, this.lamp, this.halo); this.lane = laneDecal(9.6, 3.3); this.lane.position.x = -o.side * 5; this.lane.material.color.set('#7fd8ff'); this.group.add(this.lane);
    this.shape({ hx: .5, hz: 1.2, y1: 3 }); this.state = 'off'; this.st = o.phase || 0; this.v = 0;
  }
  update(dt, w) {
    this.st += dt; const near = Math.abs(w.player.pos.z - this.z) < 16;
    if (this.state === 'off' && this.st > 1.9) { this.state = 'warn'; this.st = 0; if (near) w.sfx('fanWarn', this.x, this.z); } else if (this.state === 'warn' && this.st > 1.05) { this.state = 'on'; this.st = 0; if (near) w.sfx('fan', this.x, this.z); } else if (this.state === 'on' && this.st > 2.5) { this.state = 'off'; this.st = 0; }
    const on = this.state === 'on', wr = this.state === 'warn'; this.v += ((on ? 34 : wr ? 5 : 1) - this.v) * (1 - Math.exp(-3 * dt)); this.rot.rotation.x += this.v * dt; const j = wr ? .035 : on ? .012 : 0; this.body.position.set((Math.random() - .5) * j, 0, (Math.random() - .5) * j);
    const bl = wr ? (Math.sin(this.st * 26) > 0 ? 1 : 0) : on ? 1 : 0; this.lamp.material.color.setRGB(.25 + bl * 3.2, .06 + bl * .75, .03); this.halo.material.opacity = bl * .85; this.lane.material.opacity = wr ? .1 + .08 * Math.sin(this.st * 26) : on ? .1 : 0;
    const f = on ? sm(this.st, 0, .3) * (1 - sm(this.st, 2.2, 2.5)) : 0; if (f > .01 && near) {
      if (Math.random() < dt * 40) w.fx.add.emit(this.x - this.side * .5, .5 + Math.random() * 3, this.z + (Math.random() - .5) * 2.9, { color: '#bfe9ff', life: .8, vx: -this.side * (12 + Math.random() * 5), size: .13 + Math.random() * .1, a: .35 });
      if (Math.random() < dt * 9) w.fx.conf.emit(this.x - this.side * .6, .5 + Math.random() * 2.3, this.z + (Math.random() - .5) * 2, -this.side * (9 + Math.random() * 6), 1 + Math.random() * 2, (Math.random() - .5) * 2, .16, Math.random() < .5 ? '#ffffff' : '#7cc46a', 'confetti', 2.4);
      const dz = Math.abs(w.player.pos.z - this.z), k = f * (1 - sm(dz, 1.5, 2.1)) * this.power; if (k > .01) { w.addWind(-this.side * k); w.danger(.65); }
    }
  }
  onHit(h, v) { if (v > 3) this.hit(h.nx, h.nz, 1.6, 'wall'); }
}

// ——— Sallanan lüks kapılar ———
export class Doors extends Hazard {
  constructor(o) {
    super(0, o.z); this.t = o.phase || 0; const wd = M('#ffffff', { r: .4, map: Tex.wood('door', '#7a3b1c', '#250d04'), uv: 1 }); this.W = 1.45; this.leaf = [1, -1].map(s => {
      const g = group(mesh(G.box(this.W, 2.9, .12, .03), wd, -s * this.W / 2, 1.47, 0)); for (const q of [1, -1]) { for (const [y, h] of [[.75, 1], [2.05, 1.2]]) g.add(mesh(G.box(this.W - .4, h, .02, .008), gold(), -s * this.W / 2, y, .062 * q), mesh(G.box(this.W - .5, h - .1, .03, .01), wd, -s * this.W / 2, y, .062 * q)); g.add(mesh(G.sph(.085, 16, 12), gold(), -s * (this.W - .17), 1.35, .14 * q), mesh(G.cyl(.07, .09, .06, 16), gold(), -s * (this.W - .17), 1.35, .08 * q, P / 2)); } const b = bake(g); b.position.x = s * this.W; this.group.add(b); return { s, g: b, sh: this.shape({ hx: this.W / 2, hz: .09, y1: 2.9 }) };
    }); this.lamp = mesh(G.sph(.13, 16, 12), ownBasic('#33ff66'), 0, 3.4, .32); this.lamp.castShadow = false; this.group.add(this.lamp, mesh(G.cyl(.16, .18, .08, 18), gold(), 0, 3.4, .25, P / 2)); this.last = 0; this.a = 0;
  }
  update(dt, w) {
    const T = 4.4, p = (this.t % T) / T, a = p < .2 ? sm(p, 0, .2) : p < .66 ? 1 : p < .82 ? 1 - sm(p, .66, .82) : 0; const sa = a > .02 ? a * 1.5 + (p > .2 && p < .6 ? Math.sin(this.t * 7) * .04 : 0) : Math.sin(this.t * 24) * .012; const w0 = (sa - this.a) / dt; this.a = sa; this.w0 = w0;
    for (const L of this.leaf) { const r = L.s * sa * this.dirSign(); L.g.rotation.y = r; const cx = L.s * this.W - L.s * Math.cos(r) * this.W / 2, cz = L.s * Math.sin(r) * this.W / 2; Object.assign(L.sh, { x: cx, z: this.z + cz, rot: r, vx: 0, vz: 0 }); }
    const danger = p > .54; this.lamp.material.color.setRGB(danger || a < .5 ? 3 : .2, danger || a < .5 ? .25 : 2.4, .3); const ph = p < .2 ? 1 : p > .66 && p < .82 ? 2 : 0; if (ph && ph !== this.last && Math.abs(w.player.pos.z - this.z) < 14) w.sfx(ph === 1 ? 'doorOpen' : 'doorSlam', 0, this.z); this.last = ph; if (Math.abs(w.player.pos.z - this.z) < 2) w.danger(.35);
  }
  dirSign() { return -1; } // oyuncudan uzağa açılır: önünde beklemek güvenlidir
  onHit(h) { if (Math.abs(this.w0) > 1.2) this.hit(h.nx, h.nz, 3.1, 'door', { sfx: 'doorHit' }); }
}

// ——— Kaçak garson arabası ———
export class Trolley extends Hazard {
  constructor(o) {
    super(0, o.z); this.t = o.phase || 0; this.range = o.range || 4.1; this.sp = o.speed || .95; const g = group(contact(.95, .6)); for (const y of [.42, .95]) g.add(mesh(G.box(1.35, .05, .72, .02), chrome(), 0, y, 0), mesh(G.box(1.25, .02, .64, .008), M('#fff', { r: .8 }), 0, y + .035, 0)); for (const x of [-.62, .62]) for (const z of [-.3, .3]) g.add(mesh(G.cyl(.02, .02, .95, 8), gold(), x, .6, z), mesh(G.tor(.075, .03, 8, 16), M('#222'), x, .1, z)); g.add(mesh(G.tor(.32, .02, 8, 20, P), gold(), .68, .95, 0, 0, P / 2));
    g.add(mesh(G.hemi(.27, 26, 12), chrome(), -.3, .99, 0), mesh(G.sph(.035, 10, 8), gold(), -.3, 1.28, 0), mesh(G.cyl(.3, .31, .02, 26), chrome(), -.3, .985, 0), mesh(G.cyl(.13, .1, .24, 20), chrome(), .3, 1.1, .05), mesh(G.cyl(.05, .055, .3, 12), M('#1d5c3a', { r: .2 }), .32, 1.25, .05, 0, 0, -.3), mesh(G.sph(.12, 14, 10), M('#ffb347', { r: .4 }), .1, .56, 0), mesh(G.sph(.11, 14, 10), M('#7bc950', { r: .4 }), -.12, .55, .1), mesh(G.sph(.1, 14, 10), M('#e63946', { r: .3 }), -.02, .56, -.15)); this.v = bake(g); this.group.add(this.v); this.lane = laneDecal(this.range * 2 + 1.8, 1.3); this.lane.material.color.set('#ffb703'); this.group.add(this.lane); this.s = this.shape({ hx: .7, hz: .4, y1: 1.4 }); this.ps = 0;
  }
  update(dt, w) {
    // Uçlarda bekle, zil çal, sonra karşıya fırla
    const T = 3.1 / this.sp, c = this.t % (2 * T), half = c < T ? 0 : 1, q = (c - half * T) / T, k = q < .36 ? 0 : sm(q, .36, 1), px = this.x; this.x = (half ? -1 : 1) * this.range * (1 - 2 * k) * -1; const v = (this.x - px) / dt; const warn = q < .36; if (warn && !this.pw && Math.abs(w.player.pos.z - this.z) < 13) w.sfx('bell', this.x, this.z); this.pw = warn;
    this.v.position.x = this.x; this.v.rotation.z = -clamp(v * .02, -.12, .12) + (warn ? Math.sin(this.t * 50) * .012 : 0); this.v.rotation.y = Math.sin(this.t * 9) * .03 * (warn ? 0 : 1); this.lane.material.opacity = warn ? .16 + .12 * Math.sin(this.t * 20) : .05; Object.assign(this.s, { x: this.x, vx: Math.abs(v) < 20 ? v : 0 }); this.cv = v; if (Math.abs(w.player.pos.z - this.z) < 2.5) w.danger(.45);
  }
  onHit(h) { if (Math.abs(this.cv) > .8) this.hit(h.nx + Math.sign(this.cv) * .8, h.nz, 3, 'trolley', { sfx: 'metal' }); }
}

// ——— Kontrolsüz dönen heykel: kol alçaktır, üstünden zıplanır ———
export class SpinStatue extends Hazard {
  constructor(o) {
    super(o.x || 0, o.z); this.w1 = (o.dir || 1) * (o.speed || 1.35); this.R = o.r || 2.7; this.t = o.phase || 0; const g = group(contact(.9), mesh(G.cyl(.55, .62, .24, 32), M('#f1f4ff', { r: .3 }), 0, .12, 0), mesh(G.tor(.57, .03, 8, 32), Glow('#ff3b30', 1.8), 0, .25, 0, P / 2)); this.group.add(bake(g)); const m = chrome(), r = group(mesh(G.cyl(.2, .3, .9, 18), m, 0, .75, 0), mesh(G.box(.62, .6, .44, .09), m, 0, 1.45, 0), mesh(G.box(.46, .4, .4, .08), gold(), 0, 1.98, 0), mesh(G.sph(.1, 14, 10), Glow('#ffd23f', 2), .11, 2, .2), mesh(G.sph(.1, 14, 10), Glow('#ffd23f', 2), -.11, 2, .2), mesh(G.cyl(.07, .07, .5, 10), m, .42, 1.75, 0, 0, 0, -.7), mesh(G.cyl(.07, .07, .5, 10), m, -.42, 1.75, 0, 0, 0, .7), mesh(G.sph(.15, 14, 10), M('#e63946', { r: .3 }), .62, 1.98, 0), mesh(G.sph(.15, 14, 10), M('#e63946', { r: .3 }), -.62, 1.98, 0));
    for (const s of [1, -1]) r.add(mesh(G.cyl(.075, .09, this.R - .3, 12), M('#ffd23f', { r: .3, m: .3 }), s * (this.R + .3) / 2, .42, 0, 0, 0, P / 2), mesh(G.sph(.2, 16, 12), M('#e63946', { r: .3 }), s * this.R, .42, 0)); this.r = bake(r); this.group.add(this.r); this.ring = mesh(G.custom('sr' + this.R, () => new THREE.RingGeometry(this.R - .06, this.R + .22, 48)), ownBasic('#ff3b30', { transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 0, .018, 0, -P / 2); this.ring.castShadow = false; this.group.add(this.ring);
    this.shape({ r: .6, y1: 2.4, core: true }); this.arm = [1, -1].map(s => ({ s, sh: this.shape({ hx: (this.R - .55) / 2, hz: .13, y0: .28, y1: .58 }) })); this.a = this.t;
  }
  update(dt, w) { this.a += this.w1 * dt; this.r.rotation.y = this.a; const c = Math.cos(this.a), s = Math.sin(this.a), m = (this.R + .65) / 2; for (const A of this.arm) Object.assign(A.sh, { x: this.x + c * m * A.s, z: this.z - s * m * A.s, rot: this.a }); this.ring.material.opacity = .22 + .12 * Math.sin(this.t * 5); const d = this.dist(w); if (d < this.R + 1) w.danger(.4); const k = Math.floor(this.a / P); if (k !== this.k && d < 8) w.sfx('whoosh', this.x, this.z); this.k = k; }
  onHit(h, v, s) { if (s.core) return; const px = this.w.player.pos.x - this.x, pz = this.w.player.pos.z - this.z, l = Math.hypot(px, pz) || 1, q = Math.sign(this.w1); this.hit(pz / l * q + px / l * .5, -px / l * q + pz / l * .5, 3.4, 'statue', { sfx: 'metal' }); }
}

// ——— Gizli kapı: tablo titrer, içinden boks eldiveni çıkar ———
export class SecretPunch extends Hazard {
  constructor(o) {
    super(o.side * (o.at || 5.42), o.z); this.side = o.side; this.len = 5.2; this.st = o.phase || 0; this.state = 'idle'; const i = o.i || 1; this.pic = group(mesh(G.box(.09, 2, 2, .03), gold(), 0, 0, 0), mesh(G.pl(1.72, 1.72), M('#fff', { r: .6, map: Tex.painting(i) }), -.05 * o.side, 0, 0, 0, -o.side * P / 2)); this.pic.position.y = 1.5; this.hole = mesh(G.pl(1.7, 1.7), M('#08060c', { r: 1 }), 0, 1.5, 0, 0, -o.side * P / 2); this.hole.position.x = .02 * o.side;
    const re = M('#e5232f', { r: .3 }), gl = group(mesh(G.sph(.42, 24, 18), re, 0, 0, 0, 0, 0, 0, [1.15, .95, .95]), mesh(G.sph(.19, 16, 12), re, .05 * o.side, .1, .36), mesh(G.cyl(.27, .3, .3, 20), M('#fff', { r: .7 }), .48 * o.side, 0, 0, 0, 0, P / 2)); this.glove = bake(gl); this.spring = mesh(G.custom('spr', () => { const p = []; for (let k = 0; k <= 160; k++) { const a = k / 160 * P * 24; p.push(new THREE.Vector3(k / 160, Math.cos(a) * .19, Math.sin(a) * .19)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 260, .028, 6); }), chrome()); this.lane = laneDecal(this.len, 1); this.lane.position.x = -o.side * this.len / 2; this.group.add(this.hole, this.pic, this.glove, this.spring, this.lane); this.s = this.shape({ r: .5, y0: .6, y1: 2.2, off: true }); this.e = 0;
  }
  update(dt, w) {
    this.st += dt; const pz = w.player.pos.z - this.z, S = this.state; if (S === 'idle' && this.st > 1.2 && pz < 6 && pz > -2) { this.state = 'warn'; this.st = 0; w.sfx('rattle', this.x, this.z); } else if (S === 'warn' && this.st > .85) { this.state = 'punch'; this.st = 0; w.sfx('boing', this.x, this.z); } else if (S === 'punch' && this.st > 1.5) { this.state = 'idle'; this.st = -.4; }
    const pu = this.state === 'punch'; this.e = pu ? (this.st < .14 ? sm(this.st, 0, .14) : this.st < .6 ? 1 + Math.sin(this.st * 40) * .03 * Math.exp(-this.st * 5) : 1 - sm(this.st, .6, 1.4)) : 0; const x = -this.side * this.len * this.e; this.glove.position.set(x + .35 * this.side, 1.35, 0); this.glove.visible = this.spring.visible = this.e > .02; this.spring.position.set(.1 * this.side, 1.35, 0); this.spring.scale.set(-this.side * Math.max(.01, Math.abs(x) - .3) || .01, 1, 1); this.pic.rotation.y = lerp(this.pic.rotation.y, pu ? this.side * 1.9 : 0, 1 - Math.exp(-16 * dt)); this.pic.position.z = lerp(this.pic.position.z, pu ? 1 : 0, 1 - Math.exp(-16 * dt)); this.pic.rotation.x = this.state === 'warn' ? Math.sin(this.st * 55) * .05 : 0; this.lane.material.opacity = this.state === 'warn' ? .22 + .16 * Math.sin(this.st * 24) : 0; Object.assign(this.s, { x: this.x + x + .35 * this.side, off: this.e < .1, vx: pu && this.st < .14 ? -this.side * 14 : 0 }); if (this.state !== 'idle') w.danger(clamp(1 - Math.abs(pz) / 4, 0, .8));
  }
  onHit(h) { this.hit(-this.side, h.nz * .4, this.st < .3 ? 4.6 : 1.4, 'punch', { sfx: 'punch' }); }
}

// ——— Dekoratif fıskiye ———
export class Fountain extends Hazard {
  constructor(o) { super(o.x, o.z); this.st = o.phase || 0; this.T = 3.6; const g = group(mesh(G.cyl(.46, .5, .05, 30), M('#e9eef7', { r: .3 }), 0, .025, 0), mesh(G.tor(.47, .035, 8, 32), gold(), 0, .05, 0, P / 2), mesh(G.circ(.4, 28), M('#3db5ff', { r: .05, e: '#1a86e0', ei: .7 }), 0, .056, 0, -P / 2), mesh(G.cyl(.08, .11, .06, 14), gold(), 0, .07, 0)); this.jet = mesh(G.cyl(.16, .3, 1, 18, true), new THREE.MeshBasicMaterial({ color: '#a9e4ff', transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide })); this.jet.castShadow = false; this.group.add(bake(g), this.jet); this.warn = floorGlow('#58c8ff', 1.1, .7); this.warn.material = this.warn.material.clone(); this.group.add(this.warn); }
  update(dt, w) {
    this.st += dt; const c = this.st % this.T, d = this.dist(w), P1 = { x: this.x, y: .1, z: this.z }, wr = c > 1.5 && c < 2.4, on = c >= 2.4 && c < 3.4, h = on ? Math.min(1, (c - 2.4) * 7) * (1 - sm(c, 3.15, 3.4)) * 3.4 : 0; if (wr !== this.pw && wr && d < 11) w.sfx('bubble', this.x, this.z); if (on && !this.po && d < 13) w.sfx('jet', this.x, this.z); this.pw = wr; this.po = on; this.warn.material.opacity = wr ? .35 + .35 * Math.sin(c * 28) : on ? .4 : 0; this.jet.visible = h > .05; this.jet.scale.set(1 + Math.sin(this.t * 40) * .06, Math.max(.01, h), 1); this.jet.position.y = h / 2;
    if (d < 20) { if (wr && Math.random() < dt * 26) w.fx.splash(P1, '#a9e4ff', 2, 1); if (on && Math.random() < dt * 60) w.fx.splash({ x: this.x, y: h, z: this.z }, '#cdefff', 3, 2.2); } if ((wr || on) && d < 2) w.danger(.6); if (on && d < .62 && w.player.pos.y < 2 && this.cool <= 0) { this.hit(w.player.pos.x - this.x + (Math.random() - .5) * .4, w.player.pos.z - this.z, 1.7, 'fountain', { sfx: 'splash', launch: 7.6 }); }
  }
}

// ——— Yürüyen halı ———
export class MovingCarpet extends Hazard {
  constructor(o) { super(0, o.z); this.dir = o.dir || 1; this.d = o.d || 1.5; this.sp = 2.5; const t = Tex.arrows('c', '#8a1538', '#ffd23f').clone(); t.needsUpdate = true; t.repeat.set(7, 2); this.tex = t; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .9 }); m.userData.ownMap = true; this.group.add(mesh(G.bx(10.6, .03, this.d * 2), m, 0, .015, 0), mesh(G.box(10.8, .05, .1, .02), gold(), 0, .03, this.d), mesh(G.box(10.8, .05, .1, .02), gold(), 0, .03, -this.d)); this.group.children[0].castShadow = false; for (const s of [1, -1]) this.group.add(mesh(G.cyl(.13, .13, this.d * 2, 18), gold(), 5.35 * s, .1, 0, P / 2)); if (this.dir < 0) this.group.children[0].rotation.y = P; if (o.W) this.group.scale.x = o.W / 5.5; }
  update(dt, w) { this.sp = 2.5 + Math.sin(this.t * .8) * .8; this.tex.offset.x -= dt * this.sp * .66; const p = w.player; if (p.ground && Math.abs(p.pos.z - this.z) < this.d && p.pos.y < .3) { w.carry(this.dir * this.sp, 0); w.danger(.2); } }
}

// ——— Güvenlik lazerleri ———
export class LaserGate extends Hazard {
  constructor(o) { // o.kind: 'low' (zıpla) | 'left' | 'right' (kenardan geç), blink
    super(0, o.z); this.o = o; this.t = o.phase || 0; const [a, b, ys] = o.kind === 'low' ? [-(o.W || 5.5) + .2, (o.W || 5.5) - .2, [.2, .4]] : o.kind === 'left' ? [-5.3, .9, [.4, .9, 1.4, 1.9]] : [-.9, 5.3, [.4, .9, 1.4, 1.9]], dk = M('#232a44', { r: .35, m: .6 }), H = o.kind === 'low' ? .7 : 2.2; for (const x of [a, b]) this.group.add(mesh(G.box(.24, H, .24, .05), dk, x, H / 2, 0), mesh(G.box(.26, .05, .26, .02), Glow('#ff2a4a', 2), x, H, 0)); this.mat = ownBasic('#ff2a4a', { transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); this.mat2 = this.mat.clone(); this.beams = ys.map(y => { const g = group(mesh(G.cyl(.016, .016, b - a, 6), this.mat, (a + b) / 2, y, 0, 0, 0, P / 2), mesh(G.cyl(.06, .06, b - a, 8, true), this.mat2, (a + b) / 2, y, 0, 0, 0, P / 2)); g.children.forEach(c => c.castShadow = false); this.group.add(g); return g; }); this.gl = floorGlow('#ff2a4a', 1, .5); this.gl.material = this.gl.material.clone(); this.gl.scale.set((b - a) / 2, .5, 1); this.gl.position.x = (a + b) / 2; this.group.add(this.gl); this.s = this.shape({ x: (a + b) / 2, hx: (b - a) / 2, hz: .05, y0: ys[0] - .05, y1: ys.at(-1) + .05, ghost: true });
  }
  update(dt, w) { const T = this.o.blink || 0, c = T ? this.t % T : 1; let on = 1; if (T) { on = c < T * .58 ? 1 : 0; if (c > T * .82) on = Math.sin(this.t * 45) > 0 ? .25 : 0; } if (on === 1 && this.last !== 1 && Math.abs(w.player.pos.z - this.z) < 9) w.sfx('laser', 0, this.z); this.last = on; this.mat.color.setRGB(3 * on, .3 * on, .6 * on); this.mat2.opacity = .22 * on; this.gl.material.opacity = .45 * on; this.beams.forEach(b => b.visible = on > 0); this.s.off = on < 1; if (on === 1 && Math.abs(w.player.pos.z - this.z) < 2) w.danger(.4); }
  onHit(h) { if (this.hit(h.nx * .2, h.nz || 1, 2.2, 'laser', { sfx: 'alarm', cool: 1.6 })) this.w.alarm?.(); }
}

// ——— Vals yapan otomat çift ———
export class Dancers extends Hazard {
  constructor(o) { super(o.x || 0, o.z); this.R = o.r || 2.1; this.dir = o.dir || 1; this.t = o.phase || 0; const g = group(contact(.8)), sk = M('#f3c9a5'), mk = (s) => mesh(G.sph(.17, 18, 14), sk, 0, 1.62, .2 * s); g.add(mesh(G.lathe('gown', [[0, 1.3], [.13, 1.3], [.14, 1.05], [.3, .7], [.52, .06], [.5, .03], [0, .03]], 30), M('#ff3d7f', { r: .5 }), 0, 0, .22), mesh(G.sph(.19, 18, 14), M('#8a4b1f'), 0, 1.68, .25), mk(1), mesh(G.sph(.1, 12, 10), M('#8a4b1f'), 0, 1.87, .28), mesh(G.cyl(.15, .13, .55, 18), M('#17171f'), 0, 1.15, -.22), mesh(G.cyl(.075, .06, .85, 12), M('#17171f'), .09, .45, -.22), mesh(G.cyl(.075, .06, .85, 12), M('#17171f'), -.09, .45, -.22), mk(-1), mesh(G.cyl(.14, .15, .26, 20), M('#17171f', { r: .3 }), 0, 1.86, -.22), mesh(G.cyl(.24, .24, .02, 22), M('#17171f', { r: .3 }), 0, 1.74, -.22), mesh(G.cyl(.04, .04, .7, 8), M('#17171f'), .4, 1.36, 0, 0, 0, -1.2), mesh(G.sph(.055, 10, 8), sk, .72, 1.5, 0), mesh(G.cyl(.04, .04, .5, 8), M('#17171f'), -.2, 1.2, 0, 1.4)); for (const s of [1, -1]) g.add(mesh(G.sph(.022, 8, 6), M('#111'), .06, 1.65, .2 * s - .15 * s), mesh(G.sph(.022, 8, 6), M('#111'), -.06, 1.65, .2 * s - .15 * s)); this.v = bake(g); this.group.add(this.v); this.path = mesh(G.custom('dp' + this.R, () => new THREE.RingGeometry(this.R - .5, this.R + .5, 56)), ownBasic('#ff5fa2', { transparent: true, opacity: .13, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 0, .018, 0, -P / 2); this.path.castShadow = false; this.group.add(this.path); this.s = this.shape({ r: .55, y1: 1.9 }); }
  update(dt, w) { const a = this.t * 1.05 * this.dir, x = Math.cos(a) * this.R, z = Math.sin(a) * this.R; this.v.position.set(x, Math.abs(Math.sin(this.t * 4)) * .05, z); this.v.rotation.y = -this.t * 3.4 * this.dir; this.v.rotation.z = Math.sin(this.t * 3.4) * .06; Object.assign(this.s, { x: this.x + x, z: this.z + z, vx: -Math.sin(a) * this.R * 1.05 * this.dir, vz: Math.cos(a) * this.R * 1.05 * this.dir }); if (Math.hypot(w.player.pos.x - this.s.x, w.player.pos.z - this.s.z) < 2) w.danger(.4); }
  onHit(h) { this.hit(h.nx + this.s.vx * .2, h.nz + this.s.vz * .2, 2.7, 'dancers', { sfx: 'oops' }); }
}
function turn(a, b, k, dt) { let d = (b - a) % (P * 2); if (d > P) d -= P * 2; if (d < -P) d += P * 2; return a + d * (1 - Math.exp(-k * dt)); }

export const HAZARDS = { vacuum: Vacuum, cat: Cat, fan: Fan, doors: Doors, trolley: Trolley, statue: SpinStatue, punch: SecretPunch, fountain: Fountain, carpet: MovingCarpet, laser: LaserGate, dancers: Dancers };
