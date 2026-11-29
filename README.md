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
- Hata yönetimi: ağ yokken, sunucuya ulaşılamazken ya da sunucu hata verince anlamlı Türkçe mesaj; ilan kaybolmaz
- İmzalı Android sürümü: EAS Build ile AAB (mağaza) ve APK (demo); keystore EAS'ta, Git'te değil
- Testler: `npm test` (22 test: benzerlik, veri yarışı, iki telefon arası ilan/fotoğraf/mesaj, güvenlik kuralları, hata senaryoları)

- **Sunucu (Supabase):** her telefon şifresiz anonim kullanıcı; ilanlar + fotoğraflar sunucuya gider, başkalarının ilanları
  çekilip telefonda eşleştirilir, mesajlar karşı telefona ulaşır (30 sn'de bir eşitleme). Güvenlik RLS ile: herkes yalnızca
  kendi ilanını değiştirir/siler, mesajları yalnızca eşleşmenin iki tarafı görür. Şema: [supabase/sema.sql](supabase/sema.sql)

Henüz yok: push bildirim, Play Console iç test yüklemesi.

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
- **Offline:** Wi-Fi zayıf yerlerde ilan telefona (AsyncStorage kuyruğu) kaydedilir, bağlantı gelince gönderilir
- **Bildirim:** eşleşme bulununca push bildirim
- **Dinamik içerik:** "kaybeden" ve "bulan" farklı akış ve ekran görür

## Kurulum

```bash
npm install
npx expo start        # telefonda Expo Go ile QR kodu okut
npx expo start --web  # tarayıcıda dene
npm test              # birim testleri
```

**Gerçek sunucu:** `.env` dosyasına Supabase adresi ve publishable anahtar yazılır (imzalı sürümde `eas.json` → `env`).
Sunucuyu uçtan uca kontrol: `node --env-file=.env scripts/sunucu-dogrula.mjs` (iki telefon + ilgisiz kişi senaryosu, deneme verisini siler).

**Sunucu olmadan gönderimi denemek:** `.env` dosyasına
`EXPO_PUBLIC_SUPABASE_URL=http://localhost:54321` ve `EXPO_PUBLIC_SUPABASE_ANON_KEY=gelistirme` yazıp
`npm run sahte-sunucu` çalıştır (modlar: `ok`, `hata500`, `ret400`, `yavas`).

**İmzalı sürüm:**

```bash
npx eas-cli build -p android --profile production   # AAB (Play Store)
npx eas-cli build -p android --profile preview      # APK (telefona kurulur)
```

## Klasör yapısı

```
App.js              uygulama girişi, sekmeler ve ekran yığını
src/screens/        ekranlar
src/components/     ortak bileşenler (başlık, sekme çubuğu, hata sınırı…)
src/data/           ilan deposu, offline kuyruk, sunucu (api.js)
src/eslestirme/     benzerlik motoru ve eşleşme kararları
src/theme.js        renkler ve ortak stiller
tests/              node --test birim testleri
scripts/            sahte sunucu ve gerçek sunucu doğrulama betiği
supabase/           veritabanı şeması ve güvenlik kuralları (RLS)
docs/               hafta hafta tasarım ve mimari belgeleri, AI günlüğü
raporlar/           haftalık PDF raporlar
```

## Belgeler

- [Personalar ve fikir tablosu](docs/hafta1-personalar-fikir.md)
- [Mimari, veri modeli, rakip incelemesi](docs/hafta2-mimari.md)
- [AI günlüğü](docs/ai-gunlugu.md)
- [AI hataları](docs/ai-hatalari.md)
- [İmzalama notu](docs/imzalama-notu.md)
- Figma wireframe: https://www.figma.com/design/iJAONnfhuE6SHnUwS7a0wy
