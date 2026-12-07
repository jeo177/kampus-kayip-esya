# Kişisel kısıt: internetsiz çalışma + gönderim kuyruğu

Eğitmenin verdiği tanım:

> Kullanıcı ilanı internetsizken de verebilmeli. İlan önce telefonun yerel deposuna "gönderilmeyi bekliyor" durumuyla yazılmalı; bağlantı geri geldiğinde (ya da kullanıcı "Şimdi dene" dediğinde) kuyruk en eskiden başlayarak ilanları sırayla sunucuya göndermeli. Gönderim başarısız olursa deneme sayısı artmalı, ilan telefonda kalmalı, veri asla kaybolmamalı.

## Tanımın koddaki karşılığı

| Şart | Nerede | Test (`tests/kuyruk.test.mjs`) |
| --- | --- | --- |
| İnternetsizken ilan verilebilmeli, önce telefona yazılmalı | `ilanEkle()` – `src/data/ilanRepository.js` | Uygulamada denendi (aşağıda) |
| Bağlantı gelince gönderilmeli | `senkronuBaslat()` – `src/data/senkron.js` | Uygulamada denendi |
| "Şimdi dene" ile gönderilmeli | `simdiDene()` – `src/data/senkron.js` | "Şimdi dene" onu yeniden kuyruğa alır |
| En eskiden başlayarak sırayla | `siradakiIlan()` – `src/data/kuyruk.js` | En eskiden başlar |
| Başarısızsa deneme sayısı artmalı, ilan kalmalı | `kuyruguBosalt()` – `src/data/kuyruk.js` | Deneme sayısı artar, ilan telefonda kalır |
| Veri asla kaybolmamalı | `yazmakIcinOku()` – `src/data/guvenliOku.js`, `siraliYazici()` | Veri kaybı, bozuk kayıt, kopan bağlantı, kaybolan yanıt |

## İlanın durumları

```mermaid
stateDiagram-v2
    [*] --> bekliyor: ilan verildi (telefona yazıldı)
    bekliyor --> gonderildi: sunucu kabul etti
    bekliyor --> bekliyor: ağ / zaman aşımı / sunucu hatası (deneme + 1)
    bekliyor --> reddedildi: sunucu bu ilanı kabul etmedi (deneme + 1)
    reddedildi --> bekliyor: "Şimdi dene"
```

## Kuyruk hata olunca ne yapıyor?

| Hata | Davranış | Neden? |
| --- | --- | --- |
| İnternet yok, sunucuya ulaşılamıyor, zaman aşımı, 5xx | Durur, ilan bekler | Sıradakiler de başarısız olur; boşuna denenmez |
| 401, 403, 404 | Durur, ilan bekler | Sorun ilanda değil, oturumda ya da sunucu ayarında |
| Fotoğraf yüklenemedi | İlan bekler, sıradakine geçilir | Tek bir fotoğraf bütün kuyruğu tıkamamalı |
| Sunucu ilanı reddetti (ör. 400) | "Sunucu kabul etmedi" olur, sıradakine geçilir | Otomatik denemek sonucu değiştirmez; kullanıcı isterse yeniden dener |
| Aynı ilan ikinci kez gitti (409) | Başarılı sayılır | Önceki deneme ulaşmış ama yanıtı kaybolmuştur; kopya oluşmaz |

## Uygulamada deneme (07.12.2026)

Tarayıcıda telefon boyutunda, yerel sahte sunucuyla (`npm run sahte-sunucu`) yapıldı.

| Adım | Sonuç |
| --- | --- |
| Çevrimdışıyken ilan verildi | Telefona "Gönderilmeyi bekliyor" olarak yazıldı; kuyrukta 3 ilan |
| Bağlantı geldi, sunucu kapalı | En eski ilan denendi, deneme sayısı 1 oldu; diğer ikisi 0'da kaldı |
| Uygulama yeniden açıldı | 3 ilan da yerindeydi |
| Sunucu açıldı | İlanlar kendiliğinden 1 → 2 → 3 sırasıyla ulaştı |
| Reddedilmiş ilan için "Şimdi dene" | Otomatik gönderilmedi, butona basınca gönderildi |

| Çevrimdışı kayıt | Başarısız deneme | Reddedilen ilan | "Şimdi dene" sonrası |
| --- | --- | --- | --- |
| ![](gorseller/kisit/1-cevrimdisi-kayit.jpg) | ![](gorseller/kisit/2-basarisiz-deneme.jpg) | ![](gorseller/kisit/3-reddedilen-ilan.jpg) | ![](gorseller/kisit/4-simdi-dene.jpg) |

## Sınırlar

- Gönderim uygulama açıkken yapılır. Uygulama kapalıyken bağlantı gelirse ilan, uygulama bir sonraki açılışta gönderilir.
- Uygulama silinirse telefondaki depo da silinir; gönderilmemiş ilanlar bu durumda korunamaz.
- Uçak modu denemesi gerçek telefonda henüz yapılmadı.
