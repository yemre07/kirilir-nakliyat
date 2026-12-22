// Sonsuz Kaos: parkuru ileride üretir, geride siler. Her 50 metrede tema ve zorluk değişir.
import { buildChunk, BACK_LEN } from './LevelBuilder.js';
import { rng } from './TextureFactory.js';
import { ENDLESS, THEMES } from '../data/levels.js';
import { ITEM_KEYS } from '../data/items.js';

const ORDER = ['lobby', 'terrace', 'museum', 'ballroom'], SEG = 50, LEN = SEG / 3, AHEAD = 72, BEHIND = 24;
export class EndlessDirector {
  constructor(scene, seed, add, remove) { this.scene = scene; this.r = rng(seed); this.add = add; this.remove = remove; this.i = 0; this.z = 0; this.chunks = []; this.last = []; this.segment = 0; this.offset = Math.floor(this.r() * 4); this.eventT = 22; this.seed = seed % 1000; const b = buildChunk('back', {}, this.themeAt(0), BACK_LEN, BACK_LEN, 3, scene); this.chunks.push(b); add(b); }
  themeAt(seg) { return THEMES[ORDER[(seg + this.offset) % 4]]; }
  update(pz) {
    while (this.z > pz - AHEAD) {
      const seg = Math.floor((-this.z + .01) / SEG), tier = seg; let kind = 'start', p = {};
      if (this.i) { const pool = ENDLESS.pool.filter(([k, t]) => t <= tier && !this.last.includes(k)); kind = pool[Math.floor(this.r() * pool.length)][0]; p = { d: tier, two: tier > 3 && this.r() < .5, hard: tier > 5, side: this.r() < .5 ? 1 : -1, power: Math.min(1.5, 1 + tier * .06), wet: tier > 3 && this.r() < .4 }; if (this.r() < .22) p.pkg = [(this.r() < .5 ? 1 : -1) * 4.5, 3 + this.r() * 10]; }
      this.last = [kind, ...this.last].slice(0, 3); const c = buildChunk(kind, p, this.themeAt(seg), this.z, LEN, this.seed + this.i * 7, this.scene); this.chunks.push(c); this.add(c); this.z -= LEN; this.i++;
    }
    while (this.chunks.length && this.chunks[0].z1 > pz + BEHIND) this.remove(this.chunks.shift());
  }
  nextItem(current) { const pool = ITEM_KEYS.filter(k => !current.includes(k)); return (pool.length ? pool : ITEM_KEYS)[Math.floor(this.r() * (pool.length || ITEM_KEYS.length))]; }
  get minZ() { return Math.min(-.5, this.chunks[0].z0 - .5); }
}
