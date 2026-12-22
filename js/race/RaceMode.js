// Nakliye Savaşları: 2-5 kuryenin yarışı. Herkes kendi kuryesinin hareketini hesaplar (botlarınkini oda sahibi) ve durumunu yollar.
// Puan, kart, kapı ve bitiş kararlarını yalnızca oda sahibindeki Referee verir; burası olayları uygular ve gösterir.
import * as THREE from 'three';
import { G, mesh, chrome, disposeTree } from '../world/Kit.js';
import { Player } from '../entities/Player.js';
import { PlayerController } from '../entities/PlayerController.js';
import { Tower } from '../engine/Tower.js';
import { CollisionManager } from '../engine/CollisionManager.js';
import { buildRace, RACE_W, START_X } from '../world/RaceTrack.js';
import { ITEMS } from '../data/items.js';
import { POWERS, COLORS, CARGO, LUCK } from './powers.js';
import { Match, WHY } from './Match.js';
import { ROUNDS, MODS, GOALS, ITEM_ICON } from './rounds.js';
import { Referee, MAX_ITEMS } from './Referee.js';
import { nameTag, boxMesh, fakeBoxMesh, bananaMesh, chickenMesh, gloveMesh, bombMesh, coinField, iconSprite } from './RaceProps.js';

const R = Math.random, clamp = THREE.MathUtils.clamp, SEND = 1 / 15, INTRO = 8.4;
const esc = (s) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export class RaceMode {
  constructor(game, cfg) {
    const spec = ROUNDS[cfg.round - 1]; Object.assign(this, { g: game, cfg, spec, scene: game.scene, room: game.room, W: RACE_W, cd: INTRO, t: 0, sendT: 0, things: [], fxs: [], bomb: null, over: false, teams: [], mod: 'yok', slot: 0, sel: null, pend: null, wind: 0, windT: 0, endT: Infinity, order3: null, info: null, bidInfo: null, coinT: 0 });
    const tr = this.track = buildRace(spec, cfg.seed, cfg.th, this.scene); this.chunks = tr.chunks; this.finishZ = tr.finishZ; this.host = this.room.host; this.cargo = CARGO[cfg.cargo];
    this.boxes = tr.boxes.map(b => { const m = boxMesh(); m.position.set(b.x, .75, b.z); this.scene.add(m); return { ...b, m, off: 0 }; });
    this.coinM = coinField(tr.coins); this.coinOn = tr.coins.map(() => true); this.scene.add(this.coinM); this.pickM = tr.picks.map(p => { const m = iconSprite(ITEM_ICON[p.type]); m.position.set(p.x, 1.1, p.z); this.scene.add(m); return m; });
    this.racers = cfg.players.map((p, i) => this._racer(p, i)); this.me = this.racers.find(r => r.me); this.byId = new Map(this.racers.map(r => [r.id, r]));
    this.mark = mesh(G.ring(.62, .78, 36), new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: .8, depthWrite: false }), 0, .04, 0, -Math.PI / 2); this.mark.visible = false; this.scene.add(this.mark);
    // Hedef seçiminde hem arayüz hem hakem aynı gözle bakar
    this.view = { alive: (id) => { const r = this.byId.get(id); return !!r && !r.fin && !r.gone; }, dist: (a, b) => { const p = this.posOf(this.byId.get(a)), q = this.posOf(this.byId.get(b)); return Math.hypot(p.x - q.x, p.z - q.z); }, mate: (a, b) => this.mate(a, b), hidden: (id) => this.byId.get(id).hide > 0, busy: (k) => k === 'koli' && !!this.bomb };
    this._mod(MODS[cfg.mod].id); this.ref = this.host ? new Referee(this, this.room.match) : null;
  }
  // Kurulum bitince (kurye, kule ve gösterge hazırken) çağrılır
  begin() { this.g.ui.rhud.intro(this); this.ref?.begin(); }
  mate(a, b) { return a !== b && this.teams.some(t => t.includes(a) && t.includes(b)); }
  _mod(id) { this.mod = id; }
  _racer(p, i) {
    const me = p.id === this.room.me, r = { ...p, i, me, color: COLORS[p.id] || COLORS[i], place: 0, fin: false, shield: 0, turbo: 0, rev: 0, slow: 0, hide: 0, refl: 0, ins: false, cards: (this.cfg.cards?.[p.id] || []).map(c => ({ ...c })), total: this.cfg.totals?.[p.id] || 0, stat: { coins: 0, used: 0, lost: 0 }, got: new Set(), doors: {}, grace: 0, shove: 0, boxCool: 0, depot: false, x0: START_X[i], z0: -4.5, types: [...this.cargo], lx: 0, lz: 0, panic: 0, auth: me || (!!p.bot && this.host), gone: false, quiet: 0 };
    r.ring = mesh(G.ring(.42, .54, 32), new THREE.MeshBasicMaterial({ color: r.color, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 0, .03, 0, -Math.PI / 2); r.ring.castShadow = false; this.scene.add(r.ring);
    r.bubble = mesh(G.sph(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#bfe9ff', transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending })); r.bubble.scale.set(.85, 1.25, .85); r.bubble.visible = false; this.scene.add(r.bubble);
    if (me) return r;
    r.tag = nameTag(p.name, r.color); this.scene.add(r.tag); r.pl = new Player(this.scene, p.look); r.pl.yaw = Math.PI; r.pl.root.traverse(o => o.layers.disable(1)); r.pc = new PlayerController(); r.pc.reset(r.x0, r.z0); r.tw = new Tower(this.scene, this.g.physics, this.g.fx, false); this.cargo.forEach(t => r.tw.add(t)); r.tw.onDetach = () => { const q = r.pc.pos; this.g.audio.play('fall', { x: q.x, z: q.z, vol: .5 }); }; r.tw.onBreak = (t, q) => this.g.audio.play(ITEMS[t].sound, { x: q.x, z: q.z, vol: .6 });
    r.net = { x: r.x0, y: 0, z: r.z0, vx: 0, vz: 0, age: 0, skip: 0 }; if (p.bot) Object.assign(r, { think: 0, tx: r.x0, lane: r.x0, runT: 1 + R() * 2, run: false, useT: 0, jump: false, stuck: 0, lastZ: r.z0, skill: .5 + R() * .3 }); return r;
  }
  get locked() { return this.cd > 0 || this.me.fin || this.over; }
  pcOf(r) { return r.me ? this.g.pc : r.pc; }
  posOf(r) { return this.pcOf(r).pos; }
  twOf(r) { return r.me ? this.g.tower : r.tw; }
  live() { return this.racers.filter(r => !r.gone); }
  // Sıralama: bitirenler geliş sırasıyla, kalanlar ne kadar ileride olduklarıyla
  order() { return this.live().sort((a, b) => (a.place || 9) - (b.place || 9) || this.posOf(a).z - this.posOf(b).z || a.id - b.id); }
  rank(r) { return this.order().indexOf(r) + 1; }
  nearest(r, range) { const p = this.posOf(r); let best = null, bd = range; for (const o of this.live()) if (o !== r && !o.fin) { const q = this.posOf(o), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = o; } } return best; }

  // ————— Kart kullanma (bu bilgisayardaki oyuncu) —————
  get card() { const c = this.me.cards; return c[Math.min(this.slot, c.length - 1)] || null; }
  swap(i) { if (this.sel) return this.pick(null, i === undefined ? 1 : 0); this.slot = i ?? (this.slot ? 0 : 1); this.g.audio.play('hover'); }
  // Hedef adayları: sırası hep aynı kalır ki kartlar gözün altında yer değiştirmesin
  targets() { return this.racers.filter(r => !r.me && !r.gone).map(r => ({ id: r.id, name: r.name, color: r.color, look: r.look, rank: this.rank(r), left: Math.max(0, Math.round(this.posOf(r).z - this.finishZ)), items: this.twOf(r).count, why: Match.blocked(this.sel.p, this.me.id, r.id, this.view) })); }
  fire() {
    const c = this.sel ? this.me.cards.find(q => q.uid === this.sel.uid) : this.card; if (this.cd > 0 || this.me.fin || this.over || this.pend) return; if (!c) { if (this.sel) this.cancel(); return; }
    if (!POWERS[c.p].tg) return this._ask(c.uid); if (!this.sel) { this.sel = { uid: c.uid, p: c.p, to: null, t: 9 }; const ok = this.targets().filter(t => !t.why); if (!ok.length) { const why = this.targets()[0]?.why || 'Kimse yok'; this.sel = null; return this.deny(`Seçilecek kimse yok: ${why.toLocaleLowerCase('tr')}`); } if (ok.length === 1) this.sel.to = ok[0].id; this.g.audio.play('pop'); return; }
    if (this.sel.to === null) return this.deny('Önce hedef seç'); const t = this.targets().find(q => q.id === this.sel.to); if (!t || t.why) { this.sel.to = null; return this.deny(t?.why || 'Hedef yok'); } this._ask(c.uid, t.id); this.sel = null;
  }
  // n: şeritteki sıra numarası; null ise d kadar ilerle
  pick(n, d = 1) { if (!this.sel) return; const T = this.targets(); if (n === null) { const ok = T.filter(t => !t.why); if (!ok.length) return; const i = ok.findIndex(t => t.id === this.sel.to); this.sel.to = ok[i < 0 ? 0 : (i + (d || -1) + ok.length) % ok.length].id; } else { const t = T[n]; if (!t) return; if (t.why) return this.deny(`${t.name}: ${t.why}`); this.sel.to = t.id; } this.sel.t = 9; this.g.audio.play('click'); }
  cancel() { if (this.sel) { this.sel = null; this.g.audio.play('back'); } }
  _ask(uid, to) { this.pend = { uid, t: 1.5 }; if (this.ref) this.ref.request(this.me, uid, to); else this.room.event({ k: 'req', uid, to }); }
  deny(why) { this.g.audio.play('deny', { gap: .3 }); this.g.ui.note.toast(esc(why)); }

  // ————— Olaylar —————
  say(html) { this.g.ui.rhud.feed(html); }
  tag(r) { return `<b style="color:${r.color}">${esc(r.me ? 'Sen' : r.name)}</b>`; }
  // Misafirden gelen istek (yalnızca oda sahibinde)
  fromGuest(id, e) { const r = this.byId.get(id); if (!r || r.gone || !this.ref) return; if (e.k === 'req') this.ref.request(r, e.uid, e.to); else if (e.k === 'fin') this.ref.wantFin(r, e.items || []); else if (e.k === 'gone' && this.things.some(q => q.id === e.id)) this.ref.emit({ k: 'gone', id: e.id, to: id }); }
  // Yalnızca bana gelen bilgi
  priv(e) {
    const n = this.g.ui.note; if (e.k === 'deny') { this.pend = null; this.deny(e.why); } else if (e.k === 'order') { this.order3 = e.list; } else if (e.k === 'goal' && GOALS[e.g]) { this.info = `🕶️ ${GOALS[e.g].t(e, (id) => this.byId.get(id)?.name || 'Rakip')} (+75)`; }
    else if (e.k === 'bid') { this.bidInfo = `🎲 Söz: ${e.n} eşya. Tutarsan +${e.v}, yoksa ${e.w}`; n.toast(`Söz verdin: ${e.n} eşya`); } else if (e.k === 'back') this.info = '🔥 Geri dönüş görevi: 3 eşya getir (+60)';
  }
  on(e) {
    const g = this.g, t = e.to !== undefined ? this.byId.get(e.to) : null, f = e.from !== undefined ? this.byId.get(e.from) : null, note = g.ui.note; if (e.to !== undefined && !t) return;
    if (e.k === 'use' && f && POWERS[e.p]) this._use(e, f, t);
    else if (e.k === 'pts' && t) { t.total = e.t; g.ui.rhud.points(t, e.v, WHY[e.w]); if (t.me && e.w !== 'coin' && e.w !== 'hot') g.audio.play(e.v > 0 ? 'ding' : 'deny', { gap: .08, n: 3 }); }
    else if (e.k === 'coin' && t) { this.coinOn[e.i] = false; const c = this.track.coins[e.i]; if (c) { g.fx.sparkle({ x: c.x, y: .8, z: c.z }, '#ffd23f', 12, 3); if (t.me) g.audio.play('ding', { gap: .04, n: 6 }); } }
    else if (e.k === 'pick' && t) { if (t.me) { const m = this.pickM[e.i]; if (m) { m.visible = false; m.userData.off = true; } t.got.add(e.i); g.audio.play(e.ok ? 'pickup' : 'deny'); } }
    else if (e.k === 'card' && t) { const b = this.boxes[e.i]; if (b) { b.off = this.mod === 'kutu' ? 1.2 : 5; g.fx.sparkle({ x: b.x, y: .8, z: b.z }, '#b9a6ff', 34, 4); } if (!t.cards.some(c => c.uid === e.uid)) t.cards.push({ uid: e.uid, p: e.p }); t.boxCool = .8; t.useT = 2 + R() * 4; if (t.me) { g.audio.play('pickup'); g.ui.rhud.gotCard(e.p); } }
    else if (e.k === 'gate' && t) { const G2 = this.track.gates[e.g], d = G2?.doors[e.i]; t.doors[e.g] = e.i; if (d && t.me) { g.audio.play('ding', { n: 4 }); note.toast(esc(d.t.replace('\n', ': '))); } }
    else if (e.k === 'settle') { const G2 = this.track.gates[e.g]; if (G2) this.say(G2.doors.map((d, i) => `${esc(d.t.split('\n')[0])} <b>${e.list2?.[i] ?? 0} kişi</b>`).join(' · ')); }
    else if (e.k === 'fx' && t) this._self(t, e.p); else if (e.k === 'rule' && MODS[e.i]) { this._mod(MODS[e.i].id); note.big(`${MODS[e.i].icon} ${MODS[e.i].name.toLocaleUpperCase('tr')}!`, MODS[e.i].tip, 'good'); g.audio.play('go'); }
    else if (e.k === 'teams') { this.teams = (e.list || []).map(s => [...s].map(Number)); const m = this.racers.filter(r => this.mate(this.me.id, r.id)); this.info = m.length ? `🤝 Ortağın: ${m.map(r => r.name).join(', ')}` : null; }
    else if (e.k === 'take' && t) { if (t.auth) { const type = this.twOf(t).pop(); if (type && t.me) g.audio.play('panic', { vol: .6 }); } else t.quiet = 1; }
    else if (e.k === 'give' && t && ITEMS[e.item]) { if (e.ins) t.ins = false; if (t.auth && !t.fin) { const w = this.twOf(t); if (w.count < MAX_ITEMS) w.add(e.item); if (t.me) { g.audio.play('pickup'); note.toast(`${e.ins ? 'Sigorta ödedi' : 'Yeni eşya'}: ${ITEMS[e.item].name}`); } } }
    else if (e.k === 'gone') { const i = this.things.findIndex(q => q.id === e.id); if (i >= 0) { const q = this.things[i]; g.fx.dust(q, q.k === 'tavuk' ? '#ffffff' : '#ffe27a', 14, .5, 2); disposeTree(q.m); this.things.splice(i, 1); } }
    else if (e.k === 'bomb' && t) this._bomb(t, clamp(e.t, .2, 20)); else if (e.k === 'boom' && t) this._boom(t); else if (e.k === 'close') { this.endT = e.t; note.toast(`${Math.round(e.t)} saniye sonra kapanıyor`); }
    else if (e.k === 'place' && t) { this._finFx(t); t.place = e.place; t.items = e.n; if (t.me) { note.big(`${e.place}. GELDİN!`, `${e.n} eşya sağlam`, e.place < 3 ? 'good' : 'warn'); g.audio.play(e.place === 1 ? 'fanfare' : 'cheer'); } else this.say(`${this.tag(t)} ${e.place}. bitirdi`); }
  }
  // Kendine uygulanan süreli etkiler
  _self(r, p) { if (p === 'cay') r.turbo = 3; else if (p === 'balon') r.shield = 9; else if (p === 'iade') r.refl = 12; else if (p === 'gizli') r.hide = 8; else if (p === 'sigorta') r.ins = true; else if (p === 'bant') r.slow = 3.5; }
  _use(e, f, t) {
    const g = this.g, P = POWERS[e.p], a = { x: e.x, z: e.z }, at = { x: a.x, z: a.z }; f.cards = f.cards.filter(c => c.uid !== e.uid); if (f.me) { this.pend = null; this.slot = 0; }
    const who = e.hid && !f.me ? '<b>🥷 Birisi</b>' : this.tag(f); this.say(t ? `${who} ${P.icon} ${this.tag(t)}${e.ref ? ' ↩️' : e.blk ? ' 🫧' : ''}` : `${who} ${P.icon} ${P.name}`);
    const v = e.ref ? f : t, s = e.ref ? t : f, W = { miknatis: ['MIKNATIS!', 'Üst eşyan gitti'], tavuk: ['TAVUK GELİYOR!', 'Zıpla ya da kaç'], ters: ['TERS KÖŞE!', 'Sağın sol, solun sağ'], bant: ['YAPIŞTIN!', '3,5 saniye ağır çekim'], bahsis: ['CEBİNE GÖZ DİKTİLER!', '12 sn eşya düşürme'], kolitakas: ['KOLİLER KARIŞTI!', 'Tepsin değişti'], takas: ['YERİN DEĞİŞTİ!', 'Etrafına bak'], yumruk: ['YUMRUK YEDİN!', ''] };
    if (f.me || t?.me || P.rare === 2) g.ui.rhud.cut(e, f, t, v?.me && !e.blk ? W[e.p] : null);
    if (t && e.blk) { if (e.ref) t.refl = 0; else { t.shield = 0; this._pof(t); } return; } if (t && e.ref) t.refl = 0;
    if (e.p === 'yumruk') { const m = gloveMesh(), sp = mesh(G.cyl(.07, .07, 1, 8), chrome()); this.scene.add(m, sp); this.fxs.push({ k: 'glove', m, sp, f: s, t: v, u: 0 }); g.audio.play('boing', at); }
    else if (e.p === 'miknatis') { this.fxs.push({ k: 'magnet', f: s, t: v, u: 0 }); g.audio.play('laser', at); }
    else if (e.p === 'tavuk') { const m = chickenMesh(), q = this.posOf(s); this.scene.add(m); this.things.push({ k: 'tavuk', id: e.id, x: q.x, z: q.z - .8, m, f: s, t: v, age: 0, max: 8 }); g.audio.play('meow', at); }
    else if (e.p === 'ters') { v.rev = 5; g.audio.play('swoosh', at); } else if (e.p === 'bant') { v.slow = 3.5; g.audio.play('oops', at); }
    else if (e.p === 'bahsis') { g.audio.play('cash', at); }
    else if (e.p === 'kolitakas') { for (const [r, l] of [[f, e.list2], [t, e.list]]) if (r.auth && !r.fin) { const w = this.twOf(r); w.clear(); (l || []).slice(0, MAX_ITEMS).forEach(k => w.add(k)); } else r.quiet = 1; for (const r of [f, t]) { const p = this.posOf(r); g.fx.sparkle({ x: p.x, y: 2, z: p.z }, r.color, 50, 5); } g.audio.play('swoosh', at); }
    else if (e.p === 'takas') { this._warp(f, e.x2, e.z2); this._warp(t, a.x, a.z); g.audio.play('swoosh', at); }
    else if (e.p === 'koli') { if (this.host) this.ref.bomb(v, 9); }
    else if (e.p === 'muz' || e.p === 'sahte') { const m = e.p === 'muz' ? bananaMesh() : fakeBoxMesh(), z = a.z + (e.p === 'muz' ? .75 : 1.5); m.position.set(a.x, e.p === 'muz' ? 0 : .75, z); this.scene.add(m); this.things.push({ k: e.p, id: e.id, x: a.x, z, m, f, age: 0, max: 60 }); g.audio.play('pop', at); }
    else if (e.p === 'korna') { g.audio.play('horn', at); const m = mesh(G.ring(.86, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }), a.x, .12, a.z, -Math.PI / 2); this.scene.add(m); this.fxs.push({ k: 'ring', m, u: 0, R: P.range }); for (const r of this.racers) if (r.auth && r !== f && !r.fin && !r.gone && !this.mate(f.id, r.id)) { const q = this.posOf(r), dx = q.x - a.x, dz = q.z - a.z, d = Math.hypot(dx, dz); if (d < P.range) this.hurt(r, { dx: dx / (d || 1), dz: dz / (d || 1), power: 3.6, spill: 1, cause: 'korna' }); } }
    else if (e.p === 'zarf') { const l = LUCK[e.i]; if (l) { if (l.turbo) f.turbo = 3; if (l.shield) f.shield = 9; if (l.slow) f.slow = 3; if (f.me) { g.ui.note.big('✉️ ' + l.t, '', l.slow || l.pts < 0 ? 'bad' : 'good'); g.audio.play(l.slow || l.pts < 0 ? 'trombone' : 'cash'); } } }
    else { this._self(f, e.p); const q = this.posOf(f); g.fx.sparkle({ x: q.x, y: 1.4, z: q.z }, P.c, 36, 4); g.audio.play(e.p === 'cay' ? 'robotCharge' : e.p === 'balon' ? 'bubble' : 'buy', at); }
  }
  _warp(r, x, z) { if (r.fin) return; const pc = this.pcOf(r), p = pc.pos; for (const q of [{ x: p.x, y: 1, z: p.z }, { x, y: 1, z }]) this.g.fx.sparkle(q, r.color, 40, 4); p.x = x; p.z = z; pc.prev = { ...p }; if (r.net) Object.assign(r.net, { x, z, vx: 0, vz: 0, age: 0, skip: .35 }); r.grace = Math.max(r.grace, 1); }
  _bomb(r, t) { if (!this.bomb) { const m = bombMesh(); this.scene.add(m); this.bomb = { m, pass: 0, beep: 0 }; } const same = this.bomb.r === r; Object.assign(this.bomb, { r, t, pass: .9 }); if (r.me && !same) { this.g.ui.note.big(this.spec.hot ? 'SICAK KOLİ SENDE!' : 'SAATLİ KOLİ SENDE!', this.spec.hot ? 'Taşıdıkça puan, patlarsa ziyan' : 'Birine dokun, ona geçsin', 'bad'); this.g.audio.play('alarm', { vol: .6 }); } }
  _boom(f) { const g = this.g, p = this.posOf(f), q = { x: p.x, y: 1.2, z: p.z }; if (this.bomb) { disposeTree(this.bomb.m); this.bomb = null; } g.audio.play('stamp', { x: p.x, z: p.z }); g.audio.play('splat', { x: p.x, z: p.z }); g.fx.dust(q, '#5b5560', 34, 1.3, 5); g.fx.sparkle(q, '#ff8a1f', 80, 8, .26); g.fx.text('GÜÜÜM!', { x: p.x, y: 3, z: p.z }, { color: '#ff8a1f', size: .9 }); if (Math.hypot(p.x - g.pc.pos.x, p.z - g.pc.pos.z) < 9) g.rig.shake(.7);
    for (const r of this.racers) if (r.auth && !r.fin && !r.gone) { const o = this.posOf(r), dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (r === f) this.hurt(r, { dx: R() - .5, dz: .8, power: 4, spill: 2, cause: 'koli', launch: 5 }); else if (d < 3) this.hurt(r, { dx: dx / (d || 1), dz: dz / (d || 1), power: 3.4, spill: 1, cause: 'koli' }); } }
  _block(r) { if (r.grace > 0 && !r.shield) return true; if (r.shield <= 0) return false; r.shield = 0; r.grace = 1; this._pof(r); return true; }
  _pof(r) { const p = this.posOf(r); this.g.audio.play('pop', { x: p.x, z: p.z }); this.g.fx.sparkle({ x: p.x, y: 1.2, z: p.z }, '#bfe9ff', 50, 5); this.g.fx.text('POF!', { x: p.x, y: 2.7, z: p.z }, { color: '#bfe9ff' }); }
  // Yetkili kuryeye darbe. Kalkan ve kısa dokunulmazlık burada işler.
  hurt(r, h) {
    if (r.fin || this._block(r)) return; r.grace = 1.3; if (r.me) { this.g.bump({ ...h, raw: true }); return; }
    r.pc.knock(h.dx, h.dz, h.power * 1.1); if (h.launch) r.pc.launch(h.launch); r.pl.squashV -= 2; r.panic = 1; const n = h.spill ?? (h.power >= 1.9 ? 1 : 0), p = r.pc.pos; if (n) r.tw.spill(n, h.dx, h.dz, r.pc, r.pl.yaw); this.g.audio.play('oops', { x: p.x, z: p.z, vol: .6 });
  }
  _finFx(r) { if (r.done) return; r.done = r.fin = true; const p = this.posOf(r); this.g.fx.confetti({ x: p.x, y: .5, z: p.z }, 70, 8, 3); if (this.bomb?.r === r) { disposeTree(this.bomb.m); this.bomb = null; } r.shield = r.turbo = r.rev = r.slow = r.hide = r.refl = 0; if (!r.me) r.tw.clear(); }
  _finish(r) { const items = this.twOf(r).types(); r.items = items.length; r.fin = true; this.cancel(); if (r.me) this.g.tower.clear(); if (this.ref) this.ref.wantFin(r, items); else this.room.event({ k: 'fin', items }); }
  drop(id) { const r = this.byId.get(id); if (!r || r.gone) return; r.gone = true; r.fin = true; this._disposeRacer(r); if (this.bomb?.r === r) { disposeTree(this.bomb.m); this.bomb = null; } }

  // ————— Sabit adım —————
  step(dt) {
    const g = this.g; if (this.cd > 0) { const a = Math.ceil(this.cd); this.cd -= dt; const b = Math.ceil(this.cd); if (b !== a && b < 4) { if (b === 3) g.ui.rhud.introOff(); if (b > 0) { g.ui.note.big(String(b), '', 'warn'); g.audio.play('count'); } else { g.ui.note.big('KOŞ!', '', 'good'); g.audio.play('go'); } } } else this.t += dt;
    if (this.pend && (this.pend.t -= dt) <= 0) this.pend = null; if (this.sel && ((this.sel.t -= dt) <= 0 || this.me.fin || this.over)) this.cancel(); if (this.endT < 1e9) this.endT -= dt;
    const A = this.live();
    for (const r of A) {
      for (const k of ['shield', 'turbo', 'grace', 'shove', 'boxCool', 'rev', 'slow', 'hide', 'refl']) r[k] = Math.max(0, r[k] - dt); const pc = this.pcOf(r); pc.boost = (r.turbo > 0 ? 1.5 : 1) * (r.slow > 0 ? .55 : 1) * (this.mod === 'turbo' ? 1.12 : 1); pc.grav = this.mod === 'tuy' ? .6 : 1; if (r.net) r.net.skip = Math.max(0, r.net.skip - dt);
      if (r.bot && this.host) this._bot(r, dt); if (!r.auth || r.fin) continue; const p = pc.pos;
      // Omuz atma: hızlı gelen, yavaşı savurur
      for (const o of A) if (o !== r && !o.fin) { const q = this.posOf(o), dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < .8 && Math.abs(p.y - q.y) < 1.4) { const nx = d > .01 ? dx / d : 1, nz = d > .01 ? dz / d : 0; p.x += nx * (.8 - d) * .5; p.z += nz * (.8 - d) * .5; const v = this.pcOf(o).vel, inn = v.x * nx + v.z * nz, own = -(pc.vel.x * nx + pc.vel.z * nz); if (inn > 5.2 && inn > own + .8 && r.shove <= 0) { r.shove = 1.4; this.hurt(r, { dx: nx, dz: nz, power: 2.6, spill: 1, cause: 'omuz' }); } } }
      if (p.z < this.finishZ) this._finish(r);
    }
    for (const b of this.boxes) b.off = Math.max(0, b.off - dt); if (this.bomb) { this.bomb.t -= dt; this.bomb.pass -= dt; if (this.bomb.t < -4) { disposeTree(this.bomb.m); this.bomb = null; } }
    for (const q of [...this.things]) this._thing(q, dt);
    for (const f of this.fxs) if (f.k === 'glove' && !f.hit && f.u > .14) { f.hit = true; if (f.t?.auth && !f.t.fin && !f.t.gone) { const a = this.posOf(f.f), b = this.posOf(f.t), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; this.hurt(f.t, { dx: (b.x - a.x) / l, dz: (b.z - a.z) / l, power: 4.4, spill: 1, cause: 'punch', sfx: 'punch' }); } }
    this.ref?.step(dt);
  }
  _thing(q, dt) {
    q.age += dt; if (q.age > q.max) { this.on({ k: 'gone', id: q.id }); return; } let vict = null;
    if (q.k === 'tavuk') { if (q.t.fin || q.t.gone) { q.age = q.max; return; } const p = this.posOf(q.t), dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1, v = Math.min(8.6, 5 + q.age * 1.4); q.x += dx / d * v * dt; q.z += dz / d * v * dt; q.yaw = Math.atan2(dx, dz); if (d < .75 && p.y < .75 && q.t.auth) vict = q.t; }
    else for (const r of this.racers) if (r.auth && !r.fin && !r.gone && (r !== q.f || q.age > 1.5)) { const p = this.posOf(r); if (Math.abs(p.x - q.x) < (q.k === 'sahte' ? .75 : .5) && Math.abs(p.z - q.z) < (q.k === 'sahte' ? .75 : .5) && p.y < (q.k === 'sahte' ? 1.2 : .3)) { vict = r; break; } }
    if (vict) { const pc = this.pcOf(vict), v = pc.vel, l = Math.hypot(v.x, v.z) || 1; if (this.ref) this.ref.emit({ k: 'gone', id: q.id }); else { this.room.event({ k: 'gone', id: q.id }); this.on({ k: 'gone', id: q.id }); } if (vict.me) this.g.audio.play(q.k === 'tavuk' ? 'catHit' : 'slip'); this.hurt(vict, q.k === 'tavuk' ? { dx: R() - .5, dz: -.7, power: 3.2, spill: 1, cause: 'tavuk' } : { dx: v.x / l, dz: v.z / l, power: 3, spill: 1, cause: q.k === 'sahte' ? 'koli' : 'muz', launch: q.k === 'sahte' ? 5 : 0 }); }
  }

  // ————— Bot —————
  _bot(r, dt) {
    const pc = r.pc, p = pc.pos, idle = this.cd > 0 || r.fin; r.panic = Math.max(0, r.panic - dt * .5); let inp = { mx: 0, mz: 0, ctrl: 0, jump: false, jumpHeld: true, sprint: false };
    if (!idle) {
      if ((r.think -= dt) <= 0) { r.think = .13; this._plan(r); if (Math.abs(p.z - r.lastZ) < .06 && pc.stun <= 0) r.stuck += .13; else r.stuck = Math.max(0, r.stuck - .26); r.lastZ = p.z; if (r.stuck > .9) { r.stuck = 0; r.tx = clamp(p.x + (R() < .5 ? -1 : 1) * (2 + R() * 3), -this.W + .8, this.W - .8); r.think = .7; r.jump = true; } }
      if ((r.runT -= dt) <= 0) { r.run = !r.run; const lag = p.z - this.g.pc.pos.z, k = clamp(r.skill + lag * .035, .12, .95); r.runT = r.run ? 1 + k * 3 : .4 + (1 - k) * 3.2; if (R() < .3) r.lane = (R() - .5) * 13; }
      inp = { mx: clamp((r.tx - p.x) * 1.4, -1, 1), mz: r.think > .2 ? .1 : -1, sprint: r.run && Math.abs(r.tx - p.x) < 2, jump: r.jump, jumpHeld: true, ctrl: 0 }; r.jump = false;
      if (r.cards.length && (r.useT -= dt) <= 0) { r.useT = 1.5 + R() * 3; this._botCard(r); }
      if (r.rev > 0) inp.mx *= -.6;
    }
    pc.surface = 'normal'; pc.push.x = this.wind * 2.4; pc.step(dt, inp, this.g.col, (s, h, v) => { if (s.onHit && (v > 1.5 || s.ghost) && !s.core && !r.fin && this.cd <= 0) this.hurt(r, { dx: h.nx, dz: h.nz, power: 2.6, spill: R() < .75 ? 1 : 0 }); }); if (r.fin) p.z = Math.min(p.z, this.finishZ);
    if (pc.jumped) r.pl.jump(); if (pc.landed) r.pl.land(pc.landed);
    // Botun kulesi gösteriş amaçlı sallanır; düşürme kararını darbeler verir
    const wob = Math.sin(this.t * 1.3 + r.i * 2) * .1 + Math.sin(this.t * 2.9 + r.i) * .05; r.lx += ((-pc.acc.x * .022 + wob) * (1 + r.panic) - r.lx) * Math.min(1, dt * 5); r.lz += (-pc.acc.z * .018 - r.lz) * Math.min(1, dt * 5);
  }
  // Bot kartı: savunmayı hemen, saldırıyı uygun hedef varken kullanır. Lideri ve yakındakini tercih eder.
  _botCard(r) {
    const c = r.cards[Math.floor(R() * r.cards.length)], P = POWERS[c.p]; if (!P.tg) { if (c.p === 'korna' && !this.nearest(r, P.range * .8)) return; if (c.p === 'risk' && this.twOf(r).count < 4) return; this.ref.request(r, c.uid); return; }
    const ok = this.live().filter(o => o !== r && !Match.blocked(c.p, r.id, o.id, this.view)); if (!ok.length || this.view.busy(c.p)) return; const mine = this.posOf(r).z, w = (o) => { const d = mine - this.posOf(o).z; if (c.p === 'takas') return d > 4 ? d : 0; if (c.p === 'kolitakas') return Math.max(0, this.twOf(o).count - this.twOf(r).count); if (c.p === 'miknatis') return this.twOf(o).count ? 1 : 0; return 1 + (d > 0 ? 1 : 0) + (this.order()[0] === o ? 1 : 0); };
    let sum = ok.reduce((a, o) => a + w(o), 0) * R(); if (!sum) return; for (const o of ok) if ((sum -= w(o)) < 0) { this.ref.request(r, c.uid, o.id); return; }
  }
  // Botun gözüne kestirdiği yer: sıradaki kapı, fişindeki eşya, kutu ya da bahşiş
  _want(r, p) {
    const gi = this.track.gates.findIndex((g, i) => r.doors[i] === undefined && g.z < p.z), g = this.track.gates[gi]; if (g && p.z - g.z < 13) { const n = g.doors.length, w = this.W * 2 / n; r.plan = r.plan || {}; if (r.plan[gi] === undefined) r.plan[gi] = Math.floor(R() * n); return { x: -this.W + (r.plan[gi] + .5) * w, k: 1.6 }; }
    const near = (l, ok, d) => { let b = null, bd = 1e9; l.forEach((q, i) => { const dz = p.z - q.z; if (dz > 0 && dz < d && ok(q, i)) { const c = dz * .4 + Math.abs(q.x - p.x); if (c < bd) { bd = c; b = q; } } }); return b; };
    const o = this.spec.want && near(this.track.picks, (q, i) => !r.got.has(i) && this.spec.want(r, q.type), 12); if (o) return { x: o.x, k: .9 }; if (r.cards.length < 2) { const b = near(this.boxes, q => q.off <= 0 && Math.abs(q.x - p.x) < 3, 7); if (b) return { x: b.x, k: .5 }; } const c = near(this.track.coins, (q, i) => this.coinOn[i] && Math.abs(q.x - p.x) < 3.5, 8); return c && { x: c.x, k: .4 };
  }
  _plan(r) {
    const p = r.pc.pos, T = CollisionManager.test, S = []; for (const c of this.chunks) if (p.z < c.z0 + 1 && p.z > c.z1 - 5) { for (const s of c.shapes) S.push(s); for (const h of c.hazards) for (const s of h.shapes) if (!s.off) S.push(s); }
    let best = 1e9, bx = p.x; const want = this._want(r, p);
    for (let dx = -5; dx <= 5; dx++) { const x = clamp(p.x + dx, -this.W + .7, this.W - .7); let c = Math.abs(dx) * .4 + Math.abs(x - (want ? want.x : r.lane)) * (want ? want.k : .12); for (const l of [.8, 1.7, 2.8, 4]) { const k = Math.min(1, l / 2.2), px = p.x + (x - p.x) * k, pz = p.z - l, t = l / 5; for (const s of S) { if (Math.abs(s.z - pz) > 7) continue; const low = s.top || (s.y1 < .75 && s.hx > 3), q = s.vx || s.vz ? { ...s, x: s.x + (s.vx || 0) * t, z: s.z + (s.vz || 0) * t } : s; if (T(q, px, pz, .62)) { if (low) { if (l < 1 && dx === 0) r.jump = true; } else c += 9 / l; } } for (const q of this.things) if (q.k !== 'tavuk' && Math.abs(q.x - px) < .7 && Math.abs(q.z - pz) < .7) c += 4 * r.skill; } if (c < best) { best = c; bx = x; } }
    for (const q of this.things) if (q.k === 'tavuk' && q.t === r && Math.hypot(q.x - p.x, q.z - p.z) < 1.5 && R() < .25) r.jump = true; r.tx = bx;
  }

  // ————— Ağ —————
  net(s) { const r = this.byId.get(s[0]); if (!r || r.auth || r.gone) return; const n = r.net; if (n.skip > 0) { n.age = 0; return; }
    // Hız denetimi: kısa sürede koşulamayacak kadar yol alan durum paketi yok sayılır
    if (this.host) { const now = performance.now(), d = Math.hypot(s[1] - n.x, s[3] - n.z); r.bank += (now - r.nt) / 1000 * 16; r.nt = now; if (d > r.bank) return; r.bank = Math.min(Math.max(8, r.bank > 100 ? r.bank : 0), r.bank - d); }
    Object.assign(n, { x: clamp(s[1], -9, 9), y: clamp(s[2], -2, 9), z: s[3], vx: clamp(s[4], -14, 14), vz: clamp(s[5], -14, 14), age: 0 }); const f = s[6] | 0; r.pc.ground = !!(f & 1); r.pc.vel.y = f & 2 ? 2 : -1; r.shield = f & 4 ? Math.max(r.shield, .5) : 0; r.lx = clamp(s[7], -1.5, 1.5); r.lz = clamp(s[8], -1.5, 1.5); r.panic = clamp(s[9], 0, 1); if (!r.fin) this._items(r, s[11]); }
  _items(r, list) { const w = r.tw, have = w.types(); let k = 0; while (k < have.length && have[k] === list[k]) k++; if (k < have.length) { if (r.quiet) while (w.count > k) w.pop(); else w.spill(have.length - k, r.net.vx || R() - .5, r.net.vz || R() - .5, r.pc, r.pl.yaw); } r.quiet = 0; for (; k < Math.min(list.length, MAX_ITEMS + 1); k++) w.add(list[k]); }
  _pack(r) { const pc = this.pcOf(r), st = this.g.tower.stack, n = r.me && st.nodes.at(-1), q = (v) => Math.round(v * 100) / 100; return [r.id, q(pc.pos.x), q(pc.pos.y), q(pc.pos.z), q(pc.vel.x), q(pc.vel.z), (pc.ground ? 1 : 0) | (pc.vel.y > .5 ? 2 : 0) | (r.shield > 0 ? 4 : 0), q(n ? n.ax : r.lx), q(n ? n.az : r.lz), q(r.me ? this.g.sess.panic : r.panic), 0, this.twOf(r).types()]; }

  // ————— Görsel —————
  visual(sdt, dt, a, myPos) {
    const g = this.g, cam = g.pipe.camera; if (this.room.online && (this.sendT -= dt) <= 0) { this.sendT = SEND; for (const r of this.racers) if (r.auth && !r.gone) this.room.state(this._pack(r)); }
    for (const r of this.live()) {
      let pos = myPos; if (!r.me) {
        const pc = r.pc, p = pc.pos;
        if (!r.auth) { const n = r.net; n.age += dt; const e = Math.min(n.age, .25), k = 1 - Math.exp(-13 * dt), tx = n.x + n.vx * e, tz = n.z + n.vz * e; if (Math.hypot(tx - p.x, tz - p.z) > 5) { p.x = tx; p.z = tz; } p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; p.y += (n.y - p.y) * (1 - Math.exp(-20 * dt)); const ax = (n.vx - pc.vel.x) * 8, az = (n.vz - pc.vel.z) * 8; pc.acc.x = ax; pc.acc.z = az; pc.vel.x += (n.vx - pc.vel.x) * k; pc.vel.z += (n.vz - pc.vel.z) * k; pc.prev = { ...p }; pos = p; }
        else { const o = pc.prev; pos = { x: o.x + (p.x - o.x) * a, y: o.y + (p.y - o.y) * a, z: o.z + (p.z - o.z) * a }; }
        const w = r.tw, lean = Math.hypot(r.lx, r.lz) || .001, block = p.z > myPos.z + 1.1 && p.z < cam.position.z + 1.6 && Math.abs(p.x - (myPos.x + cam.position.x) / 2) < 2.4 && !this.me.fin, near = Math.abs(p.z - myPos.z) < 40 && !block; r.pl.root.visible = w.tray.visible = near; r.tag.visible = near; w.nodes.forEach(n => n.ref.mesh.visible = near); if (near) { w.pose(r.lx, r.lz); w.t += sdt; const bob = Math.abs(Math.sin(r.pl.phase)) * .03; w.sync(1, pos, r.pl.yaw, bob, sdt); if (r.fin) w.tray.visible = false; r.pl.update(sdt, { pos, vel: pc.vel, ground: pc.ground, vy: pc.vel.y, slip: 0, lean, leanX: r.lx / lean, leanZ: r.lz / lean, panic: r.panic, mode: r.fin ? 'victory' : null, acc: pc.acc, trayPos: r.fin ? null : w.trayPos, trayQuat: w.trayQuat, look: r.fin ? cam.position : w.topPos, faceYaw: r.fin ? 0 : undefined }); }
        r.tag.position.set(pos.x, pos.y + (r.fin ? 2.3 : 2.5 + w.stack.height), pos.z);
      }
      r.ring.position.set(pos.x, .03 + Math.max(0, pos.y > .4 ? 0 : pos.y), pos.z); r.ring.scale.setScalar(1 + Math.sin(this.t * 4 + r.i) * .05); r.bubble.visible = (r.shield > 0 || r.refl > 0) && !r.fin; if (!r.me && r.hide > 0 && !r.fin) r.tag.visible = false; r.bubble.position.set(pos.x, pos.y + 1.1, pos.z); r.bubble.rotation.y += dt; if (r.turbo > 0 && R() < dt * 40) g.fx.add.emit(pos.x + (R() - .5) * .5, .3 + R(), pos.z + .4, { color: '#ff8a1f', life: .4, vz: 3, size: .2 });
    }
    for (const b of this.boxes) { b.m.visible = b.off <= 0 && Math.abs(b.z - myPos.z) < 45; b.m.rotation.y += dt * 1.6; b.m.position.y = .78 + Math.sin(this.t * 3 + b.x) * .1; }
    for (const q of this.things) { q.m.position.x = q.x; q.m.position.z = q.z; if (q.k === 'sahte') { q.m.rotation.y -= dt * 1.6; q.m.position.y = .78 + Math.sin(this.t * 3 + q.x) * .1; } if (q.k === 'tavuk') { q.m.rotation.y = q.yaw || 0; q.m.position.y = Math.abs(Math.sin(this.t * 18)) * .16; q.m.rotation.z = Math.sin(this.t * 18) * .16; if (R() < dt * 14) g.fx.dust(q, '#fffdf5', 1, .3, .8); } }
    if (this.bomb) { const B = this.bomb, p = B.r.me ? myPos : this.posOf(B.r); B.m.position.set(p.x, p.y + 1.05, p.z + .62); B.m.scale.setScalar(1 + Math.max(0, Math.sin(this.t * (6 + Math.max(0, 9 - B.t) * 3))) * .22); if ((B.beep -= dt) <= 0) { B.beep = clamp(B.t * .11, .1, .9); g.audio.play('count', { x: p.x, z: p.z, gap: .08 }); } }
    for (let i = this.fxs.length - 1; i >= 0; i--) { const f = this.fxs[i]; f.u += dt; let done = false;
      if (f.k === 'glove') { const A = f.f.me ? myPos : this.posOf(f.f), T = f.t && !f.t.gone ? (f.t.me ? myPos : this.posOf(f.t)) : { x: A.x, z: A.z - 5 }, k = f.u < .16 ? f.u / .16 : Math.max(0, 1 - (f.u - .16) / .4), x = A.x + (T.x - A.x) * k, z = A.z + (T.z - A.z) * k, l = Math.hypot(x - A.x, z - A.z); f.m.position.set(x, 1.25, z); f.m.lookAt(x + T.x - A.x, 1.25, z + T.z - A.z); f.sp.position.set((A.x + x) / 2, 1.25, (A.z + z) / 2); f.sp.quaternion.setFromUnitVectors(_up, _v.set(T.x - A.x || .001, 0, T.z - A.z).normalize()); f.sp.scale.set(1, Math.max(.01, l), 1); done = f.u > .56; }
      else if (f.k === 'ring') { const s = f.R * Math.min(1, f.u * 3.2); f.m.scale.set(s, s, 1); f.m.material.opacity = .8 * (1 - f.u * 2); done = f.u > .5; }
      else { const A = this.posOf(f.f), T = this.posOf(f.t); for (let j = 0; j < 3; j++) { const k = R(); g.fx.add.emit(T.x + (A.x - T.x) * k, 2.4 + Math.sin(k * 3.1) * .8, T.z + (A.z - T.z) * k, { color: j ? '#ff4d6d' : '#8fd8ff', life: .3, size: .22 }); } done = f.u > .5; }
      if (done) { if (f.m) disposeTree(f.m); if (f.sp) disposeTree(f.sp); this.fxs.splice(i, 1); } }
    const D = this._dummy || (this._dummy = new THREE.Object3D()); this.track.coins.forEach((c, i) => { const on = this.coinOn[i] && Math.abs(c.z - myPos.z) < 45; D.position.set(c.x, .75 + Math.sin(this.t * 3 + i) * .08, c.z); D.rotation.y = this.t * 3 + i * .4; D.scale.setScalar(on ? 1 : 0); D.updateMatrix(); this.coinM.setMatrixAt(i, D.matrix); }); this.coinM.instanceMatrix.needsUpdate = true;
    this.pickM.forEach((m, i) => { m.visible = !m.userData.off && Math.abs(m.position.z - myPos.z) < 40; m.position.y = 1.15 + Math.sin(this.t * 3 + i) * .1; const q = this.order3?.includes(this.track.picks[i].type); m.scale.setScalar(q ? 1.35 + Math.sin(this.t * 7) * .12 : .95); m.material.opacity = q || !this.order3 ? 1 : .55; });
    const t = this.sel?.to !== undefined && this.sel?.to !== null ? this.byId.get(this.sel.to) : null; this.mark.visible = !!t && !t.gone; if (this.mark.visible) { const p = this.posOf(t); this.mark.position.set(p.x, .05, p.z); this.mark.scale.setScalar(1.6 + Math.sin(this.t * 9) * .2); }
  }
  // Oyuncunun girdisi ve rüzgâr, hareketten hemen önce
  pre(inp, s, dt) {
    if (this.me.rev > 0) inp.mx *= -1; if (!this.spec.storm || this.cd > 0) { this.wind = 0; return; } this.windT += dt; const T = 6.5, k = Math.floor(this.windT / T), u = this.windT % T; this.dir = (k * 7 + this.cfg.seed) % 3 ? (k % 2 ? 1 : -1) : (k % 2 ? -1 : 1); this.windOn = u > 3.6 ? 2 : u > 2.2 ? 1 : 0; if (this.windOn === 1 && !this._ww) this.g.audio.play('fanWarn'); if (this.windOn === 2 && this._ww === 1) this.g.audio.play('fan'); this._ww = this.windOn;
    this.wind = this.windOn === 2 ? this.dir * Math.min(1, (u - 3.6) * 3) * Math.min(1, (T - u) * 3) * .95 : 0; s.wind += this.wind; if (this.wind && R() < dt * 60) { const p = this.g.pc.pos; this.g.fx.add.emit(p.x - this.dir * 8, .4 + R() * 3, p.z - R() * 14 + 3, { color: '#bfe9ff', life: 1, vx: this.dir * 15, size: .16, a: .4 }); }
  }
  get progress() { return clamp((this.g.pc.pos.z + 4.5) / (this.finishZ + 4.5), 0, 1); }
  hud() {
    const o = Match.order(this.racers.filter(r => !r.gone).map(r => ({ id: r.id, total: r.total, wins: 0, hist: [], r }))), pr = this.progress; let stage = 0; this.spec.stages.forEach(([a], i) => { if (pr >= a) stage = i; }); const m = this.me;
    return { rows: o.map(({ r }) => ({ id: r.id, name: r.me ? 'Sen' : r.name, color: r.color, me: r.me, total: r.total, n: r.fin ? r.items ?? 0 : this.twOf(r).count, place: r.place, pos: this.rank(r), bomb: this.bomb?.r === r, mate: this.mate(m.id, r.id), hide: r.hide > 0, lag: !r.auth && r.net.age > 2.5 })), rank: this.rank(m), n: o.length, cards: m.cards, slot: Math.min(this.slot, Math.max(0, m.cards.length - 1)), end: this.endT, bomb: this.bomb?.r === m ? this.bomb.t : 0, stage, stages: this.spec.stages, info: this.bidInfo || this.info, order: this.order3, sel: this.sel, targets: this.sel ? this.targets() : null, meLeft: Math.max(0, Math.round(this.g.pc.pos.z - this.finishZ)), wind: this.windOn ? { d: this.dir, on: this.windOn === 2 } : null, fx: ['shield', 'refl', 'hide', 'turbo', 'rev', 'slow'].filter(k => m[k] > 0).concat(m.ins ? ['ins'] : []), fin: m.fin, pend: !!this.pend, total: m.total };
  }
  _disposeRacer(r) { for (const k of ['ring', 'bubble', 'tag']) if (r[k]) disposeTree(r[k]); r.pl?.dispose(); r.tw?.dispose(); }
  dispose() { this.racers.forEach(r => { if (!r.gone) this._disposeRacer(r); }); this.boxes.forEach(b => disposeTree(b.m)); this.things.forEach(q => disposeTree(q.m)); this.fxs.forEach(f => { if (f.m) disposeTree(f.m); if (f.sp) disposeTree(f.sp); }); if (this.bomb) disposeTree(this.bomb.m); disposeTree(this.mark); disposeTree(this.coinM); this.pickM.forEach(m => disposeTree(m)); this.fxs = []; this.things = []; }
}
const _up = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3();
