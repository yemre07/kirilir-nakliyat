// Kule denge fiziğinin tarayıcısız testi: npm test
import assert from 'node:assert/strict';
import { StackPhysics } from '../js/engine/StackPhysics.js';
import { ITEMS } from '../js/data/items.js';
import { LEVELS } from '../js/data/levels.js';

const DT = 1 / 120;
// input(t, kule) -> girdiler; ilk eşyanın koptuğu anı ya da null döndürür
function run(def, input, seconds) {
  const s = new StackPhysics(); Object.assign(s.config, { stability: def.stability, sway: def.sway });
  def.items.forEach(k => s.add(ITEMS[k]));
  for (let i = 0; i < seconds / DT; i++) {
    const inp = { ax: 0, az: 0, ay: 0, ctrl: 0, windX: 0, windZ: 0, ...input(i * DT, s) };
    if (s.step(DT, inp) >= 0) return { fall: i * DT, s };
    assert.ok(s.nodes.every(n => Number.isFinite(n.ax) && Number.isFinite(n.wx)), 'sayısal patlama');
  }
  return { fall: null, s };
}
const balance = s => { const n = s.nodes[0], e = s.nodes.at(-1).ax * .6 + n.ax * .4 + .5 * n.wx; return Math.abs(e) > .14 ? -Math.sign(e) : 0; };
let n = 0; const test = (name, f) => { f(); n++; console.log('  OK  ' + name); };

for (const L of LEVELS) {
  test(`${L.name}: dengeleyen oyuncu 2,5 sn rüzgâra dayanır`, () => assert.equal(run(L, (t, s) => ({ windX: t > 1 && t < 3.5 ? 4 : 0, ctrl: balance(s) }), 15).fall, null));
  test(`${L.name}: Q/E basılı tutmak kuleyi devirir`, () => assert.notEqual(run(L, t => ({ ctrl: t > 1 ? 1 : 0 }), 10).fall, null));
}
test('Birinci bölüm kulesi dokunulmadan 15 sn ayakta kalır', () => assert.equal(run(LEVELS[0], () => ({}), 15).fall, null));
test('Kopan ekin üstündeki her şey birlikte ayrılır', () => { const { s } = run(LEVELS[3], () => ({}), .1); const c = s.nodes.length; assert.equal(s.detach(2).length, c - 2); assert.equal(s.nodes.length, 2); });
console.log(`${n} test geçti`);
