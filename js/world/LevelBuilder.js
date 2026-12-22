// Bölüm üretici: parkur, yeniden kullanılabilir "chunk"lardan oluşur. Aynı parçalar hikâye bölümlerinde ve sonsuz modda çalışır.
// Yerel koordinat: x yatay, l = parçanın başından ileri mesafe (dünya z = z0 - l).
import * as THREE from 'three';
import { G, M, Glow, Decal, mesh, group, at, bake, gold, chrome, glass, disposeTree } from './Kit.js';
import { Tex, rng } from './TextureFactory.js';
import * as Pr from './Props.js';
import { HAZARDS } from '../entities/Hazards.js';

export const HALF_W = 5.5; const P = Math.PI;

const FLOOR = {
  lobby: () => M('#ffffff', { r: .16, map: Tex.marble('lob', '#ecdcc0', '#a87c4e', '#c79a55'), uv: 4.4, env: 1.1 }),
  terrace: () => M('#ffffff', { r: .62, map: Tex.deck(), uv: 4 }),
  museum: () => M('#ffffff', { r: .46, map: Tex.marble('mus', '#1b2342', '#7f9ade', '#0a1026'), uv: 4.4, env: 1.5 }),
  ballroom: () => M('#ffffff', { r: .14, map: Tex.checker('bal', '#f5eef8', '#1d1428'), uv: 5.5, env: 1.2 }),
};

class ChunkBuilder {
  constructor(theme, z0, len, seed, W = HALF_W) { Object.assign(this, { W, th: theme, z0, len, r: rng(seed + 17), seed }); this.g = group(); this.shapes = []; this.voids = []; this.zones = []; this.hazards = []; this.lights = []; this.pickups = []; this.busy = []; this.trigger = null; }
  z(l) { return this.z0 - l; }
  add(o, x, y, l, ry, s) { if (ry !== undefined) o.rotation.y = ry; if (s) o.scale.multiplyScalar(s); o.position.set(x, y, this.z(l)); this.g.add(o); return o; }
  solid(x, l, hx, hz, y1, o = {}) { this.shapes.push({ x, z: this.z(l), hx, hz, y0: 0, y1, ...o }); }
  round(x, l, r, y1, o = {}) { this.shapes.push({ x, z: this.z(l), r, y0: 0, y1, ...o }); }
  haz(type, o) { const h = new HAZARDS[type]({ ...o, z: this.z(o.l) }); this.hazards.push(h); return h; }
  light(x, y, l, color, i = 1, fn) { this.lights.push({ x, y, z: this.z(l), color, i, fn }); }
  reserve(side, a, b) { this.busy.push([side, a, b]); }
  free(side, l, m = 1.1) { return !this.busy.some(([s, a, b]) => s === side && l + m > a && l - m < b); }
  wet(x, l, rx, rz) {
    const m = M('#8fd0ff', { r: .02, m: .2, o: .6, env: 2.4, e: '#2a8fd6', ei: .22 }); m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3;
    const g = this.g; g.add(mesh(G.circ(1, 36), m, x, .012, this.z(l), -P / 2, 0, 0, [rx, rz, 1]), mesh(G.circ(.5, 28), m, x + rx * .75, .013, this.z(l) + rz * .5, -P / 2, 0, 0, [rx * .8, rz * .7, 1]), mesh(G.circ(.4, 24), m, x - rx * .8, .013, this.z(l) - rz * .4, -P / 2, 0, 0, [rx * .7, rz * .8, 1]));
    this.zones.push({ type: 'ice', x, z: this.z(l), rx: rx * 1.02, rz: rz * 1.02 });
  }
  finish() {
    const b = bake(this.g); this.anims = []; b.traverse(o => { if (o.userData.anim) this.anims.push(o.userData.anim); }); this.group = b; for (const h of this.hazards) b.parent; return this;
  }
}

// ——— Tema gövdesi: zemin, duvar, yan dekor ———
export function shell(b, o = {}) {
  const { th, len, r, W } = b, fl = FLOOR[th.id](), z = b.z(len / 2), A = th.accent;
  const slab = (a, c) => { if (c - a > .01) b.g.add(mesh(G.bx(W * 2 + (th.id === 'terrace' ? 1.2 : .6), .4, +(c - a).toFixed(2)), fl, 0, -.2, b.z((a + c) / 2))); };
  if (o.hole) { slab(0, o.hole[0]); slab(o.hole[1], len); } else slab(0, len);
  for (const s of [1, -1]) b.shapes.push({ x: s * (W + .5), z, hx: .5, hz: len / 2 + .05, y0: -3, y1: th.id === 'terrace' ? 3 : 8 });
  const ao = Decal(Tex.aoStrip(), '#ffffff', .75), strip = (y, h, d, m, x = W) => { for (const s of [1, -1]) b.g.add(mesh(G.bx(d, h, len), m, s * (x + d / 2 - .02), y + h / 2, z)); };
  const slots = (step, off, fn) => { for (let l = off; l < len - .4; l += step) for (const s of [1, -1]) fn(l, s); };
  if (th.id !== 'terrace') for (const s of [1, -1]) if (!o.hole) b.g.add(mesh(G.pl(len, .9), ao, s * (W - .45), .011, z, -P / 2, 0, s * P / 2));
  if (th.id === 'lobby') {
    strip(0, 1.25, .3, M('#ffffff', { r: .4, map: Tex.wood('wain', '#6b331a', '#200c04'), uv: 1.4 })); strip(1.25, 3.9, .26, M('#ffffff', { r: .8, map: Tex.damask('lob', '#7d1f2b', '#a8393f'), uv: 2.1 })); strip(0, .16, .36, gold()); strip(1.22, .08, .35, gold()); strip(5.1, .24, .5, gold()); strip(5.34, .35, .6, M('#f4ead8', { r: .4 }));
    if (!o.hole) { b.g.add(mesh(G.bx(3.7, .02, len), M('#ffffff', { r: .95, map: Tex.carpet(), uv: 1.85 }), 0, .006, z)); for (const s of [1, -1]) b.g.add(mesh(G.bx(.09, .024, len), gold(), 1.82 * s, .008, z)); }
    slots(5.33, 2.6, (l, s) => { if (b.free(s, l, .6)) { b.add(Pr.sconce(A), s * (W - .02), 2.7, l, -s * P / 2); b.light(s * (W - .7), 2.8, l, A, .75); } });
    slots(5.33, .1, (l, s) => { if (b.free(s, l, .5)) { b.add(Pr.column(5.1), s * (W - .28), 0, l); b.round(s * (W - .28), l, .42, 5); } });
    slots(5.33, 2.7, (l, s) => { if (!b.free(s, l, 1.2) || o.bare) return; const k = r(); if (k < .4) { b.add(Pr.palm(2.2 + r() * .6), s * (W - .75), 0, l, r() * 6); b.round(s * (W - .75), l, .38, 2.6); } else if (k < .62) { b.add(Pr.sofa(r() < .5 ? '#1f6f5c' : '#3a4f8f'), s * (W - .6), 0, l, -s * P / 2); b.solid(s * (W - .6), l, .42, 1.02, .95); } else if (k < .8) b.add(Pr.painting(Math.floor(r() * 4), 1.1), s * (W - .02), 2.6, l + 1.1, -s * P / 2); });
    b.add(Pr.chandelier(.95), b.seed % 2 ? 3 : -3, 6.6, len * .5); b.light(0, 5, len * .5, '#ffdca0', 1.3); b.g.add(Object.assign(Pr.floorGlow('#ffcf80', 3.4, .3), {})).children.at(-1).position.z = b.z(len * .5);
    beam(b, '#f4ead8');
  } else if (th.id === 'terrace') {
    const rl = M('#f4eadb', { r: .4 }); strip(0, .22, .5, M('#efe2cd', { r: .8 })); strip(.22, .78, .03, glass('#bfe6ff', .2), W + .2); strip(1.0, .08, .14, rl, W + .14); strip(-2.6, 2.6, .5, M('#c97b5a', { r: .9 }), W + .12); slots(2.66, .1, (l, s) => b.g.add(mesh(G.box(.09, 1.05, .09, .02), rl, s * (W + .21), .53, b.z(l))));
    slots(8, 1, (l, s) => { b.g.add(mesh(G.cyl(.05, .06, 4.3, 10), M('#2a1d44', { r: .5 }), s * (W + .2), 2.15, b.z(l)), mesh(G.sph(.1, 12, 8), gold(), s * (W + .2), 4.34, b.z(l))); if (s > 0) { b.add(Pr.bulbString(W * 2 + .4), 0, 4.2, l); b.light(0, 3.6, l, '#ffc879', .9); } });
    slots(5.33, 3, (l, s) => { if (!b.free(s, l, 1.3) || o.bare) return; const k = r(); if (k < .36) { b.add(Pr.umbrella(['#ff5d5d', '#17c3b2', '#ffb703'][Math.floor(r() * 3)], '#fff4e0', l), s * (W - 1.0), 0, l); b.round(s * (W - 1.0), l, .3, 2.4); if (b.free(s, l + 1.2, 1)) { b.add(Pr.lounger(r() < .5 ? '#ffd23f' : '#4cc9f0'), s * (W - .8), 0, l + 1.45, -s * .5 + (s > 0 ? 0 : 0)); b.solid(s * (W - .8), l + 1.45, .42, .85, .62); } } else if (k < .75) { b.add(Pr.planter(), s * (W - .42), 0, l, -s * P / 2); b.solid(s * (W - .42), l, .3, .66, .9); } else { b.add(Pr.palm(2.6), s * (W - .7), 0, l, r() * 6); b.round(s * (W - .7), l, .36, 3); } });
  } else if (th.id === 'museum') {
    strip(0, 5.6, .3, M('#ffffff', { r: .55, m: .25, map: Tex.metal('mus', '#22305e'), uv: 2.75 })); strip(0, .3, .36, M('#0c1230', { r: .3, m: .5 })); strip(.3, .035, .37, Glow('#36f1ff', 1.7)); strip(5.5, .3, .6, M('#0c1230', { r: .3, m: .5 })); strip(5.45, .05, .5, Glow('#5a7bff', 1.6));
    slots(5.33, 2.7, (l, s) => { const k = r(); if (b.free(s, l, 1.1) && k < .62) { b.add(Pr.painting(Math.floor(r() * 4) + (s > 0 ? 0 : 4), 1.7), s * (W - .02), 2.6, l, -s * P / 2); const c = Pr.lightCone('#cfe2ff', 3.8, 1.1, .16); const h = group(c); h.rotation.z = s * .32; b.add(h, s * (W - 1.15), 5.3, l); b.light(s * (W - 1.3), 3.6, l, '#d6e4ff', .7); }
      else if (b.free(s, l, 1.2) && !o.bare) { if (k < .82) { b.add(Pr.robotStatue(Math.floor(r() * 3)), s * (W - .85), 0, l, -s * P / 2 + r() * .4); b.solid(s * (W - .85), l, .56, .56, 2.4); } else { b.add(Pr.displayCase(Math.floor(r() * 3)), s * (W - .7), 0, l); b.solid(s * (W - .7), l, .48, .48, 1.75); } b.add(Pr.lightCone('#8fc4ff', 5.2, 1.2, .2), s * (W - .85), 5.5, l); b.add(Pr.floorGlow('#5a9bff', 1.5, .5), s * (W - .85), .014, l); b.light(s * (W - 1.5), 3, l, '#7fb2ff', .9); } });
    beam(b, '#0f1738', Glow('#36f1ff', 1.4));
  } else {
    strip(0, 1.1, .3, M('#f6ecf8', { r: .45 })); strip(1.1, 4.5, .26, M('#ffffff', { r: .8, map: Tex.damask('bal', '#4a1b63', '#71308d'), uv: 2.3 })); strip(1.06, .09, .36, gold()); strip(0, .14, .36, gold()); strip(5.5, .3, .6, gold());
    slots(5.33, .1, (l, s) => { if (b.free(s, l, .5)) { b.add(Pr.column(5.5, '#f8f0fa'), s * (W - .28), 0, l); b.round(s * (W - .28), l, .42, 5); } });
    slots(5.33, 2.75, (l, s) => { if (b.free(s, l, 1.3)) b.add(Pr.curtainWindow(s > 0 ? '#a3142a' : '#8a1550', '#93a0ff'), s * (W - .02), 0, l, -s * P / 2); if (!b.free(s, l, 1) || o.bare) return; const k = r(); if (k < .4) { b.add(Pr.balloons(Math.floor(r() * 5)), s * (W - .7), 0, l); } else if (k < .7) { b.add(Pr.partyTable(Math.floor(r() * 3)), s * (W - .95), 0, l); b.round(s * (W - .95), l, .6, 1.2); } else { b.add(Pr.gifts(Math.floor(r() * 4)), s * (W - .8), 0, l, r()); b.add(Pr.gifts(Math.floor(r() * 4)), s * (W - .75), .4, l, r() + 1, .7); b.solid(s * (W - .8), l, .34, .26, .7); } });
    const C = ['#ff4d8d', '#4cc9f0', '#ffd23f', '#3ddc97']; for (let i = 0; i < 2; i++) { const c = C[(b.seed + i) % 4], pv = group(Pr.lightCone(c, 7, 1.5, .24), mesh(G.cyl(.14, .2, .3, 16), M('#1b1b28'), 0, .1, 0)), l = len * (.25 + i * .5), ph = i * 2 + b.seed; Pr.anim(pv, t => { pv.rotation.z = Math.sin(t * .9 + ph) * .55; pv.rotation.x = Math.cos(t * .7 + ph) * .4; }); b.add(pv, (i ? 2 : -2), 6.2, l); b.light(i ? 2.5 : -2.5, 3.2, l, c, 1.05, (t) => .7 + .5 * Math.sin(t * 3 + ph)); }
    b.add(b.seed % 2 ? Pr.discoBall() : Pr.chandelier(.95), b.seed % 4 < 2 ? 3 : -3, 6.6, len * .5); beam(b, '#f6ecf8');
  }
}
function beam(b, c, glow) { const m = M(c, { r: .4 }); b.g.add(mesh(G.box(b.W * 2 + .8, .5, .6, .06), m, 0, 6.4, b.z(.1))); if (glow) b.g.add(mesh(G.bx(b.W * 2, .05, .62), glow, 0, 6.14, b.z(.1))); for (const s of [1, -1]) b.g.add(mesh(G.box(.5, 1.1, .56, .05), m, s * (b.W - .1), 5.9, b.z(.1))); }

// Yolun ortasına konan tema engeli
export function block(b, x, l, k = 0) {
  const id = b.th.id; if (id === 'lobby') { if (k % 2) { b.add(Pr.luggageCart(), x, 0, l, .2); b.solid(x, l, .65, .42, 1.9); } else { b.add(Pr.sofa(k ? '#3a4f8f' : '#b5532f'), x, 0, l); b.solid(x, l, 1.02, .42, .95); } }
  else if (id === 'terrace') { if (k % 2) { b.add(Pr.umbrella('#17c3b2', '#fff4e0', l), x, 0, l); b.round(x, l, .34, 2.4); } else { b.add(Pr.planter('#e0a57c'), x, 0, l); b.solid(x, l, .68, .32, .95); } }
  else if (id === 'museum') { if (k % 2) { b.add(Pr.robotStatue(k), x, 0, l); b.solid(x, l, .57, .57, 2.4); } else { b.add(Pr.displayCase(k), x, 0, l); b.solid(x, l, .5, .5, 1.75); b.light(x, 2.2, l, '#7fe0ff', .5); } }
  else { b.add(Pr.partyTable(k), x, 0, l); b.round(x, l, .6, 1.25); }
}
export const sign = (b, text, x, l, ry = 0) => { const y = M('#ffd23f', { r: .5 }), t = Tex.label(text, { w: 300, h: 420, size: 74, stripes: false }), g = group(Pr.contact(.4)); for (const s of [1, -1]) g.add(mesh(G.box(.5, .74, .03, .012), y, 0, .37, .13 * s, -.3 * s), mesh(G.pl(.44, .62), M('#fff', { r: .6, map: t }), 0, .385, .1505 * s, -.3 * s, s < 0 ? P : 0)); g.children.forEach((c, i) => { if (i === 4) { c.rotation.set(-.3, P, 0); c.rotation.order = 'YXZ'; } }); b.add(g, x, 0, l, ry); };

// ——— Parça tarifleri ———
export const KINDS = {
  start(b) {
    shell(b, { bare: true }); const A = b.th.accent;
    b.g.add(mesh(G.circ(1.25, 44), Decal(Tex.label('BAŞLA', { w: 512, h: 512, bg: '#ffc629', fg: '#14213d', border: null, size: 150 }), '#fff', .95), 0, .03, b.z(4.5), -P / 2), mesh(G.ring(1.25, 1.42, 44), Glow(A, 1.3), 0, .032, b.z(4.5), -P / 2));
    if (b.th.id === 'lobby') { b.add(Pr.reception(), -2.9, 0, 11.5, .5); b.solid(-2.9, 11.5, 2.15, .48, 1.2, { rot: .5 }); b.add(Pr.palm(2.8), 4.7, 0, 3); b.round(4.7, 3, .38, 2.6); b.add(Pr.stanchion(2), 2.2, 0, 11); b.solid(2.2, 10, .1, 1.05, .95); }
    else if (b.th.id === 'terrace') { for (const s of [1, -1]) { b.add(Pr.umbrella(s > 0 ? '#ff5d5d' : '#ffb703', '#fff4e0', s), s * 4.1, 0, 5); b.round(s * 4.1, 5, .3, 2.4); b.add(Pr.lounger(), s * 4, 0, 8, -s * .4); b.solid(s * 4, 8, .4, .9, .62); } }
    else if (b.th.id === 'museum') { for (const s of [1, -1]) { b.add(Pr.robotStatue(s > 0 ? 0 : 1), s * 4.1, 0, 7, -s * .7); b.solid(s * 4.1, 7, .57, .57, 2.4); b.add(Pr.lightCone('#8fc4ff', 5.2, 1.2, .22), s * 4.1, 5.5, 7); b.light(s * 3.4, 3, 6, '#7fb2ff', 1); } }
    else { for (const s of [1, -1]) { b.add(Pr.balloons(s + 1), s * 3.6, 0, 6); b.add(Pr.partyTable(1), s * 4.2, 0, 9); b.round(s * 4.2, 9, .6, 1.2); } }
  },
  // Başlangıcın arkası: kameraya yer açan kapalı alan
  back(b) { shell(b, { bare: true }); },
  slalom(b, p) { b.reserve(1, 6.5, 9.5); shell(b); block(b, -1.9, 3.6, 0); block(b, 1.9, 7.8, 1); block(b, -1.6, 12, 2); if (b.th.id === 'lobby') { b.add(Pr.stanchion(1.6), .3, 0, 6, 1.57); b.solid(1.1, 6, .85, .1, .95); } },
  wet(b) { shell(b); b.wet(-1.4, 4.6, 2.2, 1.6); b.wet(2, 8.6, 2.3, 1.7); b.wet(-1.2, 12.4, 2.5, 1.5); sign(b, 'DİKKAT\nKAYGAN\nZEMİN', 1.9, 3.2, -.25); bucket(b, -3.7, 6.4); b.round(1.9, 3.2, .26, .72); },
  vacuum(b, p) { shell(b); b.haz('vacuum', { l: 6, range: 3.4 }); if (p.two || p.d > 3) b.haz('vacuum', { l: 11.5, range: 3.2, x: 0, phase: 2 }); block(b, p.two ? 3 : -2.8, 9.4, 1); },
  bots(b) { shell(b); for (let i = 0; i < 3; i++) b.haz('vacuum', { l: 4 + i * 4, mini: true, range: 3.9, phase: i * 1.7 }); },
  hurdle(b) {
    shell(b, { bare: true }); const id = b.th.id; for (const [l, gap] of [[5, 1], [10.5, -1]]) { const list = []; for (let x = -4.95; x < 5; x += .76) list.push(x); list.forEach((x, i) => { if (id === 'terrace') { if (i % 2 === 0) b.add(Pr.planter(), Math.min(4.7, x + .3), -.42, l, 0, 1); } else if (id === 'museum') b.g.add(mesh(G.box(.7, .4, .4, .05), M('#33406e', { r: .3, m: .5 }), x, .2, b.z(l)), mesh(G.bx(.72, .03, .42), Glow('#ffb703', 1.4), x, .4, b.z(l))); else if (id === 'ballroom') b.add(Pr.gifts(i), x, 0, l, 0, 1.05); else b.add(Pr.suitcase(['#b5532f', '#2a5b9c', '#3f7d4f', '#8a3b6b'][i % 4], .68, .42), x, 0, l, (i % 3 - 1) * .08); }); b.solid(0, l, 5.5, .2, .44, { top: true }); }
    sign(b, 'ZIPLA!\n(BOŞLUK)', -4.2, 3.4, .3);
  },
  cat(b) { b.reserve(1, 5.4, 8.6); b.reserve(-1, 5.4, 8.6); shell(b); for (const s of [1, -1]) { b.g.add(mesh(G.cyl(.62, .62, .5, 28, false), M('#120a08', { r: 1 }), s * 5.72, .72, b.z(7), 0, 0, P / 2), mesh(G.tor(.66, .07, 10, 30), gold(), s * 5.46, .72, b.z(7), 0, P / 2), mesh(G.pl(.9, .3), Decal(Tex.label('KEDİ GEÇİDİ', { w: 420, h: 140, size: 62 })), s * 5.44, 1.68, b.z(7), 0, -s * P / 2)); } b.haz('cat', { l: 7, side: b.r() < .5 ? 1 : -1 }); block(b, b.r() < .5 ? 2.4 : -2.4, 12, 1); },
  doors(b, p) {
    const two = p.d > 3; b.reserve(1, 6.5, 9.5); b.reserve(-1, 6.5, 9.5); shell(b); wallWithDoor(b, 8, 1.45); b.haz('doors', { l: 8, phase: b.r() * 2 }); if (two) b.haz('trolley', { l: 13, phase: 1 });
  },
  trolley(b, p) { shell(b); b.haz('trolley', { l: 5, speed: 1 }); b.haz('trolley', { l: 10.5, phase: 1.6, speed: 1.15 }); if (p.two) b.haz('trolley', { l: 14, phase: .8, speed: 1.3 }); },
  fan(b, p) { const s = p.side || (b.r() < .5 ? 1 : -1); for (const q of [1, -1]) b.reserve(q, 5, 9.6); shell(b); b.haz('fan', { l: 7.2, side: s, power: p.power || 1 }); if (p.wet) b.wet(0, 7.4, 2.6, 1.9); sign(b, 'RÜZGÂR\nÇIKABİLİR', -s * 3.9, 4, -s * -.3); block(b, -s * 2.6, 12.4, 1); },
  statue(b, p) { shell(b, { bare: true }); if (p.two) { b.haz('statue', { l: 5, x: -2.1, r: 2.3, speed: 1.35 }); b.haz('statue', { l: 11, x: 2.1, r: 2.3, dir: -1, speed: 1.5 }); } else b.haz('statue', { l: 7.5, r: 3.1, speed: 1.25 }); if (b.th.id !== 'terrace') b.light(0, 4, 7.5, '#fff0c0', 1); },
  secret(b) { b.reserve(1, 3, 12.6); b.reserve(-1, 3, 12.6); shell(b, { bare: true }); if (b.th.id === 'terrace') for (const [s, l] of [[1, 4.6], [-1, 8], [1, 11.4]]) b.g.add(mesh(G.box(.3, 3, 2.6, .05), M('#e0a57c', { r: .9 }), s * 5.62, 1.5, b.z(l))); b.haz('punch', { l: 4.6, side: 1, i: 1 }); b.haz('punch', { l: 8, side: -1, i: 3, phase: .4 }); b.haz('punch', { l: 11.4, side: 1, i: 5, phase: .8 }); },
  fountain(b) { shell(b); const pts = [[-2.6, 4], [0, 4], [2.6, 4], [-1.3, 7.2], [1.3, 7.2], [3.9, 7.2], [-3.9, 7.2], [-2.6, 10.4], [0, 10.4], [2.6, 10.4]]; pts.forEach(([x, l], i) => b.haz('fountain', { x, l, phase: (i % 2) * 1.8 + Math.floor(l / 3) * .4 })); b.wet(0, 12.8, 2, 1); },
  carpet(b) { shell(b, { bare: true }); b.haz('carpet', { l: 4.6, dir: 1 }); b.haz('carpet', { l: 8.4, dir: -1 }); b.haz('carpet', { l: 12.2, dir: 1 }); block(b, 2.4, 6.5, 1); block(b, -2.4, 10.3, 2); },
  lasers(b, p) { b.reserve(1, 2, 13); b.reserve(-1, 2, 13); shell(b, { bare: true }); const h = p.hard; b.haz('laser', { l: 4, kind: 'left', blink: h ? 0 : 3.4 }); b.haz('laser', { l: 7.4, kind: 'low', blink: 0 }); b.haz('laser', { l: 10.6, kind: 'right', blink: h ? 0 : 3.4, phase: 1.4 }); if (h) b.haz('laser', { l: 13.4, kind: 'low', blink: 2.6 }); sign(b, 'LAZER\nZIPLA', 4.2, 5.6, -.3); },
  dancers(b, p) { shell(b, { bare: true }); if (p.two) { b.haz('dancers', { l: 5, x: -2, r: 1.7 }); b.haz('dancers', { l: 5, x: 2.2, r: 1.5, dir: -1, phase: 2 }); b.haz('dancers', { l: 11, r: 2.7, phase: 1 }); } else { b.haz('dancers', { l: 5.4, r: 2.2 }); b.haz('dancers', { l: 11, r: 2.4, dir: -1, phase: 2 }); } },
  narrow(b) { shell(b, { bare: true }); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const l = 3 + i * 3.1, x = s * 2.1 + Math.sin(i * 1.6) * 1.0; block(b, x, l, i % 2 ? 2 : 0); } b.haz('trolley', { l: 14.2, phase: .5, speed: .9 }); },
  pool(b) {
    shell(b, { bare: true, hole: [3, 13] }); const id = b.th.id, W = HALF_W, zc = b.z(8), tile = id === 'ballroom' ? gold() : id === 'museum' ? M('#0c1230', { r: .3 }) : M('#8fe3f5', { r: .3 }), wc = id === 'ballroom' ? ['#ffd76b', '#c98a10'] : id === 'museum' ? ['#7a5cff', '#3a1ad0'] : ['#35c8f5', '#0a7fd6']; b.voids.push({ x0: -9, x1: 9, z0: b.z(13), z1: b.z(3) });
    b.g.add(mesh(G.bx(W * 2 + 1, .2, 10), tile, 0, -1.7, zc), mesh(G.bx(W * 2 + 1, 1.7, .2), tile, 0, -.85, b.z(3) + .02), mesh(G.bx(W * 2 + 1, 1.7, .2), tile, 0, -.85, b.z(13) - .02)); for (const s of [1, -1]) b.g.add(mesh(G.bx(.4, 1.9, 10), tile, s * (W + .2), -.85, zc)); const wm = M(wc[0], { r: .04, m: .1, o: .78, env: 2, e: wc[1], ei: .8 }), wa = mesh(G.pl(W * 2, 10), wm, 0, -.26, zc, -P / 2); Pr.anim(wa, t => { wa.position.y = -.26 + Math.sin(t * 1.4) * .025; }); b.g.add(wa);
    const rim = M('#fff6e6', { r: .4 }); for (const l of [2.9, 13.1]) b.g.add(mesh(G.box(W * 2, .08, .34, .03), rim, 0, .02, b.z(l)));
    const pl = id === 'terrace' ? M('#ffffff', { r: .6, map: Tex.deck('deck2', ['#d9a066', '#e0ab74', '#cc9258', '#dba66c']), uv: 3 }) : M('#f6ecf8', { r: .3 }); const slab = (x, l, w, d) => { b.g.add(mesh(G.box(w, .3, d, .06), pl, x, -.13, b.z(l)), mesh(G.box(w + .1, .1, d + .1, .04), id === 'terrace' ? rim : gold(), x, -.17, b.z(l))); b.solid(x, l, w / 2, d / 2, .021, { y0: -.5, top: true }); };
    slab(-1.8, 5, 2.1, 4.2); slab(0, 7.9, 5.2, 1.9); slab(1.9, 10.9, 2.1, 4.4); b.light(0, 1.2, 8, wc[0], 1.4); if (id === 'terrace') { const f = group(Pr.flamingo()); Pr.anim(f, t => { f.position.y = -.28 + Math.sin(t * 1.4) * .04; f.rotation.y = .6 + Math.sin(t * .4) * .5; }); b.add(f, 3.4, -.28, 5.4); }
  },
  finish(b) {
    shell(b, { bare: true }); const w = b.th.id === 'terrace' ? M('#c97b5a', { r: .9 }) : M('#232b52', { r: .6 }), L = b.len + .2;
    for (const s of [1, -1]) b.g.add(mesh(G.box(4.1, 8, .4, .05), w, s * 4.15, 3.2, b.z(L))); b.g.add(mesh(G.box(4.4, 3.1, .4, .05), w, 0, 5.7, b.z(L)), mesh(G.box(4.7, .3, .6, .05), M('#ffd23f', { r: .5 }), 0, 4.25, b.z(L)), mesh(G.bx(9, .3, 16), M('#3a3f55', { r: .9 }), 0, -.17, b.z(L + 8)), mesh(G.pl(14, 9), Glow('#ffe2ae', 1.15), 0, 4, b.z(L + 15)));
    const gd = group(); for (let i = 0; i < 9; i++) gd.add(mesh(G.box(4.3, .44, .12, .04), M(i % 2 ? '#c6ccd8' : '#aab2c2', { r: .4, m: .5 }), 0, .24 + i * .46, 0)); gd.userData.y = 0; gd.name = 'garage'; Pr.anim(gd, () => { }); b.add(gd, 0, 0, L); b.shapes.push({ x: 0, z: b.z(L + .2), hx: 6, hz: .5, y0: 0, y1: 8 });
    b.add(Pr.finishArch('TESLİMAT NOKTASI'), 0, 0, 2.2); for (const s of [1, -1]) b.round(3.1 * s, 2.2, .26, 4.4); const st = Decal(Tex.label('YÜKLEME ALANI', { w: 900, h: 420, bg: '#ffc629', fg: '#14213d', size: 120, stripes: true })); b.g.add(mesh(G.pl(5, 2.4), st, 0, .02, b.z(5.6), -P / 2), Object.assign(Pr.floorGlow('#ffd23f', 3.4, .35))); b.g.children.at(-1).position.z = b.z(5.6); b.light(0, 3.4, 5.4, '#ffd98a', 1.6); b.truckZ = b.z(14.5); b.solid(0, 15.2, 1.5, 3.3, 3.4); b.trigger = b.z(5.6) + .9;
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.g.add(mesh(G.cone(.17, .5, 16), M('#ff6b1a', { r: .5 }), s * 3.6, .27, b.z(4 + i * 1.5)), mesh(G.cyl(.09, .125, .1, 16), M('#fff'), s * 3.6, .3, b.z(4 + i * 1.5)), mesh(G.box(.42, .04, .42, .015), M('#ff6b1a', { r: .5 }), s * 3.6, .02, b.z(4 + i * 1.5)));
  },
};
function bucket(b, x, l) { const g = group(mesh(G.cyl(.2, .15, .34, 20, true), M('#3b82f6', { r: .4, ds: true }), 0, .2, 0, P / 2 - .1), mesh(G.tor(.2, .016, 6, 24), chrome(), 0, .21, .17), mesh(G.cyl(.016, .016, 1.4, 8), M('#c98f55'), .5, .06, .3, P / 2, 0, .9), mesh(G.sph(.14, 12, 8), M('#f1efe6', { r: 1 }), .98, .09, .72, 0, 0, 0, [1.4, .5, 1])); b.add(g, x, 0, l, .6); }
function wallWithDoor(b, l, hw) { const id = b.th.id, W = HALF_W, m = id === 'lobby' ? M('#ffffff', { r: .8, map: Tex.damask('lob', '#7d1f2b', '#a8393f'), uv: 2.1 }) : id === 'museum' ? M('#ffffff', { r: .55, m: .25, map: Tex.metal('mus', '#22305e'), uv: 2.75 }) : id === 'terrace' ? M('#e0a57c', { r: .9 }) : M('#ffffff', { r: .8, map: Tex.damask('bal', '#4a1b63', '#71308d'), uv: 2.3 }), w = W - hw - .2; for (const s of [1, -1]) { const x = s * (hw + .2 + w / 2); b.g.add(mesh(G.bx(w, 3.6, .35), m, x, 1.8, b.z(l)), mesh(G.box(w, .2, .45, .04), gold(), x, .1, b.z(l)), mesh(G.box(.26, 3.3, .5, .05), gold(), s * (hw + .12), 1.65, b.z(l))); b.solid(x - s * .1, l, w / 2 + .1, .18, 3.6); } b.g.add(mesh(G.bx(W * 2, .7, .35), m, 0, 3.55, b.z(l)), mesh(G.box(hw * 2 + .5, .26, .52, .05), gold(), 0, 3.12, b.z(l)), mesh(G.box(W * 2, .14, .5, .04), gold(), 0, 3.95, b.z(l))); }

export function buildChunk(kind, params, theme, z0, len, seed, scene) {
  const b = new ChunkBuilder(theme, z0, len, seed, params?.W); KINDS[kind](b, params || {}); if (params?.pkg) b.pickups.push({ x: params.pkg[0], z: b.z(params.pkg[1]), y: params.pkg[2] || .55 });
  b.finish(); scene.add(b.group); b.hazards.forEach(h => scene.add(h.group)); b.kind = kind; b.z1 = z0 - len; b.theme = theme; b.time = seed * 3.1;
  if (kind === 'finish') { b.garageNode = b.group.children.find(c => c.name === 'garage'); b.garageNode.userData.y = b.garageNode.position.y; b.truck = Pr.truck(); b.truck.position.set(0, 0, b.truckZ); scene.add(b.truck); }
  b.pickups.forEach(p => { p.mesh = packageMesh(); p.mesh.position.set(p.x, p.y, p.z); scene.add(p.mesh); });
  b.update = (dt, w) => { b.time += dt; for (const a of b.anims) a(b.time); for (const h of b.hazards) h.tick(dt, w); for (const p of b.pickups) if (p.mesh) { p.mesh.rotation.y += dt * 1.8; p.mesh.position.y = p.y + Math.sin(b.time * 2.6) * .09; } };
  b.dispose = () => { disposeTree(b.group); b.hazards.forEach(h => h.dispose()); b.pickups.forEach(p => p.mesh && disposeTree(p.mesh)); if (b.truck) disposeTree(b.truck); };
  return b;
}
function packageMesh() { const g = group(mesh(G.box(.42, .34, .42, .03), M('#f0b53a', { r: .3, m: .6, e: '#ffae1a', ei: .55 })), mesh(G.bx(.09, .345, .43), M('#e63946', { r: .5 })), mesh(G.bx(.43, .345, .09), M('#e63946', { r: .5 })), mesh(G.tor(.075, .022, 8, 16), M('#e63946', { r: .5 }), .06, .22, 0, 0, 0, .6), mesh(G.tor(.075, .022, 8, 16), M('#e63946', { r: .5 }), -.06, .22, 0, 0, 0, -.6)), b = bake(g), h = Pr.floorGlow('#ffe07a', .75, .6); h.rotation.x = 0; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow(), color: '#ffd35c', opacity: .5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(1.3); b.add(s); return b; }

export const CHUNK_LEN = 16;
export const BACK_LEN = 14;
export function buildLevel(def, theme, scene) { let z = BACK_LEN; return [['back', {}], ...def.chunks].map(([k, p], i) => { const len = k === 'finish' ? 20 : k === 'back' ? BACK_LEN : CHUNK_LEN, c = buildChunk(k, p, theme, z, len, def.id * 13 + i, scene); z -= len; return c; }); }

// Menü ve bölüm kartları için küçük diorama
export function buildDiorama(theme) {
  const g = group(), id = theme.id, fl = FLOOR[id](); g.add(mesh(G.cyl(3.6, 3.5, .35, 56), fl, 0, -.175, 0), mesh(G.cyl(3.55, 2.7, .8, 56), M('#14213d', { r: .5 }), 0, -.74, 0), mesh(G.tor(3.57, .07, 10, 64), gold(), 0, -.02, 0, P / 2));
  if (id === 'lobby') g.add(at(Pr.palm(2.7), -2.3, 0, -1), at(Pr.luggageCart(), 2.1, 0, -.9, -.4), at(Pr.stanchion(1.7), 2.5, 0, .5, -.5), at(Pr.column(3.4), -1.1, 0, -2.4), at(Pr.column(3.4), 1.1, 0, -2.4), at(Pr.sofa('#1f6f5c'), 0, 0, -2, 0));
  else if (id === 'terrace') g.add(at(Pr.umbrella('#ff5d5d', '#fff4e0'), -1.7, 0, -1.2), at(Pr.lounger(), -2.1, 0, .7, .7), at(Pr.palm(2.9), 2.2, 0, -1.2), at(Pr.planter(), .3, 0, -2.5), at(Pr.flamingo(), 2, 0, 1.2, -.7, .8));
  else if (id === 'museum') g.add(at(Pr.robotStatue(0), -1.7, 0, -1.2, .5), at(Pr.robotStatue(1), 1.8, 0, -1.3, -.4), at(Pr.displayCase(0), 0, 0, -2), at(Pr.displayCase(2), 2.4, 0, .7), at(Pr.lightCone('#8fc4ff', 4.6, 1.2, .25), -1.7, 4.6, -1.2));
  else g.add(at(Pr.partyTable(1), -1.9, 0, -.9), at(Pr.balloons(1), 1.9, 0, -1.1), at(Pr.balloons(3), -.4, 0, -2.3), at(Pr.gifts(0), 2.4, 0, .6, .4), at(Pr.gifts(2), 1.8, 0, 1, -.3), at(Pr.column(3.4, '#f8f0fa'), 0, 0, -2.8));
  const b = bake(g), an = []; b.traverse(o => { if (o.userData.anim) an.push(o.userData.anim); }); b.userData.tick = t => an.forEach(a => a(t)); return b;
}
