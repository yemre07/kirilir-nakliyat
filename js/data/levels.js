// Sanat yönetimi (THEMES) ve bölüm tarifleri (LEVELS): yalnızca veri.
export const THEMES = {
  lobby: { id: 'lobby', name: 'Lüks Otel Lobisi', short: 'OTEL',
    sky: { top: '#2a0f1c', mid: '#5c2320', low: '#b8642c', stars: 0, city: 0, sun: 0 }, fog: ['#6b3222', 26, 74],
    hemi: ['#ffd9a8', '#5a2418', .72], dir: ['#ffd29a', 2.1, [6, 13, 7]], accent: '#ffc76b', env: ['#ffcf8f', '#7a2d1a', '#fff0d0'], points: .8, exposure: .86, bloom: .22, dust: '#ffdf9e' },
  terrace: { id: 'terrace', name: 'Gün Batımı Çatı Terası', short: 'TERAS',
    sky: { top: '#2b1a5e', mid: '#b8427e', low: '#ff9a4d', stars: .5, city: 1, sun: 1 }, fog: ['#c9606a', 40, 150],
    hemi: ['#ffb7a0', '#4b2a70', .85], dir: ['#ffa25e', 3.0, [-9, 9, -8]], accent: '#ffd35c', env: ['#ff9a5c', '#4b2a86', '#ffe0b0'], points: .8, exposure: .95, bloom: .26, dust: '#ffd7a8' },
  museum: { id: 'museum', name: 'Robotik Sanat Müzesi', short: 'MÜZE',
    sky: { top: '#03050f', mid: '#0a1536', low: '#16295c', stars: 1, city: 0, sun: 0 }, fog: ['#0b1534', 22, 72],
    hemi: ['#7f9dff', '#141a3c', 1.0], dir: ['#ffeedd', 2.1, [5, 14, 6]], accent: '#36f1ff', env: ['#4a78ff', '#0a0f28', '#c8f6ff'], points: 1.2, exposure: 1.05, bloom: .32, dust: '#8fd8ff' },
  ballroom: { id: 'ballroom', name: 'Kaos Balo Salonu', short: 'BALO',
    sky: { top: '#1a0830', mid: '#4a1658', low: '#8a2b5c', stars: 0, city: 0, sun: 0 }, fog: ['#2c0d3c', 28, 84],
    hemi: ['#f0b8e8', '#2a1040', .55], dir: ['#ffdfb8', 1.75, [6, 14, 5]], accent: '#ff5fa2', env: ['#ff8fd0', '#2a0f3a', '#fff0c8'], points: .85, exposure: .84, bloom: .26, dust: '#ffc4ec' },
};
export const THEME_KEYS = Object.keys(THEMES);

// stability: kule tutunması (yüksek = kolay), sway: doğal salınım. par: hız bonusu için hedef süre (sn)
export const LEVELS = [
  { id: 1, name: 'Lüks Otel Lobisi', theme: 'lobby', tag: 'Müşteri asansörü kullanmamızı yasakladı.', items: ['akvaryum', 'cay', 'burger'], time: 85, tip: 12000, stability: 1.18, sway: .8, bpm: 118,
    chunks: [['start', { tut: 1 }], ['slalom', { pkg: [-4.3, 9] }], ['wet', {}], ['vacuum', { pkg: [4.4, 12] }], ['hurdle', {}], ['cat', {}], ['doors', {}], ['trolley', { pkg: [-4.5, 13] }], ['finish', {}]] },
  { id: 2, name: 'Gün Batımı Çatı Terası', theme: 'terrace', tag: 'Rüzgâr var. Sigorta yok.', items: ['hoparlor', 'pasta', 'cay', 'vazo'], time: 105, tip: 18000, stability: 1.14, sway: .9, bpm: 124,
    chunks: [['start', {}], ['wet', { pkg: [4.4, 8] }], ['fan', { side: 1 }], ['pool', {}], ['cat', {}], ['fan', { side: -1, pkg: [4.4, 12] }], ['fountain', {}], ['hurdle', {}], ['fan', { side: 1, wet: 1, pkg: [-4.5, 9] }], ['trolley', {}], ['finish', {}]] },
  { id: 3, name: 'Robotik Sanat Müzesi', theme: 'museum', tag: 'Lütfen eserlere dokunmayın. Eserler size dokunabilir.', items: ['hoparlor', 'akvaryum', 'kure', 'vazo'], time: 115, tip: 24000, stability: 1.12, sway: .95, bpm: 112,
    chunks: [['start', {}], ['lasers', {}], ['statue', { pkg: [4.5, 8] }], ['bots', {}], ['secret', { pkg: [-4.6, 13] }], ['narrow', {}], ['lasers', { hard: 1 }], ['vacuum', { two: 1 }], ['statue', { two: 1, pkg: [-4.5, 7] }], ['carpet', {}], ['finish', {}]] },
  { id: 4, name: 'Kaos Balo Salonu', theme: 'ballroom', tag: 'Davetliler dans ediyor. Sen de edeceksin.', items: ['hoparlor', 'pasta', 'akvaryum', 'kure', 'kupa'], time: 130, tip: 35000, stability: 1.14, sway: .9, bpm: 138,
    chunks: [['start', {}], ['dancers', { pkg: [-4.6, 10] }], ['carpet', {}], ['cat', {}], ['doors', {}], ['fan', { side: -1 }], ['pool', { pkg: [0, 8.6] }], ['secret', {}], ['bots', {}], ['fountain', { pkg: [4.6, 12] }], ['trolley', { two: 1 }], ['dancers', { two: 1 }], ['finish', {}]] },
];
export const ENDLESS = { id: 'endless', name: 'Sonsuz Kaos', items: ['akvaryum', 'cay', 'burger'], stability: 1.16, sway: .8, bpm: 132,
  // [parça, en erken zorluk kademesi]
  pool: [['slalom', 0], ['wet', 0], ['vacuum', 0], ['hurdle', 0], ['cat', 0], ['doors', 1], ['trolley', 1], ['fan', 1], ['bots', 1], ['statue', 2], ['fountain', 2], ['carpet', 2], ['secret', 2], ['pool', 2], ['lasers', 3], ['dancers', 3], ['narrow', 3]] };
