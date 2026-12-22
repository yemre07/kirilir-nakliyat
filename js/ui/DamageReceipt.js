// RESMİ HASAR FİŞİ: bölüm sonu faturası.
import { ITEMS, fmt } from '../data/items.js';
import { RECEIPT, pick } from '../data/messages.js';
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export function receiptHTML(r, save) {
  const row = (a, b, c = '') => `<li class="${c}"><span>${a}</span><i></i><b>${b}</b></li>`, plus = (n) => (n > 0 ? '+' : '') + fmt(n), rows = [], group = (l) => Object.entries(l.reduce((a, t) => (a[t] = (a[t] || 0) + 1, a), {}));
  if (r.endless) { rows.push(row('Mesafe', `${Math.floor(r.dist)} m`), row('Hayatta kalma', mmss(r.time)), row('Yol ücreti', plus(Math.round(r.dist * 60)))); }
  if (r.delivered.length) { rows.push('<li class="h">TESLİM EDİLEN</li>'); group(r.delivered).forEach(([t, n]) => rows.push(row(`${n > 1 ? n + 'x ' : ''}${ITEMS[t].name}`, fmt(ITEMS[t].value * n)))); }
  if (r.broken.length) { rows.push('<li class="h">KIRILAN / KAYIP</li>'); group(r.broken).forEach(([t, n]) => rows.push(row(`${n > 1 ? n + 'x ' : ''}${ITEMS[t].name}`, r.endless ? `${n} adet` : fmt(-ITEMS[t].value * n), 'neg'))); }
  rows.push('<li class="h">HESAP</li>'); if (r.fee) rows.push(row('Taşıma ücreti (%30)', plus(r.fee))); if (!r.endless) rows.push(row('Bahşiş', plus(r.base))); if (r.speed) rows.push(row('Hız bonusu', plus(r.speed))); if (r.near) rows.push(row(`Ucuz atlatma ×${r.nearCount}`, plus(r.near))); if (r.pack) rows.push(row(`Altın paket ×${r.packages}`, plus(r.pack))); if (r.late) rows.push(row('Müşteri şikâyeti', plus(r.late), 'neg')); if (r.brokenValue && !r.endless) rows.push(row('Hasar bedeli', plus(-r.brokenValue), 'neg'));
  const msg = r.endless ? (r.record ? 'YENİ REKOR! ŞİRKET BUNU KİMSEYE SÖYLEMEYECEK.' : 'SONSUZ MESAİNİZ ÜCRETLENDİRİLMEMİŞTİR.') : pick(RECEIPT[r.grade]);
  return `<div class="slip"><header><h2>FRAGILE EXPRESS</h2><p>RESMİ HASAR FİŞİ</p><p>${r.endless ? 'SONSUZ KAOS' : r.def.name.toLocaleUpperCase('tr-TR')} · FİŞ NO ${String(1000 + save.deliveries * 7 + save.broken).slice(-5)}</p>${r.why ? `<p class="why">${r.why}</p>` : ''}</header><ul>${rows.map((x, i) => x.replace('<li', `<li style="--i:${i}"`)).join('')}</ul>
    <div class="net ${r.net < 0 ? 'neg' : ''}"><span>${r.net < 0 ? 'NET ZARAR' : 'NET KAZANÇ'}</span><b>${fmt(r.net)}</b></div>${r.net < 0 ? `<p class="fine">Zarar şirkete yazıldı. Cebine teselli harçlığı: ${fmt(r.wallet)}</p>` : ''}<div class="meta"><span>SÜRE ${mmss(r.time)}</span>${r.rep !== undefined ? `<span>İTİBAR ${r.rep >= 0 ? '+' : ''}${r.rep}</span>` : ''}${r.record ? '<span class="rec">YENİ REKOR</span>' : ''}</div>
    ${r.endless ? '' : `<div class="grade g${r.grade}">${r.grade}</div>`}<p class="msg">${msg}</p><div class="barcode"></div><p class="fine">İADE KABUL EDİLMEZ. PARÇALAR İADE EDİLİR.</p></div>`;
}
