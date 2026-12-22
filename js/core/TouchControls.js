// Dokunmatik kontroller: solda yüzen çubuk (sonuna kadar itince koşar), sağda zıpla / dengele / güç tuşları.
export const isTouch = () => matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('dokunmatik');
const R = 56;
export class TouchControls {
  constructor(root, input, act) {
    Object.assign(this, { root, x: 0, y: 0, run: false, jump: false, bal: 0, id: null, held: new Map() });
    root.innerHTML = `<div class="t-zone"><div class="t-base"><i></i></div></div><button class="t-pause" aria-label="Duraklat">II</button><div class="t-pad"><button class="t-power" data-b="power" aria-label="Güç kullan"><i></i></button><button class="t-jump" data-b="jump">ZIPLA</button><button class="t-l" data-b="l" aria-label="Sola dengele">◀</button><button class="t-r" data-b="r" aria-label="Sağa dengele">▶</button></div>`;
    const q = (s) => root.querySelector(s), zone = q('.t-zone'), base = this.base = q('.t-base'), nub = this.nub = q('.t-base i'); this.btn = { l: q('.t-l'), r: q('.t-r'), power: q('.t-power') };
    zone.addEventListener('pointerdown', e => { if (this.id !== null) return; this.id = e.pointerId; zone.setPointerCapture?.(e.pointerId); const b = zone.getBoundingClientRect(); this.ox = e.clientX; this.oy = e.clientY; base.style.left = e.clientX - b.left + 'px'; base.style.top = e.clientY - b.top + 'px'; base.classList.add('on'); this._move(e); });
    zone.addEventListener('pointermove', e => { if (e.pointerId === this.id) this._move(e); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(ev, e => { if (e.pointerId === this.id) this._end(); });
    const upd = () => { const h = [...this.held.values()]; this.jump = h.includes('jump'); this.bal = (h.includes('r') ? 1 : 0) - (h.includes('l') ? 1 : 0); root.querySelectorAll('[data-b]').forEach(b => b.classList.toggle('down', h.includes(b.dataset.b))); }; this._upd = upd;
    for (const b of root.querySelectorAll('[data-b]')) { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); this.held.set(e.pointerId, b.dataset.b); if (b.dataset.b === 'jump') input.jumpQ = true; if (b.dataset.b === 'power') act.power(); navigator.vibrate?.(8); upd(); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, e => { this.held.delete(e.pointerId); upd(); }); }
    q('.t-pause').addEventListener('click', act.pause); for (const ev of ['contextmenu', 'touchstart', 'touchmove']) root.addEventListener(ev, e => { if (e.cancelable && !e.target.closest('.t-pause')) e.preventDefault(); }, { passive: false });
  }
  _move(e) { let dx = (e.clientX - this.ox) / R, dy = (e.clientY - this.oy) / R; const l = Math.hypot(dx, dy), c = Math.min(1, l); if (l > 0) { dx /= l; dy /= l; } const v = c < .16 ? 0 : Math.min(1, (c - .16) / .6); this.x = dx * v; this.y = dy * v; this.run = l > .97; this.nub.style.transform = `translate(${dx * c * R}px,${dy * c * R}px)`; this.base.classList.toggle('run', this.run); }
  _end() { this.id = null; this.x = this.y = 0; this.run = false; this.nub.style.transform = ''; this.base.classList.remove('on', 'run'); this.base.style.left = this.base.style.top = ''; }
  reset() { this._end(); this.held.clear(); this._upd(); }
  show(on, race) { this.root.hidden = !on; this.root.classList.toggle('race', !!race); }
  hint(lat) { this.btn.r.classList.toggle('need', lat < -24); this.btn.l.classList.toggle('need', lat > 24); }
  power(icon, spin) { if (this._i === icon + spin) return; this._i = icon + spin; this.btn.power.firstChild.textContent = icon; this.btn.power.classList.toggle('has', !!icon && !spin); }
}
// Klavye ipuçlarını dokunmatik karşılıklarına çevir
export const touchText = (h) => h.replace('<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', '<kbd>Sol çubuk</kbd>').replace('<kbd>Q</kbd> / <kbd>E</kbd>', '<kbd>◀</kbd> / <kbd>▶</kbd>').replaceAll('<kbd>Boşluk</kbd>', '<kbd>ZIPLA</kbd>').replace('<kbd>Shift</kbd>', 'Çubuğu <b>sonuna kadar itmek</b>').replace(' Fare ince ayar yapar.', '');
