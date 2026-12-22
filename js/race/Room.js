// Oda: tarayıcılar arası (WebRTC) bağlantı, lobi ve tur puanları. Yıldız düzeni: herkes oda sahibine bağlanır, o dağıtır.
// Dışarıdan gelen her mesaj burada süzülür; oyunun geri kalanı yalnızca temiz veri görür.
import { COSMETICS, DEFAULT_LOOK } from '../data/cosmetics.js';
import { ITEMS } from '../data/items.js';
import { POWERS, BOT_NAMES, points } from './powers.js';

const PREFIX = 'kirilir-nakliyat-v1-', ABC = 'ABCDEFGHJKLMNPRSTUVYZ23456789', MAX = 4, TIMEOUT = 20000;
const num = (v, a = -1e4, b = 1e4) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; };
export const cleanName = (s) => String(s ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 14) || 'Kurye';
const cleanLook = (l) => Object.fromEntries(Object.keys(DEFAULT_LOOK).map(k => [k, COSMETICS[k]?.items.some(i => i.id === l?.[k]) ? l[k] : DEFAULT_LOOK[k]]));
const cleanItems = (a) => Array.isArray(a) ? a.filter(t => typeof t === 'string' && Object.hasOwn(ITEMS, t)).slice(0, 8) : [];
const cleanState = (s) => { if (!Array.isArray(s)) return null; const o = s.slice(0, 11).map(v => num(v)); while (o.length < 11) o.push(0); o.push(cleanItems(s[11])); return o; };
const EV = new Set(['use', 'hit', 'gift', 'gone', 'bomb', 'boom', 'fin', 'place', 'swap', 'steal']);
const cleanEv = (e) => {
  if (!e || !EV.has(e.k)) return null; const o = { k: e.k, from: num(e.from, 0, 9) | 0 }; if (e.to !== undefined && e.to !== null) o.to = num(e.to, 0, 9) | 0; if (e.p !== undefined) { if (!Object.hasOwn(POWERS, e.p)) return null; o.p = e.p; }
  for (const k of ['x', 'z', 'x2', 'z2', 't', 'place', 'dx', 'dz']) if (e[k] !== undefined) o[k] = num(e[k]); if (e.id !== undefined) o.id = String(e.id).slice(0, 24); if (e.item !== undefined) { if (!Object.hasOwn(ITEMS, e.item)) return null; o.item = e.item; } if (e.items !== undefined) o.items = cleanItems(e.items); return o;
};
const cleanPlayers = (a) => (Array.isArray(a) ? a : []).slice(0, MAX).map(p => ({ id: num(p.id, 0, 9) | 0, name: cleanName(p.name), look: cleanLook(p.look), bot: !!p.bot }));

let lib; const loadPeer = () => lib || (lib = new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = 'vendor/peerjs/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('Bağlantı kitaplığı yüklenemedi')); }; document.head.append(s); }));
const ERR = { 'peer-unavailable': 'Bu kodla açık bir oda yok.', network: 'Eşleştirme sunucusuna ulaşılamadı.', 'server-error': 'Eşleştirme sunucusu yanıt vermiyor.', 'browser-incompatible': 'Tarayıcın çevrimiçi oyunu desteklemiyor.' };

export class Room {
  constructor(game) { this.g = game; this._clear(); addEventListener('pagehide', () => this.peer?.destroy()); }
  _clear() { this.code = null; this.host = false; this.me = 0; this.players = []; this.bots = true; this.totals = {}; this.round = 0; this.conns = new Map(); this.up = null; this.peer = null; this.racing = false; this.active = false; clearInterval(this.timer); }
  get online() { return !!this.peer; }
  _self() { return { name: cleanName(this.g.save.d.name), look: cleanLook(this.g.save.d.look) }; }

  // ——— Oda aç / katıl / tek başına ———
  solo() { this.leave(); this.active = true; this.host = true; this.players = [{ id: 0, ...this._self() }]; this.start(); }
  async create() {
    this.leave(); await loadPeer(); let err;
    for (let i = 0; i < 4; i++) { const code = Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join(''); try { this.peer = await this._open(PREFIX + code); this.code = code; break; } catch (e) { err = e; if (e.type !== 'unavailable-id') break; } }
    if (!this.peer) throw new Error(ERR[err?.type] || 'Oda açılamadı. Birazdan tekrar dene.');
    this.active = true; this.host = true; this.players = [{ id: 0, ...this._self() }]; this.peer.on('connection', c => this._guest(c)); this._keep(); this._beat();
  }
  async join(code) {
    this.leave(); code = String(code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (code.length !== 5) throw new Error('Oda kodu 5 harfli olmalı.'); await loadPeer(); const peer = await this._open().catch(e => { throw new Error(ERR[e.type] || 'Bağlantı kurulamadı.'); });
    await new Promise((ok, no) => {
      const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }), t = setTimeout(() => fail('Odaya ulaşılamadı. Ağın bu bağlantıya izin vermiyor olabilir.'), 15000), fail = (m) => { clearTimeout(t); if (this.up !== c) peer.destroy(); no(new Error(m)); };
      peer.on('error', e => { if (this.up !== c) fail(ERR[e.type] || 'Bağlantı kurulamadı.'); }); c.on('open', () => c.send({ t: 'hi', ...this._self() }));
      c.on('data', m => { this.seen = Date.now(); if (m?.t === 'full') return fail('Oda dolu (4 kişi).'); if (m?.t === 'lobby' && this.up !== c) { clearTimeout(t); this.peer = peer; this.up = c; this.code = code; this.active = true; this._keep(); this._beat(); ok(); } if (this.up === c) this._fromHost(m); });
      c.on('close', () => { if (this.up === c) this._lost(); else fail('Oda kapandı.'); });
    });
  }
  _open(id) { return new Promise((ok, no) => { const p = id ? new window.Peer(id) : new window.Peer(), t = setTimeout(() => { p.destroy(); no({ type: 'network' }); }, 12000); p.once('open', () => { clearTimeout(t); ok(p); }); p.once('error', e => { clearTimeout(t); p.destroy(); no(e); }); }); }
  // Eşleştirme sunucusu koparsa açık oyun bozulmaz; yeni katılımlar için yeniden bağlan
  _keep() { const p = this.peer; p.on('disconnected', () => setTimeout(() => { if (this.peer === p && !p.destroyed) p.reconnect(); }, 2000)); p.on('error', e => console.warn('Ağ:', e.type)); }
  _beat() { this.seen = Date.now(); clearInterval(this.timer); this.timer = setInterval(() => { const n = Date.now(); if (this.host) { for (const [id, c] of this.conns) { if (n - c.seen > TIMEOUT) this._drop(id); else this._tx(c, { t: 'ping' }); } } else if (this.up) { if (n - this.seen > TIMEOUT) this._lost(); else this._tx(this.up, { t: 'ping' }); } }, 2500); }
  _tx(c, m) { try { if (c.open) c.send(m); } catch (e) { console.warn('Gönderilemedi', e); } }
  _all(m, but) { for (const [id, c] of this.conns) if (id !== but) this._tx(c, m); }

  // ——— Oda sahibi ———
  _guest(c) {
    let id = null; c.on('data', m => {
      c.seen = Date.now(); if (!m || typeof m !== 'object') return;
      if (m.t === 'hi' && id === null) { const free = [1, 2, 3].find(i => !this.players.some(p => p.id === i)); if (free === undefined) { this._tx(c, { t: 'full' }); setTimeout(() => c.close(), 500); return; } id = free; this.conns.set(id, c); this.players.push({ id, name: cleanName(m.name), look: cleanLook(m.look) }); this._lobby(); this.g.audio.play('pickup'); }
      else if (id === null) return;
      else if (m.t === 'st') { const s = cleanState(m.s); if (!s) return; s[0] = id; this._all({ t: 'st', s }, id); this.g.race?.net(s); }
      else if (m.t === 'ev') { const e = cleanEv(m.e); if (!e || e.k === 'place') return; e.from = id; this._all({ t: 'ev', e }, id); this.g.race?.on(e); }
    }); c.on('close', () => { if (id !== null && this.conns.get(id) === c) this._drop(id); });
  }
  _drop(id) { const c = this.conns.get(id), p = this.players.find(q => q.id === id); this.conns.delete(id); try { c?.close(); } catch { } this.players = this.players.filter(q => q.id !== id); delete this.totals[id]; this._all({ t: 'left', id }); this.g.race?.drop(id); if (p) this.g.ui.note.toast(`${p.name} ayrıldı`); this._lobby(); }
  _lobby() { for (const [id, c] of this.conns) this._tx(c, { t: 'lobby', you: id, players: this.players, bots: this.bots, racing: this.racing }); this._ui(); }
  setBots(v) { this.bots = v; this._lobby(); }
  start() {
    if (!this.host || this.racing) return; const players = this.players.map(p => ({ ...p })), names = [...BOT_NAMES].sort(() => Math.random() - .5), rl = () => Object.fromEntries(Object.entries(COSMETICS).map(([k, v]) => [k, v.items[Math.floor(Math.random() * v.items.length)].id]));
    if (this.bots || players.length < 2) for (let id = 0; id < MAX; id++) if (!players.some(p => p.id === id)) players.push({ id, name: names.pop(), look: rl(), bot: true });
    players.sort((a, b) => a.id - b.id); this.round++; this.racing = true; const cfg = { seed: 1 + Math.floor(Math.random() * 99990), theme: Math.floor(Math.random() * 4), cargo: Math.floor(Math.random() * 4), round: this.round, players }; this._all({ t: 'start', cfg }); this.g.startRace(cfg);
  }
  finish(table) { // yalnızca oda sahibi: puanları topla ve herkese duyur
    this.racing = false; for (const r of table) { r.pts = points(r.place, r.items); this.totals[r.id] = (this.totals[r.id] || 0) + r.pts; r.total = this.totals[r.id]; } this._all({ t: 'end', table }); this.g.endRace(table); this._lobby();
  }

  // ——— Misafir ———
  _fromHost(m) {
    if (!m || typeof m !== 'object') return; const g = this.g;
    if (m.t === 'lobby') { this.me = num(m.you, 0, 3) | 0; this.players = cleanPlayers(m.players); this.bots = !!m.bots; this.racing = !!m.racing; this._ui(); }
    else if (m.t === 'start') { const c = m.cfg || {}, players = cleanPlayers(c.players); if (!players.some(p => p.id === this.me)) return; this.round = num(c.round, 1, 999) | 0; this.racing = true; g.startRace({ seed: num(c.seed, 1, 99999) | 0, theme: num(c.theme, 0, 3) | 0, cargo: num(c.cargo, 0, 3) | 0, round: this.round, players }); }
    else if (m.t === 'st') { const s = cleanState(m.s); if (s) g.race?.net(s); } else if (m.t === 'ev') { const e = cleanEv(m.e); if (e) g.race?.on(e); }
    else if (m.t === 'left') g.race?.drop(num(m.id, 0, 9) | 0);
    else if (m.t === 'end') { this.racing = false; g.endRace((Array.isArray(m.table) ? m.table : []).slice(0, MAX).map(r => ({ id: num(r.id, 0, 9) | 0, name: cleanName(r.name), place: num(r.place, 0, 4) | 0, items: num(r.items, 0, 9) | 0, pts: num(r.pts) | 0, total: num(r.total, 0, 1e6) | 0 }))); }
  }
  _lost() { const was = this.active; this.leave(); if (was) { if (this.g.race || this.g.ui.cur === 'raceres') this.g.toMenu(); this.g.ui.show('mp'); this.g.ui.note.toast('Oda kapandı'); } }
  // ——— Yarış içi gönderim ———
  state(s) { if (this.host) this._all({ t: 'st', s }); else if (this.up) this._tx(this.up, { t: 'st', s }); }
  event(e) { if (this.host) this._all({ t: 'ev', e }); else if (this.up) this._tx(this.up, { t: 'ev', e }); }
  leave() { const p = this.peer; this._clear(); p?.destroy(); }
  _ui() { if (this.g.ui.cur === 'room' || this.g.ui.cur === 'raceres') this.g.ui._render(); }
  get link() { const u = new URL(location.href); u.search = '?oda=' + this.code; u.hash = ''; return u.href; }
}
