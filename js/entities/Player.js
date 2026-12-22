// Panik içindeki kurye: tamamen prosedürel model, katmanlı animasyon ve dinamik yüz.
import * as THREE from 'three';
import { G, M, Glow, Decal, mesh, group, bake, gold, chrome, disposeTree } from '../world/Kit.js';
import { Tex } from '../world/TextureFactory.js';
import { COSMETICS, DEFAULT_LOOK } from '../data/cosmetics.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, UP = V(0, 1, 0);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const DEG = Math.PI / 180;
export const TRAY_Y = 2.06;

export const FACES = { // yüz ifadeleri: göz, kaş yüksekliği, kaş açısı, ağız açıklığı, gülümseme, gözbebeği
  relaxed: [1, 0, .0, 0, 1, 1], doubt: [1.04, .02, -.32, .1, -.25, .92], alarmed: [1.24, .075, .28, .42, -.5, .74], panic: [1.42, .11, .48, .85, -.8, .56], terror: [1.66, .15, .62, 1.25, -1, .36],
  happy: [1.05, .06, .1, .75, 1.3, 1.1], dead: [.8, -.02, .55, .3, -1, .5],
};

export class Player {
  constructor(scene, look = DEFAULT_LOOK) {
    this.scene = scene; this.root = group(); scene.add(this.root); this.t = 0; this.phase = 0; this.yaw = Math.PI; this.state = 'Idle';
    this.face = [...FACES.relaxed]; this.squash = 0; this.squashV = 0; this.hatP = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; this.lean = V(0, 0, 0); this.blink = 2; this.sweatT = 0; this.weights = { sprint: 0, air: 0, slip: 0, vic: 0, over: 0 };
    this.drops = []; this.dropGeo = G.lathe('drop', [[0, -.05], [.035, -.03], [.045, 0], [.032, .035], [.012, .075], [0, .1]], 12);
    this.setLook(look);
  }
  setLook(look) {
    this.look = { ...DEFAULT_LOOK, ...look }; while (this.root.children.length) disposeTree(this.root.children[0]);
    const L = this.look, of = COSMETICS.outfit.items.find(i => i.id === L.outfit), metal = of.metal ? { r: .28, m: .9 } : { r: .75 };
    const skin = M('#f3b58a', { r: .55 }), shirt = M(of.shirt, metal), vest = M(of.vest, { r: .7 }), pants = M(of.pants, { r: .8 }), white = M('#ffffff', { r: .5 });
    this.rig = group(); this.root.add(this.rig);
    // --- Gövde
    const b = group();
    b.add(mesh(G.sph(.31, 28, 20), shirt, 0, .60, 0, 0, 0, 0, [1.02, 1.0, .92]), mesh(G.sph(.27, 24, 16), shirt, 0, .55, .1, 0, 0, 0, [1.02, .92, .92]));
    b.add(mesh(G.custom('vest', () => new THREE.SphereGeometry(.325, 28, 18, Math.PI * .72, Math.PI * 1.56, .35, 1.62)), vest, 0, .60, 0, 0, 0, 0, [1.03, 1.0, .97]));
    for (const y of [.52, .64]) b.add(mesh(G.tor(.322, .012, 6, 40), M('#fff3b0', { r: .3, e: '#ffe27a', ei: .35 }), 0, y, 0, Math.PI / 2, 0, 0, [1.03, .985, 1]));
    b.add(mesh(G.cyl(.29, .22, .16, 24), pants, 0, .36, .02), mesh(G.tor(.268, .025, 8, 32), M('#3a2416', { r: .5 }), 0, .435, .03, Math.PI / 2), mesh(G.box(.09, .07, .03, .01), gold(), 0, .435, .31));
    b.add(mesh(G.cone(.05, .09, 4), M('#14213d'), 0, .80, .235, Math.PI + .5), mesh(G.box(.05, .16, .02, .01), M('#14213d'), 0, .70, .315, -.32));
    // Sırttaki "kırılır" kolisi
    const kraft = M('#c98f55', { r: .9 }); b.add(mesh(G.box(.42, .36, .24, .02), kraft, 0, .64, -.40), mesh(G.bx(.425, .06, .245), M('#e9c98f', { r: .5 }), 0, .72, -.40), mesh(G.pl(.36, .2), Decal(Tex.label('KIRILIR!', { bg: '#e63946', fg: '#fff', border: '#fff', size: 120 })), 0, .61, -.523, 0, Math.PI));
    for (const s of [1, -1]) b.add(mesh(G.tor(.2, .022, 6, 20, Math.PI), M('#3a2416'), .16 * s, .64, -.1, 0, Math.PI / 2, 0, [1.3, 1, 1]));
    this.body = bake(b); this.rig.add(this.body);
    // --- Kafa
    this.head = group(); this.head.position.y = 1.2; this.rig.add(this.head);
    const h = group(); h.add(mesh(G.sph(.4, 36, 26), skin, 0, 0, 0, 0, 0, 0, [1.06, .98, .98]), mesh(G.sph(.2, 20, 14), skin, 0, -.2, .17, 0, 0, 0, [1.35, .8, 1]));
    for (const s of [1, -1]) h.add(mesh(G.sph(.085, 14, 10), skin, .42 * s, -.02, -.01, 0, 0, 0, [.5, 1, .8]), mesh(G.sph(.05, 10, 8), M('#e08f6a'), .447 * s, -.02, .015, 0, 0, 0, [.4, 1, .8]), mesh(G.sph(.06, 12, 8), M('#ff9a8a', { r: .8, o: .55 }), .27 * s, -.11, .29, 0, 0, 0, [1, .7, .4]));
    const hair = M(L.stache === 'beyaz' ? '#e8e8ea' : '#3b2314', { r: .85 }); h.add(mesh(G.custom('hair', () => new THREE.SphereGeometry(.415, 28, 14, Math.PI * 1.02, Math.PI * .96, .9, 1.05)), hair, 0, .0, -.012, 0, 0, 0, [1.05, 1, 1]));
    this.head.add(bake(h));
    this.nose = mesh(G.sph(.062, 16, 12), M('#ee9c77', { r: .45 }), 0, -.05, .43, 0, 0, 0, [1.05, .92, 1]); this.head.add(this.nose);
    // Gözler
    this.eyes = [1, -1].map(s => {
      const e = group(); e.position.set(.142 * s, .05, .325); const pupil = group(mesh(G.sph(.058, 18, 14), M('#16100c', { r: .12 }), 0, 0, 0, 0, 0, 0, [1, 1, .45]), mesh(G.sph(.017, 8, 6), Glow('#ffffff', 1.4), .02, .024, .025));
      e.add(mesh(G.sph(.13, 24, 18), M('#ffffff', { r: .16 }), 0, 0, 0, 0, 0, 0, [1, 1.12, .82]), pupil); e.pupil = pupil; this.head.add(e); return e;
    });
    this.brows = [1, -1].map(s => { const w = group(mesh(G.cap(.03, .13, 8), hair, 0, 0, 0, 0, 0, Math.PI / 2)); w.position.set(.15 * s, .24, .4); this.head.add(w); return w; });
    // Ağız
    this.mouth = group(); this.mouth.position.set(0, -.255, .36); this.mouthOpen = group(mesh(G.sph(.1, 20, 14), M('#4a0d14', { r: .6 }), 0, 0, 0, 0, 0, 0, [1.1, 1, .35]), mesh(G.sph(.05, 12, 8), M('#ff6b7d', { r: .5 }), 0, -.045, .022, 0, 0, 0, [1.2, .7, .5]), mesh(G.box(.11, .03, .02, .008), white, 0, .072, .024));
    this.smile = mesh(G.tor(.075, .012, 8, 20, Math.PI), M('#6e2418'), 0, .02, .012, 0, 0, Math.PI); this.mouth.add(this.mouthOpen, this.smile); this.head.add(this.mouth);
    this.stache = this._stache(L.stache); this.stache.position.set(0, -.13, .405); this.head.add(this.stache);
    const gl = this._glasses(L.glasses); if (gl) this.head.add(gl);
    this.hat = group(); this.hat.position.set(0, .25, -.02); this.hatInner = this._hat(L.hat); this.hat.add(this.hatInner); this.head.add(this.hat);
    // --- Bacaklar
    const shoeC = COSMETICS.shoes.items.find(i => i.id === L.shoes), sm = M(shoeC.color, { r: .45 });
    this.legs = [1, -1].map(s => {
      const thigh = mesh(G.cyl(.085, .075, 1, 14), pants), foot = group(); const big = L.shoes === 'palyaco' ? 1.55 : L.shoes === 'ordek' ? 1.25 : 1;
      foot.add(mesh(G.sph(.1, 18, 12), sm, 0, .065, .05, 0, 0, 0, [1.05, .78, 1.75 * big]), mesh(G.box(.2, .035, .36, .015), M(L.shoes === 'ordek' ? '#ff8a1f' : '#f4f1ea', { r: .7 }), 0, .018, .05, 0, 0, 0, [1, 1, big]));
      if (L.shoes === 'ordek') foot.add(mesh(G.sph(.055, 10, 8), sm, 0, .17, .12), mesh(G.sph(.025, 8, 6), M('#ff8a1f'), 0, .16, .18, 0, 0, 0, [1.3, .5, 1]), ...[1, -1].map(q => mesh(G.sph(.012, 6, 5), M('#111'), .03 * q, .185, .165)));
      if (L.shoes === 'palyaco') foot.add(mesh(G.sph(.045, 10, 8), M('#ffd23f'), 0, .13, .24)); if (L.shoes === 'kirmizi') foot.add(mesh(G.box(.17, .02, .05, .008), white, 0, .135, .1, -.4));
      const f = bake(foot); this.root.add(thigh, f); return { s, thigh, foot: f };
    });
    // --- Kollar ve eller
    this.arms = [1, -1].map(s => {
      const up = mesh(G.cyl(.07, .062, 1, 14), shirt), lo = mesh(G.cyl(.058, .05, 1, 14), skin), el = mesh(G.sph(.066, 14, 10), shirt), sh = mesh(G.sph(.085, 14, 10), shirt);
      const hand = group(mesh(G.sph(.085, 16, 12), white, 0, 0, 0, 0, 0, 0, [1.1, .62, 1])); for (let i = 0; i < 3; i++) hand.add(mesh(G.cap(.026, .06, 8), white, .055 * (i - 1), .045, .068, .55)); hand.add(mesh(G.cap(.026, .05, 8), white, -.085 * s, .035, 0, 0, 0, .8 * s), mesh(G.tor(.055, .02, 8, 16), white, 0, -.045, 0, Math.PI / 2));
      const hb = bake(hand); this.root.add(up, lo, el, sh, hb); return { s, up, lo, el, sh, hand: hb, pos: V(0, 0, 0) };
    });
    this.root.traverse(o => o.layers.enable(1));
  }
  _stache(id) {
    const g = group(), c = id === 'altin' ? gold() : M(id === 'beyaz' ? '#f4f4f6' : '#2e1a0e', { r: .75 }), n = 9;
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
      const t = i / (n - 1); let x, y, r;
      if (id === 'burma' || id === 'altin') { x = .02 + t * .22 - Math.max(0, t - .75) * .2; y = -.03 * Math.sin(t * 4) + Math.max(0, t - .4) * .26; r = .05 * (1 - t * .8); }
      else if (id === 'firca') { x = .01 + t * .085; y = -.012; r = .042; }
      else { x = .025 + t * .235; y = .02 - t * t * .13; r = .072 * Math.pow(1 - t, .55) + .014; }
      g.add(mesh(G.sph(1, 14, 10), c, x * s, y, -Math.pow(x, 2) * 1.25, 0, 0, 0, [r * 1.15, r, r * .85]));
    }
    return bake(g);
  }
  _glasses(id) {
    if (id === 'yok') return null; const g = group(), f = id === 'kalp' ? M('#ff3d6e', { r: .3 }) : id === 'gunes' ? M('#15151c', { r: .3 }) : gold(), lens = id === 'yuvarlak' ? M('#dff4ff', { r: .05, o: .18 }) : id === 'kalp' ? M('#ff7aa0', { r: .1, o: .45 }) : M('#101018', { r: .08, o: .72 });
    for (const s of [1, -1]) {
      if (id === 'kalp') { g.add(mesh(G.sph(.075, 14, 10), f, .142 * s - .055, .1, .455, 0, 0, 0, [1, 1, .25]), mesh(G.sph(.075, 14, 10), f, .142 * s + .055, .1, .455, 0, 0, 0, [1, 1, .25]), mesh(G.cone(.118, .17, 16), f, .142 * s, .005, .455, Math.PI, 0, 0, [1, 1, .2])); }
      else g.add(mesh(G.tor(.135, .014, 8, 30), f, .148 * s, .05, .455), mesh(G.circ(.13, 28), lens, .148 * s, .05, .458));
      g.add(mesh(G.cyl(.01, .01, .4, 6), f, .39 * s, .06, .25, Math.PI / 2, 0, 0));
    }
    g.add(mesh(G.cyl(.012, .012, .06, 6), f, 0, .06, .47, 0, 0, Math.PI / 2)); return bake(g);
  }
  _hat(id) {
    const g = group(), y = M('#ffb703', { r: .7 }), nv = M('#14213d', { r: .7 });
    if (id === 'kasket') g.add(mesh(G.hemi(.41, 32, 12), y, 0, 0, 0, 0, 0, 0, [1.06, .82, 1.04]), mesh(G.sph(.4, 30, 12), y, 0, .17, -.03, 0, 0, 0, [1.12, .38, 1.1]), mesh(G.tor(.412, .04, 8, 36), nv, 0, .02, 0, Math.PI / 2, 0, 0, [1.05, 1.03, 1]), mesh(G.sph(.3, 24, 10), nv, 0, .045, .36, -.12, 0, 0, [1.12, .12, .8]), mesh(G.circ(.1, 24), Decal(Tex.label('K', { w: 128, h: 128, size: 110, bg: '#e63946', fg: '#fff', border: null })), 0, .15, .431, -.18), mesh(G.sph(.035, 10, 8), nv, 0, .325, -.03));
    else if (id === 'fes') g.add(mesh(G.cyl(.25, .33, .36, 32), M('#b3122b', { r: .8 }), 0, .2, 0), mesh(G.cyl(.012, .012, .05, 6), M('#111'), 0, .4, 0), mesh(G.tube('tas', [[0, .42, 0], [.16, .41, .04], [.27, .3, .06], [.3, .14, .06]], .012, 16, 6), M('#111')), mesh(G.cap(.03, .08, 8), M('#111'), .3, .1, .06));
    else if (id === 'baret') g.add(mesh(G.hemi(.43, 30, 12), M('#ff8a1f', { r: .3 }), 0, .02, 0, 0, 0, 0, [1.02, .86, 1.1]), mesh(G.cyl(.47, .48, .03, 34), M('#ff8a1f', { r: .3 }), 0, .03, .05), mesh(G.box(.09, .1, .82, .04), M('#ffa94d', { r: .3 }), 0, .34, 0, 0, 0, 0, [1, 1, 1]), mesh(G.pl(.24, .11), Decal(Tex.label('ÖNCE KULE', { w: 512, h: 220, bg: '#fff', size: 92 })), 0, .2, .47, -.35));
    else if (id === 'asci') { g.add(mesh(G.cyl(.36, .37, .22, 32), M('#fff', { r: .9 }), 0, .12, 0)); for (let i = 0; i < 7; i++) { const a = i * .9; g.add(mesh(G.sph(.2, 16, 12), M('#fff', { r: .9 }), Math.cos(a) * .22, .32 + (i % 2) * .03, Math.sin(a) * .22)); } g.add(mesh(G.sph(.24, 16, 12), M('#fff', { r: .9 }), 0, .4, 0)); }
    else if (id === 'silindir') g.add(mesh(G.cyl(.32, .3, .42, 34), M('#17171f', { r: .35 }), 0, .23, 0), mesh(G.cyl(.5, .5, .03, 38), M('#17171f', { r: .35 }), 0, .03, 0), mesh(G.cyl(.312, .312, .08, 34), M('#c1121f', { r: .4 }), 0, .09, 0));
    else { g.add(mesh(G.cyl(.37, .36, .14, 34, true), M('#f0b53a', { r: .22, m: 1, ds: true }), 0, .08, 0), mesh(G.tor(.365, .025, 8, 36), gold(), 0, .015, 0, Math.PI / 2)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.add(mesh(G.cone(.09, .18, 4), gold(), Math.cos(a) * .355, .22, Math.sin(a) * .355, 0, -a, 0, [.4, 1, 1]), mesh(G.sph(.032, 10, 8), M(i % 2 ? '#e63946' : '#4cc9f0', { r: .1, e: i % 2 ? '#e63946' : '#4cc9f0', ei: .6 }), Math.cos(a) * .36, .33, Math.sin(a) * .36)); } }
    return bake(g);
  }

  // s: { pos, vel, ground, vy, sprint, slip, stun, lean (rad), panic, mode: null|'victory'|'gameover', trayPos, trayQuat, look, dt }
  update(dt, s) {
    this.t += dt; const t = this.t, sp = Math.hypot(s.vel.x, s.vel.z), W = this.weights, deg = s.lean / DEG, panic = s.panic;
    // Durum seçimi
    this.state = s.mode === 'victory' ? 'Victory' : s.mode === 'gameover' ? 'Game Over' : !s.ground ? (s.vy > .5 ? 'Jump' : 'Falling') : this.squash < -.12 ? 'Landing' : s.slip > .5 && sp > 1 ? 'Slipping' : deg > 60 || panic > .75 ? 'Panic' : deg > 30 ? 'Balancing' : sp > 5 ? 'Sprint' : sp > .3 ? 'Walk' : 'Idle';
    W.sprint = damp(W.sprint, clamp((sp - 4.4) / 2.5, 0, 1), 8, dt); W.air = damp(W.air, s.ground ? 0 : 1, 14, dt); W.slip = damp(W.slip, this.state === 'Slipping' ? 1 : 0, 7, dt); W.vic = damp(W.vic, s.mode === 'victory' ? 1 : 0, 6, dt); W.over = damp(W.over, s.mode === 'gameover' ? 1 : 0, 4, dt);
    // Yön
    if (s.faceYaw !== undefined) this.yaw = angDamp(this.yaw, s.faceYaw, 7, dt); else if (sp > .5) this.yaw = angDamp(this.yaw, Math.atan2(s.vel.x, s.vel.z), 11, dt);
    this.root.position.set(s.pos.x, s.pos.y, s.pos.z); this.root.rotation.y = this.yaw;
    // Squash & stretch yayı
    this.squashV += (-this.squash * 190 - this.squashV * 15) * dt; this.squash += this.squashV * dt; const sq = clamp(this.squash, -.38, .3);
    this.phase += dt * (3.2 + sp * 2.15) * (sp > .2 || W.slip > .3 ? 1 : 0) * (1 + W.slip * 1.2);
    const run = clamp(sp / 4, 0, 1), ph = this.phase, tr = panic > .35 ? (panic - .35) * .035 : 0, shake = () => (Math.random() - .5) * tr;
    const bob = Math.abs(Math.sin(ph)) * (.045 + .05 * W.sprint) * run, breathe = Math.sin(t * (2 + panic * 9)) * .012 * (1 + panic);
    this.rig.position.set(shake(), bob * (1 - W.air) - .24 * W.over, shake()); this.rig.scale.set(1 - sq * .55 + breathe, 1 + sq + breathe * .4, 1 - sq * .55 + breathe);
    const cs = Math.cos(this.yaw), sn = Math.sin(this.yaw), lx = Math.sin(s.lean) * s.leanX, lz = Math.sin(s.lean) * s.leanZ; // kule yönü, gövde karşı ağırlık verir
    const llx = lx * cs - lz * sn, llz = lx * sn + lz * cs;
    this.rig.rotation.x = damp(this.rig.rotation.x, .06 * run + .34 * W.sprint - llz * .22 - .16 * W.slip * Math.sin(t * 9) - W.vic * .1 + W.over * .32, 10, dt);
    this.rig.rotation.z = damp(this.rig.rotation.z, llx * .30 + Math.sin(ph) * .06 * run + W.slip * Math.sin(t * 11) * .16 + W.vic * Math.sin(t * 9) * .16, 12, dt);
    this.rig.rotation.y = Math.sin(ph) * .1 * run + W.vic * Math.sin(t * 4.5) * .3;
    // Bacaklar: minik ama gayretli
    for (const L of this.legs) {
      const a = ph + (L.s > 0 ? 0 : Math.PI), st = (.2 + .13 * W.sprint) * run; let fz = Math.sin(a) * st, fy = Math.max(0, Math.cos(a)) * (.1 + .11 * W.sprint) * run, fx = .125 * L.s, pr = Math.max(0, Math.cos(a)) * .5 * run - Math.max(0, -Math.sin(a)) * .35 * run;
      if (sp < .3 && deg > 25 && s.ground) { fy += Math.max(0, Math.sin(t * 16 + (L.s > 0 ? 0 : Math.PI))) * .06 * clamp((deg - 25) / 30, 0, 1); }
      fz = lerp(fz, .1 * L.s * Math.sin(t * 22), W.air); fy = lerp(fy, -.02 + Math.sin(t * 24 + L.s) * .05, W.air); fx += W.slip * L.s * (.1 + Math.sin(t * 13 + L.s) * .09); fy += W.vic * Math.max(0, Math.sin(t * 9 + (L.s > 0 ? 0 : Math.PI))) * .2; fz += W.over * .28; fx += W.over * .06 * L.s;
      L.foot.position.set(fx, fy, fz); L.foot.rotation.set(pr - W.over * .7, .14 * L.s, 0);
      stretch(L.thigh, V(.115 * L.s, .36 + bob - .24 * W.over, .01), V(fx, fy + .09, fz - .02));
    }
    // Yüz: kule açısı veya panik hangisi yüksekse
    const f = s.mode === 'victory' ? FACES.happy : s.mode === 'gameover' ? FACES.dead : deg >= 80 ? FACES.terror : deg >= 60 ? FACES.panic : deg >= 45 ? FACES.alarmed : deg >= 30 || panic > .55 ? FACES.doubt : FACES.relaxed;
    for (let i = 0; i < 6; i++) this.face[i] = damp(this.face[i], f[i] + (i === 0 ? panic * .14 : 0), 13, dt);
    const [es, by, br, mo, sm, pu] = this.face; this.blink -= dt; const bl = this.blink < .12 && panic < .6 ? .1 : 1; if (this.blink < 0) this.blink = 1.6 + Math.random() * 3;
    const look = this.head.worldToLocal((s.look || V(0, 3, 0)).clone());
    this.eyes.forEach((e, i) => {
      e.scale.set(es, es * bl, es); const d = look.clone().sub(e.position); d.z = Math.max(d.z, .3); d.normalize();
      e.pupil.position.set(clamp(d.x, -.6, .6) * .085 + (this.state === 'Panic' ? Math.sin(t * 30 + i) * .008 : 0), clamp(d.y, -.6, .5) * .1, .098); e.pupil.scale.setScalar(pu / Math.sqrt(es));
      const w = this.brows[i], sd = i ? -1 : 1; w.position.y = .225 + by + (es - 1) * .13; w.rotation.z = br * sd * (f === FACES.doubt && i ? -.6 : 1); if (f === FACES.doubt && i) w.position.y += .045;
    });
    this.mouthOpen.scale.set(1 + mo * .12, Math.max(.001, mo * .95), 1); this.mouthOpen.visible = mo > .06; this.mouthOpen.position.y = -mo * .035; if (mo > .5 && !W.vic) this.mouthOpen.scale.y *= 1 + Math.sin(t * 34) * .08;
    this.smile.visible = mo < .12; this.smile.rotation.z = sm >= 0 ? Math.PI : 0; this.smile.position.y = sm >= 0 ? .03 : -.045; this.smile.scale.y = Math.max(.15, Math.abs(sm)) * .7;
    this.stache.rotation.z = Math.sin(t * 3) * .03 + Math.sin(t * 38) * .06 * panic; this.stache.position.y = -.13 + mo * .022 + sm * .006; this.stache.scale.set(1 + sm * .06, 1 + panic * .1 * Math.sin(t * 26), 1);
    this.head.rotation.set(-.12 + llz * .15 - W.sprint * .22 + W.over * .35 - W.vic * .1, -.0 + Math.sin(t * .9) * .05 * (1 - panic) + W.over * Math.sin(t * 2.2) * .28, -this.rig.rotation.z * .5 + Math.sin(ph) * .03 * run);
    this.head.position.y = 1.2 + Math.sin(ph * 2) * .012 * run;
    // Şapka: gecikmeli yay
    const hp = this.hatP, ay = clamp(s.acc?.y || 0, -25, 25), ax = (s.acc?.x || 0) * cs - (s.acc?.z || 0) * sn, az = (s.acc?.x || 0) * sn + (s.acc?.z || 0) * cs;
    hp.vy += (-hp.y * 150 - hp.vy * 8 - ay * 1.4) * dt; hp.y += hp.vy * dt; if (hp.y < -.01) { hp.y = -.01; hp.vy *= -.35; } hp.y = Math.min(hp.y, .32);
    hp.vx += (-(hp.x + W.sprint * .3) * 95 - hp.vx * 7 - clamp(az, -20, 20) * .55 + Math.sin(t * 27) * panic * 9) * dt; hp.x += hp.vx * dt; hp.vz += (-hp.z * 95 - hp.vz * 7 + clamp(ax, -20, 20) * .55 + Math.sin(t * 23) * panic * 12) * dt; hp.z += hp.vz * dt;
    this.hat.position.y = .25 + hp.y; this.hat.rotation.set(clamp(hp.x, -.7, .5), hp.y * 2.2, clamp(hp.z, -.5, .5));
    // Kollar: tepsiyi alttan kavrar, dirsekler tepsi eğimine karşı esner
    this.root.updateMatrixWorld(true); const inv = this.root.matrixWorld.clone().invert();
    for (const A of this.arms) {
      const sh = V(.27 * A.s, .8, 0).applyMatrix4(this.rig.matrix); let tgt;
      if (s.trayPos) { tgt = V(.36 * A.s * cs, -.075, -.36 * A.s * sn).applyQuaternion(s.trayQuat).add(s.trayPos).applyMatrix4(inv); tgt.x += shake() * 1.3; tgt.y += shake() * 1.3 + Math.sin(t * 5 + A.s) * .006; }
      const free = V(.5 * A.s + Math.sin(t * 9 + A.s) * .12, 1.65 + Math.sin(t * 9 + A.s) * .22, .12), sad = V(.5 * A.s, 1.28, .12); // zafer / yenilgi pozları
      const goal = tgt ? tgt : V(.42 * A.s, .5, .1); if (W.vic > .01) goal.lerp(free, W.vic); if (W.over > .01) goal.lerp(sad, W.over);
      A.pos.lerp(goal, 1 - Math.exp(-40 * dt)); const len = sh.distanceTo(A.pos), mid = sh.clone().lerp(A.pos, .5), bend = Math.sqrt(Math.max(.004, .36 - (len / 2) ** 2)) * .75; mid.x += A.s * (bend + .1); mid.z -= .06; mid.y -= .05;
      stretch(A.up, sh, mid); stretch(A.lo, mid, A.pos); A.el.position.copy(mid); A.sh.position.copy(sh); A.hand.position.copy(A.pos); if (s.trayQuat && !W.vic) A.hand.quaternion.copy(this.root.quaternion).invert().multiply(s.trayQuat).multiply(this.root.quaternion);
    }
    this._sweat(dt, panic, deg);
  }
  land(v) { this.squashV -= clamp(v * .55, .8, 5.5); }
  jump() { this.squashV += 3.2; }
  // Ter damlaları: kafadan fırlayıp yay çizen gerçek 3B damlalar
  _sweat(dt, panic, deg) {
    const rate = deg > 60 ? 13 : deg > 45 ? 6 : panic > .5 ? 3.5 : 0; this.sweatT -= dt;
    if (rate && this.sweatT <= 0 && this.drops.length < 18) {
      this.sweatT = 1 / rate; const m = mesh(this.dropGeo, M('#7fd4ff', { r: .05, o: .9, e: '#2aa9ff', ei: .35, dw: true })), a = Math.random() * 6.283, h = this.head.getWorldPosition(V(0, 0, 0)); m.layers.enable(1);
      m.position.set(h.x + Math.cos(a) * .4, h.y + .16 + Math.random() * .15, h.z + Math.sin(a) * .4); m.userData.v = V(Math.cos(a) * (1.1 + Math.random()), 1.9 + Math.random() * 1.2, Math.sin(a) * (1.1 + Math.random())); m.userData.life = 1; this.scene.add(m); this.drops.push(m);
    }
    for (let i = this.drops.length - 1; i >= 0; i--) { const d = this.drops[i], v = d.userData.v; d.userData.life -= dt; v.y -= 9.5 * dt; d.position.addScaledVector(v, dt); d.quaternion.setFromUnitVectors(UP, v.clone().negate().normalize()); d.scale.setScalar(Math.min(1, d.userData.life * 3) * 1.15); if (d.userData.life <= 0 || d.position.y < .03) { d.removeFromParent(); this.drops.splice(i, 1); } }
  }
  headPos(out) { return this.head.getWorldPosition(out); }
  dispose() { this.drops.forEach(d => d.removeFromParent()); this.drops = []; disposeTree(this.root); }
}
function angDamp(a, b, k, dt) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * (1 - Math.exp(-k * dt)); }
const _d = V(0, 0, 0);
function stretch(m, a, b) { _d.copy(b).sub(a); const l = _d.length() || .001; m.position.copy(a).addScaledVector(_d, .5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(l)); }

// Kuryenin tepsisi: ayrı nesne, kule fiziği tarafından eğilir
export function createTray() {
  const g = group(mesh(G.lathe('bigtray', [[0, -.02], [.5, -.02], [.6, .04], [.612, .05], [.6, .056], [.5, 0], [0, 0]], 48), chrome()), mesh(G.tor(.606, .014, 8, 48), gold(), 0, .05, 0, Math.PI / 2), mesh(G.circ(.47, 40), M('#1f3b73', { r: .6 }), 0, .003, 0, -Math.PI / 2), mesh(G.ring(.4, .43, 40), gold(), 0, .006, 0, -Math.PI / 2));
  const b = bake(g); b.traverse(o => o.layers.enable(1)); return b;
}
