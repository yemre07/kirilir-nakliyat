const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const BOSS = {
  start: ['Müdür: "Dikkatli ol. Geçen kurye hâlâ taksit ödüyor."', 'Müdür: "Bu iş çok kolay. O yüzden ben yapmıyorum."', 'Müdür: "Sigorta mı? Güzel espri."'],
  break: ['Müdür: "O ses neydi?"', 'Müdür: "Lütfen onun ucuz olan olduğunu söyle."', 'Müdür: "Maaşın aklıma geldi. Güldüm."', 'Müdür: "Yapıştırıcımız var mı?"', 'Müşteri: "Ben onu bütün hâlde istemiştim."', 'Müdür: "Sakin ol. Ben sakin değilim ama sen ol."'],
  late: ['Müşteri: "Saat kaç oldu haberiniz var mı?"', 'Müşteri: "Ben artık o eşyadan soğudum."'],
  save: ['Müdür: "Kalbime indi. Devam et."', 'Müdür: "Bunu bilerek mi yapıyorsun?"'],
};
export const CAUSE = { robot: ['SÜPÜRÜLDÜN!', 'BİP BİP, ÇEKİL!'], cat: ['KEDİ HAKLI!', 'PATİ TRAFİĞİ!'], door: ['KAPI ÇARPTI!', 'BUYURMAZ MISINIZ?'], trolley: ['SERVİS VAR!', 'SICAK GELİYOR!'], statue: ['SANAT TOKADI!', 'HEYKEL DÖNDÜ!'], punch: ['GÜM!', 'SÜRPRİZ!'], fountain: ['FIŞŞŞT!', 'YUKARI KAT!'], laser: ['ALARM! ALARM!'], dancers: ['PARDON, VALS!', 'TANGO KAZASI!'], pool: ['CUPPP!'], wall: ['DUVAR SAĞLAM!'], omuz: ['OMUZ YEDİN!', 'YOL VER!'], korna: ['DÜÜÜT!'], tavuk: ['GAGALANDIN!', 'GIT GIT GIDAAK!'], muz: ['MUUUZ!', 'KLASİK!'], koli: ['TESLİM EDİLDİ!'] };
export const RECEIPT = {
  S: ['PERSONELİNİZ GÖZ YAŞARTTI. BU SEFER İYİ ANLAMDA.', 'AYIN KURYESİ: SİZ. (TEK ADAYDINIZ.)'], A: ['NEREDEYSE KUSURSUZ. O "NEREDEYSE"Yİ FATURAYA EKLEDİK.', 'MÜŞTERİ GÜLÜMSEDİ. SONRA KOLİYİ AÇTI.'],
  B: ['EŞYALARIN ÇOĞUNLUĞU HÂLÂ EŞYA.', 'MÜŞTERİ MEMNUNİYETİ: ŞÜPHELİ'], C: ['PERSONELİNİZ HAKKINDA İNSAN KAYNAKLARIYLA GÖRÜŞÜLECEKTİR.', 'KALAN PARÇALAR PUZZLE OLARAK SATILACAKTIR.'],
  F: ['ŞİRKETİMİZ SİZİ HİÇ TANIMAMIŞTIR.', 'TEPSİ SAĞLAM. TEBRİKLER, TEPSİYİ TESLİM ETTİNİZ.', 'CV\'NİZİ GÜNCELLEMENİZİ ÖNERİRİZ.'],
};
export const say = (k) => pick(BOSS[k]); export { pick };
