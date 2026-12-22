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
| F / sol tık | Yarışta gücü kullan |
| M | Sesi aç / kapat |

Telefonda sol çubuk yürütür (sonuna kadar itince koşar), sağda zıplama, dengeleme ve güç tuşları çıkar.

Engel çarpınca üstteki eşya fırlar. Yere değmeden altına koşan havada yakalar.

## 4 Kişilik Kaos
Oda kur, linki ya da 5 harfli kodu arkadaşlarına gönder. Boş yerleri botlar doldurur; tek başına botlarla da oynanır.
Sağlam eşya 100 puan, bitiriş sırası 300 / 200 / 100 / 50. Bağlantı tarayıcılar arasıdır (WebRTC); eşleştirme için PeerJS'in ücretsiz genel sunucusu kullanılır.

Kule zorsa: Ayarlar > Denge yardımı > Bol.

## Yapı
- `js/core` oyun döngüsü, durum makinesi, kamera, kayıt, puan
- `js/engine` kule fiziği, Rapier dünyası, çarpışma, parçacıklar
- `js/entities` kurye, eşyalar, engeller
- `js/world` bölümler, dokular, gökyüzü, sonsuz mod
- `js/race` oda ve ağ, yarış kuralları, botlar, güçler; `js/world/RaceTrack.js` geniş parkur
- `js/audio` sentezlenen müzik ve efektler; `js/ui` arayüz; `js/data` ayarlar ve metinler
- `vendor` üçüncü taraf kütüphaneler; `assets/fonts` yazı tipleri

Zorluk ayarı: `js/data/levels.js` (`stability` yükselirse kule kolaylaşır, `time` süredir).

## Kütüphaneler
three.js 0.180.0, @dimforge/rapier3d-compat 0.19.3, peerjs 1.5.5 (hepsi `vendor/` içinde, sürümleri sabit).

## Test
`npm test` kule fiziğini tarayıcısız sınar (Node.js gerekir, oyun için gerekmez).
