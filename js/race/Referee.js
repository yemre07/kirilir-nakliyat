// Hakem: yalnızca oda sahibinde çalışır. Kutu, bahşiş, kapı, bomba, bitiş ve kart isteklerini KENDİ gördüğü konumlardan değerlendirir;
// sonucu olay olarak yayınlar. Misafir "puan aldım" diyemez, yalnızca "şu kartı şuna kullanmak istiyorum" ve "bitirdim" diyebilir.
import { Match, PTS } from './Match.js';
import { MODS, finishPts } from './rounds.js';
import { POWERS, LUCK, weighted } from './powers.js';
import { ITEMS, ITEM_KEYS } from '../data/items.js';

export const MAX_ITEMS = 6; const R = Math.random;
export class Referee {
  constructor(race, match) {
    Object.assign(this, { race, match, spec: race.spec, rnd: R, placed: 0, endT: Infinity, maxT: 240, closed: false, n: 0 }); this.gates = race.track.gates.map(g => ({ ...g, picks: [], t: 0, set: false })); this.coins = race.track.coins.map(() => true);
    for (const r of race.racers) Object.assign(r, { budget: race.cargo.length, last: race.cargo.length, mute: 0, bank: 8, nt: performance.now(), want: null, passed: {} }); this.view = race.view;
  }
  // ——— Tur kurallarının kullandığı dar arayüz ———
  all() { return this.race.racers.filter(r => !r.gone); }
  live() { return this.race.order().filter(r => !r.fin); }
  racer(id) { return this.race.byId.get(id); }
  pos(r) { return this.race.posOf(r); }
  dist(a, b) { return this.race.view.dist(a.id, b.id); }
  ranking() { const o = Match.order(this.match.p.values()).map(p => p.id), here = new Set(this.all().map(r => r.id)); return o.filter(i => here.has(i)); }
  emit(e) { this.race.room.event(e); this.race.on(e); }
  tell(r, e) { if (r.me) this.race.priv(e); else if (!r.bot) this.race.room.tell(r.id, e); }
  award(r, key, v, why) { const d = this.match.award(r.id, key, v, why); if (d) this._pts(r.id, d, why); return d; }
  _pts(id, v, w) { const p = this.match.p.get(id); this.emit({ k: 'pts', to: id, v, w, t: p.total }); }
  give(r, item, ins) { if (r.fin || this.race.twOf(r).count >= MAX_ITEMS) return false; r.budget++; this.emit({ k: 'give', to: r.id, item, ins: ins ? 1 : 0 }); return true; }
  take(r) { if (!this.race.twOf(r).count) return false; r.mute = 1.2; r.budget--; this.emit({ k: 'take', to: r.id }); return true; }
  card(r, box = -1) { const c = this.match.deal(r.id, this.race.rank(r), this.all().length); if (c) this.emit({ k: 'card', to: r.id, p: c.p, uid: c.uid, i: box }); return c; }
  effect(r, x) { this.emit({ k: 'fx', to: r.id, p: x }); }
  bomb(r, t) { this.emit({ k: 'bomb', to: r.id, t }); }
  rule(id) { this.emit({ k: 'rule', i: MODS.findIndex(m => m.id === id) }); }
  begin() { this.spec.init?.(this); }

  // ——— Kart isteği ———
  request(r, uid, to) {
    if (this.closed || this.race.cd > 0 || !r) return; const res = this.match.use(r.id, uid, to, this.race.t, this.view); if (res.err) { if (!r.bot) this.tell(r, { k: 'deny', uid, why: res.err }); return res; }
    r.stat.used++; const race = this.race, k = res.p, P = POWERS[k], q = race.posOf(r), e = { k: 'use', from: r.id, p: k, uid, id: `${r.id}-${uid}`, x: q.x, z: q.z, hid: r.hide > 0 ? 1 : 0 };
    if (P.tg) {
      const t = race.byId.get(to); e.to = to; if (t.shield > 0) e.blk = 1; else if (t.refl > 0) { e.ref = 1; if (k === 'takas' || k === 'kolitakas') e.blk = 1; }
      if (!e.blk) {
        const v = e.ref ? r : t, s = e.ref ? t : r; // v: etkilenen, s: yararlanan
        if (k === 'takas') { const o = race.posOf(t); e.x2 = o.x; e.z2 = o.z; r.bank = t.bank = 200; }
        else if (k === 'kolitakas') { const A = race.twOf(r), B = race.twOf(t); e.list = A.types(); e.list2 = B.types(); const sa = r.budget - A.count, sb = t.budget - B.count; r.budget = B.count + Math.max(0, sa); t.budget = A.count + Math.max(0, sb); r.mute = t.mute = 1.5; }
        else if (k === 'miknatis') { const w = race.twOf(v), top = w.types().at(-1); if (top) { this.emit(e); this.take(v); this.give(s, top); return res; } }
        else if (k === 'bahsis') v.thief = { by: s.id, t: 12 };
      }
    } else if (k === 'cifte') this.match.p.get(r.id).dbl = true;
    else if (k === 'zarf') { const l = weighted(LUCK, x => x.w); e.i = LUCK.indexOf(l); this.emit(e); if (l.pts) this.award(r, 'luck' + uid, l.pts, 'luck'); if (l.give) this.give(r, ITEM_KEYS[Math.floor(R() * ITEM_KEYS.length)]); return res; }
    else if (k === 'risk') r.risk = true;
    this.emit(e); return res;
  }
  // Misafirden gelen bitiş haberi. Konum doğrulanana dek bekletilir, eşya sayısı hakemin bildiğini aşamaz.
  wantFin(r, items) { if (!r.place && !r.want) r.want = items.filter(t => ITEMS[t]).slice(0, Math.max(0, Math.min(MAX_ITEMS, r.budget))); }
  _finish(r, items) {
    const place = ++this.placed, p = finishPts(place, items.length, this.spec.mult); r.place = place; r.items = items.length; this.emit({ k: 'place', to: r.id, place, n: items.length }); this.award(r, 'del', p.del, 'del'); this.award(r, 'item', p.item, 'item'); this.award(r, 'place', p.place, 'place');
  }

  // ——— Sabit adım ———
  step(dt) {
    if (this.closed) return; const race = this.race, m = this.match; if (race.cd > 0) return; this.n++;
    for (const r of this.all()) {
      if (r.place) continue; const p = race.posOf(r), w = race.twOf(r); r.mute = Math.max(0, r.mute - dt);
      if (r.want) { if (p.z < race.finishZ + 2.5) { this._finish(r, r.want); continue; } } if (r.fin) continue;
      // Eşya kaybı: çalınma ve takas sayılmaz
      if (w.count < r.last && r.mute <= 0) { r.stat.lost += r.last - w.count; if (r.thief) { const v = m.steal(r.id, r.thief.by); if (v) { this._pts(r.id, -v, 'stolen'); this._pts(r.thief.by, v, 'steal'); } r.thief = null; } if (r.ins) { r.ins = false; this.give(r, race.cargo[Math.floor(R() * race.cargo.length)], true); } } r.last = w.count; if (r.thief && (r.thief.t -= dt) <= 0) r.thief = null;
      if (p.y < 1.4) {
        if (r.boxCool <= 0 && m.p.get(r.id).cards.length < 2) for (let i = 0; i < race.boxes.length; i++) { const b = race.boxes[i]; if (b.off <= 0 && Math.abs(b.z - p.z) < .85 && Math.abs(b.x - p.x) < .85) { r.boxCool = .8; this.card(r, i); break; } }
        race.track.coins.forEach((c, i) => { if (this.coins[i] && Math.abs(c.z - p.z) < .8 && Math.abs(c.x - p.x) < .8) { this.coins[i] = false; r.stat.coins++; this.emit({ k: 'coin', to: r.id, i }); this.award(r, 'c' + i, PTS.coin * (race.mod === 'bahsis' ? 2 : 1), 'coin'); } });
        race.track.picks.forEach((c, i) => { if (!r.got.has(i) && Math.abs(c.z - p.z) < .85 && Math.abs(c.x - p.x) < .95) { r.got.add(i); const ok = this.spec.pick(this, r, c.type, i); this.emit({ k: 'pick', to: r.id, i, ok: ok ? 1 : 0 }); } });
      }
      for (const g of this.gates) if (!r.passed[g.key] && p.z < g.z) { r.passed[g.key] = 1; const n = g.doors.length, i = Math.max(0, Math.min(n - 1, Math.floor((p.x + race.W) / (race.W * 2 / n)))); this.emit({ k: 'gate', to: r.id, g: this.gates.indexOf(g), i }); this._door(r, g, i); }
      for (const c of race.track.checks) if (!r.passed[c.key] && p.z < c.z) { r.passed[c.key] = 1; this.spec.check?.(this, r, c.key); }
      race.track.depots.forEach((z, i) => { if (r.passed['depo' + i] || Math.abs(p.z - z) > 1.5) return; r.passed['depo' + i] = 1; for (let n = w.count < 2 ? 2 : w.count < race.cargo.length ? 1 : 0; n > 0; n--) { const have = w.types(); this.give(r, race.cargo.find(k => !have.includes(k)) || ITEM_KEYS[0]); } });
    }
    for (const g of this.gates) if (g.wait && !g.set && g.picks.length) { g.t += dt; if (g.t > g.wait || this.live().every(r => r.passed[g.key])) { g.set = true; this.emit({ k: 'settle', g: this.gates.indexOf(g), list2: g.doors.map((_, i) => g.picks.filter(p => p.i === i).length) }); this.spec.settle?.(this, g, g.picks); } }
    this.spec.tick?.(this, dt);
    const B = race.bomb; if (B && !B.r.fin && !B.r.gone) { if (B.t <= 0) this.emit({ k: 'boom', to: B.r.id }); else if (B.pass <= 0) { const o = race.nearest(B.r, 1.1); if (o) this.bomb(o, B.t); } }
    const A = this.all(), left = A.filter(r => !r.place); if (this.placed && this.endT === Infinity) { this.endT = 40; this.emit({ k: 'close', t: 40 }); } if (left.length && this.placed && left.every(r => r.bot) && A.some(r => !r.bot)) this.endT = Math.min(this.endT, 7); if (!left.length) this.endT = Math.min(this.endT, 2.4); this.endT -= dt; if (this.endT <= 0 || race.t > this.maxT) this.close();
  }
  _door(r, g, i) {
    const d = g.doors[i]; if (g.wait) { if (!g.set) g.picks.push({ r, i }); return; } if (d.give) for (let j = 0; j < d.give; j++) { const have = this.race.twOf(r).types(); this.give(r, ITEM_KEYS.find(k => !have.includes(k) && !this.race.cargo.includes(k)) || 'burger'); }
    if (d.turbo) this.effect(r, 'cay'); if (d.card) this.card(r); if (d.pts) this.award(r, g.key, d.pts, 'door'); if (d.sell && this.take(r)) this.award(r, g.key, d.sell, 'door'); this.spec.gate?.(this, r, g, i);
  }
  close() {
    if (this.closed) return; this.closed = true; const race = this.race, A = this.all(); for (const r of A) { if (!r.place) { r.items = race.twOf(r).count; const z = race.posOf(r).z; this.award(r, 'road', Math.round(Math.max(0, Math.min(1, (z + 4.5) / (race.finishZ + 4.5))) * PTS.road / 5) * 5, 'road'); } if (r.risk) this.award(r, 'risk', r.place && r.place <= Math.ceil(A.length / 2) && r.items >= 3 ? PTS.risk : PTS.riskFail, 'risk'); }
    this.spec.end?.(this); race.over = true; race.room.endRound(A.map(r => ({ id: r.id, place: r.place, items: r.items || 0 })));
  }
}
