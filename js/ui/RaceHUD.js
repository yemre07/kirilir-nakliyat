// Yarış göstergesi: sıralama, güç yuvası, olay akışı.
import { POWERS, POWER_KEYS } from '../race/powers.js';
const esc = (s) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export class RaceHUD {
  constructor(root) { this.root = root; root.innerHTML = '<ol class="r-board panel"></ol><div class="r-feed"></div><div class="r-slot"><i></i><p><b></b><span></span></p><kbd>F</kbd></div><div class="r-rank"></div>'; const q = (s) => root.querySelector(s); this.$ = { board: q('.r-board'), feed: q('.r-feed'), slot: q('.r-slot'), icon: q('.r-slot i'), name: q('.r-slot b'), tip: q('.r-slot span'), rank: q('.r-rank') }; }
  start() { this.root.hidden = false; this.k = this.s = this.r = null; this.$.feed.innerHTML = ''; }
  stop() { this.root.hidden = true; }
  feed(h) { const d = document.createElement('p'); d.innerHTML = h; this.$.feed.append(d); while (this.$.feed.children.length > 4) this.$.feed.firstChild.remove(); setTimeout(() => d.remove(), 4200); }
  update(h, t, touch) {
    const k = JSON.stringify(h.rows); if (k !== this.k) { this.k = k; this.$.board.innerHTML = h.rows.map((r, i) => `<li class="${r.me ? 'me' : ''}"><b>${i + 1}</b><i style="background:${r.color}"></i><span>${esc(r.name)}</span><em>${r.bomb ? '💣 ' : ''}${r.fin ? '🏁 ' : ''}${r.n}</em></li>`).join(''); }
    const icon = h.spin ? POWERS[POWER_KEYS[Math.floor(t * 14) % POWER_KEYS.length]].icon : h.hold ? POWERS[h.hold].icon : '', s = icon + (h.spin ? 1 : 0); if (s !== this.s) { this.s = s; const P = !h.spin && h.hold ? POWERS[h.hold] : null; this.$.icon.textContent = icon || '?'; this.$.name.textContent = P ? P.name : h.spin ? 'Karışıyor…' : 'Boş'; this.$.tip.textContent = P ? P.tip : h.spin ? '' : 'Mor kutulardan al'; this.$.slot.classList.toggle('has', !!P); }
    touch?.power(icon, h.spin); const r = h.bomb > 0 ? `💣 ${h.bomb.toFixed(1)}` : h.end < 25.01 && h.end > 0 && !h.rows.find(q => q.me)?.fin ? `${h.rank}. · ${Math.ceil(h.end)} sn` : `${h.rank}.`; if (r !== this.r) { this.r = r; this.$.rank.textContent = r; }
  }
}
