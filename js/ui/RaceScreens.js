// Çok oyunculu ekranlar: giriş, lobi, mola, tur sonucu, final kürsüsü, yeniden bağlanma. UI sınıfına karıştırılır.
import { POWERS, COLORS, RARITY, MAX_PLAYERS } from '../race/powers.js';
import { WHY, ROUND_COUNT } from '../race/Match.js';
import { ROUNDS } from '../race/rounds.js';
import { cleanName } from '../race/Room.js';
import { cardFace } from './RaceHUD.js';
import { avatar } from './avatar.js';
const esc = (s) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), sgn = (v) => (v > 0 ? '+' : '') + v;
const seg = (act, cur, list) => `<div class="seg">${list.map(([v, l]) => `<button data-do="${act}" data-v="${v}" class="${cur === v ? 'on' : ''}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
export const raceScreens = {
  _mp() {
    const g = this.g, b = this.busy, n = this.soloN || 4; return this._page('Nakliye Savaşları', `<div class="mp"><label class="nm"><span class="me-av">${avatar(g.save.d.look, COLORS[0])}<span>Adın</span></span><input id="mp-name" maxlength="14" autocomplete="off" value="${esc(g.save.d.name || '')}" placeholder="Kurye"></label>
      <div class="mp2"><section><h3>Arkadaşlarınla</h3><button class="big1" data-do="mp-create" ${b ? 'disabled' : ''}>ODA KUR</button><div class="jn"><input id="mp-code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KOD" aria-label="Oda kodu" value="${esc(this.code || '')}"><button data-do="mp-join" ${b ? 'disabled' : ''}>KATIL</button></div></section><section><h3>Tek başına</h3><button class="big1 alt" data-do="mp-solo" ${b ? 'disabled' : ''}>BOTLARLA OYNA</button><div class="fld"><span>Rakip</span>${seg('mp-solon', n, [[1, '1'], [2, '2'], [3, '3'], [4, '4']])}</div></section></div>
      <p class="st ${this.err ? 'bad' : ''}" role="status">${esc(b || this.err || '')}</p>
      <h3 class="hh">10 tur, 10 ayrı oyun</h3><ol class="rl">${ROUNDS.map(r => `<li><i>${r.icon}</i><p><b>${r.name}</b>${r.goal}</p></li>`).join('')}</ol>
      <h3 class="hh">Kartlar</h3><div class="pw">${Object.entries(POWERS).map(([k, p]) => `<div>${cardFace(k)}<p><b>${p.name}</b><small>${RARITY[p.rare]} · maçta ${p.max} kez${p.tg ? ' · hedef seçilir' : ''}</small>${p.tip}</p></div>`).join('')}</div>
      <p class="fine">Teslimat 100 (boş tepsiyle 30), sağlam eşya 25, ilk dört sıra 60 / 40 / 25 / 10 puan. 10 turun toplamı en yüksek olan kazanır.</p></div>`);
  },
  _room() {
    const r = this.g.room, H = r.humans().length, bots = r.size - H, me = r.players.find(p => p.id === r.me), wait = r.humans().filter(p => p.id !== 0 && !p.ready); let left = bots;
    const slot = (i) => { const p = r.players.find(q => q.id === i); if (p) { const host = i === 0, st = !p.on ? ['off', 'Bağlantı koptu'] : host ? ['ok', 'Oda sahibi'] : p.ready ? ['ok', 'Hazır'] : ['', 'Hazır değil']; return `<li class="on ${st[0]} ${i === r.me ? 'me' : ''}" style="--c:${COLORS[i]}">${avatar(p.look, COLORS[i])}<b>${esc(p.name)}${i === r.me ? ' <small>(sen)</small>' : ''}</b><em>${st[1]}</em>${r.online && p.on && p.q < 2 ? `<span class="sig">📶 ${p.q ? 'yavaş' : 'zayıf'}</span>` : ''}</li>`; } if (left > 0) { left--; return `<li class="bot" style="--c:${COLORS[i]}"><i>🤖</i><b>Bot</b><em>Maçta katılır</em></li>`; } return `<li class="empty" style="--c:${COLORS[i]}"><i>+</i><b>Boş yer</b><em>Kodu paylaş</em></li>`; };
    const why = r.inMatch ? 'Maç sürüyor.' : r.size < 2 ? 'En az 2 kişi gerekir. Arkadaşını çağır ya da bot ekle.' : wait.length ? `Bekleniyor: ${wait.map(p => esc(p.name)).join(', ')}` : '';
    return this._page(`Oda <small>${H}/${MAX_PLAYERS}</small>`, `<div class="mp lobby"><div class="code"><span>Oda kodu</span><b>${esc(r.code || '')}</b><button data-do="mp-copy">LİNKİ KOPYALA</button></div><ul class="pl">${[0, 1, 2, 3, 4].map(slot).join('')}</ul>
      ${r.host ? `<div class="nm"><span>Bot sayısı</span>${seg('mp-bots', r.botN, [0, 1, 2, 3, 4].map(n => [n, String(n)]))}</div><button class="big1" data-do="mp-start" data-focus ${r.canStart ? '' : 'disabled'}>10 TURLUK MAÇI BAŞLAT</button><p class="st">${why || `${r.size} kurye hazır.`}</p>` : r.inMatch ? '<p class="st">Maç sürüyor. Sıradaki turda puanınla birlikte geri gireceksin.</p>' : `<button class="big1 ${me?.ready ? 'rdy' : ''}" data-do="mp-ready" data-focus>${me?.ready ? '✓ HAZIRSIN' : 'HAZIRIM'}</button><p class="st">${me?.ready ? 'Oda sahibi maçı başlatacak.' : 'Hazır olunca düğmeye bas.'}</p>`}<button class="lv" data-do="mp-leave">Odadan çık</button></div>`);
  },
  _relink() { return `<div class="modal relink"><h2>Bağlantı koptu</h2><p>Yerin ve puanın saklanıyor. Yeniden bağlanılıyor… <b class="try"></b></p><nav><button data-do="mp-leave">VAZGEÇ</button></nav></div>`; },
  relink(i) { const e = this.root.querySelector('.try'); if (e) e.textContent = `${i}/6`; },
  _racepause() { return `<div class="modal"><h2>Mola yok!</h2><p>Yarış arkada devam ediyor.</p><nav><button class="cta" data-do="resume" data-focus>DEVAM ET</button><button data-do="open" data-v="settings">AYARLAR</button><button data-do="mp-leave">MAÇTAN ÇIK</button></nav></div>`; },
  // ——— Tur sonucu: satırlar eski sıradan yenisine kayar ———
  _raceres() {
    const r = this.g.room, R = this.res, T = R.table, nx = ROUNDS[R.round], best = [...T].sort((a, b) => b.pts - a.pts)[0], me = T.find(x => x.id === r.me);
    return `<div class="res rr"><header><div><p class="kk">Tur ${R.round}/${ROUND_COUNT} bitti · ${ROUND_COUNT - R.round ? `${ROUND_COUNT - R.round} tur kaldı` : 'maç tamam'}</p><h2>${best.id === r.me ? 'Turu sen kazandın!' : `Turun yıldızı: ${esc(best.name)}`}</h2></div>${me ? `<b class="mine">${sgn(me.pts)}</b>` : ''}</header>
      <ol style="--n:${T.length}">${T.map(x => { const d = x.prev - x.rank; return `<li class="${x.id === r.me ? 'me' : ''} ${x.on ? '' : 'off'}" style="--c:${COLORS[x.id]};--d:${x.prev - x.rank}"><b class="rk">${x.rank}</b>${avatar(x.look, COLORS[x.id])}<div class="nmx"><b>${esc(x.name)}</b><small>${!x.on ? 'Bağlantı koptu' : x.place ? `${x.place}. bitirdi · 📦${x.items}` : 'Bitiremedi'}</small></div><p class="ln">${Object.entries(x.lines).map(([k, v]) => `<span class="${v < 0 ? 'neg' : ''}">${WHY[k]} ${sgn(v)}</span>`).join('') || '<span>Puan yok</span>'}</p><b class="pt">${sgn(x.pts)}</b><b class="tt">${x.total}</b><i class="mv ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '▲' + d : d < 0 ? '▼' + -d : '•'}</i></li>`; }).join('')}</ol>
      <footer>${nx && !R.last ? `<div class="nx"><i>${nx.icon}</i><p><small>Sıradaki tur</small><b>${nx.name}</b></p></div>` : '<div class="nx"><i>👑</i><p><small>Sırada</small><b>Kürsü</b></p></div>'}<div class="rdb"></div></footer></div>`;
  },
  readyBar() {
    const e = this.root.querySelector('.rdb'), r = this.g.room; if (!e) return; const s = Math.max(0, Math.ceil((r.nextAt - Date.now()) / 1000)), H = r.humans(), n = H.filter(p => p.ready).length, k = [r.iAmReady, n, H.length].join(); if (this._rk !== k || !e.firstChild) { this._rk = k; e.innerHTML = `<button class="big1 ${r.iAmReady ? 'rdy' : ''}" data-do="mp-ready">${r.iAmReady ? '✓ HAZIR' : 'DEVAM'} <small class="sec"></small></button>${H.length > 1 ? `<small>${n}/${H.length} hazır</small>` : ''}`; } const q = e.querySelector('.sec'); if (q) q.textContent = s ? `${s} sn` : '';
  },
  // ——— Final kürsüsü ———
  _final() {
    const r = this.g.room, R = this.res, T = R.table, w = T[0], pod = [T[1], T[0], T[2]].filter(Boolean), max = Math.max(1, ...T.flatMap(x => x.hist)), n = Math.max(1, ...T.map(x => x.hist.length));
    return `<div class="conf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--t:${2.6 + (i % 5) * .5}s;--w:${-(i * .43) % 4}s;background:${COLORS[i % 5]}"></i>`).join('')}</div><div class="res fin"><p class="kk">${R.hostLeft ? 'Oda sahibi ayrıldı. Son puan durumu:' : R.early ? `Maç ${R.round}. turda bitti` : '10 tur bitti'}</p><h2>${w.id === this.meId() ? 'ŞAMPİYON SENSİN!' : `Şampiyon: ${esc(w.name)}`}</h2>
      <div class="pod">${pod.map(x => `<div class="p${x.rank}" style="--c:${COLORS[x.id]}">${x.rank === 1 ? '<i class="crown">👑</i>' : ''}${avatar(x.look, COLORS[x.id])}<b>${esc(x.name)}</b><div class="st0"><span>${x.rank}</span><em>${x.total} puan</em></div></div>`).join('')}</div>
      <div class="htw"><table class="ht"><tr><th></th><th>Kurye</th>${Array.from({ length: n }, (_, i) => `<th title="${ROUNDS[i].name}">${ROUNDS[i].icon}</th>`).join('')}<th>Toplam</th></tr>${T.map(x => `<tr class="${x.id === this.meId() ? 'me' : ''}"><td>${x.rank}</td><td><i style="background:${COLORS[x.id]}"></i>${esc(x.name)}${x.on ? '' : ' 📶'}</td>${Array.from({ length: n }, (_, i) => `<td style="--v:${Math.max(0, (x.hist[i] || 0) / max).toFixed(2)}" class="h">${x.hist[i] ?? '-'}</td>`).join('')}<td><b>${x.total}</b></td></tr>`).join('')}</table></div>
      <nav>${!r.active ? '' : r.online ? '<button class="cta" data-do="mp-room" data-focus>LOBİYE DÖN<small>Yeni maç için hazır ver</small></button>' : '<button class="cta" data-do="mp-again" data-focus>YENİ MAÇ</button>'}<button data-do="mp-leave">ANA MENÜ</button></nav></div>`;
  },
  meId() { return this.g.room.active ? this.g.room.me : this._lastMe ?? 0; },
  async _mpdo(a, v) {
    const g = this.g, r = g.room, nm = this.root.querySelector('#mp-name'), cd = this.root.querySelector('#mp-code'); if (nm) { g.save.d.name = cleanName(nm.value); g.save.save(); } if (cd) this.code = cd.value.toUpperCase();
    const run = async (t, f) => { this.busy = t; this.err = ''; this._render(); try { await f(); this.busy = ''; if (this.cur === 'mp') this.show('room'); else r.leave(); } catch (e) { this.busy = ''; this.err = e.message; g.audio.play('deny'); if (this.cur === 'mp') this._render(); } };
    if (a === 'mp-solo') { g.goFull(); r.solo(this.soloN || 4); } else if (a === 'mp-solon') { this.soloN = +v; this._render(); } else if (a === 'mp-again') { g.goFull(); r.start(); } else if (a === 'mp-create') await run('Oda açılıyor…', () => { r.botN = 0; return r.create(); }); else if (a === 'mp-join') await run('Odaya bağlanılıyor…', () => r.join(this.code || ''));
    else if (a === 'mp-start') { g.goFull(); r.start(); } else if (a === 'mp-ready') { g.goFull(); r.setReady(r.me, !r.iAmReady); } else if (a === 'mp-bots') r.setBots(+v); else if (a === 'mp-room') { g.toMenu(); this.show('room'); }
    else if (a === 'mp-leave') { r.leave(); if (g.race || ['raceres', 'final'].includes(this.cur)) g.toMenu(); else this.show('main'); }
    else if (a === 'mp-copy') { try { if (matchMedia('(pointer:coarse)').matches && navigator.share) await navigator.share({ title: 'Kırılır Nakliyat', text: `Odama gel, kod: ${r.code}`, url: r.link }); else { await navigator.clipboard.writeText(r.link); this.note.toast('Link kopyalandı. Arkadaşına yapıştır.'); } } catch (e) { if (e.name !== 'AbortError') this.note.toast(`Kopyalanamadı. Kodu söyle: ${esc(r.code)}`); } }
  },
};
