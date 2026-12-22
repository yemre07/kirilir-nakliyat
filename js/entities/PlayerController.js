// Kuryenin fiziksel hareketi (sabit adımda çalışır). Görsel taraf Player.js'tedir.
const WALK = 4.3, SPRINT = 7.2, GRAV = 19, JUMP = 6.7;
export const RADIUS = .36;

export class PlayerController {
  constructor() { this.pos = { x: 0, y: 0, z: 0 }; this.vel = { x: 0, y: 0, z: 0 }; this.reset(0, 0); }
  reset(x, z) {
    Object.assign(this.pos, { x, y: 0, z }); Object.assign(this.vel, { x: 0, y: 0, z: 0 }); this.prev = { x, y: 0, z };
    this.ground = true; this.coyote = 0; this.buffer = 0; this.surface = 'normal'; this.stun = 0; this.sprinting = false; this.acc = { x: 0, y: 0, z: 0 }; this.landed = 0; this.jumped = false;
    this.safe = { x, z }; this.push = { x: 0, z: 0 }; this.slipAmt = 0; this.jolt = 0; this.airTime = 0; this.stepLift = 0; this.boost = this.grav = 1;
  }
  knock(dx, dz, p) { this.vel.x += dx * p; this.vel.z += dz * p; this.stun = Math.max(this.stun, .32); }
  launch(vy) { this.vel.y = vy; this.ground = false; this.coyote = 0; }

  step(dt, inp, col, onHit) {
    const v = this.vel, p = this.pos; Object.assign(this.prev, p);
    const ox = v.x, oy = v.y, oz = v.z;
    this.landed = 0; this.jumped = false; this.stun = Math.max(0, this.stun - dt);
    let mx = inp.mx, mz = inp.mz; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    this.sprinting = inp.sprint && l > .1;
    const max = (this.sprinting ? SPRINT : WALK) * this.boost, ice = this.surface === 'ice' && this.ground;
    this.slipAmt += ((ice ? 1 : 0) - this.slipAmt) * Math.min(1, dt * 8);
    let a = !this.ground ? 9 : ice ? 5.5 : l > .1 ? 21 : 26; if (this.stun > 0) a *= .3;
    const tx = mx * max * (ice ? 1.12 : 1), tz = mz * max * (ice ? 1.12 : 1), dx = tx - v.x, dz = tz - v.z, d = Math.hypot(dx, dz);
    if (d > 1e-4) { const k = Math.min(1, a * dt / d); v.x += dx * k; v.z += dz * k; }
    // Zıplama: coyote time + jump buffering + kısa basınca alçak zıplama
    this.coyote = this.ground ? .11 : this.coyote - dt; this.buffer = inp.jump ? .13 : this.buffer - dt;
    if (this.buffer > 0 && this.coyote > 0) { v.y = JUMP; this.ground = false; this.coyote = 0; this.buffer = 0; this.jumped = true; }
    if (!this.ground) { v.y -= GRAV * this.grav * (v.y > 0 && !inp.jumpHeld ? 1.7 : 1) * dt; this.airTime += dt; }
    p.x += (v.x + this.push.x) * dt; p.z += (v.z + this.push.z) * dt; p.y += v.y * dt;
    col.resolve(this, RADIUS, 1.7, onHit);
    const g = col.ground(p.x, p.z, p.y);
    if (this.ground) {
      if (g < p.y - .36) { this.ground = false; v.y = 0; this.airTime = 0; } else { if (g > p.y + .02) this.stepLift = g - p.y; p.y = g; v.y = 0; }
    } else if (v.y <= 0 && p.y <= g) { this.landed = Math.max(.1, -v.y); p.y = g; v.y = 0; this.ground = true; this.airTime = 0; }
    if (this.ground && g > -1) { this.safeT = (this.safeT || 0) + dt; if (this.safeT > .25 && g === 0) { this.safeT = 0; this.safe.x = p.x; this.safe.z = p.z; } }
    // Kulenin hissettiği ivme (yumuşatılmış, tavanlı)
    const f = Math.min(1, dt * 22), cl = (n, m) => Math.max(-m, Math.min(m, n));
    this.acc.x += (cl((v.x - ox) / dt, 30) - this.acc.x) * f; this.acc.z += (cl((v.z - oz) / dt, 30) - this.acc.z) * f;
    this.acc.y += (cl(this.ground && !this.landed ? 0 : (v.y - oy) / dt, 40) - this.acc.y) * f;
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
}
