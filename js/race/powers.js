// Nakliye Savaşları: sabotaj eşyaları ve sürpriz kutunun dağıtım mantığı. Yalnızca veri + saf fonksiyonlar.
// w: [birinci, ikinci, üçüncü, dördüncü] sıradakine çıkma ağırlığı. Geridekine güçlü, öndekine savunma çıkar.
export const POWERS = {
  yumruk: { icon: '🥊', name: 'Yaylı Yumruk', tip: 'En yakındakine boks eldiveni', range: 7, w: [2, 5, 5, 3] },
  muz: { icon: '🍌', name: 'Muz Kabuğu', tip: 'Arkana bırak, basan kayar', w: [6, 3, 1, 0] },
  miknatis: { icon: '🧲', name: 'Mıknatıs', tip: 'En yakındakinin üst eşyasını çal', range: 9, w: [1, 3, 3, 3] },
  tavuk: { icon: '🐔', name: 'Kızgın Tavuk', tip: 'Önündekini kovalar', w: [0, 3, 4, 4] },
  balon: { icon: '🫧', name: 'Balonlu Naylon', tip: 'Bir darbeyi yutar', w: [6, 3, 2, 1] },
  cay: { icon: '☕', name: 'Demli Çay', tip: 'Birkaç saniye turbo', w: [1, 2, 4, 5] },
  korna: { icon: '📯', name: 'Kamyon Kornası', tip: 'Çevrendeki herkesi savurur', range: 5.2, w: [3, 3, 2, 2] },
  koli: { icon: '💣', name: 'Saatli Koli', tip: 'Öndekine yapışır. Dokunan devralır!', w: [0, 2, 2, 2] },
  takas: { icon: '🔀', name: 'Adres Karışıklığı', tip: 'Önündekiyle yer değiştir', w: [0, 0, 1, 3] },
};
export const POWER_KEYS = Object.keys(POWERS);
export const COLORS = ['#ffc629', '#4cc9f0', '#ff5fa2', '#3ddc97'];
export const PLACE_PTS = [300, 200, 100, 50];
export const BOT_NAMES = ['Bıyık Rıza', 'Koli Nuri', 'Hamal Hüso', 'Kargo Suat', 'Bantçı Sevim', 'Palet Osman', 'Asansör Aysel', 'İrsaliye Cem'];
export const CARGO = [['hoparlor', 'akvaryum', 'cay', 'burger'], ['pasta', 'hoparlor', 'kure', 'cay'], ['akvaryum', 'pasta', 'burger', 'vazo'], ['hoparlor', 'burger', 'akvaryum', 'kupa']];
export function rollPower(place, rnd = Math.random) {
  const i = Math.max(0, Math.min(3, place - 1)), sum = POWER_KEYS.reduce((a, k) => a + POWERS[k].w[i], 0); let r = rnd() * sum;
  for (const k of POWER_KEYS) if ((r -= POWERS[k].w[i]) < 0) return k; return 'yumruk';
}
export const points = (place, items) => items * 100 + (place ? PLACE_PTS[place - 1] || 0 : 0);
