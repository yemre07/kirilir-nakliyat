// FPS'i izler; düşerse kaliteyi kademeli azaltır, uzun süre iyiyse geri yükseltir.
const TIERS = [ // dpr, gölge, bloom, msaa, parçacık
  { name: 'Düşük', dpr: .75, shadow: 1024, bloom: false, particles: .45 }, { name: 'Orta', dpr: 1, shadow: 1024, bloom: true, particles: .7 },
  { name: 'Yüksek', dpr: 1.35, shadow: 2048, bloom: true, particles: 1 }, { name: 'Ultra', dpr: 2, shadow: 4096, bloom: true, particles: 1.2 } ];
export class PerformanceManager {
  constructor(apply) { this.apply = apply; this.mode = 'auto'; this.tier = 2; this.acc = 0; this.n = 0; this.fps = 60; this.good = 0; this.bad = 0; this.cool = 3; this.ups = 0; }
  setMode(m) { this.mode = m; const i = { low: 0, medium: 1, high: 2, ultra: 3 }[m]; this.tier = i ?? (matchMedia('(pointer:coarse)').matches ? 1 : 2); this.bad = this.good = 0; this.cool = 3; this.apply(TIERS[this.tier]); }
  frame(dt) {
    if (dt > .5) return; this.acc += dt; this.n++; if (this.acc < .5) return; this.fps = this.n / this.acc; this.acc = 0; this.n = 0; if (this.mode !== 'auto') return; if (this.cool > 0) { this.cool -= .5; return; }
    this.bad = this.fps < 48 ? this.bad + 1 : 0; this.good = this.fps > 57 ? this.good + 1 : 0;
    if (this.bad >= 4 && this.tier > 0) this._set(this.tier - 1); else if (this.good >= 50 && this.tier < 2 && this.ups < 2) { this.ups++; this._set(this.tier + 1); }
  }
  _set(t) { this.tier = t; this.bad = this.good = 0; this.cool = 3; this.apply(TIERS[t]); }
  get info() { return TIERS[this.tier]; }
}
