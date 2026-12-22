// On turun kuralları. Her tur: tanıtım verisi + parkur tarifi + hakemin (Referee) çağırdığı kancalar.
// Kancalar yalnızca oda sahibinde çalışır. h = hakem: award / give / take / effect / tell / rule...
import { splitDoor, makeTeams, PTS } from './Match.js';
import { ITEM_KEYS } from '../data/items.js';

export const ITEM_ICON = { cay: '☕', vazo: '🏺', pasta: '🎂', akvaryum: '🐟', kupa: '🏆', hoparlor: '🔊', burger: '🍔', kure: '🔮' };
// Turların üstüne binen, herkese aynı uygulanan ek kural. Ağırlık yok: maçın tohumundan sırayla gelir.
export const MODS = [
  { id: 'yok', icon: '📋', name: 'Ek kural yok', tip: 'Bu tur her şey normal.' },
  { id: 'bahsis', icon: '💰', name: 'Bol Bahşiş', tip: 'Bahşişler iki kat puan.' },
  { id: 'tuy', icon: '🪶', name: 'Tüy Gibi', tip: 'Yer çekimi zayıf, herkes yüksek zıplar.' },
  { id: 'kutu', icon: '📦', name: 'Kart Bolluğu', tip: 'Kart kutuları hemen geri gelir.' },
  { id: 'turbo', icon: '⚡', name: 'Acil Sevkiyat', tip: 'Herkes %12 daha hızlı.' },
];
export const VOTES = [{ id: 'tuy', t: 'TÜY GİBİ\nzayıf yer çekimi', c: '#4cc9f0' }, { id: 'turbo', t: 'ACİL SEVKİYAT\nherkes hızlı', c: '#ff8a1f' }];
export const GOALS = {
  items: { t: (g) => `En az ${g.n} eşya teslim et`, ok: (r, g) => r.place && r.items >= g.n },
  coins: { t: (g) => `${g.n} bahşiş topla`, ok: (r, g) => r.stat.coins >= g.n },
  cards: { t: (g) => `${g.n} kart kullan`, ok: (r, g) => r.stat.used >= g.n },
  lost: { t: (g) => `En çok ${g.n} eşya düşürerek bitir`, ok: (r, g) => r.place && r.stat.lost <= g.n },
  beat: { t: (g, name) => `${name(g.o)} adlı kuryeden önce bitir`, ok: (r, g, h) => r.place && (!h.racer(g.o)?.place || h.racer(g.o).place > r.place) },
};
const door = (t, c, o = {}) => ({ t, c, ...o });
const GRN = '#3ddc97', RED = '#ff6b5e', YEL = '#ffc629', BLU = '#4cc9f0', PUR = '#b79bff';
const shuffle = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// sp: [parkurdaki yeri (0-1), parça, ayar]. stages: [başlangıç oranı, kısa görev metni]
export const ROUNDS = [
  { id: 'isinma', icon: '📦', name: 'Isınma Teslimatı', goal: 'Yükünü seç, kapıya sağ salim getir.', tips: ['Ağır yük +2 eşya verir ama düşürecek daha çok şeyin olur.', 'Son kapıda bir eşyanı hemen satabilirsin.'],
    stages: [[0, 'Yükünü seç'], [.12, 'Bahşiş topla, kutulardan kart al'], [.66, 'Sat ya da taşı'], [.8, 'Teslimata koş']], n: 23,
    sp: () => [[0, 'rgate', { key: 'yuk', doors: [door('AĞIR YÜK\n+2 eşya', RED, { give: 2 }), door('HAFİF YÜK\nturbo + kart', GRN, { turbo: 1, card: 1 })] }], [.68, 'rgate', { key: 'sat', doors: [door('SAT\n1 eşya = +40', YEL, { sell: 40 }), door('TAŞI\nolduğu gibi', BLU)] }]] },
  { id: 'siparis', icon: '🧾', name: 'Sipariş Fişi', goal: 'Fişindeki üç eşyayı yoldan topla.', tips: ['Herkesin fişi farklı. Doğru eşya +25, fiş tamamlanınca +50.', 'Yanlış eşya -10 puan ama tepsine girer.'],
    stages: [[0, 'Fişindeki eşyaları topla'], [.8, 'Siparişi teslim et']], n: 24, picks: 9, sp: () => [],
    init(h) { for (const r of h.all()) { r.need = shuffle(ITEM_KEYS, h.rnd).slice(0, 3); h.tell(r, { k: 'order', list: r.need }); } },
    pick(h, r, type, i) { const k = r.need.indexOf(type); if (k >= 0) { r.need.splice(k, 1); h.award(r, 'ord' + i, 25, 'order'); h.give(r, type); if (!r.need.length) h.award(r, 'fis', 50, 'order'); } else { h.award(r, 'ord' + i, -10, 'wrong'); h.give(r, type); } h.tell(r, { k: 'order', list: r.need }); return k >= 0; },
    want: (r, type) => r.need?.includes(type) },
  { id: 'kestirme', icon: '🔀', name: 'Kestirme mi, Asfalt mı?', goal: 'Üç yol ayrımında tarafını seç.', tips: ['Kestirme tehlikeli ama bahşiş dolu; eşya düşürmeden çıkana +25.', 'Asfalt boş ve güvenli.'],
    stages: [[0, 'Birinci yol ayrımı'], [.34, 'İkinci yol ayrımı'], [.62, 'Son yol ayrımı'], [.86, 'Teslimata koş']], n: 20,
    sp: (rnd) => [.16, .46, .76].map((p, i) => [p, 'rfork', { key: 'yol' + i, side: rnd() < .5 ? 0 : 1, kind: i, doors: [] }]),
    gate(h, r, g, i) { if (g.doors[i].risk) r.road = { g, z: g.z - 13, lost: r.stat.lost }; },
    tick(h) { for (const r of h.live()) if (r.road && h.pos(r).z < r.road.z) { const q = r.road; r.road = null; if (r.stat.lost === q.lost) h.award(r, 'risk' + q.g.key, 25, 'task'); } } },
  { id: 'karar', icon: '⏱️', name: 'Hızlı Karar', goal: 'Herkes aynı kapıya koşarsa kimse kazanmaz.', tips: ['Kapının puanı, seçenler arasında bölünür.', 'Rakiplerin nereye baktığını izle, sonra karar ver.'],
    stages: [[0, 'Birinci kapılar'], [.28, 'İkinci kapılar'], [.52, 'Üçüncü kapılar'], [.74, 'Son kapılar'], [.92, 'Teslimata koş']], n: 21,
    sp: (rnd) => [.08, .32, .56, .8].map((p, i) => [p, 'rgate', { key: 'karar' + i, wait: 9, doors: shuffle([[30, GRN], [50, YEL], [75, RED]], rnd).map(([v, c]) => door(`${v} PUAN\nseçenlere bölünür`, c, { v })) }]),
    settle(h, g, picks) { g.doors.forEach((d, i) => { const who = picks.filter(p => p.i === i); for (const p of who) h.award(p.r, g.key, splitDoor(d.v, who.length), 'door'); }); } },
  { id: 'gizli', icon: '🕶️', name: 'Gizli Müşteri', goal: 'Görevini yalnız sen biliyorsun.', tips: ['Gizli görev +75. Rakiplerin görevi farklı.', 'Herkese gizli bir başlangıç kartı.'],
    stages: [[0, 'Gizli görevini unutma'], [.5, 'Yedek eşyanı aldın mı?'], [.8, 'Görevle birlikte teslim et']], n: 24, sp: () => [],
    init(h) { const ids = h.all().map(r => r.id), pool = shuffle(['items', 'coins', 'cards', 'lost', 'beat'], h.rnd); h.all().forEach((r, i) => { const g = pool[i % pool.length], o = shuffle(ids.filter(q => q !== r.id), h.rnd)[0]; r.goal = { g, n: { items: 4, coins: 8, cards: 2, lost: 1 }[g] || 0, o: g === 'beat' ? o : 0 }; h.tell(r, { k: 'goal', ...r.goal }); h.card(r); }); },
    end(h) { for (const r of h.all()) if (r.goal && GOALS[r.goal.g].ok(r, r.goal, h)) h.award(r, 'goal', 75, 'goal'); } },
  { id: 'sicak', icon: '💣', name: 'Sıcak Koli', goal: 'Koliyi taşıyan kazanır, patlatan ağlar.', tips: ['Koli sendeyken saniyede +4 puan (turda en çok 100).', 'Patlamadan önce birine dokun, ona geçsin.'],
    stages: [[0, 'Koliyi kap'], [.4, 'Taşı ama abartma'], [.8, 'Koliden kurtul, teslim et']], n: 23, sp: () => [], hot: true,
    init(h) { h.hotT = 4; }, tick(h, dt) { const R = h.race; if (!R.bomb) { if ((h.hotT -= dt) <= 0) { const l = h.live(); if (l.length > 1) h.bomb(l.at(-1), 10 + h.rnd() * 6); h.hotT = 5; } return; } const r = R.bomb.r; if (r.fin) return; r.hot = (r.hot || 0) + dt; if (r.hot >= 1 && (r.hotN || 0) < 25) { r.hot -= 1; r.hotN = (r.hotN || 0) + 1; h.award(r, 'hot' + r.hotN, 4, 'hot'); } } },
  { id: 'ortak', icon: '🤝', name: 'Ortak Sevkiyat', goal: 'Ortağınla yakın koş, ikiniz de kazanın.', tips: ['Ortağına 6 metreden yakınken 2 saniyede bir +3 (en çok 60).', 'Ortakların teslim ettiği eşya başına herkese +8. Ortağını hedef alamazsın.'],
    stages: [[0, 'Ortağını bul, yanında koş'], [.5, 'Yedek eşyayı birlikte alın'], [.8, 'İkiniz de teslim edin']], n: 23, sp: () => [],
    init(h) { h.race.teams = makeTeams(h.ranking()); h.emit({ k: 'teams', list: h.race.teams.map(t => t.join('')) }); },
    tick(h, dt) { if (h.race.cd > 0) return; for (const r of h.live()) { const m = h.live().filter(o => h.race.mate(r.id, o.id)); if (!m.some(o => h.dist(r, o) < 6)) continue; r.near = (r.near || 0) + dt; if (r.near >= 2 && (r.nearN || 0) < 20) { r.near -= 2; r.nearN = (r.nearN || 0) + 1; h.award(r, 'near' + r.nearN, 3, 'team'); } } },
    // Üçlü takım haksız kazanmasın: ortakların ortalaması alınır
    end(h) { for (const r of h.all()) { const m = h.all().filter(o => h.race.mate(r.id, o.id)); if (m.length) h.award(r, 'ortak', m.reduce((a, o) => a + (o.place ? o.items : 0), 0) / m.length * 8, 'team'); } } },
  { id: 'firtina', icon: '🌪️', name: 'Fırtına', goal: 'Rüzgâr yön değiştirir, kuralı siz oylarsınız.', tips: ['Ok işareti rüzgârdan önce yanar; karşı tarafa geç.', 'Ortadaki kapılar oylamadır: çok geçilen kural herkese uygulanır.'],
    stages: [[0, 'Rüzgârı kolla'], [.4, 'Oyunu kapıdan geçerek ver'], [.55, 'Yeni kuralla koş'], [.85, 'Teslimata koş']], n: 23, storm: true, mod: 'yok',
    sp: () => [[.45, 'rgate', { key: 'oy', wait: 8, doors: VOTES.map(v => door(v.t, v.c)) }]],
    settle(h, g, picks) { const n = g.doors.map((_, i) => picks.filter(p => p.i === i).length), w = n[0] === n[1] ? (h.rnd() < .5 ? 0 : 1) : n[0] > n[1] ? 0 : 1; h.rule(VOTES[w].id); for (const p of picks) if (p.i === w) h.award(p.r, 'oy', 15, 'door'); } },
  { id: 'ihale', icon: '🎲', name: 'Risk İhalesi', goal: 'Kaç eşya getireceğine söz ver, sözünü tut.', tips: ['Kapıdan geçerken söz verirsin. Tutarsan büyük puan, tutmazsan ceza.', 'Yarı yoldaki kapıda sözünü büyütebilirsin.'],
    stages: [[0, 'Sözünü ver'], [.14, 'Eşyalarını koru'], [.6, 'Sözünü büyüt ya da sabit kal'], [.8, 'Sözünü tut']], n: 23,
    sp: () => [[0, 'rgate', { key: 'soz', doors: [door('2 EŞYA\n+40 / -10', GRN, { bid: [2, 40, -10] }), door('4 EŞYA\n+90 / -30', YEL, { bid: [4, 90, -30] }), door('5 EŞYA\n+150 / -50', RED, { bid: [5, 150, -50] })] }], [.62, 'rgate', { key: 'art', doors: [door('SABİT\nsözüm söz', BLU), door('BİR EŞYA DAHA\nödül +40', PUR, { raise: 1 })] }]],
    gate(h, r, g, i) { const d = g.doors[i]; if (d.bid) r.bid = [...d.bid]; else if (d.raise && r.bid) { r.bid[0]++; r.bid[1] += 40; r.bid[2] -= 15; } if (r.bid) h.tell(r, { k: 'bid', n: r.bid[0], v: r.bid[1], w: r.bid[2] }); },
    end(h) { for (const r of h.all()) if (r.bid) h.award(r, 'bid', r.place && r.items >= r.bid[0] ? r.bid[1] : r.bid[2], 'bid'); } },
  { id: 'final', icon: '👑', name: 'Büyük Final', goal: 'Üç etap, son teslimat, bir buçuk kat puan.', tips: ['Teslimat ve eşya puanı ×1,5. Her etap çizgisi ayrı puan verir.', 'Genel sıralamada alt yarıdaysan geri dönüş görevin var: 3 eşya getir, +60 al.'],
    stages: [[0, 'Birinci etap'], [.33, 'İkinci etap'], [.66, 'Son etap'], [.9, 'Bitiş göründü!']], n: 30, mult: 1.5,
    sp: () => [[.3, 'rcheck', { key: 'etap0' }], [.62, 'rcheck', { key: 'etap1' }], [.8, 'rgate', { key: 'cesaret', doors: [door('GÜVENLİ\n+20', GRN, { pts: 20 }), door('CESUR\n4 eşya = +80, yoksa -40', RED, { bid: [4, 80, -40] })] }]],
    init(h) { h.ck = {}; const o = h.ranking(), half = Math.ceil(o.length / 2); for (const r of h.all()) if (o.indexOf(r.id) >= half) { r.back = true; h.tell(r, { k: 'back' }); } },
    check(h, r, key) { const n = h.ck[key] = (h.ck[key] || 0) + 1; h.award(r, key, [40, 30, 20, 10, 5][n - 1] || 5, 'check'); },
    gate(h, r, g, i) { const d = g.doors[i]; if (d.bid) { r.bid = d.bid; h.tell(r, { k: 'bid', n: d.bid[0], v: d.bid[1], w: d.bid[2] }); } },
    end(h) { for (const r of h.all()) { if (r.bid) h.award(r, 'bid', r.place && r.items >= r.bid[0] ? r.bid[1] : r.bid[2], 'bid'); if (r.back && r.place && r.items >= 3) h.award(r, 'back', 60, 'task'); } } },
];
// Maç boyunca ek kural sırası: ilk iki tur sade, komşu turlar aynı kuralı almaz.
export function modFor(round, seed) { const R = ROUNDS[round - 1]; if (R.mod) return 0; if (round < 3) return 0; return 1 + (seed + round * 3) % (MODS.length - 1); }
export const finishPts = (place, items, mult = 1) => ({ del: Math.round((items ? PTS.del : PTS.empty) * mult), item: Math.round(items * PTS.item * mult), place: PTS.place[place - 1] || 0 });
