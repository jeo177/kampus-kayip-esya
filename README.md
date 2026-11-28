# Kampüs Kayıp Eşya Ağı

Kampüste kaybedilen ve bulunan eşyaları **otomatik olarak eşleştiren** Türkçe mobil uygulama.
Final projesi (6 hafta) – React Native + Expo (JavaScript).

## Problem

Kampüste eşyasını kaybeden öğrenci, binaların güvenlik birimlerini tek tek arayıp soruşturuyor.
Eşyayı bulan kişi ise kime teslim edeceğini bilmediği için genelde bırakıyor ya da hiç bildirmiyor.
İki taraf da birbirinden habersiz kalıyor.

**Hedef kullanıcılar**

- Eşyasını kaybeden öğrenci
- Bir eşya bulan öğrenci / personel
- (isteğe bağlı) Bölüm sekreterliği / güvenlik birimi – teslim noktası olarak

## Şu an çalışanlar (Hafta 4)

- İlan oluşturma (Kaybettim/Buldum), kamera ile fotoğraf, form doğrulama
- İlanlarım listesi, silme onayı, offline gönderim kuyruğu
- Telefonda çalışan Türkçe benzerlik motoru (eş anlam, ek atma, yazım hatası toleransı) + konum/zaman filtresi
- Eşleşme önerileri, "Bu benim" / "Hayır, bu değil", eşleşme detayı (neden eşleşti?)
- Onaylanan eşleşmeler için mesajlaşma ve teslim noktası önerisi
- Profil: örnek (demo) ilanları yükle/kaldır, tüm verileri sil
- Testler: `npm test` (benzerlik + veri yarışı)

Henüz yok: sunucu (Supabase) bağlantısı, push bildirim, imzalı AAB.

## Nasıl çalışır

1. **Kaybettim:** Ne kaybettiğini yazar, varsa fotoğraf ekler, yaklaşık yer (bina) ve zaman seçer.
2. **Buldum:** Bulan kişi fotoğraf + açıklama + bina/zaman girer.
3. **Otomatik eşleştirme:** Sistem açıklama metinlerini anlamsal olarak (embedding) karşılaştırır,
   konum ve zamana göre filtreler, "bu muhtemelen senin eşyan" bildirimi gönderir.
4. **Teslim:** Eşleşme onaylanınca iki taraf uygulama içinden mesajlaşır ya da güvenlik birimi teslim noktası olarak önerilir.
5. **Yanlış eşleşme:** Kullanıcı "Hayır, bu değil" diyebilir; öneri gizlenir ve tekrar önerilmez.

## Kişisel kısıt

Kılavuz gereği eğitmenin atadığı kısıt raporda belirtilir. Uygulama şu yetenekleri gerçekten kullanır:

- **Kamera:** eşya fotoğrafı çekme (expo-camera / expo-image-picker)
- **Offline:** Wi-Fi zayıf yerlerde ilan telefona (SQLite kuyruğu) kaydedilir, bağlantı gelince gönderilir
- **Bildirim:** eşleşme bulununca push bildirim
- **Dinamik içerik:** "kaybeden" ve "bulan" farklı akış ve ekran görür

## Kurulum

```bash
npm install
npx expo start        # telefonda Expo Go ile QR kodu okut
npx expo start --web  # tarayıcıda dene
```

## Klasör yapısı

```
App.js              uygulama girişi (açılış ekranı → ana sayfa)
src/screens/        ekranlar
src/theme.js        renkler ve ortak stiller
docs/               hafta hafta tasarım ve mimari belgeleri, AI günlüğü
raporlar/           haftalık PDF raporlar
```

## Belgeler

- [Personalar ve fikir tablosu](docs/hafta1-personalar-fikir.md)
- [Mimari, veri modeli, rakip incelemesi](docs/hafta2-mimari.md)
- [AI günlüğü](docs/ai-gunlugu.md)
- Figma wireframe: https://www.figma.com/design/iJAONnfhuE6SHnUwS7a0wy
