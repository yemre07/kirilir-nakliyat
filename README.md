# Kırılır Nakliyat 3D (Fragile Express)

Panik hâlindeki bıyıklı bir kurye, tepsisindeki kırılacak eşya kulesini kamyona yetiştirmeye çalışır.

## Çalıştırma
`baslat.bat` dosyasına çift tıkla. Python 3 gerekir; oyun `http://localhost:8080` adresinde açılır. İnternet gerekmez.
`index.html` dosyasını doğrudan açma: tarayıcı ES modüllerini `file://` üzerinden yüklemez.

## Kontroller
| Tuş | İş |
|---|---|
| WASD / yön tuşları | Yürü |
| Shift | Koş |
| Boşluk | Zıpla |
| Q / E, fare | Kuleyi sola / sağa dengele |
| R | Baştan başlat |
| Esc | Duraklat |
| F / sol tık | Yarışta kartı kullan, seçilen hedefi onayla |
| 1 / 2, X, tekerlek | Elindeki kartlar arasında geç |
| 1 - 4, tekerlek | Hedef seçerken rakip seç |
| C / sağ tık | Hedef seçimini iptal et |
| M | Sesi aç / kapat |

Telefonda sol çubuk yürütür (sonuna kadar itince koşar), sağda zıplama, dengeleme ve güç tuşları çıkar.

Engel çarpınca üstteki eşya fırlar. Yere değmeden altına koşan havada yakalar.

## Nakliye Savaşları (2 - 5 kişi, 10 tur)
Oda kur, linki ya da 5 harfli kodu arkadaşlarına gönder. Herkes hazır olunca oda sahibi başlatır; boş yerlere bot eklenebilir, tek başına botlarla da oynanır.
Her turun kendi görevi var. Puanlar 10 tur boyunca toplanır, sonunda en yüksek toplam kazanır.

| Puan | |
|---|---|
| Teslimat | 100 (boş tepsiyle 30) |
| Sağlam eşya | tanesi 25 |
| Bitiriş sırası | 60 / 40 / 25 / 10 / 0 |
| Yan görev, riskli yol, bahis | tura göre değişir |

Yoldaki kutulardan kart çıkar, elde en çok 2 kart durur. Rakibe atılan kartlarda önce hedef seçilir, onaylamadan kart harcanmaz. Güçlü kartlar nadirdir; her kartın bekleme süresi ve maç başına kullanım sınırı vardır.

Bağlantı tarayıcılar arasıdır (WebRTC); eşleştirme için PeerJS'in ücretsiz genel sunucusu kullanılır. Puanı ve kartları oda sahibinin tarayıcısı hesaplar: misafirler puan gönderemez, ama oda sahibi teknik olarak hile yapabilir. Kopan oyuncu puanını kaybetmeden döner; oda sahibi çıkarsa maç biter.

Kule zorsa: Ayarlar > Denge yardımı > Bol.

## Yapı
- `js/core` oyun döngüsü, durum makinesi, kamera, kayıt, puan
- `js/engine` kule fiziği, Rapier dünyası, çarpışma, parçacıklar
- `js/entities` kurye, eşyalar, engeller
- `js/world` bölümler, dokular, gökyüzü, sonsuz mod
- `js/race` çok oyunculu mod: `rounds.js` 10 tur, `powers.js` kartlar, `Match.js` puan defteri, `Referee.js` hakem (yalnız oda sahibinde), `Room.js` oda ve ağ, `RaceMode.js` yarış ve botlar; `js/world/RaceTrack.js` parkur
- `js/audio` sentezlenen müzik ve efektler; `js/ui` arayüz; `js/data` ayarlar ve metinler
- `vendor` üçüncü taraf kütüphaneler; `assets/fonts` yazı tipleri

Zorluk ayarı: `js/data/levels.js` (`stability` yükselirse kule kolaylaşır, `time` süredir).

## Kütüphaneler
three.js 0.180.0, @dimforge/rapier3d-compat 0.19.3, peerjs 1.5.5 (hepsi `vendor/` içinde, sürümleri sabit).

## Test
`npm test` kule fiziğini ve maç/puan/kart kurallarını tarayıcısız sınar (Node.js gerekir, oyun için gerekmez).
