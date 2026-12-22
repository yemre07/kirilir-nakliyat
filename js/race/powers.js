// Nakliye Savaşları kartları ve dağıtım mantığı. Yalnızca veri + saf fonksiyonlar.
// tg: rakip seçtirir (seçim şeridi açılır). kind: self | enemy | trap. cd: aynı kart için bekleme (sn). max: maç başına kullanım hakkı.
// range: hedefin en uzak olabileceği mesafe (m). w: [1., 2., 3., 4., 5.] sıradakine çıkma ağırlığı: geridekine güçlü, öndekine savunma.
export const POWERS = {
  yumruk: { icon: '🥊', c: '#e5232f', name: 'Yaylı Yumruk', tip: 'Seçtiğin rakibe boks eldiveni fırlatır, eşyasını düşürür.', short: 'Yumruk yer, bir eşyası fırlar', kind: 'enemy', tg: 1, range: 14, rare: 0, cd: 6, max: 9, w: [3, 5, 5, 4, 3] },
  miknatis: { icon: '🧲', c: '#ff4d6d', name: 'Mıknatıs', tip: 'Seçtiğin rakibin en üstteki eşyasını sana çeker.', short: 'En üst eşyasını sana kaptırır', kind: 'enemy', tg: 1, range: 16, rare: 1, cd: 10, max: 5, w: [1, 3, 3, 3, 3] },
  tavuk: { icon: '🐔', c: '#ff9f1c', name: 'Kızgın Tavuk', tip: 'Rakibini 8 saniye kovalar. Zıplayan kurtulur.', short: 'Peşine tavuk takılır, zıplarsa kurtulur', kind: 'enemy', tg: 1, range: 45, rare: 0, cd: 8, max: 6, w: [1, 3, 4, 4, 4] },
  ters: { icon: '🙃', c: '#b04dff', name: 'Ters Köşe', tip: 'Rakibin sağı ile solu 5 saniye yer değiştirir.', short: '5 saniye sağı solu karışır', kind: 'enemy', tg: 1, range: 60, rare: 0, cd: 8, max: 5, w: [1, 3, 4, 4, 3] },
  bant: { icon: '🩹', c: '#c98f55', name: 'Yapışkan Bant', tip: 'Rakibini 3,5 saniye yavaşlatır.', short: '3,5 saniye yavaşlar', kind: 'enemy', tg: 1, range: 45, rare: 0, cd: 8, max: 6, w: [1, 4, 4, 4, 3] },
  bahsis: { icon: '🕵️', c: '#2f9e6e', name: 'Bahşiş Hırsızı', tip: '12 saniye içinde rakip eşya düşürürse 40 puanı senin olur. Düşürmezse boşa gider.', short: '12 sn içinde eşya düşürürse 40 puanını alırsın', kind: 'enemy', tg: 1, range: 60, rare: 1, cd: 15, max: 3, w: [1, 2, 3, 3, 3] },
  kolitakas: { icon: '📦', c: '#17a2b8', name: 'Koli Takası', tip: 'Tepsindeki her şeyi rakibinkiyle değiştirir. Seninki azsa kazançlıdır.', short: 'Tepsileriniz yer değiştirir', kind: 'enemy', tg: 1, range: 45, rare: 2, cd: 20, max: 2, w: [0, 1, 2, 2, 2] },
  takas: { icon: '🔀', c: '#7a5cff', name: 'Yer Değiştirme', tip: 'Seçtiğin rakiple parkurdaki yerini değiştirir. En çok 60 metre.', short: 'Yerleriniz değişir', kind: 'enemy', tg: 1, range: 60, rare: 2, cd: 20, max: 2, w: [0, 0, 1, 2, 3] },
  koli: { icon: '💣', c: '#3d405b', name: 'Saatli Koli', tip: 'Rakibe yapışır, 9 saniye sonra patlar. Dokunan devralır, sana da dönebilir!', short: '9 saniyelik bomba yapışır', kind: 'enemy', tg: 1, range: 60, rare: 1, cd: 15, max: 3, w: [0, 2, 2, 2, 2] },
  muz: { icon: '🍌', c: '#e6b800', name: 'Muz Kabuğu', tip: 'Arkana bırakır. Basan kayar; dikkat et, o sen de olabilirsin.', kind: 'trap', rare: 0, cd: 3, max: 12, w: [6, 4, 2, 1, 0] },
  sahte: { icon: '🎁', c: '#d6336c', name: 'Sahte Kutu', tip: 'Arkana kart kutusu gibi görünen bir tuzak bırakır.', kind: 'trap', rare: 1, cd: 8, max: 5, w: [5, 3, 1, 0, 0] },
  korna: { icon: '📯', c: '#f4a300', name: 'Kamyon Kornası', tip: 'Çevrendeki herkesi savurur. Yanında kimse yoksa ziyan olur.', kind: 'trap', range: 5.2, rare: 0, cd: 8, max: 6, w: [3, 3, 3, 2, 2] },
  balon: { icon: '🫧', c: '#4cc9f0', name: 'Balonlu Naylon', tip: 'Kalkan. 9 saniye içindeki ilk darbeyi ya da kartı yutar.', kind: 'self', rare: 0, cd: 10, max: 6, w: [6, 4, 2, 2, 1] },
  iade: { icon: '↩️', c: '#4263eb', name: 'İade Fişi', tip: '12 saniye içinde sana atılan ilk kart, atana geri döner.', kind: 'self', rare: 1, cd: 15, max: 3, w: [4, 3, 1, 1, 1] },
  sigorta: { icon: '🛡️', c: '#1f9d8b', name: 'Sigorta Poliçesi', tip: 'Bu turda kaybedeceğin ilk eşyanın yerine yenisi gelir.', kind: 'self', rare: 0, cd: 10, max: 5, w: [4, 3, 3, 2, 2] },
  cay: { icon: '☕', c: '#b5451b', name: 'Demli Çay', tip: '3 saniye turbo. Hızlısın ama durman da zor.', kind: 'self', rare: 0, cd: 6, max: 8, w: [1, 2, 4, 5, 5] },
  gizli: { icon: '🥷', c: '#495057', name: 'Gizli Sevkiyat', tip: '8 saniye kimse seni hedef seçemez. Bu sırada attığın kartın sahibi görünmez.', kind: 'self', rare: 1, cd: 15, max: 3, w: [3, 2, 2, 1, 1] },
  cifte: { icon: '✖️', c: '#2b8a3e', name: 'Çifte İrsaliye', tip: 'Sıradaki ek görevinin puanı ikiye katlanır (en çok +75).', kind: 'self', rare: 1, cd: 15, max: 3, w: [2, 2, 2, 2, 2] },
  zarf: { icon: '✉️', c: '#e8590c', name: 'Şans Zarfı', tip: 'Puan, eşya ya da turbo çıkabilir. Ceza makbuzu da çıkabilir.', kind: 'self', rare: 0, cd: 6, max: 5, w: [2, 2, 3, 3, 3] },
  risk: { icon: '🎲', c: '#c2255c', name: 'Risk Kartı', tip: 'Turu üst yarıda ve en az 3 eşyayla bitirirsen +150. Olmazsa -50.', kind: 'self', rare: 2, cd: 60, max: 1, w: [1, 1, 1, 1, 1] },
};
export const POWER_KEYS = Object.keys(POWERS);
export const RARITY = ['Sıradan', 'Nadir', 'Efsane'];
// Nadirlik çarpanı: efsane kartlar beş kat seyrek
const RARE_K = [1, .55, .3];
export const LUCK = [
  { t: '+40 puan', pts: 40, w: 3 }, { t: 'Bir eşya hediye', give: 1, w: 3 }, { t: 'Turbo', turbo: 1, w: 2 }, { t: 'Kalkan', shield: 1, w: 2 }, { t: 'Ceza makbuzu: -20 puan', pts: -20, w: 2 }, { t: 'Lastik patladı: yavaşladın', slow: 1, w: 2 },
];
export const COLORS = ['#ffc629', '#4cc9f0', '#ff5fa2', '#3ddc97', '#ff8a4c'];
export const MAX_PLAYERS = 5;
export const BOT_NAMES = ['Bıyık Rıza', 'Koli Nuri', 'Hamal Hüso', 'Kargo Suat', 'Bantçı Sevim', 'Palet Osman', 'Asansör Aysel', 'İrsaliye Cem'];
export const CARGO = [['hoparlor', 'akvaryum', 'cay', 'burger'], ['pasta', 'hoparlor', 'kure', 'cay'], ['akvaryum', 'pasta', 'burger', 'vazo'], ['hoparlor', 'burger', 'akvaryum', 'kupa']];

export function weighted(list, w, rnd = Math.random) { const sum = list.reduce((a, x) => a + w(x), 0); if (sum <= 0) return null; let r = rnd() * sum; for (const x of list) if ((r -= w(x)) < 0) return x; return list.at(-1); }
// Az kişilik maçta sıra 5 kişilik tabloya yayılır: 2 kişide sonuncu, tablonun da sonuncusudur.
export function rollPower(place, n = 5, rnd = Math.random, skip = []) {
  const i = n < 2 ? 0 : Math.round(Math.max(0, Math.min(n - 1, place - 1)) * 4 / (n - 1)); return weighted(POWER_KEYS.filter(k => !skip.includes(k)), k => POWERS[k].w[i] * RARE_K[POWERS[k].rare], rnd) || 'balon';
}
