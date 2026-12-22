// Nakliye Savaşları: 4 kuryenin yarışı. Yetki kuralı basit: herkes yalnızca kendi kuryesine olanları hesaplar
// (botlarınkini oda sahibi), sonucu duyurur. Böylece gecikmede bile kendi kuryen anında tepki verir.
import * as THREE from 'three';
import { G, M, Glow, mesh, group, bake, chrome, disposeTree } from '../world/Kit.js';
import { Tex, FONT } from '../world/TextureFactory.js';
import { Player } from '../entities/Player.js';
import { PlayerController } from '../entities/PlayerController.js';
import { Tower } from '../engine/Tower.js';
import { CollisionManager } from '../engine/CollisionManager.js';
import { buildRace, RACE_W } from '../world/RaceTrack.js';
import { ITEMS, ITEM_KEYS } from '../data/items.js';
import { POWERS, COLORS, CARGO, rollPower } from './powers.js';

const START_X = [-5.1, -1.7, 1.7, 5.1], MAX_ITEMS = 6, R = Math.random, clamp = THREE.MathUtils.clamp, SEND = 1 / 15;
const esc = (s) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const nameTag = (name, color) => { const c = document.createElement('canvas'); c.width = 384; c.height = 80; const g = c.getContext('2d'); g.font = `46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#14213d'; g.strokeText(name, 192, 42); g.fillStyle = color; g.fillText(name, 192, 42); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }); m.userData.ownMap = true; const s = new THREE.Sprite(m); s.scale.set(1.92, .4, 1); s.renderOrder = 45; return s; };
const boxMesh = () => { const m = M('#7a5cff', { r: .35, e: '#5a3cff', ei: .5 }), q = M('#ffffff', { r: .6, map: Tex.label('?', { w: 128, h: 128, bg: '#ffc629', fg: '#14213d', border: null, size: 120 }) }), g = group(mesh(G.box(.7, .7, .7, .08), m)); for (let i = 0; i < 4; i++) g.add(mesh(G.pl(.5, .5), q, Math.sin(i * Math.PI / 2) * .356, 0, Math.cos(i * Math.PI / 2) * .356, 0, i * Math.PI / 2)); return bake(g); };
const bananaMesh = () => { const y = M('#ffd93b', { r: .5 }), g = group(mesh(G.cone(.05, .16, 8), M('#6b4a1a'), 0, .2, 0)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.add(mesh(G.cap(.055, .26, 8), y, Math.cos(a) * .15, .07, Math.sin(a) * .15, 0, -a, 1.25)); } return bake(g); };
const chickenMesh = () => { const w = M('#fffdf5', { r: .8 }), r = M('#e63946', { r: .5 }), o = M('#ff9f1c', { r: .5 }), g = group(mesh(G.sph(.26, 18, 14), w, 0, .36, 0, 0, 0, 0, [.9, .9, 1.15]), mesh(G.sph(.16, 16, 12), w, 0, .66, .2), mesh(G.cone(.05, .14, 8), o, 0, .65, .4, Math.PI / 2), mesh(G.cone(.12, .26, 8), w, 0, .5, -.32, -1)); for (const s of [1, -1]) g.add(mesh(G.sph(.026, 8, 6), M('#111'), .08 * s, .7, .33), mesh(G.box(.1, .025, .02, .008), M('#111'), .08 * s, .755, .33, 0, 0, .5 * s), mesh(G.sph(.13, 10, 8), w, .24 * s, .4, -.02, 0, 0, .3 * s, [.4, .8, 1.2]), mesh(G.cyl(.02, .02, .18, 6), o, .09 * s, .09, 0)); for (let i = 0; i < 3; i++) g.add(mesh(G.sph(.05, 8, 6), r, 0, .83, .13 + i * .06)); return bake(g); };
const gloveMesh = () => { const re = M('#e5232f', { r: .3 }), g = group(mesh(G.sph(.36, 20, 14), re, 0, 0, 0, 0, 0, 0, [.95, .95, 1.15]), mesh(G.sph(.16, 14, 10), re, .3, .08, -.05), mesh(G.cyl(.23, .26, .24, 18), M('#fff', { r: .7 }), 0, 0, -.42, Math.PI / 2)); return bake(g); };
const bombMesh = () => bake(group(mesh(G.box(.5, .42, .5, .04), M('#c98f55', { r: .9 })), mesh(G.bx(.51, .08, .51), M('#e63946', { r: .5 })), mesh(G.cyl(.13, .13, .06, 20), M('#fff', { r: .4 }), 0, .24, 0), mesh(G.bx(.02, .02, .1), M('#111'), 0, .28, .03)));

export class RaceMode {
  constructor(game, cfg) {
    Object.assign(this, { g: game, cfg, scene: game.scene, room: game.room, W: RACE_W, cd: 3.4, t: 0, sendT: 0, things: [], fxs: [], bomb: null, placed: 0, endT: Infinity, over: false, seq: 0, finT: 0 });
    const tr = this.track = buildRace(cfg.seed, cfg.th, this.scene); this.chunks = tr.chunks; this.finishZ = tr.finishZ; this.host = this.room.host; this.cargo = CARGO[cfg.cargo];
    this.boxes = tr.boxes.map(b => { const m = boxMesh(); m.position.set(b.x, .75, b.z); this.scene.add(m); return { ...b, m, off: 0 }; });
    this.racers = cfg.players.map((p, i) => this._racer(p, i)); this.me = this.racers.find(r => r.me); this.byId = new Map(this.racers.map(r => [r.id, r]));
    this.mark = mesh(G.ring(.62, .78, 36), new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: .8, depthWrite: false }), 0, .04, 0, -Math.PI / 2); this.mark.visible = false; this.scene.add(this.mark);
  }
  _racer(p, i) {
    const me = p.id === this.room.me, r = { ...p, i, me, color: COLORS[p.id] || COLORS[i], place: 0, fin: false, shield: 0, turbo: 0, hold: null, spin: 0, grace: 0, shove: 0, boxCool: 0, depot: false, x0: START_X[i], z0: -4.5, types: [...this.cargo], lx: 0, lz: 0, panic: 0, auth: me || (!!p.bot && this.host), gone: false, quiet: 0 };
    r.ring = mesh(G.ring(.42, .54, 32), new THREE.MeshBasicMaterial({ color: r.color, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 0, .03, 0, -Math.PI / 2); r.ring.castShadow = false; this.scene.add(r.ring);
    r.bubble = mesh(G.sph(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending })); r.bubble.scale.set(.85, 1.25, .85); r.bubble.visible = false; this.scene.add(r.bubble);
    if (me) return r;
    r.tag = nameTag(p.name, r.color); this.scene.add(r.tag); r.pl = new Player(this.scene, p.look); r.pl.yaw = Math.PI; r.pl.root.traverse(o => o.layers.disable(1)); r.pc = new PlayerController(); r.pc.reset(r.x0, r.z0); r.tw = new Tower(this.scene, this.g.physics, this.g.fx, false); this.cargo.forEach(t => r.tw.add(t)); r.tw.onDetach = () => { const q = r.pc.pos; this.g.audio.play('fall', { x: q.x, z: q.z, vol: .5 }); }; r.tw.onBreak = (t, q) => this.g.audio.play(ITEMS[t].sound, { x: q.x, z: q.z, vol: .6 });
    r.net = { x: r.x0, y: 0, z: r.z0, vx: 0, vz: 0, age: 0 }; if (p.bot) Object.assign(r, { think: 0, tx: r.x0, lane: r.x0, runT: 1 + R() * 2, run: false, useT: 0, jump: false, stuck: 0, lastZ: r.z0, skill: .5 + R() * .3 }); return r;
  }
  get locked() { return this.cd > 0 || this.me.fin || this.over; }
  pcOf(r) { return r.me ? this.g.pc : r.pc; }
  posOf(r) { return this.pcOf(r).pos; }
  twOf(r) { return r.me ? this.g.tower : r.tw; }
  live() { return this.racers.filter(r => !r.gone); }
  // Sıralama: bitirenler geliş sırasıyla, kalanlar ne kadar ileride olduklarıyla
  order() { return this.live().sort((a, b) => (a.place || 9) - (b.place || 9) || this.posOf(a).z - this.posOf(b).z); }
  rank(r) { return this.order().indexOf(r) + 1; }
  ahead(r) { const o = this.order().filter(q => !q.fin || q === r), i = o.indexOf(r); return i > 0 ? o[i - 1] : o[1] || null; }
  nearest(r, range) { const p = this.posOf(r); let best = null, bd = range; for (const o of this.live()) if (o !== r && !o.fin) { const q = this.posOf(o), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = o; } } return best; }

  // ————— Olaylar —————
  send(e) { this.room.event(e); this.on(e); }
  say(html) { this.g.ui.rhud.feed(html); }
  tag(r) { return `<b style="color:${r.color}">${esc(r.me ? 'Sen' : r.name)}</b>`; }
  // Güç kullan (yalnızca yetkili taraf çağırır)
  use(r) {
    if (!r?.hold || r.spin > 0 || r.fin || this.cd > 0 || this.over || !r.auth) return; const p = r.hold, P = POWERS[p], q = this.posOf(r), e = { k: 'use', from: r.id, p, x: q.x, z: q.z, id: `${r.id}-${++this.seq}` };
    if (p === 'yumruk' || p === 'miknatis') { const t = this.nearest(r, P.range); if (t) e.to = t.id; else if (p === 'miknatis') return this._deny(r, 'Yakında kimse yok'); }
    if (p === 'tavuk' || p === 'koli' || p === 'takas') { const t = this.ahead(r); if (!t || (p === 'koli' && this.bomb)) return this._deny(r, t ? 'Zaten bir koli dolaşıyor' : 'Hedef yok'); e.to = t.id; if (p === 'takas') { const o = this.posOf(t); if (o.z > q.z) return this._deny(r, 'Önünde kimse yok'); e.x2 = o.x; e.z2 = o.z; } }
    r.hold = null; this.send(e);
  }
  _deny(r, why) { if (r.me) { this.g.audio.play('deny', { gap: .3 }); this.g.ui.note.toast(why); } else r.hold = null; }
  on(e) {
    const g = this.g, f = this.byId.get(e.from), t = e.to !== undefined ? this.byId.get(e.to) : null; if (!f || (e.to !== undefined && !t)) return; const P = e.p && POWERS[e.p];
    if (e.k === 'use' && P) {
      if (t) this.say(`${this.tag(f)} ${P.icon} ${this.tag(t)}`); else if (e.p !== 'balon' && e.p !== 'cay') this.say(`${this.tag(f)} ${P.icon}`); const a = { x: e.x, z: e.z }, at = { x: a.x, z: a.z };
      if (e.p === 'yumruk') { const m = gloveMesh(), sp = mesh(G.cyl(.07, .07, 1, 8), chrome()); this.scene.add(m, sp); this.fxs.push({ k: 'glove', m, sp, f, t, u: 0, dz: -1 }); g.audio.play('boing', at); }
      else if (e.p === 'muz') { const m = bananaMesh(); m.position.set(a.x, 0, a.z + .75); this.scene.add(m); this.things.push({ k: 'muz', id: e.id, x: a.x, z: a.z + .75, m, f, age: 0, max: 60 }); g.audio.play('pop', at); }
      else if (e.p === 'miknatis' && t) { this.fxs.push({ k: 'magnet', f, t, u: 0 }); g.audio.play('laser', at); if (t.auth) this._steal(t, f); }
      else if (e.p === 'tavuk' && t) { const m = chickenMesh(); this.scene.add(m); this.things.push({ k: 'tavuk', id: e.id, x: a.x, z: a.z - .8, m, f, t, age: 0, max: 8 }); g.audio.play('meow', at); if (t.me) g.ui.note.big('TAVUK GELİYOR!', 'Zıpla ya da kaç', 'warn'); }
      else if (e.p === 'balon') { f.shield = 9; g.audio.play('bubble', at); } else if (e.p === 'cay') { f.turbo = 3.2; g.audio.play('robotCharge', at); }
      else if (e.p === 'korna') { g.audio.play('horn', at); const m = mesh(G.ring(.86, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }), a.x, .12, a.z, -Math.PI / 2); this.scene.add(m); this.fxs.push({ k: 'ring', m, u: 0, R: P.range }); for (const r of this.racers) if (r.auth && r !== f && !r.fin && !r.gone) { const q = this.posOf(r), dx = q.x - a.x, dz = q.z - a.z, d = Math.hypot(dx, dz); if (d < P.range) this.hurt(r, { dx: dx / (d || 1), dz: dz / (d || 1), power: 3.6, spill: 1, cause: 'korna' }); } }
      else if (e.p === 'koli' && t) this._bomb(t, 9); else if (e.p === 'takas' && t) { this._warp(f, e.x2, e.z2); this._warp(t, a.x, a.z); g.audio.play('swoosh', at); if (t.me) g.ui.note.big('ADRES KARIŞTI!', `${esc(f.name)} yerine geçti`, 'warn'); }
    } else if (e.k === 'steal') { f.quiet = 1; }
    else if (e.k === 'gift' && t?.auth && ITEMS[e.item]) { const w = this.twOf(t); if (w.count < MAX_ITEMS && !t.fin) { w.add(e.item); if (t.me) { g.audio.play('pickup'); g.ui.note.toast(`${ITEMS[e.item].name} artık senin`); } } }
    else if (e.k === 'gone') { const i = this.things.findIndex(q => q.id === e.id); if (i >= 0) { const q = this.things[i]; g.fx.dust(q, q.k === 'tavuk' ? '#ffffff' : '#ffe27a', 14, .5, 2); disposeTree(q.m); this.things.splice(i, 1); } }
    else if (e.k === 'bomb' && t) this._bomb(t, clamp(e.t, .2, 9)); else if (e.k === 'boom') this._boom(f);
    else if (e.k === 'fin') { this._finFx(f); f.items = clamp((e.items || []).length, 0, MAX_ITEMS); if (this.host && !f.place) { this.send({ k: 'place', from: this.room.me, to: f.id, place: ++this.placed }); } }
    else if (e.k === 'place' && t) { t.place = e.place; if (t.me) { g.ui.note.big(`${e.place}. SIRADASIN!`, `${t.items} eşya sağlam`, e.place < 3 ? 'good' : 'warn'); g.audio.play(e.place === 1 ? 'fanfare' : 'cheer'); } else this.say(`${this.tag(t)} ${e.place}. bitirdi`); }
  }
  _steal(v, thief) { if (v.fin || this._block(v)) return; const w = this.twOf(v), type = w.pop(); if (!type) return; if (v.me) { this.g.audio.play('panic'); this.g.ui.note.disaster(`${ITEMS[type].name} çalındı!`); } this.send({ k: 'steal', from: v.id }); this.send({ k: 'gift', from: v.id, to: thief.id, item: type }); }
  _warp(r, x, z) { if (r.fin) return; const pc = this.pcOf(r), p = pc.pos; for (const q of [{ x: p.x, y: 1, z: p.z }, { x, y: 1, z }]) this.g.fx.sparkle(q, r.color, 40, 4); p.x = x; p.z = z; pc.prev = { ...p }; if (r.net) Object.assign(r.net, { x, z, age: 0 }); r.grace = Math.max(r.grace, 1); }
  _bomb(r, t) { if (!this.bomb) { const m = bombMesh(); this.scene.add(m); this.bomb = { m, pass: 0, beep: 0 }; } Object.assign(this.bomb, { r, t, pass: .8 }); if (r.me) { this.g.ui.note.big('SAATLİ KOLİ SENDE!', 'Birine dokun, ona geçsin', 'bad'); this.g.audio.play('alarm', { vol: .6 }); } }
  _boom(f) { const g = this.g, p = this.posOf(f), q = { x: p.x, y: 1.2, z: p.z }; if (this.bomb) { disposeTree(this.bomb.m); this.bomb = null; } g.audio.play('stamp', { x: p.x, z: p.z }); g.audio.play('splat', { x: p.x, z: p.z }); g.fx.dust(q, '#5b5560', 34, 1.3, 5); g.fx.sparkle(q, '#ff8a1f', 80, 8, .26); g.fx.text('GÜÜÜM!', { x: p.x, y: 3, z: p.z }, { color: '#ff8a1f', size: .9 }); if (Math.hypot(p.x - g.pc.pos.x, p.z - g.pc.pos.z) < 9) g.rig.shake(.7);
    for (const r of this.racers) if (r.auth && !r.fin && !r.gone) { const o = this.posOf(r), dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (r === f) this.hurt(r, { dx: R() - .5, dz: .8, power: 4, spill: 2, cause: 'koli', launch: 5 }); else if (d < 3) this.hurt(r, { dx: dx / (d || 1), dz: dz / (d || 1), power: 3.4, spill: 1, cause: 'koli' }); } }
  _block(r) { if (r.grace > 0 && !r.shield) return true; if (r.shield <= 0) return false; r.shield = 0; r.grace = 1; const p = this.posOf(r); this.g.audio.play('pop', { x: p.x, z: p.z }); this.g.fx.sparkle({ x: p.x, y: 1.2, z: p.z }, '#bfe9ff', 50, 5); this.g.fx.text('POF!', { x: p.x, y: 2.7, z: p.z }, { color: '#bfe9ff' }); return true; }
  // Yetkili kuryeye darbe. Kalkan ve kısa dokunulmazlık burada işler.
  hurt(r, h) {
    if (r.fin || this._block(r)) return; r.grace = 1.3; if (r.me) { this.g.bump({ ...h, raw: true }); return; }
    r.pc.knock(h.dx, h.dz, h.power * 1.1); if (h.launch) r.pc.launch(h.launch); r.pl.squashV -= 2; r.panic = 1; const n = h.spill ?? (h.power >= 1.9 ? 1 : 0), p = r.pc.pos; if (n) r.tw.spill(n, h.dx, h.dz, r.pc, r.pl.yaw); this.g.audio.play('oops', { x: p.x, z: p.z, vol: .6 });
  }
  _finFx(r) { if (r.fin && !r.me) return; r.fin = true; const p = this.posOf(r); this.g.fx.confetti({ x: p.x, y: .5, z: p.z }, 70, 8, 3); if (this.bomb?.r === r) { disposeTree(this.bomb.m); this.bomb = null; } r.shield = r.turbo = 0; if (!r.me) r.tw.clear(); }
  _finish(r) { const w = this.twOf(r); r.items = w.count; const items = w.types(); if (r.me) { r.fin = true; this.g.tower.clear(); } this.send({ k: 'fin', from: r.id, items }); }
  drop(id) { const r = this.byId.get(id); if (!r || r.gone) return; r.gone = true; r.fin = true; this._disposeRacer(r); if (this.bomb?.r === r) { disposeTree(this.bomb.m); this.bomb = null; } }

  // ————— Sabit adım —————
  step(dt) {
    const g = this.g; this.t += dt; if (this.cd > 0) { const a = Math.ceil(this.cd); this.cd -= dt; const b = Math.ceil(this.cd); if (b !== a) { if (b > 0) { g.ui.note.big(String(b), '', 'warn'); g.audio.play('count'); } else { g.ui.note.big('KOŞ!', 'Kutuları kap, rakibini devir', 'good'); g.audio.play('go'); } } }
    const A = this.live();
    for (const r of A) {
      for (const k of ['shield', 'turbo', 'grace', 'shove', 'boxCool']) r[k] = Math.max(0, r[k] - dt); if (r.spin > 0) { r.spin -= dt; if (r.spin <= 0 && r.me) g.audio.play('ding', { n: 5 }); } const pc = this.pcOf(r); pc.boost = r.turbo > 0 ? 1.5 : 1;
      if (r.bot && this.host) this._bot(r, dt); if (!r.auth || r.fin) continue; const p = pc.pos;
      // Omuz atma: hızlı gelen, yavaşı savurur
      for (const o of A) if (o !== r && !o.fin) { const q = this.posOf(o), dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < .8 && Math.abs(p.y - q.y) < 1.4) { const nx = d > .01 ? dx / d : 1, nz = d > .01 ? dz / d : 0; p.x += nx * (.8 - d) * .5; p.z += nz * (.8 - d) * .5; const v = this.pcOf(o).vel, inn = v.x * nx + v.z * nz, own = -(pc.vel.x * nx + pc.vel.z * nz); if (inn > 5.2 && inn > own + .8 && r.shove <= 0) { r.shove = 1.4; this.hurt(r, { dx: nx, dz: nz, power: 2.6, spill: 1, cause: 'omuz' }); } } }
      if (this.bomb && this.bomb.r === r) { const B = this.bomb; if (B.t <= 0) this.send({ k: 'boom', from: r.id }); else if (B.pass <= 0) { const o = this.nearest(r, 1.05); if (o) this.send({ k: 'bomb', from: r.id, to: o.id, t: B.t }); } }
      if (!r.hold && r.boxCool <= 0) for (const b of this.boxes) if (b.off <= 0 && Math.abs(b.z - p.z) < .8 && Math.abs(b.x - p.x) < .8 && p.y < 1.4) { b.off = 5; r.hold = rollPower(this.rank(r)); r.spin = 1; r.boxCool = .5; r.useT = 1.4 + R() * 3; g.fx.sparkle({ x: b.x, y: .8, z: b.z }, '#b9a6ff', 34, 4); if (r.me) g.audio.play('pickup'); break; }
      if (!r.depot && p.z < this.track.depotZ + 1.5 && p.z > this.track.depotZ - 1.5) { r.depot = true; const w = this.twOf(r); if (w.count < this.cargo.length) { const have = w.types(), t = this.cargo.find(k => !have.includes(k)) || ITEM_KEYS[0]; w.add(t); if (r.me) { g.audio.play('save'); g.ui.note.toast(`Yedek eşya: ${ITEMS[t].name}`); } } }
      if (p.z < this.finishZ) this._finish(r);
    }
    for (const b of this.boxes) b.off = Math.max(0, b.off - dt); if (this.bomb) { this.bomb.t -= dt; this.bomb.pass -= dt; if (this.bomb.t < -3) { disposeTree(this.bomb.m); this.bomb = null; } }
    for (const q of [...this.things]) this._thing(q, dt);
    for (const f of this.fxs) if (f.k === 'glove' && !f.hit && f.u > .14) { f.hit = true; if (f.t?.auth && !f.t.fin && !f.t.gone) { const a = this.posOf(f.f), b = this.posOf(f.t), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; this.hurt(f.t, { dx: (b.x - a.x) / l, dz: (b.z - a.z) / l, power: 4.4, spill: 1, cause: 'punch', sfx: 'punch' }); } }
    if (this.host && !this.over) { const left = A.filter(r => !r.place); if (this.placed && this.endT === Infinity) { this.endT = 25; g.ui.note.toast('25 saniye sonra kapanıyor'); } if (left.length && this.placed && left.every(r => r.bot)) this.endT = Math.min(this.endT, 5); if (!left.length) this.endT = Math.min(this.endT, 2.6); this.endT -= dt; if (this.endT <= 0) { this.over = true; this.room.finish(this.order().map(r => ({ id: r.id, name: r.name, place: r.place, items: r.place ? r.items : this.twOf(r).count }))); } }
  }
  _thing(q, dt) {
    q.age += dt; if (q.age > q.max) { this.on({ k: 'gone', from: q.f.id, id: q.id }); return; } let vict = null;
    if (q.k === 'tavuk') { if (q.t.fin || q.t.gone) { q.age = q.max; return; } const p = this.posOf(q.t), dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1, v = Math.min(8.6, 5 + q.age * 1.4); q.x += dx / d * v * dt; q.z += dz / d * v * dt; q.yaw = Math.atan2(dx, dz); if (d < .75 && p.y < .75 && q.t.auth) vict = q.t; }
    else for (const r of this.racers) if (r.auth && !r.fin && !r.gone && (r !== q.f || q.age > 1)) { const p = this.posOf(r); if (Math.abs(p.x - q.x) < .5 && Math.abs(p.z - q.z) < .5 && p.y < .3) { vict = r; break; } }
    if (vict) { const pc = this.pcOf(vict), v = pc.vel, l = Math.hypot(v.x, v.z) || 1; this.send({ k: 'gone', from: q.f.id, id: q.id }); if (vict.me) this.g.audio.play(q.k === 'tavuk' ? 'catHit' : 'slip'); this.hurt(vict, q.k === 'tavuk' ? { dx: R() - .5, dz: -.7, power: 3.2, spill: 1, cause: 'tavuk' } : { dx: v.x / l, dz: v.z / l, power: 3, spill: 1, cause: 'muz' }); }
  }

  // ————— Bot —————
  _bot(r, dt) {
    const pc = r.pc, p = pc.pos, idle = this.cd > 0 || r.fin; r.panic = Math.max(0, r.panic - dt * .5); let inp = { mx: 0, mz: 0, ctrl: 0, jump: false, jumpHeld: true, sprint: false };
    if (!idle) {
      if ((r.think -= dt) <= 0) { r.think = .13; this._plan(r); if (Math.abs(p.z - r.lastZ) < .06 && pc.stun <= 0) r.stuck += .13; else r.stuck = Math.max(0, r.stuck - .26); r.lastZ = p.z; if (r.stuck > .9) { r.stuck = 0; r.tx = clamp(p.x + (R() < .5 ? -1 : 1) * (2 + R() * 3), -this.W + .8, this.W - .8); r.think = .7; r.jump = true; } }
      if ((r.runT -= dt) <= 0) { r.run = !r.run; const lag = p.z - this.g.pc.pos.z, k = clamp(r.skill + lag * .035, .12, .95); r.runT = r.run ? 1 + k * 3 : .4 + (1 - k) * 3.2; if (R() < .3) r.lane = (R() - .5) * 13; }
      inp = { mx: clamp((r.tx - p.x) * 1.4, -1, 1), mz: r.think > .2 ? .1 : -1, sprint: r.run && Math.abs(r.tx - p.x) < 2, jump: r.jump, jumpHeld: true, ctrl: 0 }; r.jump = false;
      if (r.hold && r.spin <= 0 && (r.useT -= dt) <= 0) { r.useT = .5; const P = POWERS[r.hold]; if (!P.range || this.nearest(r, P.range * .85)) this.use(r); }
    }
    pc.surface = 'normal'; pc.step(dt, inp, this.g.col, (s, h, v) => { if (s.onHit && (v > 1.5 || s.ghost) && !s.core && !r.fin && this.cd <= 0) this.hurt(r, { dx: h.nx, dz: h.nz, power: 2.6, spill: R() < .75 ? 1 : 0 }); }); if (r.fin) p.z = Math.min(p.z, this.finishZ);
    if (pc.jumped) r.pl.jump(); if (pc.landed) r.pl.land(pc.landed);
    // Botun kulesi gösteriş amaçlı sallanır; düşürme kararını darbeler verir
    const wob = Math.sin(this.t * 1.3 + r.i * 2) * .1 + Math.sin(this.t * 2.9 + r.i) * .05; r.lx += ((-pc.acc.x * .022 + wob) * (1 + r.panic) - r.lx) * Math.min(1, dt * 5); r.lz += (-pc.acc.z * .018 - r.lz) * Math.min(1, dt * 5);
  }
  _plan(r) {
    const p = r.pc.pos, T = CollisionManager.test, S = []; for (const c of this.chunks) if (p.z < c.z0 + 1 && p.z > c.z1 - 5) { for (const s of c.shapes) S.push(s); for (const h of c.hazards) for (const s of h.shapes) if (!s.off) S.push(s); }
    let best = 1e9, bx = p.x; const want = !r.hold && this.boxes.find(b => b.off <= 0 && b.z < p.z && b.z > p.z - 7 && Math.abs(b.x - p.x) < 3);
    for (let dx = -5; dx <= 5; dx++) { const x = clamp(p.x + dx, -this.W + .7, this.W - .7); let c = Math.abs(dx) * .4 + Math.abs(x - (want ? want.x : r.lane)) * (want ? .5 : .12); for (const l of [.8, 1.7, 2.8, 4]) { const k = Math.min(1, l / 2.2), px = p.x + (x - p.x) * k, pz = p.z - l, t = l / 5; for (const s of S) { if (Math.abs(s.z - pz) > 7) continue; const low = s.top || (s.y1 < .75 && s.hx > 3), q = s.vx || s.vz ? { ...s, x: s.x + (s.vx || 0) * t, z: s.z + (s.vz || 0) * t } : s; if (T(q, px, pz, .62)) { if (low) { if (l < 1 && dx === 0) r.jump = true; } else c += 9 / l; } } for (const q of this.things) if (q.k === 'muz' && Math.abs(q.x - px) < .7 && Math.abs(q.z - pz) < .7) c += 4 * r.skill; } if (c < best) { best = c; bx = x; } }
    for (const q of this.things) if (q.k === 'tavuk' && q.t === r && Math.hypot(q.x - p.x, q.z - p.z) < 1.5 && R() < .25) r.jump = true; r.tx = bx;
  }

  // ————— Ağ —————
  net(s) { const r = this.byId.get(s[0]); if (!r || r.auth || r.gone) return; const n = r.net; Object.assign(n, { x: clamp(s[1], -9, 9), y: clamp(s[2], -2, 9), z: s[3], vx: clamp(s[4], -14, 14), vz: clamp(s[5], -14, 14), age: 0 }); const f = s[6] | 0; r.pc.ground = !!(f & 1); r.pc.vel.y = f & 2 ? 2 : -1; r.shield = f & 4 ? Math.max(r.shield, .5) : 0; r.lx = clamp(s[7], -1.5, 1.5); r.lz = clamp(s[8], -1.5, 1.5); r.panic = clamp(s[9], 0, 1); if (!r.fin) this._items(r, s[11]); }
  _items(r, list) { const w = r.tw, have = w.types(); let k = 0; while (k < have.length && have[k] === list[k]) k++; if (k < have.length) { if (r.quiet) while (w.count > k) w.pop(); else w.spill(have.length - k, r.net.vx || R() - .5, r.net.vz || R() - .5, r.pc, r.pl.yaw); } r.quiet = 0; for (; k < list.length; k++) w.add(list[k]); }
  _pack(r) { const pc = this.pcOf(r), st = this.g.tower.stack, n = r.me && st.nodes.at(-1), q = (v) => Math.round(v * 100) / 100; return [r.id, q(pc.pos.x), q(pc.pos.y), q(pc.pos.z), q(pc.vel.x), q(pc.vel.z), (pc.ground ? 1 : 0) | (pc.vel.y > .5 ? 2 : 0) | (r.shield > 0 ? 4 : 0), q(n ? n.ax : r.lx), q(n ? n.az : r.lz), q(r.me ? this.g.sess.panic : r.panic), 0, this.twOf(r).types()]; }

  // ————— Görsel —————
  visual(sdt, dt, a, myPos) {
    const g = this.g, cam = g.pipe.camera; if (this.room.online && (this.sendT -= dt) <= 0) { this.sendT = SEND; for (const r of this.racers) if (r.auth && !r.gone) this.room.state(this._pack(r)); }
    for (const r of this.live()) {
      let pos = myPos; if (!r.me) {
        const pc = r.pc, p = pc.pos;
        if (!r.auth) { const n = r.net; n.age += dt; const e = Math.min(n.age, .25), k = 1 - Math.exp(-13 * dt), tx = n.x + n.vx * e, tz = n.z + n.vz * e; if (Math.hypot(tx - p.x, tz - p.z) > 5) { p.x = tx; p.z = tz; } p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; p.y += (n.y - p.y) * (1 - Math.exp(-20 * dt)); const ax = (n.vx - pc.vel.x) * 8, az = (n.vz - pc.vel.z) * 8; pc.acc.x = ax; pc.acc.z = az; pc.vel.x += (n.vx - pc.vel.x) * k; pc.vel.z += (n.vz - pc.vel.z) * k; pc.prev = { ...p }; pos = p; }
        else { const o = pc.prev; pos = { x: o.x + (p.x - o.x) * a, y: o.y + (p.y - o.y) * a, z: o.z + (p.z - o.z) * a }; }
        const w = r.tw, lean = Math.hypot(r.lx, r.lz) || .001, near = Math.abs(p.z - myPos.z) < 40; r.pl.root.visible = w.tray.visible = near; r.tag.visible = near; w.nodes.forEach(n => n.ref.mesh.visible = near); if (near) { w.pose(r.lx, r.lz); w.t += sdt; const bob = Math.abs(Math.sin(r.pl.phase)) * .03; w.sync(1, pos, r.pl.yaw, bob, sdt); if (r.fin) w.tray.visible = false; r.pl.update(sdt, { pos, vel: pc.vel, ground: pc.ground, vy: pc.vel.y, slip: 0, lean, leanX: r.lx / lean, leanZ: r.lz / lean, panic: r.panic, mode: r.fin ? 'victory' : null, acc: pc.acc, trayPos: r.fin ? null : w.trayPos, trayQuat: w.trayQuat, look: r.fin ? cam.position : w.topPos, faceYaw: r.fin ? 0 : undefined }); }
        r.tag.position.set(pos.x, pos.y + (r.fin ? 2.3 : 2.5 + w.stack.height), pos.z);
      }
      r.ring.position.set(pos.x, .03 + Math.max(0, pos.y > .4 ? 0 : pos.y), pos.z); r.ring.scale.setScalar(1 + Math.sin(this.t * 4 + r.i) * .05); r.bubble.visible = r.shield > 0 && !r.fin; r.bubble.position.set(pos.x, pos.y + 1.1, pos.z); r.bubble.rotation.y += dt; if (r.turbo > 0 && R() < dt * 40) g.fx.add.emit(pos.x + (R() - .5) * .5, .3 + R(), pos.z + .4, { color: '#ff8a1f', life: .4, vz: 3, size: .2 });
    }
    for (const b of this.boxes) { b.m.visible = b.off <= 0 && Math.abs(b.z - myPos.z) < 45; b.m.rotation.y += dt * 1.6; b.m.position.y = .78 + Math.sin(this.t * 3 + b.x) * .1; }
    for (const q of this.things) { q.m.position.x = q.x; q.m.position.z = q.z; if (q.k === 'tavuk') { q.m.rotation.y = q.yaw || 0; q.m.position.y = Math.abs(Math.sin(this.t * 18)) * .16; q.m.rotation.z = Math.sin(this.t * 18) * .16; if (R() < dt * 14) g.fx.dust(q, '#fffdf5', 1, .3, .8); } }
    if (this.bomb) { const B = this.bomb, p = B.r.me ? myPos : this.posOf(B.r); B.m.position.set(p.x, p.y + 1.05, p.z + .62); B.m.scale.setScalar(1 + Math.max(0, Math.sin(this.t * (6 + (9 - B.t) * 3))) * .22); if ((B.beep -= dt) <= 0) { B.beep = clamp(B.t * .11, .1, .9); g.audio.play('count', { x: p.x, z: p.z, gap: .08 }); } }
    for (let i = this.fxs.length - 1; i >= 0; i--) { const f = this.fxs[i]; f.u += dt; let done = false;
      if (f.k === 'glove') { const A = f.f.me ? myPos : this.posOf(f.f), T = f.t && !f.t.gone ? (f.t.me ? myPos : this.posOf(f.t)) : { x: A.x, z: A.z - 5 }, k = f.u < .16 ? f.u / .16 : Math.max(0, 1 - (f.u - .16) / .4), x = A.x + (T.x - A.x) * k, z = A.z + (T.z - A.z) * k, l = Math.hypot(x - A.x, z - A.z); f.m.position.set(x, 1.25, z); f.m.lookAt(x + T.x - A.x, 1.25, z + T.z - A.z); f.sp.position.set((A.x + x) / 2, 1.25, (A.z + z) / 2); f.sp.quaternion.setFromUnitVectors(_up, _v.set(T.x - A.x || .001, 0, T.z - A.z).normalize()); f.sp.scale.set(1, Math.max(.01, l), 1); done = f.u > .56; }
      else if (f.k === 'ring') { const s = f.R * Math.min(1, f.u * 3.2); f.m.scale.set(s, s, 1); f.m.material.opacity = .8 * (1 - f.u * 2); done = f.u > .5; }
      else { const A = this.posOf(f.f), T = this.posOf(f.t); for (let j = 0; j < 3; j++) { const k = R(); g.fx.add.emit(T.x + (A.x - T.x) * k, 2.4 + Math.sin(k * 3.1) * .8, T.z + (A.z - T.z) * k, { color: j ? '#ff4d6d' : '#8fd8ff', life: .3, size: .22 }); } done = f.u > .5; }
      if (done) { if (f.m) disposeTree(f.m); if (f.sp) disposeTree(f.sp); this.fxs.splice(i, 1); } }
    const h = this.me.hold && this.me.spin <= 0 ? POWERS[this.me.hold] : null, t = h && !this.me.fin ? (h.range && this.me.hold !== 'korna' ? this.nearest(this.me, h.range) : ['tavuk', 'koli', 'takas'].includes(this.me.hold) ? this.ahead(this.me) : null) : null; this.mark.visible = !!t; if (t) { const p = this.posOf(t); this.mark.position.set(p.x, .05, p.z); this.mark.scale.setScalar(1.15 + Math.sin(this.t * 9) * .12); }
  }
  hud() { return { rows: this.order().map((r, i) => ({ id: r.id, name: r.me ? 'Sen' : r.name, color: r.color, me: r.me, n: r.fin ? r.items ?? 0 : this.twOf(r).count, fin: !!r.place, bomb: this.bomb?.r === r })), rank: this.rank(this.me), hold: this.me.hold, spin: this.me.spin > 0, end: this.endT, bomb: this.bomb?.r === this.me ? this.bomb.t : 0 }; }
  _disposeRacer(r) { for (const k of ['ring', 'bubble', 'tag']) if (r[k]) disposeTree(r[k]); r.pl?.dispose(); r.tw?.dispose(); }
  dispose() { this.racers.forEach(r => { if (!r.gone) this._disposeRacer(r); }); this.boxes.forEach(b => disposeTree(b.m)); this.things.forEach(q => disposeTree(q.m)); this.fxs.forEach(f => { if (f.m) disposeTree(f.m); if (f.sp) disposeTree(f.sp); }); if (this.bomb) disposeTree(this.bomb.m); disposeTree(this.mark); this.fxs = []; this.things = []; }
}
const _up = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3();
