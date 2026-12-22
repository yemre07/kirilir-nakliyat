// Oyun içi göstergeler. DOM yalnızca değer değişince güncellenir.
import { fmt } from '../data/items.js';
const DEG = 180 / Math.PI, RISK = [[.38, '#3ddc97', 'GÜVENLİ'], [.6, '#ffd23f', 'RİSKLİ'], [.82, '#ff8a1f', 'KRİTİK'], [9, '#ff3b30', 'DEVRİLİYOR!']];
const arc = (a, b, r) => { const p = (t) => { const x = (t - 90) * Math.PI / 180; return `${110 + Math.cos(x) * r} ${108 + Math.sin(x) * r}`; }; return `M${p(a)} A${r} ${r} 0 0 1 ${p(b)}`; };
export class HUD {
  constructor(root) {
    this.root = root; this.v = {}; this.faceVisible = false; this.debug = false; const seg = [[-88, -66, '#ff3b30'], [-65, -45, '#ff8a1f'], [-44, -27, '#ffd23f'], [-26, 26, '#3ddc97'], [27, 44, '#ffd23f'], [45, 65, '#ff8a1f'], [66, 88, '#ff3b30']].map(([a, b, c]) => `<path d="${arc(a, b, 88)}" stroke="${c}"/>`).join('');
    root.innerHTML = `
      <section class="h-lvl panel"><h2 data-k="name"></h2><p data-k="sub"></p><div class="packs" data-k="packs"></div></section>
      <section class="h-mid"><div class="time panel" data-k="time"></div><div class="track panel"><i></i><b data-k="dist"></b></div></section>
      <section class="h-tip panel"><small data-k="tipL">Bahşiş</small><strong data-k="tip"></strong><p><span data-k="items"></span><span data-k="broken" class="brk"></span></p></section>
      <div class="h-combo" data-k="combo"></div>
      <section class="h-face"><div class="cam"></div><div class="panic"><span>PANİK</span><div><i></i></div></div></section>
      <section class="h-bal"><svg viewBox="0 0 220 122"><g fill="none" stroke-width="15" stroke-linecap="butt" class="arc">${seg}</g><g class="needle"><path d="M110 28 L116 108 L104 108 Z"/><circle cx="110" cy="108" r="11"/></g></svg><div class="risk" data-k="risk"></div><kbd class="q">Q</kbd><kbd class="e">E</kbd></section>
      <div class="h-keys panel"><span><kbd>WASD</kbd> Yürü</span><span><kbd>Shift</kbd> Koş</span><span><kbd>Boşluk</kbd> Zıpla</span><span><kbd>Q</kbd><kbd>E</kbd> Dengele</span><span><kbd>R</kbd> Baştan</span></div>
      <div class="h-hint" hidden></div><div class="h-rule" hidden></div><pre class="h-dbg" hidden></pre>`;
    this.$ = {}; root.querySelectorAll('[data-k]').forEach(e => this.$[e.dataset.k] = e); const q = (s) => root.querySelector(s); Object.assign(this.$, { needle: q('.needle'), bal: q('.h-bal'), track: q('.track i'), panicI: q('.panic i'), face: q('.cam'), facebox: q('.h-face'), hint: q('.h-hint'), rule: q('.h-rule'), dbg: q('.h-dbg'), keys: q('.h-keys'), timeP: q('.time'), q: q('.q'), e: q('.e') });
  }
  _t(k, v) { if (this.v[k] !== v) { this.v[k] = v; this.$[k].textContent = v; return true; } }
  start(s, g) { this.v = {}; this.root.hidden = false; this.root.classList.toggle('race', !!s.race); this.root.classList.remove('dim'); this.faceVisible = !g.touch; this._rect = null; this.t = 0; this.tray = g.tower.tray; this._t('name', s.endless ? 'Sonsuz Kaos' : s.def.name); this._t('sub', s.endless ? '' : s.race ? `${g.room.round}. tur` : `Bölüm ${s.def.id}`); this._t('tipL', s.endless ? 'Kazanç' : 'Bahşiş'); this.$.keys.classList.remove('gone'); this.$.hint.hidden = true; this.$.rule.hidden = true; }
  stop() { this.root.hidden = true; this.faceVisible = false; }
  dim() { this.root.classList.add('dim'); this.faceVisible = false; this.$.rule.hidden = true; this.$.hint.hidden = true; }
  hint(h) { const e = this.$.hint; e.innerHTML = h; e.hidden = false; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); this.hintT = 6.5; }
  toggleDebug() { this.debug = !this.debug; this.$.dbg.hidden = !this.debug; }
  faceRect() { if (!this._rect || this._w !== innerWidth || this._h !== innerHeight) { const b = this.$.face.getBoundingClientRect(), n = 5; this._rect = { left: b.left + n, bottom: b.bottom - n, width: b.width - n * 2, height: b.height - n * 2 }; this._w = innerWidth; this._h = innerHeight; } return this._rect; }
  update(dt, d) {
    const { s, stack, risk, panic } = d, sc = s.score, $ = this.$; this.t += dt; if (this.t > 14) $.keys.classList.add('gone');
    const tm = s.endless || s.race ? sc.time : Math.abs(sc.left), over = !s.endless && sc.left < 0; this._t('time', `${over ? '-' : ''}${Math.floor(tm / 60)}:${String(Math.floor(tm % 60)).padStart(2, '0')}`); $.timeP.classList.toggle('low', !s.endless && sc.left < 20);
    this._t('dist', s.endless ? `${Math.floor(d.dist)} m` : `${Math.ceil(d.dist)} m kaldı`); const pr = s.endless ? (d.dist % 50) / 50 : 1 - d.dist / d.total; $.track.style.transform = `scaleX(${Math.max(0, Math.min(1, pr)).toFixed(3)})`;
    if (this._t('tip', fmt(s.endless ? Math.round(sc.dist * 60) + sc.near * 1500 + sc.packages * 2500 : sc.tip))) { $.tip.classList.remove('bump'); void $.tip.offsetWidth; $.tip.classList.add('bump'); }
    this._t('items', `Kulede ${d.count}`); this._t('broken', `Kırık ${sc.broken.length}`); $.broken.classList.toggle('on', sc.broken.length > 0); this._t('combo', s.combo > 1 ? `FELAKET ×${s.combo}` : ''); if (!s.endless) this._t('packs', '★'.repeat(sc.packages) + '☆'.repeat(Math.max(0, sc.packTotal - sc.packages))); else this._t('packs', '');
    const lat = d.count ? stack.nodes[d.count - 1].ax * DEG : 0; $.needle.style.transform = `rotate(${Math.max(-88, Math.min(88, lat)).toFixed(1)}deg)`; const r = RISK.find(x => risk <= x[0]); if (this._t('risk', d.count ? r[2] : 'BOŞ')) { $.bal.style.setProperty('--c', r[1]); $.bal.classList.toggle('crit', risk > .82); } $.q.classList.toggle('on', lat > 24); $.e.classList.toggle('on', lat < -24); d.touch?.hint(lat);
    $.panicI.style.transform = `scaleX(${panic.toFixed(2)})`; $.facebox.classList.toggle('hot', panic > .7);
    if (!$.hint.hidden && (this.hintT -= dt) < 0) $.hint.hidden = true; const l = d.loose.find(e => e.floorTime > .1 && e.owner?.tray === this.tray); $.rule.hidden = !l; if (l) this.$.rule.textContent = `${l.def.name} sağlam! Üstüne git: ${Math.max(0, d.rule - l.floorTime).toFixed(1)} sn`;
    if (this.debug) $.dbg.textContent = `FPS ${d.fps.toFixed(0)}  Kalite ${d.tier}\nÇizim ${d.stats?.calls}  Üçgen ${(d.stats?.tris / 1000 | 0)}k\nCisim ${d.bodies.bodies}  Eğim ${(stack.lean * DEG).toFixed(0)}°  Risk ${risk.toFixed(2)}`;
  }
}
