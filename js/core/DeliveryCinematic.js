// Bölüm sonu sinematiği: eşyalar kamyona uçar, kapak kapanır, kamyon garajdan çıkar.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), E = THREE.MathUtils.smoothstep;
export class DeliveryCinematic {
  constructor({ truck, tower, player, fx, audio, rig, world, garage, onDone }) {
    Object.assign(this, { truck, tower, p: player, fx, audio, rig, world, garage, onDone }); this.t = 0; this.done = false; this.u = truck.userData.truck; this.items = [...tower.nodes].reverse().map(n => n.ref.mesh); this.total = this.items.length; tower.stack.nodes.length = 0; this.fly = []; this.k = 0; this.next = .9; this.phase = 'load'; this.v = 0; this.z0 = truck.position.z; this.pt = 0; this.slots = [];
  }
  update(dt) {
    this.t += dt; this.pt += dt; const T = this.truck, u = this.u, blink = Math.sin(this.t * 9) > 0; if (this.phase === 'load') {
      u.open = Math.min(1, u.open + dt * 2);
      if (this.t > this.next && this.items.length) { const m = this.items.shift(), i = this.k++, s = V(((i % 2) - .5) * 1.15, 1.0, 1.1 - Math.floor(i / 2) * 1.05); this.fly.push({ m, a: m.position.clone(), q: m.quaternion.clone(), s, t: 0, i }); this.next = this.t + .42; this.audio.play('swoosh'); }
      for (const f of this.fly) if (f.t < 1) { f.t = Math.min(1, f.t + dt * 1.9); const b = f.s.clone().applyMatrix4(T.matrixWorld), k = E(f.t, 0, 1); f.m.position.lerpVectors(f.a, b, k); f.m.position.y += Math.sin(k * Math.PI) * 1.5; f.m.quaternion.slerpQuaternions(f.q, new THREE.Quaternion(), k); f.m.rotateY(k * 6.283); if (f.t === 1) { this.audio.play('ding', { n: f.i, gap: 0 }); this.fx.sparkle(b, '#ffd35c', 16, 2.4); T.attach(f.m); u.kick = .1; } }
      if (!this.items.length && this.fly.every(f => f.t === 1) && this.t > this.next + .25) { this.phase = 'close'; this.pt = 0; }
    } else if (this.phase === 'close') { u.open = Math.max(0, u.open - dt * 3.2); if (this.pt > .34 && !this.slam) { this.slam = true; this.audio.play('stamp'); this.audio.play('fanfare'); this.rig.shake(.35); u.kick = .16; const p = this.p.pos; for (const s of [-1, 1]) this.fx.confetti({ x: p.x + s * 2, y: .4, z: p.z - .4 }, 85, 8.5, 3); } if (this.pt > 1.25) { this.phase = 'drive'; this.pt = 0; this.audio.play('horn'); this.audio.play('engine'); } }
    else { this.v = Math.min(9, this.v + dt * 4.2); T.position.z -= this.v * dt; u.wheels.forEach(w => w.rotation.x -= this.v * dt / .48); if (this.garage) this.garage.position.y = this.garage.userData.y + E(this.pt, 0, .8) * 4.3; if (this.pt > 1.3 && !this.bump) { this.bump = true; u.kick = .3; this.audio.play('thud'); this.audio.play('glass', { vol: .35 }); this.fx.text('...O SES NEYDİ?', V(T.position.x, 3.9, T.position.z + 1), { size: .55, color: '#ffd23f', life: 1.6 }); } if (this.pt > 3.1) this.finish(); }
    if (Math.random() < dt * (this.phase === 'drive' ? 30 : 9)) this.fx.soft.emit(T.position.x + 1.1, .5, T.position.z + 2.3, { color: '#8d8794', life: 1, vx: (Math.random() - .5) * .8, vy: .7, vz: 1 + this.v * .1, size: .3, grow: 1, drag: 1, a: .45 });
    u.kick = (u.kick || 0) * Math.exp(-5 * dt); u.body.position.y = Math.sin(this.t * 38) * (.008 + (this.phase === 'drive' ? .012 : 0)) + Math.sin(this.t * 17) * u.kick; u.body.rotation.x = this.phase === 'drive' ? .03 * Math.min(1, this.v) : 0; animTruck(T, blink);
    const p = this.p.pos, look = this.phase === 'load' ? V(0, 1.4, p.z - 3) : this.phase === 'close' ? V(p.x, 1.5, p.z) : V(p.x * .5, 1.7, p.z - 1.5), pos = this.phase === 'load' ? V(4.7, 3.1, p.z + 1.9) : this.phase === 'close' ? V(p.x + 2, 2.0, p.z + 3.6) : V(p.x - 2.6, 2.3, p.z + 5); this.rig.cinematic(dt, pos, look, 46, 2.6);
  }
  finish() { if (this.done) return; this.done = true; this.items.forEach(m => m.removeFromParent()); this.onDone(); }
}
export function animTruck(T, blink) { const u = T.userData.truck; u.blink.forEach(b => b.material.color.setRGB(blink ? 4 : .4, blink ? 1.5 : .16, blink ? .1 : 0)); u.doors.forEach(d => d.rotation.y = d.userData.s * u.open * 2.0); }
