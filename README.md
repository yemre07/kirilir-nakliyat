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
| M | Sesi aç / kapat |

Kule zorsa: Ayarlar > Denge yardımı > Bol.

## Yapı
- `js/core` oyun döngüsü, durum makinesi, kamera, kayıt, puan
- `js/engine` kule fiziği, Rapier dünyası, çarpışma, parçacıklar
- `js/entities` kurye, eşyalar, engeller
- `js/world` bölümler, dokular, gökyüzü, sonsuz mod
- `js/audio` sentezlenen müzik ve efektler; `js/ui` arayüz; `js/data` ayarlar ve metinler
- `vendor` üçüncü taraf kütüphaneler; `assets/fonts` yazı tipleri

Zorluk ayarı: `js/data/levels.js` (`stability` yükselirse kule kolaylaşır, `time` süredir).

## Kütüphaneler
three.js 0.180.0, @dimforge/rapier3d-compat 0.19.3 (ikisi de `vendor/` içinde, sürümleri sabit).

## Test
`npm test` kule fiziğini tarayıcısız sınar (Node.js gerekir, oyun için gerekmez).
