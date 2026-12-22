// Ekran yöneticisi: ana menü, bölümler, nasıl oynanır, ayarlar, gardırop, başarımlar, duraklatma, fiş.
import { HUD } from './HUD.js';
import { Notifications } from './Notifications.js';
import { receiptHTML } from './DamageReceipt.js';
import { LEVELS, THEMES } from '../data/levels.js';
import { ITEMS, fmt } from '../data/items.js';
import { COSMETICS } from '../data/cosmetics.js';
import { ACHIEVEMENTS } from '../data/achievements.js';
import { S } from '../core/GameState.js';

const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export class UI {
  constructor(game) {
    this.g = game; this.root = document.getElementById('ui'); this.hud = new HUD(document.getElementById('hud')); this.note = new Notifications(document.getElementById('note')); this.stack = []; this.tab = 'hat';
    this.root.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; game.audio.unlock(); this._do(b.dataset.do, b.dataset.v, b); }); this.root.addEventListener('pointerover', (e) => { const b = e.target.closest('button'); if (b && b !== this._h) game.audio.play('hover'); this._h = b; });
    this.root.addEventListener('input', (e) => { const k = e.target.dataset.set; if (!k) return; game.save.d.settings[k] = +e.target.value; e.target.style.setProperty('--p', (e.target.value - e.target.min) / (e.target.max - e.target.min) * 100 + '%'); game.applySettings(); game.save.save(); }); this.root.addEventListener('change', (e) => { if (e.target.dataset.set === 'sfx') game.audio.play('ding'); });
  }
  ready() { }
  toast(t) { this.note.toast(t); if (this.cur === 'settings') this._render(); }
  hideAll() { this.stack = []; this.cur = null; this.root.innerHTML = ''; this.root.className = ''; }
  show(id, push = false) { if (push && this.cur) this.stack.push(this.cur); else if (!push) this.stack = []; this.cur = id; this._render(true); if (this.g.menu) this.g.menu.view = id === 'wardrobe' ? 'wardrobe' : 'main'; }
  back(fallback) { if (this.stack.length) { this.cur = this.stack.pop(); this.g.audio.play('back'); this._render(true); if (this.g.menu) this.g.menu.view = 'main'; } else fallback?.(); }
  _render(focus) { const sc = this.root.querySelector('.scroll')?.scrollTop || 0; this.root.className = 'on s-' + this.cur; this.root.innerHTML = this['_' + this.cur](); this.root.querySelectorAll('input[type=range]').forEach(i => i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%')); if (!focus) { const e = this.root.querySelector('.scroll'); if (e) e.scrollTop = sc; } else this.root.querySelector('[data-focus]')?.focus({ preventScroll: true }); }
  receipt(r) { this.last = r; this.stack = []; this.cur = 'receipt'; this._render(true); const g = this.g.audio; g.play('print'); this.root.querySelectorAll('.slip li').forEach((_, i) => setTimeout(() => this.cur === 'receipt' && g.play('print', { vol: .5 }), 180 + i * 85)); setTimeout(() => { if (this.cur === 'receipt') g.play(r.net >= 0 ? 'cash' : 'stamp'); }, 1100); }
  _do(a, v, btn) {
    const g = this.g, d = g.save.d; if (!['buy', 'set'].includes(a)) g.audio.play(a === 'back' ? 'back' : 'click');
    if (a === 'open') this.show(v, true); else if (a === 'back') this.back(() => g.state.is(S.PAUSED) ? g.resume() : null); else if (a === 'level') g.startLevel(+v); else if (a === 'play') g.startLevel(this.nextLevel()); else if (a === 'endless') g.startEndless(); else if (a === 'resume') g.resume();
    else if (a === 'restart') g.restart(); else if (a === 'menu') g.toMenu(); else if (a === 'next') g.startLevel(+v); else if (a === 'tab') { this.tab = v; this._render(); } else if (a === 'mute') { d.settings.muted = !d.settings.muted; g.save.save(); g.audio.apply(); this._render(); } else if (a === 'quality') { d.settings.quality = v; g.save.save(); g.applySettings(); this._render(); }
    else if (a === 'assist') { d.settings.assist = +v; g.save.save(); g.applySettings(); this._render(); } else if (a === 'wipe') { if (btn.dataset.sure) { g.save.reset(); g.player.setLook(g.save.d.look); g.applySettings(); this._render(); this.note.toast('Kayıt silindi'); } else { btn.dataset.sure = 1; btn.textContent = 'Emin misin? Tekrar bas'; } }
    else if (a === 'buy') { const it = COSMETICS[this.tab].items.find(i => i.id === v), own = d.owned[this.tab] || (d.owned[this.tab] = []); if (!own.includes(v)) { if (d.money < it.price) { g.audio.play('deny'); this.note.toast(`${fmt(it.price - d.money)} eksik. Biraz daha taşı.`); return; } d.money -= it.price; own.push(v); g.audio.play('buy'); } else g.audio.play('pop'); d.look[this.tab] = v; g.save.save(); g.player.setLook(d.look); this._render(); }
  }
  nextLevel() { const l = this.g.save.d.levels; return (LEVELS.find(x => !l[x.id]) || LEVELS[0]).id; }
  // ————— Ekranlar —————
  _wallet() { const d = this.g.save; return `<div class="wallet"><span class="money">${fmt(d.d.money)}</span><span class="rep"><b>${d.repTitle}</b><i style="--v:${d.d.rep}%"></i>${d.d.prestige ? '<em title="S notu aldın">👑</em>' : ''}</span></div>`; }
  _main() {
    const d = this.g.save.d, n = this.nextLevel(); return `${this._wallet()}<main class="home"><h1 class="logo" aria-label="Kırılır Nakliyat 3D"><span>KIRILIR</span><span>NAKLİYAT</span><em>3D</em></h1><p class="tag">Taşıyoruz. Kısmen.</p><nav>
      <button class="cta" data-do="play" data-focus>OYUNA BAŞLA<small>Bölüm ${n}: ${LEVELS[n - 1].name}</small></button><button data-do="open" data-v="levels">BÖLÜMLER</button><button data-do="endless" class="hot">SONSUZ KAOS${d.endless.dist ? `<small>Rekor ${d.endless.dist} m</small>` : ''}</button>
      <div class="pair"><button data-do="open" data-v="wardrobe">GARDIROP</button><button data-do="open" data-v="ach">BAŞARIMLAR</button></div><div class="pair"><button data-do="open" data-v="how">NASIL OYNANIR?</button><button data-do="open" data-v="settings">AYARLAR</button></div></nav></main>`;
  }
  _page(t, body, cls = '') { return `<div class="page ${cls}"><header><button class="bk" data-do="back" data-focus aria-label="Geri">←</button><h2>${t}</h2></header><div class="scroll">${body}</div></div>`; }
  _levels() {
    const d = this.g.save.d; return this._page('Bölümler', `<div class="cards">${LEVELS.map(l => { const r = d.levels[l.id]; return `<button class="card" data-do="level" data-v="${l.id}" style="--a:${THEMES[l.theme].accent}"><img src="${this.g.assets.cards[l.theme]}" alt=""><div><h3><i>${l.id}</i>${l.name}</h3><p>${l.tag}</p><p class="mt">${l.items.map(i => ITEMS[i].name).join(' · ')}</p><p class="rc">${r ? `En iyi ${fmt(r.net)} · ${mmss(r.time)} · ${'★'.repeat(r.packs)}${'☆'.repeat(3 - r.packs)}` : 'Henüz teslimat yok'}</p></div>${r ? `<b class="g g${r.grade}">${r.grade}</b>` : ''}</button>`; }).join('')}
      <button class="card wide" data-do="endless" style="--a:#ff5a4d"><div><h3>Sonsuz Kaos</h3><p>Her 50 metrede yeni mekân, yeni eşya, yeni pişmanlık.</p><p class="rc">${d.endless.dist ? `Rekor ${d.endless.dist} m · en uzun ${mmss(d.endless.time)} · en çok kırık ${d.endless.broken}` : 'Rekor yok. Henüz.'}</p></div></button></div>`, 'xl');
  }
  _how() {
    return this._page('Nasıl oynanır?', `<div class="how"><section><h3>Kule sola yatıyorsa <kbd>E</kbd>, sağa yatıyorsa <kbd>Q</kbd></h3><p>Tepsiyi kulenin tersine it. Kısa kısa bas; uzun basarsan kule öbür tarafa uçar. Fareyi sağa sola oynatmak ince ayar yapar.</p></section>
      <table><tr><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></td><td>Yürü (yön tuşları da olur)</td></tr><tr><td><kbd>Shift</kbd></td><td>Koş. Hızlıdır, kule bundan nefret eder.</td></tr><tr><td><kbd>Boşluk</kbd></td><td>Zıpla. Kısa bas, kısa zıpla.</td></tr><tr><td><kbd>R</kbd></td><td>Bölümü anında baştan başlat</td></tr><tr><td><kbd>Esc</kbd></td><td>Duraklat</td></tr><tr><td><kbd>M</kbd></td><td>Sesi aç / kapat</td></tr></table>
      <ul><li><b>Ucuz atlatma:</b> Kule 80 dereceye yaklaşırken toparlarsan +1.500 ₺.</li><li><b>5 saniye kuralı:</b> Yere düşüp kırılmayan eşyanın üstüne gidersen geri alırsın.</li><li><b>Uyarıları oku:</b> Kırmızı şerit, ünlem, titreme ve zil, bir şeyin geleceğini söyler.</li><li><b>Altın paketler:</b> Her bölümde üç tane saklıdır.</li></ul></div>`);
  }
  _settings() {
    const s = this.g.save.d.settings, r = (k, l, a, b, st) => `<label><span>${l}</span><input type="range" data-set="${k}" min="${a}" max="${b}" step="${st}" value="${s[k]}"></label>`, seg = (d, cur, o) => `<div class="seg">${o.map(([v, l]) => `<button data-do="${d}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
    return this._page('Ayarlar', `<div class="set">${r('music', 'Müzik', 0, 1, .05)}${r('sfx', 'Efektler', 0, 1, .05)}<label><span>Bütün sesler</span><button class="sm" data-do="mute">${s.muted ? 'Kapalı' : 'Açık'}</button></label>${r('sens', 'Fare hassasiyeti', 0, 2, .1)}${r('shake', 'Kamera sarsıntısı', 0, 1, .1)}<div class="fld"><span>Denge yardımı</span>${seg('assist', s.assist, [[.5, 'Az'], [1, 'Normal'], [2, 'Bol']])}</div><div class="fld"><span>Görüntü kalitesi</span>${seg('quality', s.quality, [['auto', 'Otomatik'], ['low', 'Düşük'], ['medium', 'Orta'], ['high', 'Yüksek'], ['ultra', 'Ultra']])}</div>${this.g.state.is(S.MENU) ? '<label><span>Kayıtlı ilerleme</span><button class="sm danger" data-do="wipe">Her şeyi sil</button></label>' : ''}</div>`);
  }
  _wardrobe() {
    const d = this.g.save.d, c = COSMETICS[this.tab]; return `${this._wallet()}` + this._page('Gardırop', `<div class="seg tabs">${Object.entries(COSMETICS).map(([k, v]) => `<button data-do="tab" data-v="${k}" class="${k === this.tab ? 'on' : ''}">${v.title}</button>`).join('')}</div><div class="shop">${c.items.map(i => { const own = d.owned[this.tab]?.includes(i.id), on = d.look[this.tab] === i.id; return `<button data-do="buy" data-v="${i.id}" class="${on ? 'on' : ''} ${!own && d.money < i.price ? 'poor' : ''}"><b>${i.name}</b><span>${on ? 'Üzerinde' : own ? 'Giy' : fmt(i.price)}</span></button>`; }).join('')}</div><p class="fine">Hiçbiri oynanışı değiştirmez. Moral hariç.</p>`, 'right');
  }
  _ach() { const d = this.g.save.d.ach; return this._page(`Başarımlar <small>${Object.keys(d).length}/${ACHIEVEMENTS.length}</small>`, `<div class="achs">${ACHIEVEMENTS.map(a => `<div class="${d[a.id] ? 'on' : ''}"><i>${a.icon}</i><p><b>${a.name}</b>${a.desc}</p></div>`).join('')}</div>`); }
  _pause() { return `<div class="modal"><h2>Mola</h2><p>Kule havada asılı kaldı. Fizik izinde.</p><nav><button class="cta" data-do="resume" data-focus>DEVAM ET</button><button data-do="restart">BÖLÜMÜ YENİDEN BAŞLAT</button><button data-do="open" data-v="settings">AYARLAR</button><button data-do="menu">ANA MENÜ</button></nav></div>`; }
  _receipt() { const r = this.last, n = r.success && !r.endless && r.def.id < LEVELS.length ? r.def.id + 1 : 0; return `<div class="fis">${receiptHTML(r, this.g.save.d)}<nav>${n ? `<button class="cta" data-do="next" data-v="${n}" data-focus>SONRAKİ BÖLÜM<small>${LEVELS[n - 1].name}</small></button>` : ''}<button ${n ? '' : 'class="cta" data-focus'} data-do="restart">${r.success ? 'TEKRAR TAŞI' : 'TEKRAR DENE'}<small>veya R</small></button><button data-do="menu">ANA MENÜ</button></nav></div>`; }
}
