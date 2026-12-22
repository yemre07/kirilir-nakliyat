// Ekran ortası duyurular, felaket bantları, müdür mesajları, başarımlar.
const el = (c, h) => { const d = document.createElement('div'); d.className = c; d.innerHTML = h; return d; };
export class Notifications {
  constructor(root) { this.root = root; this.center = el('n-center', ''); this.dis = el('n-dis', ''); this.side = el('n-side', ''); root.append(this.center, this.dis, this.side); this.tasks = new Set(); }
  _show(host, node, ms, max = 3) { host.append(node); while (host.children.length > max) host.firstChild.remove(); const t = setTimeout(() => { node.classList.add('out'); setTimeout(() => node.remove(), 350); this.tasks.delete(t); }, ms); this.tasks.add(t); }
  big(t, sub = '', kind = 'good') { this.center.innerHTML = ''; this.side.querySelectorAll('.boss:not(.ach)').forEach(n => n.remove()); this._show(this.center, el('big ' + kind, `<b>${t}</b>${sub ? `<span>${sub}</span>` : ''}`), 2400, 1); }
  nearMiss(v) { this.center.innerHTML = ''; this._show(this.center, el('big near', `<b>UCUZ ATLATMA!</b><span>+${v.toLocaleString('tr-TR')} ₺</span>`), 1700, 1); }
  combo(n) { this.center.innerHTML = ''; this._show(this.center, el('big combo', `<b>ZİNCİRLEME FELAKET!</b><span>${n} EŞYA GİTTİ!</span>`), 2100, 1); }
  disaster(t) { this._show(this.dis, el('dis', t), 2600, 3); }
  boss(t) { this._show(this.side, el('boss', `<i>☎</i><p>${t}</p>`), 4200, 2); }
  toast(t) { this._show(this.side, el('boss toast', `<p>${t}</p>`), 1500, 3); }
  achievement(a) { this._show(this.side, el('boss ach', `<i>${a.icon}</i><p><small>Başarım açıldı</small><b>${a.name}</b></p>`), 4500, 3); }
  clear() { this.tasks.forEach(clearTimeout); this.tasks.clear(); this.center.innerHTML = this.dis.innerHTML = this.side.innerHTML = ''; }
}
