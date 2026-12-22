// Üçüncü şahıs takip kamerası. Yönü sabittir (hep ileri bakar) — böylece W her zaman "ileri"dir.
import * as THREE from 'three';
const L = THREE.MathUtils.lerp, C = THREE.MathUtils.clamp;
export class CameraRig {
  constructor(cam) { this.cam = cam; this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.trauma = 0; this.fov = 52; this.roll = 0; this.t = 0; this.shakeK = 1; this.cine = null; this.ahead = new THREE.Vector2(); }
  shake(v) { this.trauma = Math.min(1, this.trauma + v); }
  snap(p, h) { this.cine = null; this.ahead.set(0, 0); this._goal(p, { x: 0, z: 0 }, h, 0); this.pos.copy(this.gp); this.look.copy(this.gl); this._apply(0); }
  _goal(p, v, h, risk) { const d = 6.9 + h * .95, up = 2.9 + h * .62; this.gp = (this.gp || new THREE.Vector3()).set(p.x * .72 + this.ahead.x * .4, up + p.y * .35, p.z + d - risk * .9); this.gl = (this.gl || new THREE.Vector3()).set(p.x * .84 + this.ahead.x, 1.0 + h * .36 + p.y * .3, p.z - 1.9 + this.ahead.y); }
  follow(dt, p, v, h, risk, sprint) {
    this.t += dt; const k = 1 - Math.exp(-2.6 * dt); this.ahead.x = L(this.ahead.x, C(v.x * .17, -1.2, 1.2), k); this.ahead.y = L(this.ahead.y, C(v.z * .16, -1.4, 1), k); this._goal(p, v, h, risk);
    this.pos.lerp(this.gp, 1 - Math.exp(-5.2 * dt)); this.look.lerp(this.gl, 1 - Math.exp(-7.5 * dt)); this.fov = L(this.fov, 52 + (sprint ? 8 : 0) - risk * 4, 1 - Math.exp(-4 * dt)); this._apply(dt, risk);
  }
  // Sinematik: hedef konum/bakış fonksiyonla verilir
  cinematic(dt, pos, look, fov = 48, k = 3) { this.t += dt; this.pos.lerp(pos, 1 - Math.exp(-k * dt)); this.look.lerp(look, 1 - Math.exp(-k * 1.4 * dt)); this.fov = L(this.fov, fov, 1 - Math.exp(-k * dt)); this._apply(dt); }
  _apply(dt, risk = 0) { this.trauma = Math.max(0, this.trauma - dt * 1.7); const s = this.trauma * this.trauma * this.shakeK, t = this.t * 34, c = this.cam; c.position.copy(this.pos); c.position.x += Math.sin(t * 1.1) * s * .34; c.position.y += Math.sin(t * 1.37 + 2) * s * .3; c.lookAt(this.look); c.rotation.z += Math.sin(t * .93 + 1) * s * .045 + Math.sin(this.t * 2.1) * risk * .012 * this.shakeK; const f = c.aspect < 1.1 ? Math.min(82, 2 * Math.atan(Math.tan(this.fov * Math.PI / 360) * Math.min(1.75, 1.1 / c.aspect)) * 180 / Math.PI) : this.fov; if (Math.abs(c.fov - f) > .01) { c.fov = f; c.updateProjectionMatrix(); } }
}
