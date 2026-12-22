// Rapier 3D dünyası: kuleden kopan eşyalar ve büyük kırık parçaları gerçek katı cisimlerdir.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { disposeTree } from '../world/Kit.js';

let ready = false;
export async function initPhysics() { if (!ready) { await RAPIER.init({}); ready = true; } }

const G_WORLD = 0x0001, G_LOOSE = 0x0002, G_STACK = 0x0004, G_DEBRIS = 0x0008;
const grp = (m, f) => ((m << 16) | f) >>> 0;
const MAX_CHUNKS = 70;

export class PhysicsWorld {
  constructor(scene) { this.scene = scene; this.world = null; this.loose = []; this.chunks = []; this.stackBodies = []; this.onImpact = null; this.build(); }

  build() {
    this.world = new RAPIER.World({ x: 0, y: -12.5, z: 0 }); this.world.timestep = 1 / 60;
    const fb = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(60, 1, 4000).setTranslation(0, -1, 0).setFriction(.8).setRestitution(.2).setCollisionGroups(grp(G_WORLD, 0xffff)), fb);
    this.staticBody = fb;
    this.playerBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, .8, 0));
    this.world.createCollider(RAPIER.ColliderDesc.capsule(.45, .34).setCollisionGroups(grp(G_WORLD, G_LOOSE | G_DEBRIS)), this.playerBody);
  }
  // Oyun içindeki statik şekiller Rapier'e de yansıtılır; dönen değer kaldırmak içindir.
  addStatic(s) {
    const hy = (s.y1 - s.y0) / 2, d = s.r !== undefined ? RAPIER.ColliderDesc.cylinder(hy, s.r) : RAPIER.ColliderDesc.cuboid(s.hx, hy, s.hz);
    d.setTranslation(s.x, s.y0 + hy, s.z).setFriction(.7).setRestitution(.2).setCollisionGroups(grp(G_WORLD, 0xffff));
    if (s.rot) d.setRotation({ x: 0, y: Math.sin(s.rot / 2), z: 0, w: Math.cos(s.rot / 2) });
    return this.world.createCollider(d, this.staticBody);
  }
  removeStatic(c) { if (this.world && c) this.world.removeCollider(c, false); }

  _collider(shape, r, hh) {
    if (shape === 'box') return RAPIER.ColliderDesc.roundCuboid(Math.max(.02, r - .02), Math.max(.01, hh - .02), Math.max(.02, r - .02), .02);
    if (shape === 'ball') return RAPIER.ColliderDesc.ball(r);
    return RAPIER.ColliderDesc.cylinder(hh, r);
  }
  // Kuleden kopan eşya -> serbest cisim
  spawnLoose(node, mesh, pos, quat, vel, angVel) {
    const d = node.def, hh = d.h / 2, up = new THREE.Vector3(0, hh, 0).applyQuaternion(quat);
    const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x + up.x, pos.y + up.y, pos.z + up.z).setRotation(quat).setLinvel(vel.x, vel.y, vel.z).setAngvel(angVel).setCcdEnabled(true).setAngularDamping(.4));
    this.world.createCollider(this._collider(d.shape, d.r * .92, hh * .97).setMass(d.mass).setFriction(d.friction).setRestitution(d.restitution).setCollisionGroups(grp(G_LOOSE, 0xffff)), b);
    const e = { body: b, mesh, def: d, type: node.ref.type, hh, age: 0, floorTime: 0, pv: { ...vel }, offset: new THREE.Vector3(0, -hh, 0) };
    this.scene.add(mesh); this.loose.push(e); return e;
  }
  removeLoose(e, keepMesh = false) {
    const i = this.loose.indexOf(e); if (i < 0) return; this.loose.splice(i, 1);
    this.world.removeRigidBody(e.body); if (!keepMesh) disposeTree(e.mesh);
  }
  spawnChunk(c, pos, quat, vel, k = 1) {
    if (this.chunks.length >= MAX_CHUNKS) this._removeChunk(0);
    const p = new THREE.Vector3(c.x, c.y, c.z).applyQuaternion(quat).add(pos), rnd = () => (Math.random() - .5) * 2;
    p.y = Math.max(p.y, c.hh + .03);
    const out = new THREE.Vector3(c.x + rnd() * .3, 0, c.z + rnd() * .3).normalize();
    const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(quat)
      .setLinvel(vel.x * .4 + out.x * c.kick * k, 1.6 + Math.random() * 2.2 * k, vel.z * .4 + out.z * c.kick * k).setAngvel({ x: rnd() * 7, y: rnd() * 7, z: rnd() * 7 }).setAngularDamping(1.2).setLinearDamping(.25));
    this.world.createCollider(this._collider(c.shape, c.r, c.hh).setDensity(.6).setFriction(.8).setRestitution(c.behavior === 'fish' ? .5 : .3).setCollisionGroups(grp(G_DEBRIS, G_WORLD | G_LOOSE | G_DEBRIS)), b);
    c.mesh.traverse(o => { if (o.isMesh) o.castShadow = !o.material.userData.noCast; });
    this.scene.add(c.mesh); const e = { body: b, mesh: c.mesh, age: 0, life: c.behavior === 'fish' ? 9 : 4.5 + Math.random() * 2, behavior: c.behavior, hop: .5 };
    this.chunks.push(e); return e;
  }
  _removeChunk(i) { const e = this.chunks[i]; this.chunks.splice(i, 1); this.world.removeRigidBody(e.body); disposeTree(e.mesh); }

  // Kulede duran eşyalar kinematik çarpıştırıcıdır: düşen eşya onlara gerçekten çarpar.
  syncStack(list) {
    while (this.stackBodies.length < list.length) {
      const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0));
      const c = this.world.createCollider(RAPIER.ColliderDesc.cylinder(.3, .3).setCollisionGroups(grp(G_STACK, G_LOOSE)), b);
      this.stackBodies.push({ b, c, key: null });
    }
    this.stackBodies.forEach((s, i) => {
      const it = list[i]; if (!it) { if (s.key !== 'off') { s.b.setTranslation({ x: 0, y: -50, z: 0 }, false); s.key = 'off'; } return; }
      if (s.key !== it.def) { s.c.setHalfHeight(it.def.h * .46); s.c.setRadius(it.def.r * .9); s.key = it.def; s.b.setTranslation(it.center, true); }
      s.b.setNextKinematicTranslation(it.center); s.b.setNextKinematicRotation(it.quat);
    });
  }

  step(dt, player, onFishHop) {
    this.playerBody.setNextKinematicTranslation({ x: player.pos.x, y: player.pos.y + .8, z: player.pos.z });
    for (const e of this.loose) { const v = e.body.linvel(); e.pv.x = v.x; e.pv.y = v.y; e.pv.z = v.z; }
    this.world.step();
    for (let i = this.loose.length - 1; i >= 0; i--) {
      const e = this.loose[i]; e.age += dt; const v = e.body.linvel();
      const dv = Math.hypot(v.x - e.pv.x, v.y - e.pv.y + 12.5 / 60, v.z - e.pv.z); // çarpışmanın yarattığı hız değişimi
      const p = e.body.translation(); if (p.y < .9 && Math.hypot(v.x, v.y, v.z) < 1.2) e.floorTime += dt;
      if (dv > .9 && e.age > .06) this.onImpact?.(e, dv);
      if (p.y < -3) this.onImpact?.(e, 99);
    }
    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const e = this.chunks[i]; e.age += dt;
      if (e.behavior === 'fish') { e.hop -= dt; if (e.hop <= 0 && e.body.translation().y < .3) { e.hop = .35 + Math.random() * .4; e.body.setLinvel({ x: (Math.random() - .5) * 2.6, y: 3 + Math.random() * 1.6, z: (Math.random() - .5) * 2.6 }, true); e.body.setAngvel({ x: (Math.random() - .5) * 14, y: (Math.random() - .5) * 14, z: 0 }, true); onFishHop?.(e.body.translation()); } }
      if (e.age > e.life) this._removeChunk(i);
    }
  }
  sync() { // görsel aktarım
    for (const e of this.loose) { const p = e.body.translation(), q = e.body.rotation(); e.mesh.quaternion.set(q.x, q.y, q.z, q.w); e.mesh.position.copy(e.offset).applyQuaternion(e.mesh.quaternion).add(p); }
    for (const e of this.chunks) { const p = e.body.translation(), q = e.body.rotation(); e.mesh.position.set(p.x, p.y, p.z); e.mesh.quaternion.set(q.x, q.y, q.z, q.w); e.mesh.scale.setScalar(Math.min(1, Math.max(.001, (e.life - e.age) * 2.5))); }
  }
  clear() {
    this.loose.forEach(e => disposeTree(e.mesh)); this.chunks.forEach(e => disposeTree(e.mesh));
    this.loose = []; this.chunks = []; this.stackBodies = []; this.world?.free(); this.world = null;
  }
  reset() { this.clear(); this.build(); }
  counts() { return { bodies: this.world.bodies.len(), colliders: this.world.colliders.len() }; }
}
