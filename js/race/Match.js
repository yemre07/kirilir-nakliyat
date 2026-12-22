// Maçın tek doğruluk kaynağı: tur sayacı, puan defteri, kart hakları. Saf mantık; tarayıcı ve three.js bilmez.
// Yalnızca oda sahibinde yaşar. Misafirler istek yollar, buradan geçmeyen hiçbir şey puana dönüşmez.
import { POWERS, rollPower } from './powers.js';

export const ROUND_COUNT = 10, MAX_CARDS = 2, GLOBAL_CD = 1.2, STEAL = 40;
export const PTS = { del: 100, empty: 30, item: 25, place: [60, 40, 25, 10, 0], coin: 5, task: 25, risk: 150, riskFail: -50, road: 50 };
export const WHY = { del: 'Teslimat', item: 'Sağlam eşya', place: 'Sıralama', road: 'Yol payı', coin: 'Bahşiş', task: 'Ek görev', door: 'Kapı', order: 'Sipariş', hot: 'Sıcak koli', team: 'Ortaklık', bid: 'İhale', risk: 'Risk kartı', goal: 'Gizli görev', steal: 'Hırsızlık', stolen: 'Çalındı', luck: 'Şans zarfı', check: 'Etap', final: 'Final primi', wrong: 'Yanlış eşya' };
// "Çifte İrsaliye" yalnızca bunları katlar
const SIDE = new Set(['task', 'door', 'order', 'goal', 'check', 'team']);

export class Match {
  constructor(ids) { this.round = 0; this.phase = 'lobby'; this.uid = 0; this.p = new Map(ids.map(id => [id, { id, total: 0, hist: [], cards: [], uses: {}, last: null, cd: {}, gcd: -9, pts: 0, lines: {}, dbl: false, rank: 1, wins: 0 }])); this.keys = new Set(); this.stolen = new Set(); }
  get done() { return this.phase === 'final'; }
  begin() {
    if (this.phase === 'play' || this.phase === 'final' || this.round >= ROUND_COUNT) return false;
    this.round++; this.phase = 'play'; this.keys.clear(); this.stolen.clear(); for (const p of this.p.values()) Object.assign(p, { pts: 0, lines: {}, cd: {}, gcd: -9, dbl: false }); return true;
  }
  // key aynı turda ikinci kez gelirse puan yazılmaz. Toplam hiçbir zaman sıfırın altına inmez. Dönen: gerçekten yazılan puan ya da null.
  award(id, key, v, why) {
    const p = this.p.get(id), k = id + ':' + key; if (this.phase !== 'play' || !p || !WHY[why] || !Number.isFinite(v) || this.keys.has(k)) return null; this.keys.add(k);
    v = Math.round(v); if (p.dbl && v > 0 && SIDE.has(why)) { v += Math.min(75, v); p.dbl = false; } v = Math.max(v, -p.total); if (!v) return 0; p.total += v; p.pts += v; p.lines[why] = (p.lines[why] || 0) + v; return v;
  }
  steal(from, to) { const a = this.p.get(from); if (!a || from === to || this.stolen.has(from)) return 0; const v = Math.min(STEAL, a.total); if (v <= 0) return 0; this.stolen.add(from); this.award(from, 'stolen', -v, 'stolen'); this.award(to, 'steal' + from, v, 'steal'); return v; }

  // ——— Kartlar ———
  deal(id, place, n, rnd = Math.random) {
    const p = this.p.get(id); if (!p || p.cards.length >= MAX_CARDS) return null; const held = p.cards.map(c => c.p), skip = [p.last, ...held].filter(Boolean); for (const k in POWERS) if ((p.uses[k] || 0) >= POWERS[k].max) skip.push(k);
    const c = { uid: ++this.uid, p: rollPower(place, n, rnd, skip) }; p.cards.push(c); return c;
  }
  // view: { alive(id), dist(a, b), mate(a, b), hidden(id), busy(kart) }. Hedefi neden seçemeyeceğini söyler; seçilebiliyorsa null.
  static blocked(k, from, to, view) {
    const P = POWERS[k]; if (to === from) return 'Kendini seçemezsin'; if (!view.alive(to)) return 'Turu bitirdi'; if (view.mate(from, to)) return 'Takım arkadaşın'; if (view.hidden(to)) return 'Gizlendi'; if (P.range && view.dist(from, to) > P.range) return 'Çok uzak'; return null;
  }
  // Geçerliyse kartı harcar ve { p } döner; değilse { err }. Kart kimliği tektir: aynı istek iki kez gelirse ikincisi boşa düşer.
  use(id, uid, to, now, view) {
    const p = this.p.get(id), i = p ? p.cards.findIndex(c => c.uid === uid) : -1; if (this.phase !== 'play' || i < 0) return { err: 'Bu kart artık yok' }; const k = p.cards[i].p, P = POWERS[k];
    if (!view.alive(id)) return { err: 'Turu bitirdin' }; if (now - p.gcd < GLOBAL_CD) return { err: 'Bir nefes al' }; if (now < (p.cd[k] ?? -1)) return { err: `${P.name}: ${Math.ceil(p.cd[k] - now)} sn bekle` }; if ((p.uses[k] || 0) >= P.max) return { err: 'Bu maçtaki hakkın bitti' };
    if (P.tg) { if (to === undefined || to === null || !this.p.has(to)) return { err: 'Önce hedef seç' }; const b = Match.blocked(k, id, to, view); if (b) return { err: b }; } if (view.busy?.(k)) return { err: 'Zaten bir koli dolaşıyor' };
    p.cards.splice(i, 1); p.uses[k] = (p.uses[k] || 0) + 1; p.last = k; p.cd[k] = now + P.cd; p.gcd = now; return { p: k };
  }

  // ——— Tur sonu ———
  static order(list) { return [...list].sort((a, b) => b.total - a.total || b.wins - a.wins || (b.hist.at(-1) || 0) - (a.hist.at(-1) || 0) || a.id - b.id); }
  end() {
    if (this.phase !== 'play') return null; const best = Math.max(...[...this.p.values()].map(p => p.pts)); for (const p of this.p.values()) { p.hist.push(p.pts); if (p.pts === best && best > 0) p.wins++; p.prev = p.rank; }
    this.phase = 'result'; const o = Match.order(this.p.values()); o.forEach((p, i) => p.rank = i + 1); if (this.round === 1) o.forEach(p => p.prev = p.rank); if (this.round >= ROUND_COUNT) this.phase = 'final';
    return o.map(p => ({ id: p.id, pts: p.pts, total: p.total, rank: p.rank, prev: p.prev, lines: { ...p.lines }, hist: [...p.hist] }));
  }
  // Tek kişi kalınca maçı erken kapat
  abort() { if (this.phase === 'play') this.end(); this.phase = 'final'; }
  table() { return Match.order(this.p.values()).map((p, i) => ({ id: p.id, pts: p.pts, total: p.total, rank: i + 1, prev: p.prev || i + 1, lines: { ...p.lines }, hist: [...p.hist] })); }
}
// Kalabalık kapı az kazandırır: kapının değeri seçenlere bölünür (en az 10).
export const splitDoor = (value, n) => Math.max(10, Math.round(value / Math.max(1, n) / 5) * 5);
// Ortaklar puan sırasına göre eşleşir: birinci sonuncuyla. Tek kalan ortadaki, son çifte katılır.
export function makeTeams(ids) { const a = [...ids], t = []; while (a.length > 1) t.push([a.shift(), a.pop()]); if (a.length) { if (t.length) t.at(-1).push(a[0]); else t.push(a); } return t; }
