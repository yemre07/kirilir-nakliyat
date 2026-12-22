// 5 kişilik yarış parkuru: geniş zemin, geniş engeller, kart kutuları, seçim kapıları, bahşişler. Tohum aynıysa herkeste aynı parkur çıkar.
import * as THREE from 'three';
import { G, M, Glow, Decal, mesh, group, gold } from './Kit.js';
import { Tex, rng } from './TextureFactory.js';
import * as Pr from './Props.js';
import { CollisionManager } from '../engine/CollisionManager.js';
import { ITEM_KEYS } from '../data/items.js';
import { COLORS } from '../race/powers.js';
import { KINDS, shell, block, sign, buildChunk, BACK_LEN, CHUNK_LEN } from './LevelBuilder.js';

export const RACE_W = 8.5, START_X = [-6, -3, 0, 3, 6]; const P = Math.PI, W = RACE_W, bare = { bare: true };
const white = () => M('#ffffff', { r: .7 });
const checker = (b, l, rows = 2) => { const n = 17, s = W * 2 / n; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) b.g.add(mesh(G.pl(s, s), (i + r) % 2 ? M('#14171f', { r: .8 }) : white(), -W + s * (i + .5), .021, b.z(l + r * s), -P / 2)); };
const gate = (b, l, text, c) => { for (const s of [1, -1]) { b.g.add(mesh(G.cyl(.16, .2, 4.2, 16), M(c, { r: .4 }), s * (W - .5), 2.1, b.z(l))); b.round(s * (W - .5), l, .24, 4.2); } b.g.add(mesh(G.box(W * 2 - .8, 1, .24, .06), M(c, { r: .45 }), 0, 4.4, b.z(l)), mesh(G.pl(8, .86), Decal(Tex.label(text, { w: 1200, h: 130, bg: null, fg: '#14213d', border: null, size: 104 })), 0, 4.4, b.z(l) + .13)); };

Object.assign(KINDS, {
  rback(b) { shell(b, bare); },
  rstart(b) {
    shell(b, bare); START_X.forEach((x, i) => b.g.add(mesh(G.ring(.62, .8, 36), Glow(COLORS[i], 1.2), x, .02, b.z(4.5), -P / 2)));
    checker(b, 6.4, 1); gate(b, 6.6, 'NAKLİYE SAVAŞLARI', '#ffc629');
  },
  rslalom(b) { shell(b, bare); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) block(b, -5.4 + j * 5 + (i % 2) * 1.9 + (b.r() - .5) * 1.2, 4 + i * 4.3, (i * 3 + j) % 4); },
  rwet(b) { shell(b, bare); b.wet(-5, 5, 2.4, 1.6); b.wet(1, 6.5, 2.6, 1.7); b.wet(5.6, 10, 2, 1.6); b.wet(-2.4, 11.5, 2.8, 1.6); sign(b, 'DİKKAT\nKAYGAN\nZEMİN', -1.6, 3, .2); b.round(-1.6, 3, .26, .72); },
  rrobot(b) { shell(b, bare); b.haz('vacuum', { l: 5, x: -3.9, range: 3, lim: W - .5 }); b.haz('vacuum', { l: 8.5, x: 3.9, range: 3, lim: W - .5, phase: 1 }); b.haz('vacuum', { l: 12.5, x: 0, range: 4, lim: W - .5, phase: 2 }); },
  rbots(b) { shell(b, bare); for (let i = 0; i < 4; i++) b.haz('vacuum', { l: 3.6 + i * 3.2, x: i % 2 ? 3.6 : -3.6, mini: true, range: 3.4, phase: i * 1.7 }); },
  rhurdle(b) {
    shell(b, bare); for (const l of [5, 11]) { for (let i = 0, x = -W + .45; x < W - .2; i++, x += .8) b.add(Pr.suitcase(['#b5532f', '#2a5b9c', '#3f7d4f', '#8a3b6b'][i % 4], .7, .42), x, 0, l, (i % 3 - 1) * .08); b.solid(0, l, W, .2, .44, { top: true }); }
    sign(b, 'ZIPLA!', -W + 1.4, 3.2, .3);
  },
  rcat(b) { shell(b, bare); for (const [l, side] of [[4.5, 1], [10.5, -1]]) { for (const s of [1, -1]) b.g.add(mesh(G.cyl(.62, .62, .5, 28, false), M('#120a08', { r: 1 }), s * (W + .22), .72, b.z(l), 0, 0, P / 2), mesh(G.tor(.66, .07, 10, 30), gold(), s * (W - .04), .72, b.z(l), 0, P / 2)); b.haz('cat', { l, side, W: W + .9 }); } },
  rtrolley(b) { shell(b, bare); b.haz('trolley', { l: 4.5, speed: .8, range: 6.8 }); b.haz('trolley', { l: 9, phase: 1.9, speed: .9, range: 6.8 }); b.haz('trolley', { l: 13, phase: .9, speed: .85, range: 6.8 }); },
  rstatue(b) { shell(b, bare); b.haz('statue', { l: 6, x: -4.4, r: 3, speed: 1.3 }); b.haz('statue', { l: 6, x: 4.4, r: 3, dir: -1, speed: 1.3 }); b.haz('statue', { l: 12, r: 2.6, speed: 1.5 }); },
  rdancers(b) { shell(b, bare); b.haz('dancers', { l: 5, x: -4.6, r: 2 }); b.haz('dancers', { l: 5, x: 4.6, r: 2, dir: -1, phase: 2 }); b.haz('dancers', { l: 11, r: 3, phase: 1 }); },
  rcarpet(b) { shell(b, bare); b.haz('carpet', { l: 4.6, dir: 1, W }); b.haz('carpet', { l: 8.4, dir: -1, W }); b.haz('carpet', { l: 12.2, dir: 1, W }); block(b, 3.6, 6.5, 1); block(b, -3.6, 6.5, 2); block(b, 0, 10.3, 3); },
  rfountain(b) { shell(b, bare); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) b.haz('fountain', { x: -6.4 + i * 2.6 - (r % 2) * .9, l: 4 + r * 3.6, phase: (i % 2) * 1.8 + r * .5 }); },
  rpunch(b) { shell(b, bare); for (const [l, side, i] of [[4, 1, 1], [7, -1, 3], [10, 1, 5], [13, -1, 2]]) b.haz('punch', { l, side, i, at: W - .08, phase: l * .1 }); },
  rlaser(b) { shell(b, bare); b.haz('laser', { l: 5, kind: 'low', W }); b.haz('laser', { l: 11, kind: 'low', W, blink: 2.8 }); sign(b, 'LAZER\nZIPLA', W - 1.4, 3.4, -.3); },
  // Dar boğaz: herkes iki kapıya sıkışır
  rsqueeze(b) {
    shell(b, bare); const m = M('#e0a57c', { r: .85 }), top = M('#ffc629', { r: .5 }), wall = (x, hx) => { b.g.add(mesh(G.box(hx * 2, 1.7, .5, .06), m, x, .85, b.z(8)), mesh(G.box(hx * 2 + .06, .16, .6, .05), top, x, 1.74, b.z(8))); b.solid(x, 8, hx, .27, 1.8); };
    wall(-W + 1.35, 1.35); wall(0, 2.4); wall(W - 1.35, 1.35); b.haz('trolley', { l: 12.6, speed: .7, range: 6.4, phase: .6 }); sign(b, 'DAR\nBOĞAZ', 0, 5, 0); b.round(0, 5, .26, .72);
  },
  rdepot(b) { shell(b, bare); b.g.add(mesh(G.pl(W * 2, 3), Decal(Tex.label('YEDEK EŞYA NOKTASI', { w: 1400, h: 250, bg: '#3ddc97', fg: '#14213d', size: 120, stripes: true })), 0, .02, b.z(8), -P / 2)); b.depotZ = b.z(8); b.light(0, 3.4, 8, '#3ddc97', 1.4); for (const x of [-W + 1.2, W - 1.2]) { b.add(Pr.gifts(1), x, 0, 4.6, .3, 1.2); b.solid(x, 4.6, .42, .34, .8); } },
  rfinish(b) {
    shell(b, bare); checker(b, 3, 3); gate(b, 3.2, 'TESLİMAT NOKTASI', '#3ddc97'); b.trigger = b.z(3.4); b.light(0, 3.4, 5.4, '#ffd98a', 1.6);
    const w = M('#232b52', { r: .6 }); b.g.add(mesh(G.box(W * 2 + 1, 6, .5, .05), w, 0, 2.8, b.z(16)), mesh(G.pl(9, 2.2), Decal(Tex.label('İMZA: ________', { w: 1000, h: 250, bg: '#fff6e0', fg: '#14213d', size: 120 })), 0, 2.6, b.z(16) + .27)); b.solid(0, 16, W + 1, .3, 8);
    for (const s of [1, -1]) { b.add(Pr.balloons(s + 1), s * (W - 1.2), 0, 8); b.add(Pr.gifts(2), s * (W - 1.6), 0, 12, .4); b.solid(s * (W - 1.6), 12, .4, .34, .7); }
  },
});
// Seçim kapıları: duvar yolu tamamen keser, herkes bir kapıdan geçmek zorundadır. Duvarlar hizasında karar kesinleşir.
const doorway = (b, l, doors, h = 2.5) => {
  const n = doors.length, w = W * 2 / n, wall = M('#26335c', { r: .55 });
  for (let i = 0; i <= n; i++) { const x = -W + i * w, hx = i && i < n ? .4 : .3; b.g.add(mesh(G.box(hx * 2, h, .5, .06), wall, x, h / 2, b.z(l)), mesh(G.box(hx * 2 + .1, .16, .6, .05), M('#ffc629', { r: .5 }), x, h + .02, b.z(l))); b.solid(x, l, hx, .27, h + .3); }
  doors.forEach((d, i) => { const x = -W + (i + .5) * w, bw = w - .9; b.g.add(mesh(G.box(bw, 1.5, .2, .06), M(d.c, { r: .45 }), x, h + .75, b.z(l)), mesh(G.pl(bw - .15, 1.36), Decal(Tex.label(d.t, { w: 900, h: Math.round(900 * 1.36 / (bw - .15)), bg: null, fg: '#14213d', border: null, size: n > 2 ? 92 : 74, stripes: false })), x, h + .75, b.z(l) + .11), mesh(G.pl(bw, 2.4), Glow(d.c, .9, .38), x, .025, b.z(l - 1.5), -P / 2)); });
  return doors;
};
Object.assign(KINDS, {
  rgate(b, p) { shell(b, bare); b.gate = { key: p.key, wait: p.wait || 0, z: b.z(9), doors: doorway(b, 9, p.doors) }; b.light(0, 3, 6, '#ffd98a', 1.1); },
  // Yol ayrımı: ortada duvar, bir yanı tehlikeli ve bahşişli
  rfork(b, p) {
    shell(b, bare); const R = { t: 'KESTİRME\ntehlikeli, bahşişli', c: '#ff6b5e', risk: 1 }, S = { t: 'ASFALT\ngüvenli, boş', c: '#3ddc97' }, doors = p.side ? [S, R] : [R, S], s = p.side ? 1 : -1; b.gate = { key: p.key, wait: 0, z: b.z(1.6), doors: doorway(b, 1.6, doors) };
    b.g.add(mesh(G.box(.5, 1.7, 13, .06), M('#e0a57c', { r: .85 }), 0, .85, b.z(8.3)), mesh(G.box(.6, .16, 13.1, .05), M('#ffc629', { r: .5 }), 0, 1.74, b.z(8.3))); b.solid(0, 8.3, .26, 6.5, 1.8);
    if (p.kind === 0) for (const [l, i] of [[4.6, 1], [8, 3], [11.4, 5]]) b.haz('punch', { l, side: s, i, at: W - .08, phase: l * .2 }); else if (p.kind === 1) { b.haz('dancers', { l: 5.6, x: s * 4.4, r: 1.6 }); b.haz('dancers', { l: 11, x: s * 4.4, r: 1.6, dir: -1, phase: 2 }); } else for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) b.haz('fountain', { x: s * (2 + i * 2.4 + (r % 2) * .8), l: 4.6 + r * 3.4, phase: (i % 2) * 1.8 + r * .5 });
    b.coins = []; for (let i = 0; i < 9; i++) b.coins.push([s * (4.3 + Math.sin(i * 1.1) * 2.4), 3.6 + i * 1.15]);
  },
  rcheck(b, p) { shell(b, bare); checker(b, 6, 1); gate(b, 6.2, 'ETAP ÇİZGİSİ', '#4cc9f0'); b.check = { key: p.key, z: b.z(6.2) }; b.light(0, 3.4, 6, '#4cc9f0', 1.4); },
});
const POOL = ['rslalom', 'rwet', 'rrobot', 'rbots', 'rhurdle', 'rcat', 'rtrolley', 'rstatue', 'rdancers', 'rcarpet', 'rfountain', 'rpunch', 'rlaser', 'rsqueeze'];
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// spec: rounds.js içindeki tur tarifi. Dönüş: { chunks, boxes, gates, checks, coins, picks, finishZ, depots }
export function buildRace(spec, seed, theme, scene) {
  const r = rng(seed), mids = []; let pool = []; while (mids.length < spec.n) { if (!pool.length) { pool = mix(POOL, r); if (pool[0] === mids.at(-1)?.[0]) pool.push(pool.shift()); } mids.push([pool.shift(), {}]); }
  // Özel parçalar oransal yerlerine, iki yedek eşya noktası üçte birlere
  const extra = [...spec.sp(r), [.36, 'rdepot', {}], [.72, 'rdepot', {}]].sort((a, b) => b[0] - a[0]); for (const [at, k, p] of extra) mids.splice(Math.round(at * spec.n), 0, [k, p]);
  const kinds = [['rback', {}], ['rstart', {}], ...mids, ['rfinish', {}]], boxes = [], coins = [], picks = [], special = new Set(['rgate', 'rfork', 'rdepot', 'rcheck']), types = mix(ITEM_KEYS, r); let z = BACK_LEN, k = 0;
  const chunks = kinds.map(([kind, p], i) => {
    const len = kind === 'rback' ? BACK_LEN : kind === 'rfinish' ? 20 : CHUNK_LEN, c = buildChunk(kind, { ...p, W: RACE_W }, theme, z, len, (seed % 997) + i * 7, scene), mid = i > 1 && i < kinds.length - 1, free = (x, zz, m) => !c.shapes.some(s => CollisionManager.test(s, x, zz, m));
    if (mid && i % 2 === 0 && kind !== 'rfork') { const off = (k++ % 2) * 1.2 - .6; for (const x of [-6.4, -3.2, 0, 3.2, 6.4]) boxes.push({ x: x + off, z: z - .9 }); }
    if (mid && spec.picks && i % 2 && picks.length < spec.picks * 4) { const h = picks.length / 4 % 2 * 4; mix(types.slice(h, h + 4), r).forEach((type, j) => picks.push({ type, x: -6 + j * 4, z: z - .9 })); }
    if (c.coins) for (const [x, l] of c.coins) { if (free(x, z - l, .4)) coins.push({ x, z: z - l }); } else if (mid && !special.has(kind)) { const x = (r() - .5) * 13, l0 = 3 + r() * 7; for (let j = 0; j < 3; j++) if (free(x, z - l0 - j * 1.3, .5)) coins.push({ x, z: z - l0 - j * 1.3 }); }
    z -= len; return c;
  });
  return { chunks, boxes, coins, picks, gates: chunks.filter(c => c.gate).map(c => c.gate), checks: chunks.filter(c => c.check).map(c => c.check), finishZ: chunks.at(-1).trigger, depots: chunks.filter(c => c.depotZ !== undefined).map(c => c.depotZ) };
}
