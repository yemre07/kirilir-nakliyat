// Hassas eşyaların prosedürel modelleri ve kırılınca saçılan parçaları.
import * as THREE from 'three';
import { G, M, Glow, mesh, group, at, bake, dyn, gold, chrome, glass, glowSprite } from '../world/Kit.js';
import { Tex, rng } from '../world/TextureFactory.js';

const pastel = { cream: () => M('#fff6e6', { r: 0.62 }), pink: () => M('#ff9fb8', { r: 0.6 }), berry: () => M('#e01e37', { r: 0.28 }), leaf: () => M('#3f9b46', { r: 0.7 }) };

function teaGlass() {
  const g = group();
  g.add(mesh(G.lathe('tea', [[0, 0], [.052, 0], [.058, .02], [.043, .085], [.06, .17], [.058, .17], [.04, .085], [.05, .02], [0, .012]], 20), glass('#ffffff', .34), 0, .02, 0));
  g.add(mesh(G.lathe('teaL', [[0, .012], [.05, .02], [.04, .085], [.052, .14], [0, .14]], 20), M('#a81508', { r: .12, e: '#6d0a02', ei: .6, o: .93, dw: true }), 0, .02, 0));
  g.add(mesh(G.cyl(.098, .07, .018, 24), M('#ffffff', { r: .2 }), 0, .012, 0), mesh(G.tor(.09, .005, 6, 28), M('#d62839', { r: .4 }), 0, .022, 0, Math.PI / 2));
  g.add(mesh(G.cap(.006, .13, 6), chrome(), .07, .032, .02, Math.PI / 2, 0, .5), mesh(G.sph(.017, 10, 8), chrome(), .03, .032, .08, 0, 0, 0, [1, .4, 1.4]));
  g.add(mesh(G.box(.03, .022, .03, .004), M('#fff', { r: .8 }), -.07, .035, .02, 0, .4));
  return g;
}
function fish(scale = 1) {
  const g = group(), o = M('#ff7a18', { r: .35, e: '#ff5400', ei: .25 }), w = M('#fff', { r: .4 });
  g.add(mesh(G.sph(.075, 18, 12), o, 0, 0, 0, 0, 0, 0, [1.35, .95, .62]));
  g.add(mesh(G.tor(.062, .012, 8, 20), w, .025, 0, 0, 0, Math.PI / 2, 0, [.72, 1.02, 1]));
  const tail = dyn(group(mesh(G.cone(.055, .085, 12), o, -.045, 0, 0, 0, 0, -Math.PI / 2, [1, 1, .3]))); tail.position.x = -.085; tail.name = 'tail';
  g.add(tail, mesh(G.cone(.03, .05, 8), o, -.01, .075, 0, 0, 0, .3, [1, 1, .3]));
  for (const s of [1, -1]) g.add(mesh(G.sph(.02, 10, 8), w, .066, .022, .032 * s), mesh(G.sph(.011, 8, 6), M('#111', { r: .2 }), .078, .024, .041 * s));
  g.scale.setScalar(scale); return g;
}
function coupleFigure() {
  const g = group();
  g.add(mesh(G.cyl(.012, .018, .07, 10), M('#1b1b28'), .022, .04, 0), mesh(G.sph(.017, 10, 8), M('#f1c39b'), .022, .092, 0), mesh(G.cyl(.012, .013, .02, 10), M('#1b1b28'), .022, .11, 0));
  g.add(mesh(G.cone(.032, .08, 12), M('#fff'), -.022, .04, 0), mesh(G.sph(.017, 10, 8), M('#f1c39b'), -.022, .09, 0), mesh(G.hemi(.021, 10, 6), M('#fff', { r: .9 }), -.022, .092, -.003));
  return g;
}

const BUILD = {
  cay() {
    const g = group();
    g.add(mesh(G.lathe('ctray', [[0, 0], [.4, 0], [.46, .05], [.455, .058], [.4, .014], [0, .014]], 40), chrome()));
    g.add(mesh(G.circ(.37, 40), M('#d62839', { r: .35, m: .3 }), 0, .0155, 0, -Math.PI / 2), mesh(G.ring(.29, .33, 40), gold(), 0, .017, 0, -Math.PI / 2));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(at(teaGlass(), Math.cos(a) * .29, .014, Math.sin(a) * .29, a * 1.7)); }
    // Orta: küçük çaydanlık
    const s = chrome();
    g.add(mesh(G.lathe('pot', [[0, 0], [.1, 0], [.13, .06], [.09, .15], [.06, .17], [0, .18]], 28), s, 0, .014, 0), mesh(G.lathe('pot2', [[0, .17], [.06, .17], [.09, .22], [.06, .28], [0, .29]], 28), s, 0, .014, 0));
    g.add(mesh(G.sph(.018, 10, 8), M('#14213d'), 0, .315, 0), mesh(G.cyl(.012, .022, .12, 8), s, .12, .14, 0, 0, 0, -.8), mesh(G.tor(.055, .01, 8, 16, Math.PI), M('#14213d'), -.09, .12, 0, 0, 0, Math.PI / 2));
    return g;
  },
  vazo() {
    const g = group(), p = M('#ffffff', { r: .12, map: Tex.porcelain(), env: 1.4 });
    g.add(mesh(G.lathe('vase', [[0, .02], [.15, .02], [.17, .05], [.2, .12], [.3, .3], [.315, .42], [.26, .54], [.12, .62], [.095, .68], [.14, .75], [.15, .77], [.13, .77], [.085, .69], [0, .66]], 44), p));
    g.add(mesh(G.cyl(.17, .18, .035, 36), gold(), 0, .018, 0), mesh(G.tor(.148, .014, 10, 36), gold(), 0, .768, 0, Math.PI / 2), mesh(G.tor(.108, .012, 10, 32), gold(), 0, .635, 0, Math.PI / 2));
    for (const s of [1, -1]) g.add(mesh(G.tor(.075, .016, 10, 20, Math.PI * 1.2), gold(), .125 * s, .62, 0, 0, 0, s > 0 ? -1.5 : 1.02));
    return g;
  },
  pasta() {
    const g = group(), c = pastel.cream(), pk = pastel.pink();
    g.add(mesh(G.cyl(.46, .44, .03, 40), gold(), 0, .015, 0));
    let y = .03; const R = [.42, .32, .225, .14], H = [.2, .18, .16, .13];
    R.forEach((r, i) => {
      g.add(mesh(G.cyl(r, r, H[i], 40), i % 2 ? pk : c, 0, y + H[i] / 2, 0), mesh(G.tor(r - .005, .022, 8, 40), i % 2 ? c : pk, 0, y + .018, 0, Math.PI / 2), mesh(G.tor(r - .012, .02, 8, 40), c, 0, y + H[i], 0, Math.PI / 2));
      const n = Math.round(r * 26);
      for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; g.add(mesh(G.sph(.026, 8, 6), c, Math.cos(a) * r, y + H[i] - .03 - (k % 2) * .025, Math.sin(a) * r, 0, 0, 0, [1, 1.7, 1])); }
      if (i < 3) { const m = 6 - i; for (let k = 0; k < m; k++) { const a = k / m * Math.PI * 2 + i, d = (r + R[i + 1]) / 2 + .01; g.add(mesh(G.cone(.032, .055, 10), pastel.berry(), Math.cos(a) * d, y + H[i] + .035, Math.sin(a) * d, Math.PI), mesh(G.cone(.02, .012, 6), pastel.leaf(), Math.cos(a) * d, y + H[i] + .066, Math.sin(a) * d)); } }
      y += H[i];
    });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .78; const x = Math.cos(a) * .1, z = Math.sin(a) * .1; g.add(mesh(G.cyl(.009, .009, .07, 8), M(['#4cc9f0', '#ffc629', '#ff6b6b', '#80ed99'][k]), x, y + .035, z), mesh(G.sph(.012, 8, 6), Glow('#ffb347', 3), x, y + .085, z, 0, 0, 0, [1, 1.8, 1])); }
    g.add(at(coupleFigure(), 0, y, 0));
    return g;
  },
  akvaryum() {
    const g = group(), W = .8, H = .5;
    g.add(mesh(G.box(W + .04, .06, W + .04, .02), M('#14213d', { r: .35 }), 0, .03, 0), mesh(G.box(W - .04, .06, W - .04, .02), M('#e9c98f', { r: .95 }), 0, .085, 0));
    const r = rng(4); for (let i = 0; i < 16; i++) g.add(mesh(G.ico(.04, 1), M(['#8d99ae', '#ff8fab', '#5dd39e', '#ffd166'][i % 4], { r: .7 }), (r() - .5) * .66, .12, (r() - .5) * .66, r() * 3, r() * 3, 0, .6 + r() * .8));
    // Batık minik hazine sandığı ve yosunlar
    g.add(mesh(G.box(.14, .08, .1, .01), M('#8a4b1f'), -.2, .16, -.16, 0, .5), mesh(G.box(.05, .03, .02, .004), gold(), -.176, .17, -.112, 0, .5));
    for (let i = 0; i < 5; i++) g.add(mesh(G.cap(.013, .16 + i * .02, 6), M('#2fa866', { r: .8 }), .2 + (i % 3) * .05, .2, -.24 + i * .045, .1 * (i - 2), 0, .12 * (i % 2 ? 1 : -1)));
    g.add(mesh(G.bx(W - .02, H - .1, W - .02), M('#2aa9ff', { r: .05, o: .36, e: '#0a6fd0', ei: .35 }), 0, .06 + (H - .1) / 2, 0));
    const gl = glass('#dff6ff', .2); g.add(mesh(G.bx(W, H, W), gl, 0, .06 + H / 2, 0));
    const e = M('#14213d', { r: .35 }); for (const a of [1, -1]) { g.add(mesh(G.box(W + .03, .03, .03, .01), e, 0, .06 + H, a * W / 2), mesh(G.box(.03, .03, W + .03, .01), e, a * W / 2, .06 + H, 0)); for (const b of [1, -1]) g.add(mesh(G.cyl(.011, .011, H, 6), e, a * W / 2, .06 + H / 2, b * W / 2)); }
    const f = dyn(fish(1.25)); f.name = 'fish'; f.position.set(.12, .3, 0); g.add(f);
    return g;
  },
  kupa() {
    const g = group(), au = gold(), cr = M('#bfe9ff', { r: .05, m: .2, e: '#7fd0ff', ei: .5, o: .85, dw: true });
    g.add(mesh(G.cyl(.2, .24, .1, 32), M('#2b1a10', { r: .3 }), 0, .05, 0), mesh(G.box(.22, .06, .02, .005), au, 0, .05, .225));
    g.add(mesh(G.lathe('cup', [[0, .1], [.16, .1], [.15, .13], [.05, .18], [.045, .28], [.075, .31], [.05, .34], [.14, .42], [.235, .56], [.265, .74], [.245, .74], [.21, .58], [0, .46]], 40), au));
    for (const s of [1, -1]) g.add(mesh(G.tor(.13, .02, 10, 24, Math.PI * 1.15), au, .25 * s, .6, 0, 0, 0, s > 0 ? -1.6 : 1.4));
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 12 - ring * 4; i++) { const a = i / (12 - ring * 4) * Math.PI * 2, r = .29 - ring * .1; g.add(mesh(G.oct(.03), cr, Math.cos(a) * r, .69 - ring * .02 + ring * .14, Math.sin(a) * r, 0, a, 0, [.7, 1.6, .7])); }
    g.add(mesh(G.tor(.27, .014, 8, 36), au, 0, .74, 0, Math.PI / 2), mesh(G.tor(.19, .01, 8, 30), au, 0, .82, 0, Math.PI / 2), mesh(G.cyl(.01, .01, .2, 6), au, 0, .76, 0), mesh(G.oct(.06), Glow('#bfeaff', 1.8), 0, .88, 0, 0, 0, 0, [.8, 1.2, .8]));
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; g.add(mesh(G.sph(.02, 8, 6), Glow('#ffdf9a', 2.4), Math.cos(a) * .19, .845, Math.sin(a) * .19)); }
    return g;
  },
  hoparlor() {
    const g = group(), b = M('#2a2438', { r: .6 }), y = M('#ffb703', { r: .4 });
    g.add(mesh(G.box(.72, .74, .62, .05), b, 0, .38, 0)); for (const x of [1, -1]) for (const q of [.06, .7]) g.add(mesh(G.box(.1, .1, .64, .02), chrome(), .33 * x, q, 0));
    for (const s of [1, -1]) { // iki yüzünde de hoparlör var ki oyuncu arkadan da görsün
      const cone = dyn(group(mesh(G.lathe('cone', [[.045, .0], [.17, .07], [.19, .07], [.2, .055]], 32), M('#3d3552', { r: .8, ds: true }), 0, 0, 0, Math.PI / 2), mesh(G.sph(.055, 16, 10), y, 0, 0, .015))); cone.name = 'cone';
      const holder = group(cone); cone.position.set(0, .28, .285); holder.rotation.y = s > 0 ? 0 : Math.PI; g.add(holder);
      g.add(mesh(G.tor(.2, .018, 10, 36), y, 0, .28, .315 * s), mesh(G.tor(.085, .014, 8, 28), y, -.14, .58, .315 * s), mesh(G.sph(.06, 16, 10), M('#3d3552', { r: .5 }), -.14, .58, .305 * s, 0, 0, 0, [1, 1, .4]), mesh(G.box(.2, .07, .01, .004), Glow('#36f1cd', 1.2), .16, .58, .314 * s));
    }
    g.add(mesh(G.tor(.1, .018, 8, 20, Math.PI), M('#111'), 0, .75, 0, 0, 0, 0, [1, .4, 1]));
    return g;
  },
  burger() {
    const g = group(); burgerLayers().forEach(l => { l.mesh.position.y = l.y; g.add(l.mesh); });
    g.add(mesh(G.cyl(.006, .006, .3, 6), M('#e9c98f'), 0, .5, 0), mesh(G.sph(.028, 10, 8), pastel.leaf(), 0, .59, 0)); return g;
  },
  kure() {
    const g = group();
    g.add(mesh(G.lathe('gbase', [[0, 0], [.3, 0], [.31, .04], [.25, .09], [.24, .14], [0, .14]], 36), M('#7a2e1d', { r: .35 })), mesh(G.tor(.27, .014, 8, 36), gold(), 0, .075, 0, Math.PI / 2), mesh(G.box(.24, .05, .02, .005), gold(), 0, .045, .295));
    g.add(mesh(G.cyl(.25, .22, .04, 30), M('#f2f7ff', { r: .9 }), 0, .17, 0)); miniCity().forEach(b => g.add(b));
    g.add(mesh(G.sph(.29, 32, 20), glass('#e6f7ff', .2), 0, .4, 0));
    return g;
  },
};
function burgerLayers() {
  const bun = M('#e39a3b', { r: .5 }), meat = M('#5b2c14', { r: .85 }), ch = M('#ffb703', { r: .4 }), le = M('#70c745', { r: .7 }), to = M('#e5383b', { r: .35 }), sesame = M('#fff0c9');
  const top = group(mesh(G.hemi(.4, 28, 12), bun, 0, 0, 0, 0, 0, 0, [1, .46, 1])); const r = rng(5);
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * .32, y = .184 * Math.sqrt(Math.max(0, 1 - d * d / .16)); top.add(mesh(G.sph(.014, 6, 5), sesame, Math.cos(a) * d, y, Math.sin(a) * d, 0, a, 0, [1.6, .8, 1])); }
  const patty = () => mesh(G.cyl(.4, .4, .062, 28), meat);
  const cheese = () => group(mesh(G.box(.6, .015, .6, .006), ch, 0, 0, 0, 0, .78));
  const lettuce = () => { const g = group(mesh(G.cyl(.4, .4, .014, 28), le)); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; g.add(mesh(G.sph(.065, 8, 6), le, Math.cos(a) * .39, (i % 2) * .012, Math.sin(a) * .39, 0, 0, 0, [1, .22, 1])); } return g; };
  const tomato = () => group(...[0, 1, 2].map(i => mesh(G.cyl(.16, .16, .024, 20), to, Math.cos(i * 2.1) * .18, 0, Math.sin(i * 2.1) * .18)));
  return [
    { mesh: mesh(G.cyl(.41, .37, .08, 28), bun), y: .04, h: .08 }, { mesh: patty(), y: .112, h: .06 }, { mesh: cheese(), y: .15, h: .02 }, { mesh: lettuce(), y: .168, h: .03 },
    { mesh: patty(), y: .21, h: .06 }, { mesh: cheese(), y: .248, h: .02 }, { mesh: tomato(), y: .266, h: .03 }, { mesh: patty(), y: .31, h: .06 }, { mesh: lettuce(), y: .35, h: .03 }, { mesh: top, y: .362, h: .18 },
  ];
}
function miniCity() {
  const out = [], r = rng(12), cols = ['#ffb703', '#ff6b6b', '#4cc9f0', '#f2e9e4', '#80ed99'];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, d = .035 + Math.sqrt(i / 13) * .16, h = .1 + (1 - d / .22) * .22 * (.6 + r() * .6);
    const b = group(mesh(G.box(.055, Math.round(h * 100) / 100, .055, .006), M(cols[i % 5], { r: .6 }), 0, h / 2, 0));
    for (let k = 0; k < 3; k++) b.add(mesh(G.bx(.058, .008, .03), Glow('#ffe7a0', 1.8), 0, h * (.25 + k * .25), 0));
    if (i % 3 === 0) b.add(mesh(G.cone(.042, .05, 4), M('#d62839'), 0, h + .025, 0, 0, .78)); b.position.set(Math.cos(a) * d, .19, Math.sin(a) * d); out.push(b);
  }
  return out;
}

const proto = new Map();
// Eşya örneği: taban merkezi (0,0,0), yukarı +y
export function createItem(type) {
  if (!proto.has(type)) proto.set(type, bake(BUILD[type]()));
  const g = proto.get(type).clone(true); g.userData.type = type;
  g.traverse(o => { o.layers.enable(1); if (o.name === 'fish') g.userData.fish = o; if (o.name === 'tail') g.userData.tail = o; if (o.name === 'cone') (g.userData.cones ||= []).push(o); });
  return g;
}
export function animateItem(g, t) {
  const u = g.userData;
  if (u.fish) { u.fish.position.set(Math.cos(t * 1.1) * .2, .31 + Math.sin(t * 2.3) * .05, Math.sin(t * 1.1) * .2); u.fish.rotation.y = -t * 1.1 - Math.PI / 2; }
  if (u.tail) u.tail.rotation.y = Math.sin(t * 13) * .6;
  if (u.cones) { const s = 1 + Math.max(0, Math.sin(t * 13)) * .07; u.cones.forEach(c => c.scale.set(s, s, 1 + (s - 1) * 4)); }
}

// Kırılma tarifi: küçük kıymıklar (parçacık havuzu) + büyük parçalar (Rapier cisimleri)
// shards: [renk, adet, boyut, hız, tür]
export const BREAK = {
  cay:      { shards: [['#e8f8ff', 34, .05, 3.6, 'glass'], ['#a81508', 26, .05, 3, 'drop'], ['#d5dde6', 6, .09, 3, 'metal']], splash: '#a81508', chunks: () => [chunk(mesh(G.lathe('ctray', []), chrome(), 0, 0, 0), .4, .03, 'cyl'), ...[0, 1, 2].map(i => chunk(mesh(G.cap(.012, .16, 6), chrome()), .05, .1, 'cyl', (i - 1) * .2, .2))] },
  vazo:     { shards: [['#f6f4ec', 40, .07, 3.6, 'shard'], ['#1d3fa8', 26, .06, 3.8, 'shard'], ['#f0b53a', 12, .04, 4, 'metal']], dust: '#dfe6ff', chunks: () => [0, 1, 2, 3, 4].map(i => chunk(curvedShard(i), .12, .05, 'ball', Math.cos(i * 1.3) * .2, .2 + i * .1)) },
  pasta:    { shards: [['#fff6e6', 40, .08, 3.4, 'blob'], ['#ff9fb8', 26, .07, 3.4, 'blob'], ['#e01e37', 14, .06, 4.2, 'blob']], splat: '#fff1dc', chunks: () => [...[.36, .26, .18].map((r, i) => chunk(group(mesh(G.cyl(r, r, .15, 30), i % 2 ? pastel.pink() : pastel.cream()), mesh(G.tor(r, .025, 8, 30), pastel.cream(), 0, .07, 0, Math.PI / 2)), r, .075, 'cyl', 0, .1 + i * .2)), chunk(at(coupleFigure(), 0, -.05, 0), .04, .05, 'cyl', 0, .8, 3)] },
  akvaryum: { shards: [['#dff6ff', 40, .07, 3.8, 'glass'], ['#8d99ae', 12, .06, 3, 'shard'], ['#3db5ff', 60, .06, 4.4, 'drop']], splash: '#3db5ff', chunks: () => [chunk(fish(1.7), .1, .08, 'ball', 0, .3, 4.5, 'fish')] },
  kupa:     { shards: [['#f0b53a', 26, .06, 4.2, 'metal'], ['#bfeaff', 40, .05, 4.6, 'glass']], sparkle: '#ffe08a', chunks: () => [chunk(mesh(G.lathe('cup', []), gold(), 0, -.4, 0), .22, .3, 'cyl', 0, .4), chunk(mesh(G.cyl(.2, .24, .1, 32), M('#2b1a10', { r: .3 })), .22, .05, 'cyl', 0, .1), ...[0, 1].map(i => chunk(mesh(G.tor(.13, .02, 10, 24, Math.PI * 1.15), gold()), .12, .03, 'ball', i ? .2 : -.2, .5))] },
  hoparlor: { shards: [['#2a2438', 30, .1, 3.4, 'shard'], ['#ffb703', 16, .06, 4, 'metal']], sparkle: '#36f1cd', chunks: () => [chunk(group(mesh(G.lathe('cone', []), M('#3d3552', { r: .8, ds: true })), mesh(G.sph(.055, 16, 10), M('#ffb703', { r: .4 }))), .18, .05, 'ball', .2, .3, 4), chunk(mesh(G.box(.72, .1, .62, .02), M('#2a2438', { r: .6 })), .32, .05, 'box', 0, .1), chunk(mesh(G.box(.1, .7, .6, .02), M('#2a2438', { r: .6 })), .2, .3, 'box', -.3, .4)] },
  burger:   { shards: [['#70c745', 24, .07, 3.2, 'blob'], ['#ffb703', 12, .06, 3, 'blob'], ['#e5383b', 14, .06, 3.6, 'blob']], splat: '#c1121f', chunks: () => burgerLayers().map((l, i) => chunk(l.mesh, .36, Math.max(.02, l.h / 2), 'cyl', 0, l.y + i * .02, 2.6)) },
  kure:     { shards: [['#e6f7ff', 44, .06, 3.8, 'glass'], ['#ffffff', 40, .03, 3, 'snow']], sparkle: '#ffe7a0', chunks: () => miniCity().map(b => { const p = b.position.clone(); b.position.set(0, -.09, 0); return chunk(group(b), .04, .09, 'box', p.x, p.y + .1, 3, null, p.z); }) },
};
const chunk = (m, r, hh, shape, x = 0, y = .1, kick = 2, behavior = null, z = 0) => ({ mesh: group(m), r, hh, shape, x, y, z, kick, behavior });
function curvedShard(i) {
  return mesh(G.custom('cshard' + i, () => new THREE.SphereGeometry(.24, 8, 6, i, 1.0, .9 + (i % 3) * .3, .7)), M('#ffffff', { r: .12, map: Tex.porcelain(), ds: true }), -Math.cos(i) * .0, -.05, 0);
}
export { fish as createFish, glowSprite };
