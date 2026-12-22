// Maç kurallarının tarayıcısız testi: tur sayısı, puan defteri, kart hakları.
import assert from 'node:assert/strict';
import { Match, ROUND_COUNT, MAX_CARDS, splitDoor, makeTeams } from '../js/race/Match.js';
import { POWERS, POWER_KEYS, rollPower } from '../js/race/powers.js';
import { ROUNDS, MODS, modFor } from '../js/race/rounds.js';
let n = 0; const test = (name, f) => { f(); n++; console.log('  OK  ' + name); };
const view = { alive: () => true, dist: () => 5, mate: () => false, hidden: () => false };
const ids = (k) => Array.from({ length: k }, (_, i) => i);
const give = (m, id, p) => { const c = { uid: ++m.uid, p }; m.p.get(id).cards.push(c); return c.uid; };

for (const k of [2, 3, 4, 5]) test(`${k} oyuncu: 10 tur sonra biter, tur puanları toplama eşit`, () => {
  const m = new Match(ids(k)); let r = 0; while (m.begin()) { r++; for (const i of ids(k)) m.award(i, 'del', 100 + i * 10, 'del'); const t = m.end(); assert.equal(t.length, k); assert.equal(m.end(), null, 'tur iki kez kapanmaz'); }
  assert.equal(r, ROUND_COUNT); assert.ok(m.done); assert.equal(m.begin(), false); assert.equal(m.award(0, 'x', 50, 'task'), null, 'maç bitince puan yazılmaz');
  const t = m.table(); assert.equal(t[0].id, k - 1); for (const p of t) { assert.equal(p.hist.length, 10); assert.equal(p.hist.reduce((a, b) => a + b), p.total); }
});
test('Aynı puan anahtarı aynı turda iki kez işlemez', () => { const m = new Match(ids(2)); m.begin(); assert.equal(m.award(0, 'del', 100, 'del'), 100); assert.equal(m.award(0, 'del', 100, 'del'), null); m.end(); m.begin(); assert.equal(m.award(0, 'del', 100, 'del'), 100); assert.equal(m.p.get(0).total, 200); });
test('Toplam sıfırın altına inmez', () => { const m = new Match(ids(2)); m.begin(); m.award(0, 'a', 30, 'task'); assert.equal(m.award(0, 'b', -50, 'risk'), -30); assert.equal(m.p.get(0).total, 0); });
test('Kart bir kez kullanılır; kendini, bitireni, uzağı, ortağı, gizleneni hedefleyemez', () => {
  const m = new Match(ids(3)); m.begin(); const u = give(m, 0, 'yumruk'); assert.ok(m.use(0, u, 0, 1, view).err); assert.ok(m.use(0, u, undefined, 1, view).err); assert.ok(m.use(0, u, 9, 1, view).err);
  for (const v of [{ dist: () => 99 }, { mate: () => true }, { hidden: () => true }, { alive: (i) => i === 0 }]) assert.ok(m.use(0, u, 1, 1, { ...view, ...v }).err); assert.equal(m.p.get(0).cards.length, 1, 'geçersiz deneme kartı harcamaz');
  assert.equal(m.use(1, u, 2, 1, view).err, 'Bu kart artık yok', 'başkasının kartı kullanılamaz'); assert.equal(m.use(0, u, 1, 1, view).p, 'yumruk'); assert.ok(m.use(0, u, 1, 9, view).err, 'aynı istek ikinci kez geçmez');
});
test('Bekleme süresi ve maç başına hak işler', () => { const m = new Match(ids(2)); m.begin(); let u = give(m, 0, 'takas'); assert.ok(m.use(0, u, 1, 1, view).p); u = give(m, 0, 'takas'); assert.ok(m.use(0, u, 1, 5, view).err); assert.ok(m.use(0, u, 1, 30, view).p); u = give(m, 0, 'takas'); assert.match(m.use(0, u, 1, 90, view).err, /hakkın/); });
test('Elde en çok iki kart; son kullanılan hemen geri gelmez', () => { const m = new Match(ids(2)); m.begin(); for (let i = 0; i < 300; i++) { m.p.get(0).cards = []; m.p.get(0).last = 'muz'; assert.notEqual(m.deal(0, 1, 2).p, 'muz'); } m.deal(0, 1, 2); assert.equal(m.p.get(0).cards.length, MAX_CARDS); assert.equal(m.deal(0, 1, 2), null); });
test('Efsane kartlar nadir, geridekine daha sık', () => { const N = 20000, c = (pl) => { let k = 0; for (let i = 0; i < N; i++) if (POWERS[rollPower(pl, 5)].rare === 2) k++; return k / N; }; assert.ok(c(1) < .03); assert.ok(c(5) > c(1) && c(5) < .15, 'sonuncu: ' + c(5)); });
test('Çifte İrsaliye yalnızca sıradaki ek görevi katlar, en çok +75', () => { const m = new Match(ids(2)); m.begin(); m.p.get(0).dbl = true; assert.equal(m.award(0, 'd', 100, 'del'), 100); assert.equal(m.award(0, 't', 25, 'task'), 50); assert.equal(m.award(0, 't2', 25, 'task'), 25); m.p.get(0).dbl = true; assert.equal(m.award(0, 'g', 100, 'goal'), 175); });
test('Hırsızlık: aynı kişiden turda bir kez, var olandan fazlası alınmaz', () => { const m = new Match(ids(3)); m.begin(); m.award(1, 'a', 25, 'task'); assert.equal(m.steal(1, 0), 25); assert.equal(m.steal(1, 2), 0); assert.equal(m.p.get(1).total, 0); assert.equal(m.p.get(0).total, 25); });
test('Takımlar herkesi bir kez içerir, kimse yalnız kalmaz', () => { for (const k of [2, 3, 4, 5]) { const t = makeTeams(ids(k)); assert.deepEqual(t.flat().sort(), ids(k)); assert.ok(t.every(x => x.length >= 2)); } });
test('Kalabalık kapı az kazandırır', () => { assert.equal(splitDoor(100, 1), 100); assert.equal(splitDoor(100, 4), 25); assert.equal(splitDoor(40, 5), 10); });
test('10 benzersiz tur, 20 kart, komşu ek kurallar farklı', () => { assert.equal(ROUNDS.length, 10); assert.equal(new Set(ROUNDS.map(r => r.id)).size, 10); assert.equal(POWER_KEYS.length, 20); for (const k of POWER_KEYS) { const P = POWERS[k]; assert.ok(P.icon && P.name && P.tip && P.c && P.w.length === 5 && P.cd && P.max); if (P.tg) assert.ok(P.short); } for (let s = 0; s < 50; s++) for (let r = 4; r <= 10; r++) { const a = modFor(r - 1, s), b = modFor(r, s); assert.ok(MODS[b]); if (a && b) assert.notEqual(a, b); } });
console.log(`${n} test geçti`);
