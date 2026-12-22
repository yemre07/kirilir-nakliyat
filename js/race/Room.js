// Oda: tarayıcılar arası (WebRTC) bağlantı, lobi, maç akışı. Yıldız düzeni: herkes oda sahibine bağlanır, o dağıtır.
// Maçı (Match) yalnızca oda sahibi tutar. Dışarıdan gelen her mesaj burada süzülür; oyunun geri kalanı yalnızca temiz veri görür.
import { COSMETICS, DEFAULT_LOOK } from '../data/cosmetics.js';
import { ITEMS } from '../data/items.js';
import { POWERS, BOT_NAMES, MAX_PLAYERS as MAX, CARGO } from './powers.js';
import { Match, ROUND_COUNT, WHY } from './Match.js';
import { MODS, GOALS, modFor } from './rounds.js';

const PREFIX = 'kirilir-nakliyat-v2-', ABC = 'ABCDEFGHJKLMNPRSTUVYZ23456789', TIMEOUT = 12000, RESULT_MS = 12000;
const num = (v, a = -1e4, b = 1e4) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; };
export const cleanName = (s) => String(s ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 14) || 'Kurye';
const cleanLook = (l) => Object.fromEntries(Object.keys(DEFAULT_LOOK).map(k => [k, COSMETICS[k]?.items.some(i => i.id === l?.[k]) ? l[k] : DEFAULT_LOOK[k]]));
const cleanItems = (a) => Array.isArray(a) ? a.filter(t => typeof t === 'string' && Object.hasOwn(ITEMS, t)).slice(0, 7) : [];
const cleanState = (s) => { if (!Array.isArray(s)) return null; const o = s.slice(0, 11).map(v => num(v)); while (o.length < 11) o.push(0); o.push(cleanItems(s[11])); return o; };
const EV = new Set(['use', 'pts', 'coin', 'pick', 'card', 'gate', 'settle', 'fx', 'rule', 'teams', 'take', 'give', 'gone', 'bomb', 'boom', 'close', 'place', 'deny', 'order', 'goal', 'bid', 'back']);
// Misafirin gönderebileceği olaylar yalnızca bunlar: istek, bitiş haberi, tuzağa basma haberi
const GUEST_EV = new Set(['req', 'fin', 'gone']);
const cleanEv = (e, allow) => {
  if (!e || !allow.has(e.k)) return null; const o = { k: e.k }; for (const k of ['from', 'to']) if (e[k] !== undefined && e[k] !== null) o[k] = num(e[k], 0, MAX - 1) | 0;
  if (e.p !== undefined) { if (!Object.hasOwn(POWERS, e.p)) return null; o.p = e.p; } if (e.w !== undefined) o.w = typeof e.w === 'string' ? (Object.hasOwn(WHY, e.w) ? e.w : 'task') : num(e.w); if (e.item !== undefined) { if (!Object.hasOwn(ITEMS, e.item)) return null; o.item = e.item; }
  if (e.g !== undefined) o.g = typeof e.g === 'string' ? (Object.hasOwn(GOALS, e.g) ? e.g : 'items') : num(e.g, 0, 99) | 0; for (const k of ['x', 'z', 'x2', 'z2', 't', 'v', 'n', 'o', 'i', 'uid', 'place', 'ok', 'ins', 'hid', 'blk', 'ref']) if (e[k] !== undefined && e[k] !== null) o[k] = num(e[k], -1e4, 1e6);
  if (e.id !== undefined) o.id = String(e.id).slice(0, 24); if (e.why !== undefined) o.why = String(e.why).slice(0, 80); if (e.items !== undefined) o.items = cleanItems(e.items);
  if (e.k === 'teams') o.list = (Array.isArray(e.list) ? e.list : []).slice(0, 3).map(t => String(t).replace(/[^0-4]/g, '').slice(0, 3)); else if (e.k === 'settle') o.list2 = (Array.isArray(e.list2) ? e.list2 : []).slice(0, 4).map(v => num(v, 0, MAX)); else { if (e.list) o.list = cleanItems(e.list); if (e.list2) o.list2 = cleanItems(e.list2); }
  return o;
};
const cleanPlayers = (a) => (Array.isArray(a) ? a : []).slice(0, MAX).map(p => ({ id: num(p?.id, 0, MAX - 1) | 0, name: cleanName(p?.name), look: cleanLook(p?.look), bot: !!p?.bot, ready: !!p?.ready, on: p?.on !== false, q: num(p?.q, 0, 2) | 0 }));
const cleanTable = (a) => (Array.isArray(a) ? a : []).slice(0, MAX).map(r => ({ id: num(r?.id, 0, MAX - 1) | 0, name: cleanName(r?.name), look: cleanLook(r?.look), bot: !!r?.bot, on: r?.on !== false, place: num(r?.place, 0, MAX) | 0, items: num(r?.items, 0, 9) | 0, pts: num(r?.pts) | 0, total: num(r?.total, 0, 1e6) | 0, rank: num(r?.rank, 1, MAX) | 0, prev: num(r?.prev, 1, MAX) | 0, hist: (Array.isArray(r?.hist) ? r.hist : []).slice(0, ROUND_COUNT).map(v => num(v) | 0), lines: Object.fromEntries(Object.entries(r?.lines || {}).filter(([k]) => Object.hasOwn(WHY, k)).map(([k, v]) => [k, num(v) | 0])) }));
const cleanCards = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).slice(0, MAX).map(([id, l]) => [num(id, 0, MAX - 1) | 0, (Array.isArray(l) ? l : []).slice(0, 2).filter(c => Object.hasOwn(POWERS, c?.p)).map(c => ({ uid: num(c.uid, 0, 1e6), p: c.p }))]));
// Kopan oyuncu bu gizli anahtarla kendi yerine döner. Yalnızca oda sahibine gider, diğer oyunculara yayılmaz.
const token = (() => { try { let t = sessionStorage.getItem('kn-token'); if (!t) { t = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); sessionStorage.setItem('kn-token', t); } return t; } catch { return 'x' + Math.random(); } })();
const randLook = () => Object.fromEntries(Object.entries(COSMETICS).map(([k, v]) => [k, v.items[Math.floor(Math.random() * v.items.length)].id]));

let lib; const loadPeer = () => lib || (lib = new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = 'vendor/peerjs/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('Bağlantı kitaplığı yüklenemedi')); }; document.head.append(s); }));
const ERR = { 'peer-unavailable': 'Bu kodla açık bir oda yok.', network: 'Eşleştirme sunucusuna ulaşılamadı.', 'server-error': 'Eşleştirme sunucusu yanıt vermiyor.', 'browser-incompatible': 'Tarayıcın çevrimiçi oyunu desteklemiyor.' };

export class Room {
  constructor(game) { this.g = game; this.botN = 4; this._clear(); addEventListener('pagehide', () => { this._bye(); this.peer?.destroy(); }); }
  _clear() { clearInterval(this.timer); clearTimeout(this.nextTimer); Object.assign(this, { code: null, host: false, me: 0, players: [], conns: new Map(), up: null, peer: null, active: false, match: null, inMatch: false, round: 0, res: null, nextAt: 0, seed: 0, cast: new Map() }); }
  get online() { return !!this.peer; }
  _self() { return { name: cleanName(this.g.save.d.name), look: cleanLook(this.g.save.d.look) }; }
  humans() { return this.players.filter(p => !p.bot && p.on !== false); }
  // Oyuna girecek kişi sayısı: insanlar + istenen botlar
  get size() { const h = this.humans().length; return h + Math.min(this.botN, MAX - h); }
  get canStart() { return this.host && !this.inMatch && this.size >= 2 && this.humans().every(p => p.id === this.me || p.ready); }

  // ——— Oda aç / katıl / tek başına ———
  solo(n = this.botN || 4) { this.leave(); this.botN = Math.max(1, Math.min(MAX - 1, n)); this.active = true; this.host = true; this.players = [{ id: 0, on: true, ready: true, ...this._self() }]; this.start(); }
  async create() {
    this.leave(); await loadPeer(); let err;
    for (let i = 0; i < 4; i++) { const code = Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''); try { this.peer = await this._open(PREFIX + code); this.code = code; break; } catch (e) { err = e; if (e.type !== 'unavailable-id') break; } }
    if (!this.peer) throw new Error(ERR[err?.type] || 'Oda açılamadı. Birazdan tekrar dene.');
    this.active = true; this.host = true; this.players = [{ id: 0, on: true, ready: true, q: 2, ...this._self() }]; this.peer.on('connection', c => this._guest(c)); this._keep(); this._beat();
  }
  async join(code) {
    this.leave(this.relinking); code = String(code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (code.length !== 5) throw new Error('Oda kodu 5 harfli olmalı.'); await loadPeer(); const peer = await this._open().catch(e => { throw new Error(ERR[e.type] || 'Bağlantı kurulamadı.'); });
    await new Promise((ok, no) => {
      const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }), t = setTimeout(() => fail('Odaya ulaşılamadı. Ağın bu bağlantıya izin vermiyor olabilir.'), 15000), fail = (m) => { clearTimeout(t); no(new Error(m)); if (this.up !== c) peer.destroy(); };
      peer.on('error', e => { if (this.up !== c) fail(ERR[e.type] || 'Bağlantı kurulamadı.'); }); c.on('open', () => c.send({ t: 'hi', k: token, ...this._self() }));
      c.on('data', m => { this.seen = Date.now(); if (m?.t === 'full') return fail(`Oda dolu (${MAX} kişi).`); if (m?.t === 'busy') return fail('Bu odada maç sürüyor. Bitince tekrar dene.'); if (m?.t === 'lobby' && this.up !== c) { clearTimeout(t); this.peer = peer; this.up = c; this.code = code; this.active = true; this._keep(); this._beat(); ok(); } if (this.up === c) this._fromHost(m); });
      c.on('close', () => { if (this.up === c) this._lost(); else fail('Oda kapandı.'); });
    });
  }
  _open(id) { return new Promise((ok, no) => { const p = id ? new window.Peer(id) : new window.Peer(), t = setTimeout(() => { p.destroy(); no({ type: 'network' }); }, 12000); p.once('open', () => { clearTimeout(t); ok(p); }); p.once('error', e => { clearTimeout(t); p.destroy(); no(e); }); }); }
  // Eşleştirme sunucusu koparsa açık oyun bozulmaz; yeni katılımlar için yeniden bağlan
  _keep() { const p = this.peer; p.on('disconnected', () => setTimeout(() => { if (this.peer === p && !p.destroyed) p.reconnect(); }, 2000)); p.on('error', e => console.warn('Ağ:', e.type)); }
  _beat() {
    this.seen = Date.now(); clearInterval(this.timer); this.timer = setInterval(() => {
      const n = Date.now(); if (this.host) { let ch = false; for (const [id, c] of this.conns) { if (n - c.seen > TIMEOUT) { this._drop(id); continue; } this._tx(c, { t: 'ping', n }); const p = this.players.find(q => q.id === id), q = n - c.seen > 5000 ? 0 : (c.ms || 0) > 220 ? 1 : 2; if (p && p.q !== q) { p.q = q; ch = true; } } if (ch) this._lobby(); }
      else if (this.up) { if (n - this.seen > TIMEOUT) this._lost(); else this._tx(this.up, { t: 'ping' }); }
    }, 2000);
  }
  get weak() { return !!this.up && Date.now() - this.seen > 4500; }
  _tx(c, m) { try { if (c.open) c.send(m); } catch (e) { console.warn('Gönderilemedi', e); } }
  _all(m, but) { for (const [id, c] of this.conns) if (id !== but) this._tx(c, m); }

  // ——— Oda sahibi: lobi ———
  _guest(c) {
    let id = null; c.on('data', m => {
      c.seen = Date.now(); if (!m || typeof m !== 'object') return;
      if (m.t === 'hi' && id === null) {
        const k = String(m.k || '').slice(0, 40), back = k && this.players.find(p => p.key === k); let p = back;
        if (back) { const old = this.conns.get(back.id); this.conns.delete(back.id); try { old?.close(); } catch { } if (back.on !== false) this.g.race?.drop(back.id); Object.assign(back, { on: true, q: 2, ready: false }); this.g.ui.note.toast(`${back.name} geri döndü`); }
        else { const no = (t) => { this._tx(c, { t }); setTimeout(() => c.close(), 500); }; if (this.inMatch) return no('busy'); const free = [1, 2, 3, 4].find(i => !this.players.some(q => q.id === i)); if (free === undefined) return no('full'); p = { id: free, key: k, on: true, ready: false, q: 2, name: cleanName(m.name), look: cleanLook(m.look) }; this.players.push(p); }
        id = p.id; this.conns.set(id, c); this._lobby(); this.g.audio.play('pickup');
      } else if (id === null || this.conns.get(id) !== c) return;
      else if (m.t === 'ping') return; else if (m.t === 'pong') c.ms = Date.now() - num(m.n, 0, 1e15); else if (m.t === 'bye') this._drop(id, true); else if (m.t === 'ready') this.setReady(id, !!m.v);
      else if (m.t === 'st') { const s = cleanState(m.s); if (!s) return; s[0] = id; this._all({ t: 'st', s }, id); this.g.race?.net(s); }
      else if (m.t === 'ev') { const e = cleanEv(m.e, GUEST_EV); if (e && (!m.r || m.r === this.round)) this.g.race?.fromGuest(id, e); }
    }); c.on('close', () => { if (id !== null && this.conns.get(id) === c) this._drop(id); });
  }
  // Maç sırasında kopanın yeri ve puanı saklanır; "çık" diyen ya da lobide kopan silinir.
  _drop(id, bye) {
    const c = this.conns.get(id), p = this.players.find(q => q.id === id); this.conns.delete(id); setTimeout(() => { try { c?.close(); } catch { } }, 100); if (!p) return; const keep = this.inMatch; if (keep) { p.on = false; p.ready = false; if (bye) p.key = null; } else this.players = this.players.filter(q => q !== p);
    this._all({ t: 'left', id }); this.g.race?.drop(id); this.g.ui.note.toast(`${p.name} ${bye ? 'ayrıldı' : keep ? 'koptu, yeri saklanıyor' : 'ayrıldı'}`); this._lobby(); if (keep && !this.g.race?.over && this.nextAt) this._checkNext();
  }
  _pub() { return this.players.map(({ id, name, look, bot, ready, on, q }) => ({ id, name, look, bot, ready, on, q })); }
  _lobby() { const players = this._pub(); for (const [id, c] of this.conns) this._tx(c, { t: 'lobby', you: id, players, botN: this.botN, inMatch: this.inMatch }); this._ui(); }
  setBots(n) { if (!this.host) return; this.botN = Math.max(0, Math.min(MAX - 1, n)); this._lobby(); }
  // Hazır düğmesi lobide maçı, tur arasında sıradaki turu onaylar
  setReady(id, v) { if (!this.host) { this._tx(this.up, { t: 'ready', v }); return; } const p = this.players.find(q => q.id === id); if (!p) return; p.ready = v; this._lobby(); if (this.nextAt) this._checkNext(); }
  get iAmReady() { return !!this.players.find(p => p.id === this.me)?.ready; }

  // ——— Oda sahibi: maç ———
  start() {
    if (!this.canStart) return false; this.players = this.players.filter(p => p.on !== false); const names = [...BOT_NAMES].sort(() => Math.random() - .5); let bots = this.size - this.humans().length; this.cast = new Map(this.players.map(p => [p.id, { name: p.name, look: p.look, bot: false }]));
    for (let id = 0; id < MAX && bots > 0; id++) if (!this.cast.has(id)) { this.cast.set(id, { name: names.pop(), look: randLook(), bot: true }); bots--; }
    this.match = new Match([...this.cast.keys()].sort()); this.inMatch = true; this.res = null; this.seed = 1 + Math.floor(Math.random() * 9999); this._next(); return true;
  }
  _on(id) { const c = this.cast.get(id); return !!c && (c.bot || this.players.some(p => p.id === id && p.on !== false)); }
  _next() {
    clearTimeout(this.nextTimer); this.nextAt = 0; if (!this.match) return; const ids = [...this.cast.keys()].filter(id => this._on(id)).sort(); if (ids.length < 2 || !this.match.begin()) return this._final();
    this.round = this.match.round; const who = (id) => ({ id, ...this.cast.get(id) }), M = this.match, cfg = { round: this.round, seed: 1 + Math.floor(Math.random() * 99990), theme: (this.seed + this.round) % 4, cargo: Math.floor(Math.random() * CARGO.length), mod: modFor(this.round, this.seed), players: ids.map(who), cards: Object.fromEntries(ids.map(id => [id, M.p.get(id).cards.map(c => ({ ...c }))])), totals: Object.fromEntries(ids.map(id => [id, M.p.get(id).total])) };
    for (const p of this.players) p.ready = false; this._all({ t: 'start', cfg }); this.g.startRace(cfg);
  }
  _table(t, rows = []) { return t.map(r => ({ ...r, ...this.cast.get(r.id), on: this._on(r.id), place: 0, items: 0, ...rows.find(x => x.id === r.id) })); }
  endRound(rows) {
    const t = this.match?.end(); if (!t) return; this.res = { round: this.round, table: this._table(t, rows), last: this.match.done, wait: RESULT_MS }; for (const p of this.players) p.ready = false; this._all({ t: 'end', res: this.res }); this.nextAt = Date.now() + RESULT_MS; this.nextTimer = setTimeout(() => this._next(), RESULT_MS); this.g.endRace(this.res); this._lobby();
  }
  _checkNext() { if (this.nextAt && this.humans().every(p => p.ready)) this._next(); }
  _final() { const M = this.match; if (!M) return; M.abort(); this.res = { round: M.round, table: this._table(M.table()), early: M.round < ROUND_COUNT }; this._all({ t: 'final', res: this.res }); this.match = null; this.inMatch = false; this.nextAt = 0; this.players = this.players.filter(p => p.on !== false); for (const p of this.players) p.ready = false; this.g.endMatch(this.res); this._lobby(); }

  // ——— Misafir ———
  _fromHost(m) {
    if (!m || typeof m !== 'object') return; const g = this.g;
    if (m.t === 'ping') this._tx(this.up, { t: 'pong', n: num(m.n, 0, 1e15) });
    else if (m.t === 'lobby') { this.me = num(m.you, 0, MAX - 1) | 0; this.players = cleanPlayers(m.players); this.botN = num(m.botN, 0, MAX - 1) | 0; this.inMatch = !!m.inMatch; this._ui(); }
    else if (m.t === 'start') { const c = m.cfg || {}, players = cleanPlayers(c.players); if (players.length < 2 || !players.some(p => p.id === this.me)) return; this.round = num(c.round, 1, ROUND_COUNT) | 0; this.nextAt = 0; this.inMatch = true; if (this.round === 1) this.res = null; g.startRace({ seed: num(c.seed, 1, 99999) | 0, theme: num(c.theme, 0, 3) | 0, cargo: num(c.cargo, 0, CARGO.length - 1) | 0, mod: num(c.mod, 0, MODS.length - 1) | 0, round: this.round, players, cards: cleanCards(c.cards), totals: Object.fromEntries(players.map(p => [p.id, num(c.totals?.[p.id], 0, 1e6) | 0])) }); }
    else if (m.t === 'st') { const s = cleanState(m.s); if (s) g.race?.net(s); } else if (m.t === 'ev') { const e = cleanEv(m.e, EV); if (e) g.race?.on(e); } else if (m.t === 'priv') { const e = cleanEv(m.e, EV); if (e) g.race?.priv(e); }
    else if (m.t === 'left') g.race?.drop(num(m.id, 0, MAX - 1) | 0); else if (m.t === 'bye') this._hostLeft();
    else if (m.t === 'end') { const r = m.res || {}; this.res = { round: num(r.round, 1, ROUND_COUNT) | 0, table: cleanTable(r.table), last: !!r.last }; this.nextAt = Date.now() + num(r.wait, 0, 30000); g.endRace(this.res); }
    else if (m.t === 'final') { const r = m.res || {}; this.res = { round: num(r.round, 0, ROUND_COUNT) | 0, table: cleanTable(r.table), early: !!r.early }; this.nextAt = 0; g.endMatch(this.res); }
  }
  // Oda sahibi çıktı: elde sonuç varsa finali göster, yoksa girişe dön
  _hostLeft() { const res = this.res, m = this.inMatch; this.leave(true); if (m && res?.table.length) this.g.endMatch({ ...res, early: true, hostLeft: true }); else { if (this.g.race) this.g.toMenu(); this.g.ui.show('mp'); } this.g.ui.note.toast('Oda sahibi ayrıldı'); }
  // Bağlantı koptu: aynı odaya, aynı yere dönmeyi dene
  async _lost() {
    if (!this.active || this.host || this.relinking) return; const { code, res, inMatch } = this; this.relinking = true; this.leave(true); if (this.g.race || this.g.ui.cur === 'raceres') this.g.toMenu(); this.g.ui.show('relink'); let err = '';
    for (let i = 1; i <= 6 && this.relinking; i++) { this.g.ui.relink(i); try { await this.join(code); if (!this.relinking) { this.leave(); return; } this.relinking = false; this.res = res; this.g.ui.show('room'); this.g.ui.note.toast('Yeniden bağlandın'); return; } catch (e) { err = e.message; await new Promise(r => setTimeout(r, 2500)); } }
    if (!this.relinking) return; this.relinking = false; if (inMatch && res?.table.length) this.g.endMatch({ ...res, early: true, hostLeft: true }); else { this.g.ui.err = err; this.g.ui.show('mp'); } this.g.ui.note.toast('Bağlantı kurulamadı');
  }
  // ——— Yarış içi gönderim ———
  state(s) { if (this.host) this._all({ t: 'st', s }); else if (this.up) this._tx(this.up, { t: 'st', s }); }
  event(e) { if (this.host) this._all({ t: 'ev', e }); else if (this.up) this._tx(this.up, { t: 'ev', e, r: this.round }); }
  tell(id, e) { const c = this.conns.get(id); if (c) this._tx(c, { t: 'priv', e }); }
  _bye() { if (this.host) this._all({ t: 'bye' }); else if (this.up) this._tx(this.up, { t: 'bye' }); }
  leave(silent) { if (!silent) { this._bye(); this.relinking = false; } const p = this.peer; this._clear(); if (p) setTimeout(() => p.destroy(), 250); }
  _ui() { const c = this.g.ui.cur; if (c === 'room') this.g.ui._render(); else if (c === 'raceres' || c === 'final') this.g.ui.readyBar(); }
  get link() { const u = new URL(location.href); u.search = '?oda=' + this.code; u.hash = ''; return u.href; }
}
