// Ana menünün canlı 3B dioraması: kurye kendi kendine dengeye çalışır.
import * as THREE from 'three';
import { buildDiorama } from '../world/LevelBuilder.js';
import { truck as makeTruck } from '../world/Props.js';
import { THEMES } from '../data/levels.js';
import { disposeTree, G, M, mesh, group } from '../world/Kit.js';
import { animTruck } from './DeliveryCinematic.js';

export class MenuScene {
  constructor(scene, env) { this.scene = scene; this.env = env; this.t = 0; this.view = 'main'; this.u = 0; this.theme = THEMES.terrace; this.d = buildDiorama(this.theme); scene.add(this.d); this.truck = makeTruck(); this.truck.position.set(4.3, 0, -5.2); this.truck.rotation.y = -.5; this.pad = group(mesh(G.cyl(4.6, 4.5, .35, 56), M('#4a5478', { r: .8 }), 4.3, -.19, -5.2), mesh(G.cyl(4.55, 3.4, .9, 56), M('#14213d', { r: .5 }), 4.3, -.8, -5.2), mesh(G.tor(4.57, .07, 10, 64), M('#ffc629', { r: .5 }), 4.3, -.02, -5.2, Math.PI / 2)); scene.add(this.pad); scene.add(this.truck); env.set(this.theme); env.anchors = [{ x: 0, y: 3, z: 2.5, color: '#ffd9a0', i: .8 }]; this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); }
  // Kuryenin ufak düzeltmeleri (kontrolcü)
  input(stack) { const n = stack.nodes, e = n.length ? n[n.length - 1].ax * .6 + n[0].ax * .4 + .5 * n[0].wx : 0; this.u += ((Math.abs(e) > .16 ? -Math.sign(e) * .85 : 0) - this.u) * .06; return this.u; }
  update(dt, rig, player) {
    this.t += dt; const t = this.t; this.d.userData.tick(t); animTruck(this.truck, Math.sin(t * 7) > 0); this.truck.userData.truck.open = .0; this.truck.userData.truck.body.position.y = Math.sin(t * 34) * .006;
    const wide = innerWidth / innerHeight > 1.2; let fov = 40; if (this.view === 'wardrobe') { this.pos.set(Math.sin(t * .35) * .5 - .1, 1.75, 4.3); this.look.set(wide ? 1.05 : 0, 1.28, 0); fov = 40; } else { const a = Math.sin(t * .16) * .32 - .12; this.pos.set(Math.sin(a) * 9.4, 3.1 + Math.sin(t * .2) * .25, Math.cos(a) * 9.4); this.look.set(wide ? -1.75 : 0, 2.0, 0); } rig.cinematic(dt, this.pos, this.look, fov, 2.4);
  }
  dispose() { disposeTree(this.d); disposeTree(this.truck); disposeTree(this.pad); }
}
