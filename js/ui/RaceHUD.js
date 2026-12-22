// Yarış göstergesi: tur bilgisi, canlı puan tablosu, kartlar, hedef seçim şeridi, tur tanıtımı, kart ve puan animasyonları.
import { POWERS, RARITY } from '../race/powers.js';
import { ITEM_ICON, MODS } from '../race/rounds.js';
import { ITEMS } from '../data/items.js';
import { avatar } from './avatar.js';
const esc = (s) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const FX = { shield: '🫧', refl: '↩️', hide: '🥷', turbo: '☕', rev: '🙃', slow: '🩹', ins: '🛡️' };
const ASK = { takas: ['Kiminle yer değiştirmek istiyorsun?', 'YER DEĞİŞTİRMEYİ ONAYLA'], kolitakas: ['Kiminle tepsi değiştireceksin?', 'TAKASI ONAYLA'], bahsis: ['Kimin cebini gözlüyorsun?', 'TAKİBE AL'], koli: ['Koli kime gidiyor?', 'KOLİYİ YAPIŞTIR'], tavuk: ['Tavuk kimi kovalasın?', 'TAVUĞU SAL'] };
export const cardFace = (p, o = '') => { const P = POWERS[p]; return `<i class="cf r${P.rare} ${o}" style="--k:${P.c}"><span>${P.icon}</span></i>`; };
export class RaceHUD {
  constructor(root) {
    this.root = root; root.innerHTML = `<section class="r-info panel"><div class="r-top"><b></b><span class="pips"></span></div><h2></h2><p class="r-stage"></p><p class="r-goal"></p><div class="r-ord"></div><div class="r-fx"></div></section><ol class="r-board panel"></ol><div class="r-feed"></div>
      <div class="r-cards"><div class="r-tip"></div><div class="r-hand"></div></div><div class="r-rank"></div><div class="r-wind" hidden></div><div class="r-pts"></div><div class="r-cut"></div><div class="r-sel" hidden></div><div class="r-intro" hidden></div><div class="r-net" hidden>Bağlantı zayıf…</div>`;
    this.$ = Object.fromEntries(['info', 'top', 'stage', 'goal', 'ord', 'fx', 'board', 'feed', 'cards', 'tip', 'hand', 'rank', 'wind', 'pts', 'cut', 'sel', 'intro', 'net'].map(k => [k, root.querySelector('.r-' + k)])); this.$.no = root.querySelector('.r-top b'); this.$.pips = root.querySelector('.pips'); this.$.name = root.querySelector('.r-info h2');
    root.addEventListener('pointerdown', e => { const b = e.target.closest('[data-a]'), r = this.race; if (!b || !r) return; e.preventDefault(); e.stopPropagation(); const a = b.dataset.a; if (a === 't') r.pick(+b.dataset.v); else if (a === 'ok') r.fire(); else if (a === 'x') r.cancel(); else if (a === 'slot') { if (r.sel) r.cancel(); r.swap(+b.dataset.v); } });
  }
  start(race, total) {
    this.root.hidden = false; this.race = race; this.v = {}; const n = race.cfg.round; this.$.no.textContent = `TUR ${n}/${total}`; this.$.pips.innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < n - 1 ? 'd' : i === n - 1 ? 'n' : ''}"></i>`).join(''); this.$.pips.title = `${total - n} tur kaldı`; this.$.name.textContent = race.spec.name;
    for (const k of ['feed', 'pts', 'cut', 'ord', 'fx', 'board', 'hand']) this.$[k].innerHTML = ''; this.$.sel.hidden = this.$.wind.hidden = this.$.net.hidden = true; document.body.classList.add('racing');
  }
  stop() { this.root.hidden = true; this.race = null; this.introOff(); document.body.classList.remove('racing'); }
  // ——— Tur tanıtımı ———
  intro(race) {
    const S = race.spec, m = MODS[race.cfg.mod], left = 10 - race.cfg.round, e = this.$.intro; e.hidden = false; e.classList.remove('out');
    e.innerHTML = `<div class="ic"><div class="ic-no"><small>TUR</small><b>${race.cfg.round}</b><small>${left ? `${left} tur kaldı` : 'Son tur!'}</small></div><div class="ic-b"><h2><i>${S.icon}</i>${S.name}</h2><p class="gl">${S.goal}</p><ol>${S.stages.map(s => `<li>${s[1]}</li>`).join('')}</ol><ul>${S.tips.map(t => `<li>${t}</li>`).join('')}</ul>${m.id === 'yok' ? '' : `<p class="m">${m.icon} <b>${m.name}</b> ${m.tip}</p>`}</div></div><div class="ic-p">${race.racers.map(r => `<span style="--c:${r.color}">${avatar(r.look, r.color)}<b>${esc(r.me ? 'Sen' : r.name)}</b></span>`).join('')}</div>`;
  }
  introOff() { const e = this.$.intro; if (e.hidden || e.classList.contains('out')) return; e.classList.add('out'); setTimeout(() => { if (e.classList.contains('out')) e.hidden = true; }, 350); }
  // ——— Akış ve animasyonlar ———
  feed(h) { const d = document.createElement('p'); d.innerHTML = h; this.$.feed.append(d); while (this.$.feed.children.length > 4) this.$.feed.firstChild.remove(); setTimeout(() => d.remove(), 4200); }
  _pop(host, cls, html, ms, max) { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; host.append(d); while (host.children.length > max) host.firstChild.remove(); setTimeout(() => d.remove(), ms); return d; }
  points(r, v, why) {
    if (!r.me) { const li = this.$.board.querySelector(`[data-id="${r.id}"] u`); if (li) { li.textContent = (v > 0 ? '+' : '') + v; li.className = v > 0 ? 'up' : 'dn'; void li.offsetWidth; li.classList.add('go'); } return; }
    const n = performance.now(), L = this.last; if (L && L.why === why && n - L.t < 800 && L.d.isConnected && (L.v > 0) === (v > 0)) { L.v += v; L.t = n; L.d.firstChild.textContent = (L.v > 0 ? '+' : '') + L.v; return; } const d = this._pop(this.$.pts, 'pt ' + (v > 0 ? 'up' : 'dn'), `<b>${v > 0 ? '+' : ''}${v}</b><span>${why}</span>`, 1900, 4); this.last = { why, v, t: n, d };
  }
  // Kim kime ne yaptı: iki portre, arada kart. Yer değiştirmede portreler gerçekten yer değiştirir.
  cut(e, f, t, warn) {
    const mine = f.me || t?.me, now = performance.now(); if (!mine && now < (this.cutT || 0)) return; if (mine) this.cutT = now + 1700;
    const P = POWERS[e.p], hid = e.hid && !f.me, face = (r, x) => `<span class="${x}">${x === 'a' && hid ? '<i class="hid">🥷</i>' : avatar(r.look, r.color)}<b>${x === 'a' && hid ? 'Birisi' : esc(r.me ? 'Sen' : r.name)}</b></span>`, end = !t ? '' : e.blk && !e.ref ? 'KALKAN TUTTU!' : e.ref ? (e.blk ? 'İADE EDİLDİ, İPTAL!' : 'İADE EDİLDİ!') : '';
    this._pop(this.$.cut, `cut ${t ? '' : 'solo'} ${['takas', 'kolitakas'].includes(e.p) && !e.blk ? 'swap' : ''} ${e.blk ? 'blk' : ''} ${e.ref ? 'ref' : ''} ${warn ? 'warn' : ''}`, `${face(f, 'a')}${cardFace(e.p)}${t ? face(t, 'b') : ''}<em>${end || (warn ? `${warn[0]} <small>${warn[1]}</small>` : P.name)}</em>`, warn ? 2300 : 1700, 1);
  }
  gotCard(p) { const P = POWERS[p]; this.$.tip.innerHTML = `<b>${P.name}</b> <small>${RARITY[P.rare]}</small><p>${P.tip}</p>`; this.$.tip.classList.remove('on'); void this.$.tip.offsetWidth; this.$.tip.classList.add('on'); this.v.act = null; this.tipT = performance.now() + 4500; }
  _set(k, val, fn) { if (this.v[k] === val) return false; this.v[k] = val; fn(val); return true; }
  update(h, t, touch, weak) {
    const $ = this.$, me = h.rows.find(r => r.me); this._set('weak', !!weak, v => $.net.hidden = !v); this._set('stage', h.stage, i => { $.stage.innerHTML = h.stages.map((s, j) => `<i class="${j < i ? 'd' : j === i ? 'n' : ''}"></i>`).join('') + `<span>${h.stages[i][1]}</span>`; });
    this._set('goal', h.info || '', v => $.goal.textContent = v); this._set('ord', h.order ? h.order.join() : null, v => $.ord.innerHTML = v === null ? '' : h.order.length ? '<b>Fiş:</b> ' + h.order.map(k => `<span title="${ITEMS[k].name}">${ITEM_ICON[k]}</span>`).join('') : '<b>Fiş tamam!</b> Teslimata koş.'); this._set('fx', h.fx.join(), () => $.fx.innerHTML = h.fx.map(k => `<i class="${k === 'rev' || k === 'slow' ? 'bad' : ''}">${FX[k]}</i>`).join(''));
    // Puan tablosu: satırlar sabit kalır, yalnızca yerleri kayar
    if (this.v.ids !== h.rows.map(r => r.id).sort().join()) { this.v.ids = h.rows.map(r => r.id).sort().join(); $.board.innerHTML = h.rows.map(r => { const q = this.race.byId.get(r.id); return `<li data-id="${r.id}" class="${r.me ? 'me' : ''}" style="--c:${r.color}"><b></b>${avatar(q.look, r.color)}<span>${esc(r.name)}</span><small></small><em></em><u></u></li>`; }).join(''); $.board.style.setProperty('--n', h.rows.length); this.v.rows = null; }
    this._set('rows', JSON.stringify(h.rows), () => h.rows.forEach((r, i) => { const li = $.board.querySelector(`[data-id="${r.id}"]`), T = (q, v) => { const e = li.querySelector(q); if (e.textContent !== String(v)) e.textContent = v; }; li.style.setProperty('--i', i); T('b', i + 1); T('em', r.total); T('small', `${r.lag ? '📶 ' : ''}${r.mate ? '🤝' : ''}${r.bomb ? '💣' : ''}${r.place ? `🏁${r.place}.` : `📦${r.n}`}`); li.classList.toggle('fin', !!r.place); }));
    // Kartlar
    this._set('hand', JSON.stringify([h.cards, h.slot, h.pend]), () => { $.hand.innerHTML = [0, 1].map(i => { const c = h.cards[i]; return `<button data-a="slot" data-v="${i}" class="${c ? 'has' : ''} ${c && i === h.slot ? 'on' : ''}" aria-label="${c ? POWERS[c.p].name : 'Boş kart yuvası'}">${c ? cardFace(c.p) : '<i class="cf empty">?</i>'}<kbd>${i + 1}</kbd></button>`; }).join('') + (h.cards.length ? '<kbd class="f">F</kbd>' : ''); });
    const c = h.cards[h.slot]; if (performance.now() > (this.tipT || 0)) this._set('act', c ? c.uid : 0, () => { $.tip.classList.toggle('on', !!c); if (c) $.tip.innerHTML = `<b>${POWERS[c.p].name}</b><p>${POWERS[c.p].tip}</p>`; }); touch?.power(c ? POWERS[c.p].icon : '', h.pend);
    this._set('rank', h.fin ? '' : h.bomb > 0 && !this.race.spec.hot ? `💣 ${h.bomb.toFixed(1)}` : h.bomb > 0 ? '💣 SENDE' : h.end < 41 && h.end > 0 ? `${h.rank}. · ${Math.ceil(h.end)} sn` : `${h.rank}.`, v => $.rank.innerHTML = /^\d+\.$/.test(v) ? `${v}<small>parkurda</small>` : v);
    this._set('wind', h.wind ? h.wind.d * (h.wind.on ? 2 : 1) : 0, v => { $.wind.hidden = !v; $.wind.className = 'r-wind ' + (v > 0 ? 'R' : 'L') + (Math.abs(v) > 1 ? ' on' : ''); $.wind.textContent = v > 0 ? '💨 ➤ ➤ ➤' : '⮜ ⮜ ⮜ 💨'; });
    this._sel(h);
  }
  // ——— Hedef seçimi ———
  _sel(h) {
    const e = this.$.sel, S = h.sel; if (!S) { if (!e.hidden) { e.hidden = true; this.v.sel = null; } return; } const P = POWERS[S.p], T = h.targets, k = JSON.stringify([S.uid, S.to, T.map(t => [t.id, t.why, t.rank]), h.rank]), A = ASK[S.p] || ['Kime kullanacaksın?', 'ONAYLA'];
    if (this.v.sel !== k) {
      const fresh = e.hidden; this.v.sel = k; e.hidden = false; e.style.setProperty('--k', P.c); const t = T.find(q => q.id === S.to);
      e.innerHTML = `<header>${cardFace(S.p)}<div><h3>${A[0]}</h3><p>${P.tip}</p></div><button data-a="x" aria-label="Vazgeç">✕</button></header><div class="tl">${T.map((q, i) => `<button data-a="t" data-v="${i}" class="${q.id === S.to ? 'on' : ''} ${q.why ? 'no' : ''}" style="--c:${q.color}" aria-pressed="${q.id === S.to}"><kbd>${i + 1}</kbd>${avatar(q.look, q.color)}<b>${esc(q.name)}</b><small>${q.why ? q.why : `${q.rank}. sırada`}</small><small class="d"></small></button>`).join('')}</div>
        <footer><p>${t ? (S.p === 'takas' ? `<b>Sen</b> ${h.rank}. sıra, <span class="m0"></span> ⇄ <b style="color:${t.color}">${esc(t.name)}</b> ${t.rank}. sıra, <span class="m1"></span>` : `<b style="color:${t.color}">${esc(t.name)}</b>: ${P.short}`) : '<kbd>1</kbd>-<kbd>4</kbd> ile ya da dokunarak hedef seç'}</p><button data-a="ok" ${t ? '' : 'disabled'}>${A[1]} <kbd>F</kbd></button></footer>`; e.classList.toggle('in', fresh);
    }
    const D = e.querySelectorAll('.tl .d'); T.forEach((q, i) => { const x = `${q.left} m kaldı · 📦${q.items}`; if (D[i] && D[i].textContent !== x) D[i].textContent = x; }); const m0 = e.querySelector('.m0'); if (m0) { m0.textContent = `${h.meLeft} m kaldı`; e.querySelector('.m1').textContent = `${T.find(q => q.id === S.to)?.left ?? 0} m kaldı`; }
  }
}
