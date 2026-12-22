// Çok oyunculu ekranlar: giriş, oda, yarış molası, sonuç. UI sınıfına karıştırılır.
import { POWERS, COLORS } from '../race/powers.js';
import { cleanName } from '../race/Room.js';
const esc = (s) => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const raceScreens = {
  _mp() {
    const g = this.g, b = this.busy; return this._page('4 Kişilik Kaos', `<div class="mp"><label class="nm"><span>Adın</span><input id="mp-name" maxlength="14" autocomplete="off" value="${esc(g.save.d.name || '')}" placeholder="Kurye"></label>
      <div class="mp2"><section><h3>Arkadaşlarınla</h3><button class="big1" data-do="mp-create" ${b ? 'disabled' : ''}>ODA KUR</button><div class="jn"><input id="mp-code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KOD" aria-label="Oda kodu" value="${esc(this.code || '')}"><button data-do="mp-join" ${b ? 'disabled' : ''}>KATIL</button></div></section><section><h3>Tek başına</h3><button class="big1 alt" data-do="mp-solo" ${b ? 'disabled' : ''}>BOTLARLA OYNA</button><p>İnternet gerekmez. Üç bot, sıfır merhamet.</p></section></div>
      <p class="st ${this.err ? 'bad' : ''}" role="status">${esc(b || this.err || '')}</p><div class="pw">${Object.values(POWERS).map(p => `<div><i>${p.icon}</i><p><b>${p.name}</b>${p.tip}</p></div>`).join('')}</div>
      <p class="fine">Her sağlam eşya 100 puan. Bitiriş sırası 300 / 200 / 100 / 50. Birinci gelip boş tepsiyle kaybedebilirsin.</p></div>`);
  },
  _room() {
    const r = this.g.room, slots = [0, 1, 2, 3].map(i => r.players.find(p => p.id === i)); return this._page('Oda', `<div class="mp"><div class="code"><span>Oda kodu</span><b>${esc(r.code || '')}</b><button data-do="mp-copy">LİNKİ KOPYALA</button></div>
      <ul class="pl">${slots.map((p, i) => `<li class="${p ? 'on' : ''}" style="--c:${COLORS[i]}"><i></i><b>${p ? esc(p.name) + (p.id === r.me ? ' (sen)' : '') : r.bots ? 'Bot gelecek' : 'Boş'}</b>${p && r.totals[i] ? `<em>${r.totals[i]} puan</em>` : ''}</li>`).join('')}</ul>
      ${r.host ? `<label class="nm"><span>Boş yerleri botlar doldursun</span><button class="sm" data-do="mp-bots">${r.bots ? 'Evet' : 'Hayır'}</button></label><button class="big1" data-do="mp-start" data-focus>YARIŞI BAŞLAT</button>${r.players.length < 2 ? '<p class="fine">Arkadaşın girince burada görünür. Beklemeden botlarla da başlayabilirsin.</p>' : ''}` : `<p class="st">${r.racing ? 'Yarış sürüyor. Sonraki tura gireceksin.' : 'Oda sahibi başlatınca yarış başlar.'}</p>`}<button class="lv" data-do="mp-leave">Odadan çık</button></div>`);
  },
  _racepause() { return `<div class="modal"><h2>Mola yok!</h2><p>Yarış arkada devam ediyor.</p><nav><button class="cta" data-do="resume" data-focus>DEVAM ET</button><button data-do="open" data-v="settings">AYARLAR</button><button data-do="mp-leave">YARIŞTAN ÇIK</button></nav></div>`; },
  _raceres() {
    const r = this.g.room, t = [...(this.table || [])].sort((a, b) => b.pts - a.pts || (a.place || 9) - (b.place || 9)), w = t[0], me = t.find(x => x.id === r.me); return `<div class="res"><h2>${w ? (w.id === r.me ? 'KAZANDIN!' : `${esc(w.name)} kazandı`) : 'Yarış bitti'}</h2><p>${r.round}. tur${me ? ` · Kazancın ${me.pts * 10} ₺` : ''}</p>
      <table><tr><th></th><th>Kurye</th><th>Bitiş</th><th>Eşya</th><th>Puan</th><th>Toplam</th></tr>${t.map((x, i) => `<tr class="${x.id === r.me ? 'me' : ''}"><td>${i + 1}</td><td><i style="background:${COLORS[x.id]}"></i>${esc(x.name)}</td><td>${x.place ? x.place + '.' : '-'}</td><td>${x.items}</td><td><b>${x.pts}</b></td><td>${x.total}</td></tr>`).join('')}</table>
      <nav>${r.host ? '<button class="cta" data-do="mp-start" data-focus>TEKRAR YARIŞ</button>' : '<p class="st">Oda sahibi yeni turu başlatacak.</p>'}${r.online ? '<div class="pair"><button data-do="mp-room">ODAYA DÖN</button><button data-do="mp-leave">ANA MENÜ</button></div>' : '<button data-do="mp-leave">ANA MENÜ</button>'}</nav></div>`;
  },
  async _mpdo(a) {
    const g = this.g, r = g.room, nm = this.root.querySelector('#mp-name'), cd = this.root.querySelector('#mp-code'); if (nm) { g.save.d.name = cleanName(nm.value); g.save.save(); } if (cd) this.code = cd.value.toUpperCase();
    const run = async (t, f) => { this.busy = t; this.err = ''; this._render(); try { await f(); this.busy = ''; if (this.cur === 'mp') this.show('room'); else r.leave(); } catch (e) { this.busy = ''; this.err = e.message; g.audio.play('deny'); if (this.cur === 'mp') this._render(); } };
    if (a === 'mp-solo') { g.goFull(); r.solo(); } else if (a === 'mp-create') await run('Oda açılıyor…', () => r.create()); else if (a === 'mp-join') await run('Odaya bağlanılıyor…', () => r.join(this.code || ''));
    else if (a === 'mp-start') { g.goFull(); r.start(); } else if (a === 'mp-bots') r.setBots(!r.bots); else if (a === 'mp-room') { g.toMenu(); this.show('room'); }
    else if (a === 'mp-leave') { r.leave(); if (g.race || this.cur === 'raceres') g.toMenu(); else this.show('main'); }
    else if (a === 'mp-copy') { try { if (matchMedia('(pointer:coarse)').matches && navigator.share) await navigator.share({ title: 'Kırılır Nakliyat', text: `Odama gel, kod: ${r.code}`, url: r.link }); else { await navigator.clipboard.writeText(r.link); this.note.toast('Link kopyalandı. Arkadaşına yapıştır.'); } } catch (e) { if (e.name !== 'AbortError') this.note.toast(`Kopyalanamadı. Kodu söyle: ${esc(r.code)}`); } }
  },
};
