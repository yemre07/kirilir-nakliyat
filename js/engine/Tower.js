// Kule: StackPhysics (denge) ile PhysicsWorld (serbest düşüş) ve modeller arasındaki köprü.
import * as THREE from 'three';
import { StackPhysics } from './StackPhysics.js';
import { ITEMS } from '../data/items.js';
import { createItem, animateItem, BREAK } from '../entities/FragileItems.js';
import { createTray, TRAY_Y } from '../entities/Player.js';
import { disposeTree } from '../world/Kit.js';

const UP = new THREE.Vector3(0, 1, 0), _u = new THREE.Vector3(), _qy = new THREE.Quaternion();
const tiltQ = (x, z, out) => { const a = Math.hypot(x, z); if (a < 1e-6) return out.identity(); const s = Math.sin(a) / a; return out.setFromUnitVectors(UP, _u.set(x * s, Math.cos(a), z * s)); };
export const RULE_SECONDS = 5;

export class Tower {
  constructor(scene, physics, fx, primary = true) { this.scene = scene; this.physics = physics; this.fx = fx; this.stack = new StackPhysics(); this.tray = createTray(); scene.add(this.tray); this.trayPos = new THREE.Vector3(); this.trayQuat = new THREE.Quaternion(); this.t = 0; this.onBreak = null; this.onDetach = null; this.onBounce = null; this.onRescue = null; if (primary) physics.onImpact = (e, dv) => this._impact(e, dv); this.dead = []; }
  get nodes() { return this.stack.nodes; }
  get count() { return this.stack.nodes.length; }
  types() { return this.nodes.map(n => n.ref.type); }
  load(items, cfg) { this.clear(); Object.assign(this.stack.config, cfg); items.forEach(t => this.add(t)); }
  add(type, mesh) { const m = mesh || createItem(type); m.traverse(o => { if (o.isMesh) o.castShadow = !o.material.userData.noCast; }); this.scene.add(m); m.userData.pop = .001; this.stack.add(ITEMS[type], { type, mesh: m }); }
  clear() { this.nodes.forEach(n => disposeTree(n.ref.mesh)); this.stack.reset(); this.dead.length = 0; }
  baseY(p, bob = 0) { return p.y + TRAY_Y + bob; }

  step(dt, inp, player, yaw) {
    this.t += dt; const i = this.stack.step(dt, inp); if (i >= 0) this.detach(i, player, yaw);
    while (this.dead.length) { const e = this.dead.pop(); if (this.physics.loose.includes(e)) this._break(e); }
  }
  detach(i, player, yaw, toss) {
    const lx = this.stack.leanDirX, lz = this.stack.leanDirZ, out = this.stack.detach(i); _qy.setFromAxisAngle(UP, yaw);
    const y = this.baseY(player.pos);
    out.forEach((n, k) => {
      const q = tiltQ(n.ax, n.az, new THREE.Quaternion()).multiply(_qy), pos = { x: player.pos.x + n.x, y: y + n.y, z: player.pos.z + n.z }; let wx = 0, wz = 0; for (const m of out.slice(0, k + 1)) { wx += m.wx; wz += m.wz; }
      const vel = { x: THREE.MathUtils.clamp(n.vx, -5, 5) + player.vel.x + lx * (.7 + k * .35), y: THREE.MathUtils.clamp(n.vy, -3, 2) + .6 + k * .25, z: THREE.MathUtils.clamp(n.vz, -5, 5) + player.vel.z + lz * (.7 + k * .35) };
      if (toss) { vel.x = player.vel.x * .25 + toss.x * (3 + k * .7); vel.y = 4.9 + k * .7; vel.z = player.vel.z * .25 + toss.z * (3 + k * .7); wx += toss.x * 3; wz += toss.z * 3; }
      const e = this.physics.spawnLoose(n, n.ref.mesh, pos, q, vel, { x: THREE.MathUtils.clamp(wz, -5, 5), y: 0, z: THREE.MathUtils.clamp(-wx, -5, 5) }); n.ref.mesh.scale.setScalar(1); e.owner = this; e.toss = !!toss;
    });
    this.onDetach?.(out);
  }
  // Çarpma: en üstteki n eşya darbe yönünde havaya fırlar. Yere değmeden altına koşan onu yakalar.
  spill(n, dx, dz, player, yaw) { const l = Math.hypot(dx, dz) || 1, a = (Math.random() - .5) * 1.1, c = Math.cos(a), s = Math.sin(a), x = dx / l, z = dz / l; n = Math.min(n, this.count); if (n > 0) this.detach(this.count - n, player, yaw, { x: x * c - z * s, z: x * s + z * c }); return n; }
  // En üstteki eşyayı kırmadan al (mıknatıs)
  pop() { if (!this.count) return null; const [n] = this.stack.detach(this.count - 1); disposeTree(n.ref.mesh); return n.ref.type; }
  // Fizik çözmeden duruş ver (rakiplerin kulesi)
  pose(lx, lz) { const N = this.count, t = this.stack.tray; t.x = t.px = -lx * .12; t.z = t.pz = -lz * .12; for (const n of this.nodes) { n.qx = lx / N; n.qz = lz / N; } this.stack._kinematics(0); for (const n of this.nodes) { n.pax = n.ax; n.paz = n.az; } }
  // Bütün kuleyi dağıt (oyun sonu gibi)
  dropAll(player, yaw) { if (this.count) this.detach(0, player, yaw); }
  _impact(e, dv) { if (dv > e.def.toughness) { if (!this.dead.includes(e)) this.dead.push(e); } else this.onBounce?.(e, dv); }
  _break(e) {
    const p = e.body.translation(), v = e.body.linvel(), r = e.body.rotation(), q = new THREE.Quaternion(r.x, r.y, r.z, r.w), rec = BREAK[e.type], pos = new THREE.Vector3(p.x, Math.max(.15, p.y), p.z), base = new THREE.Vector3(0, -e.hh, 0).applyQuaternion(q).add(pos), fx = this.fx;
    fx.shards(pos, rec.shards, v, e.def.r * .7); for (const c of rec.chunks()) this.physics.spawnChunk(c, base, q, v);
    if (rec.splash) { fx.splash(pos, rec.splash, 40, 3.6); fx.stain(pos, rec.splash, 1.35); } if (rec.splat) { fx.stain(pos, rec.splat, 1.05); fx.splash(pos, rec.splat, 16, 2.6); } if (rec.sparkle) fx.sparkle(pos, rec.sparkle, 46, 5); if (rec.dust) fx.dust(pos, rec.dust, 14, .7, 2);
    this.physics.removeLoose(e); this.onBreak?.(e.type, pos, e.owner === this);
  }
  // Beş saniye kuralı: yerde sağlam duran eşya üzerine gidilerek geri alınır
  updateLoose(player, max = 7) {
    for (const e of [...this.physics.loose]) {
      const p = e.body.translation(); if (e.age > 12 || e.floorTime > RULE_SECONDS) { if (e.owner === this) this.onExpire?.(e); this._break(e); continue; } if (e.owner !== this) continue;
      const v = e.body.linvel(), top = player.pos.y + TRAY_Y; if (e.toss && e.age > .3 && v.y < 0 && this.count < max && p.y > top - .15 && p.y < top + this.stack.height + .7 && Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < .72) { this._regain(e, true); continue; }
      if (e.floorTime > .15 && this.count < max && player.ground && Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < e.def.r + .62) this._regain(e, false);
    }
  }
  _regain(e, air) { const q = e.body.translation(), p = new THREE.Vector3(q.x, air ? q.y : 1, q.z), m = e.mesh; this.physics.removeLoose(e, true); m.quaternion.identity(); this.add(e.type, m); this.onRescue?.(e.type, p, air); }
  syncPhysics(player, yaw) {
    _qy.setFromAxisAngle(UP, yaw); const y = this.baseY(player.pos);
    this.physics.syncStack(this.nodes.map(n => ({ def: n.def, center: { x: player.pos.x + (n.x + n.cx) / 2 + (n.cx - n.x) * .3, y: y + n.y + n.def.h * .5 * Math.cos(Math.hypot(n.ax, n.az)), z: player.pos.z + (n.z + n.cz) / 2 + (n.cz - n.z) * .3 }, quat: tiltQ(n.ax, n.az, new THREE.Quaternion()).multiply(_qy) })));
  }
  // Görsel eşitleme (interpolasyonlu)
  sync(alpha, pos, yaw, bob, dt) {
    const tr = this.stack.tray, tx = tr.px + (tr.x - tr.px) * alpha, tz = tr.pz + (tr.z - tr.pz) * alpha; _qy.setFromAxisAngle(UP, yaw);
    this.trayPos.set(pos.x, this.baseY(pos, bob), pos.z); tiltQ(tx, tz, this.trayQuat); this.tray.position.copy(this.trayPos); this.tray.quaternion.copy(this.trayQuat).multiply(_qy);
    let x = this.trayPos.x, y = this.trayPos.y + .012, z = this.trayPos.z;
    for (const n of this.nodes) {
      const ax = n.pax + (n.ax - n.pax) * alpha, az = n.paz + (n.az - n.paz) * alpha, m = n.ref.mesh, a = Math.hypot(ax, az), s = a > 1e-6 ? Math.sin(a) / a : 1; m.position.set(x, y, z); tiltQ(ax, az, m.quaternion).multiply(_qy); x += ax * s * n.h; y += Math.cos(a) * n.h; z += az * s * n.h;
      const u = m.userData; if (u.pop < 1) { u.pop = Math.min(1, u.pop + dt * 3.2); const k = u.pop; m.scale.setScalar(k < 1 ? 1 + Math.pow(2, -9 * k) * Math.sin((k * 9 - .75) * 2.1) * -1 : 1); } animateItem(m, this.t);
    }
    this.topPos = (this.topPos || new THREE.Vector3()).set(x, y, z); for (const e of this.physics.loose) animateItem(e.mesh, this.t * 1.6);
  }
  dispose() { this.clear(); disposeTree(this.tray); }
}
