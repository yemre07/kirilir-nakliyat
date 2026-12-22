// Eşya veritabanı: yalnızca veri. Modeller FragileItems.js içinde üretilir.
// h: yükseklik (m), r: yarıçap/yarı genişlik, com: ağırlık merkezi oranı (0 alt - 1 üst)
// slip: alttakine göre kayma açısı (derece), toughness: kırılmadan dayandığı çarpma hızı (m/s)
export const ITEMS = {
  cay:      { name: 'Türk Çayı Tepsisi',   value: 6500,  mass: 1.6, h: 0.36, r: 0.46, com: 0.35, friction: 0.45, restitution: 0.15, slip: 44, toughness: 2.0, shape: 'cyl',
              sound: 'glass',     msgs: ['ÇAYLAR ŞİRKETTEN!', 'DEMİ GİTTİ, KALDI TEPSİSİ!', 'İNCE BELLİLER İNCECİK OLDU!'] },
  vazo:     { name: 'Ming Vazosu',         value: 45000, mass: 1.5, h: 0.78, r: 0.32, com: 0.52, friction: 0.5,  restitution: 0.1,  slip: 38, toughness: 1.6, shape: 'cyl',
              sound: 'porcelain', msgs: ['MÜZE MÜDÜRÜ AĞLIYOR!'] },
  pasta:    { name: 'Düğün Pastası',       value: 18500, mass: 2.6, h: 0.86, r: 0.46, com: 0.36, friction: 0.85, restitution: 0.0,  slip: 46, toughness: 2.6, shape: 'cyl',
              sound: 'splat',     msgs: ['GELİN BAYILDI!'] },
  akvaryum: { name: 'Balıklı Akvaryum',    value: 12000, mass: 3.4, h: 0.58, r: 0.42, com: 0.45, friction: 0.6,  restitution: 0.05, slip: 42, toughness: 2.2, shape: 'box',
              sound: 'aquarium',  msgs: ['NEMO SERBEST KALDI!'] },
  kupa:     { name: 'Kristal Avizeli Altın Kupa', value: 85000, mass: 2.4, h: 0.9, r: 0.36, com: 0.66, friction: 0.45, restitution: 0.35, slip: 36, toughness: 4.6, shape: 'cyl',
              sound: 'trophy',    msgs: ['MAAŞINDAN KESİLDİ!'] },
  hoparlor: { name: 'Dev Akustik Hoparlör', value: 22000, mass: 3.6, h: 0.76, r: 0.38, com: 0.42, friction: 0.7,  restitution: 0.1,  slip: 40, toughness: 5.2, shape: 'box',
              sound: 'speaker',   msgs: ['BAS DÜŞTÜ. BAYAĞI DÜŞTÜ!', 'SES VAR, HOPARLÖR YOK!'] },
  burger:   { name: 'Üç Katlı Hamburger',  value: 950,   mass: 1.4, h: 0.56, r: 0.42, com: 0.5,  friction: 0.9,  restitution: 0.3,  slip: 46, toughness: 6.4, shape: 'cyl',
              sound: 'burger',    msgs: ['TURŞUSU AYRI, KÖFTESİ AYRI!', 'PAKET SERVİS: YERDEN SERVİS!'] },
  kure:     { name: 'Cam Küredeki Şehir',  value: 34000, mass: 2.0, h: 0.66, r: 0.34, com: 0.55, friction: 0.5,  restitution: 0.2,  slip: 38, toughness: 2.0, shape: 'cyl',
              sound: 'globe',     msgs: ['BELEDİYE BAŞKANI İSTİFA ETTİ!', 'ŞEHİR MERKEZİ DAĞILDI!'] },
};
export const ITEM_KEYS = Object.keys(ITEMS);
export const fmt = (n) => (n < 0 ? '-' : '') + Math.abs(Math.round(n)).toLocaleString('tr-TR') + ' ₺';
