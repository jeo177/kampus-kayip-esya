# Kampüs Kayıp Eşya

**Kampüste kaybedilen ve bulunan eşyaları otomatik eşleştiren, iki tarafı uygulama içinden buluşturan Türkçe mobil uygulama.**

Eşyasını kaybeden öğrenci binaların güvenlik birimlerini tek tek arar; eşyayı bulan kişi ise kime teslim edeceğini bilmediği için genelde bırakır ya da hiç bildirmez. Kampüs Kayıp Eşya iki tarafın ilanını **açıklama, bina ve zamana göre karşılaştırır**, olası eşleşmeyi **yüzdeyle ve gerekçesiyle** gösterir, onaylanınca **telefon numarası paylaşmadan mesajlaşmayı** ve **güvenlik masasında teslimi** sağlar. Eşya sahibine ulaşınca ilan kapanır.

| Alan | Değer |
| --- | --- |
| Öğrenci | JİHAT ORUÇ · **231903020** |
| Ders | Mobil Uygulama Geliştirme — Final (6 hafta) |
| Uygulama adı | Kampüs Kayıp Eşya |
| Depo | [github.com/jeo177/kampus-kayip-esya](https://github.com/jeo177/kampus-kayip-esya) |
| Figma | [Wireframe ve ekran akışı](https://www.figma.com/design/iJAONnfhuE6SHnUwS7a0wy) |
| Paket | `com.jihatoruc.kampuskayipesya` |
| Platform | Android (öncelik) · iOS (Expo Go) · Expo SDK 58 |
| Dil | JavaScript · React Native 0.88 · React 19 |
| Yerel veri | AsyncStorage (offline kuyruk) |
| Sunucu | Supabase (PostgreSQL + REST + Storage, RLS) |
| Oturum | Anonim kullanıcı (şifre / e-posta yok) |
| Sürüm | `0.5.0` (versionCode 5) |
| Durum | Hafta 1–4 tamam · imzalı APK/AAB (EAS) hazır · Play iç test yüklemesi bekliyor |

---

## İçindekiler

1. [Neden](#neden)
2. [Özellikler](#özellikler)
3. [Ekranlar](#ekranlar)
4. [Eşleştirme nasıl çalışır?](#eşleştirme-nasıl-çalışır)
5. [Hızlı başlangıç](#hızlı-başlangıç)
6. [Komutlar](#komutlar)
7. [Proje yapısı](#proje-yapısı)
8. [Mimari](#mimari)
9. [Veri modeli](#veri-modeli)
10. [Kişisel kısıt](#kişisel-kısıt)
11. [Test ve kalite](#test-ve-kalite)
12. [Play Console / EAS](#play-console--eas)
13. [Dokümantasyon](#dokümantasyon)
14. [Yol haritası](#yol-haritası)
15. [Bilinen sınırlar](#bilinen-sınırlar)
16. [Gizlilik ve güvenlik](#gizlilik-ve-güvenlik)
17. [Akademik not](#akademik-not)

---

## Neden

| | Güvenlik birimini aramak / WhatsApp grubu | Kampüs Kayıp Eşya |
| --- | --- | --- |
| Eşleşme | Kişi tek tek sorar, mesajlar kaybolur | Sistem benzer ilanları kendisi bulur |
| Güven | "Bu benim" demek kolay | Eşleşme yüzdesi + "neden eşleşti?" gerekçesi |
| Yanlış eşleşme | Tekrar tekrar sorulur | "Bu değil" denen öneri bir daha gelmez |
| İletişim | Telefon numarası paylaşılır | Uygulama içi mesaj, numara gizli |
| Teslim | Belirsiz | Bina güvenlik masası önerilir, "teslim edildi" ile ilan kapanır |
| İnternet yokken | Mesaj gitmez | İlan telefona yazılır, bağlantı gelince gider |

**Tek cümlelik fark:** Elle aranan bir kayıp eşya panosu değil; **ilanları otomatik eşleştiren**, gerekçesini gösteren ve teslimi kapatan bir kampüs ağı.

---

## Özellikler

### Çekirdek özellik 1 — İlan (Hafta 3)

- **Kaybettim / Buldum** ilanı: açıklama, kategori, bina, zaman aralığı
- **Kamera ile fotoğraf** (izin reddedilirse galeriden seçme); "Buldum" ilanında fotoğraf zorunlu
- Form doğrulama: anlamsız açıklama ("....", "aaaaa") kabul edilmez
- İlanlarım: **Aktif / Teslim edilen** sekmeleri, durum çipleri, silme onayı

### Çekirdek özellik 2 — Eşleştirme ve teslim (Hafta 4)

- Telefonda çalışan Türkçe benzerlik motoru (eş anlam, ek atma, yazım hatası toleransı)
- Konum ve zaman filtresi; "kaybedilmeden önce bulunmuş" eşya önerilmez
- Eşleşme detayı: açıklama / konum / zaman / kategori çubukları ve ortak kelimeler
- **"Onayla ve mesajlaş"** / **"Hayır, bu değil"**
- Uygulama içi mesajlaşma: saatli balonlar, hazır cevaplar, okunmamış rozeti
- **"Eşya teslim edildi"**: ilan yayından kalkar; karşı tarafın ilanı da kendiliğinden kapanır

### Sunucu ve offline

- Supabase: ilanlar ve fotoğraflar sunucuya gider, başkalarının ilanları çekilir, mesajlar karşı telefona ulaşır
- 10 sn'de bir eşitleme (uygulama öndeyken); ilan kaydedilince hemen gönderim
- Offline kuyruk: ilan, mesaj, silme ve teslim işlemleri internet gelince gönderilir
- Anlamlı hata mesajları (çevrimdışı, sunucuya ulaşılamadı, zaman aşımı, sunucu reddi)

### Arayüz

- Ionicons sekme ikonları, safe area (çentik ve gezinme çubuğu), ~1 sn açılış animasyonu
- Kayıp = turuncu büyüteç, bulundu = yeşil çanta: her ekranda aynı renk ve ikon
- Boş ekranlarda yönlendirici açıklama, Android geri tuşu, hata sınırı (çökme yerine kurtarma ekranı)

---

## Ekranlar

| # | Ekran | Ne işe yarar |
| --- | --- | --- |
| 1 | Açılış | Logo animasyonu (~1 sn) |
| 2 | Ana Sayfa | Özet sayaçlar, Kaybettim / Buldum, en iyi eşleşmeler, son ilanlar |
| 3 | Yeni ilan | Fotoğraf (kamera/galeri), açıklama, kategori, bina, zaman |
| 4 | İlanlarım | Aktif / Teslim edilen, eşleşmeler, teslim edildi, sil |
| 5 | Olası eşleşmeler | Bir ilanın önerileri: İncele / Bu değil |
| 6 | Eşleşme detayı | Yüzde, "neden eşleşti?", Onayla ve mesajlaş |
| 7 | Sohbet | Teslim noktası, mesajlar, "Eşya teslim edildi" |
| 8 | Mesajlar | Sohbet listesi, okunmamış sayısı |
| 9 | Profil | İstatistikler, sunucu eşitleme, örnek ilanlar, verileri sil |

Ekran görüntüleri: [docs/gorseller/](docs/gorseller/) · Figma akışı: [wireframe-akis.png](docs/gorseller/wireframe-akis.png)

---

## Eşleştirme nasıl çalışır?

Puan telefonda hesaplanır (`src/eslestirme/benzerlik.js`); sunucu yalnızca ilanları taşır.

| Parça | Ağırlık | Ölçüm |
| --- | --- | --- |
| Açıklama | %55 | Türkçe sadeleştirme, durak kelime atma, ek kesme, eş anlam (mouse = fare, kara = siyah), trigram ile yazım hatası toleransı |
| Konum | %15 | Aynı bina tam puan; binalar arası mesafe arttıkça düşer |
| Zaman | %15 | Kaybedildikten hemen sonra bulunduysa tam puan; günler geçtikçe düşer |
| Kategori | %15 | Aynı kategori tam puan |

- Toplam **%50 ve üzeri** öneri olarak gösterilir.
- Açıklamalar hiç benzemiyorsa (metin < %30) veya eşya kaybolmadan önce bulunmuşsa önerilmez.
- Fotoğraflar puana katılmaz; kullanıcı fotoğrafa bakıp kendisi onaylar.

---

## Hızlı başlangıç

### Gereksinimler

- Node.js 20+ ve npm
- Telefonda **Expo Go** (SDK 58) ya da imzalı APK
- (İsteğe bağlı) Supabase projesi

### Kurulum

```bash
git clone https://github.com/jeo177/kampus-kayip-esya.git
cd kampus-kayip-esya
npm install
```

Sunucu için proje köküne `.env` (Git'e girmez):

```bash
EXPO_PUBLIC_SUPABASE_URL=https://<proje>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<publishable anahtar>
```

Veritabanı: Supabase → SQL Editor → [supabase/sema.sql](supabase/sema.sql) çalıştır → Authentication → "Allow anonymous sign-ins" aç.

```bash
npx expo start           # QR kodu Expo Go ile okut
npx expo start --tunnel  # telefon ve bilgisayar aynı ağda değilse
```

`.env` yoksa uygulama yine çalışır; ilanlar telefonda kalır ("sunucu bağlı değil").

---

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm start` | Expo geliştirme sunucusu |
| `npm run web` | Tarayıcıda önizleme |
| `npm test` | 25 birim testi (benzerlik, veri yarışı, sunucu senaryoları) |
| `npm run sahte-sunucu` | Supabase olmadan denemek için yerel sahte sunucu (`ok`, `hata500`, `ret400`, `yavas`) |
| `node --env-file=.env scripts/sunucu-dogrula.mjs` | Gerçek sunucuda uçtan uca 12 kontrol (iki telefon + ilgisiz kişi) |
| `npx eas-cli build -p android --profile preview` | İmzalı APK (telefona kurulur) |
| `npx eas-cli build -p android --profile production` | İmzalı AAB (Play Store) |

---

## Proje yapısı

```
App.js                    giriş: safe area, sekmeler, ekran yığını, 10 sn eşitleme
src/
  screens/                Splash, Home, IlanOlustur, Ilanlarim, Eslesmeler,
                          EslesmeDetay, Sohbet, Mesajlar, Profil
  components/             Baslik, TabBar, EslesmeKarti, Secici, BosDurum, HataSiniri
  data/
    ilanRepository.js     yerel ilan deposu, doğrulama, teslim/silme
    senkron.js            offline kuyruk ve sunucu eşitlemesi
    api.js                Supabase REST: oturum, ilan, fotoğraf, mesaj, hata kodları
    uzakDepo.js           başkalarının ilanları + silme/teslim kuyrukları
    fotoKaydet.js         fotoğrafı kalıcı klasöre kopyalama ve yükleme
    siraliYazma.js        yazma sırası (veri yarışı düzeltmesi)
    sabitler.js           binalar, kategoriler, zaman aralıkları
  eslestirme/
    benzerlik.js          Türkçe benzerlik motoru ve eşleşme puanı
    useEslesmeler.js      önerileri, sohbetleri ve okunmamışları hesaplayan hook
    eslestirmeDeposu.js   kararlar, mesajlar, okundu bilgisi
  theme.js                renkler, kart gölgesi, kayıp/bulundu kimliği
supabase/sema.sql         tablolar, RLS kuralları, fotoğraf deposu
scripts/                  sahte sunucu, gerçek sunucu doğrulama
tests/                    node --test birim testleri
docs/                     haftalık belgeler, AI günlüğü, AI hataları, görseller
raporlar/                 haftalık PDF raporlar (+ HTML kaynak)
```

---

## Mimari

```
Ekranlar (React Native)
   │  useEslesmeler (öneri, sohbet, okunmamış)
   ▼
Yerel depo (AsyncStorage) ── siraliYazici: yazmalar sırayla
   │  ilanlar · kararlar · mesajlar · uzak ilanlar · kuyruklar
   ▼
senkron.js ── NetInfo (çevrimiçi mi?) ── 10 sn / bağlantı gelince
   │  1) bekleyen ilanlar (+ fotoğraf)  2) silme / teslim kuyruğu
   │  3) bekleyen mesajlar  4) başkalarının ilanları  5) yeni mesajlar
   ▼
api.js (fetch + anonim oturum + hata kodları)
   ▼
Supabase: Auth (anonim) · PostgREST (ilanlar, mesajlar) · Storage (fotograflar) · RLS
```

Seçim gerekçesi ve Firebase / REST / yerel veritabanı karşılaştırması: [docs/hafta2-mimari.md](docs/hafta2-mimari.md)

---

## Veri modeli

### Sunucu: `ilanlar`

| Alan | Tip | Not |
| --- | --- | --- |
| id | uuid PK | |
| yerel_id | text unique | telefonda üretilen id; tekrar gönderim 409 |
| sahip | uuid | `auth.uid()` |
| tur | text | `kayip` \| `bulundu` |
| aciklama | text | 5–300 karakter |
| kategori, bina_id | text | |
| zaman_baslangic, zaman_bitis | timestamptz | |
| foto_url | text? | "bulundu" ise zorunlu |
| durum | text | `aktif` \| `teslim-edildi` |
| olusturma | timestamptz | |

### Sunucu: `mesajlar`

| Alan | Tip | Not |
| --- | --- | --- |
| id | uuid PK | |
| yerel_id | text unique | |
| eslesme | text | `kayipId` + `\|` + `bulunanId` |
| kayip_id, bulunan_id | text | |
| gonderen | uuid | `auth.uid()` |
| metin | text | 1–500 karakter; teslim için özel işaret |
| olusturma | timestamptz | |

### Sunucu: `fotograflar` (Storage)

Herkese açık okunur; her kullanıcı yalnızca kendi klasörüne (`<kullanıcı id>/`) yazar ve siler.

### Telefon (AsyncStorage)

| Anahtar | İçerik |
| --- | --- |
| `ilanlar:v1` | kendi ilanlar (+ `senkron`: bekliyor / gönderildi / reddedildi) |
| `uzak-ilanlar:v1` | başkalarının aktif ilanları (offline eşleştirme için) |
| `eslesme-kararlari:v1` | onaylandı / reddedildi |
| `eslesme-mesajlari:v1` | sohbetler |
| `okunan-sohbetler:v1` | okunmamış rozeti |
| `silinecek-ilanlar:v1`, `teslim-edilecek-ilanlar:v1` | offline işlem kuyrukları |
| `sunucu-oturumu:v1` | anonim oturum (token + yenileme) |

---

## Kişisel kısıt

Uygulama **kamera** ve **offline çalışma** yeteneklerini gerçekten kullanır:

- **Kamera:** "Buldum" ilanında eşyanın fotoğrafı kameradan çekilir (`expo-image-picker`). İzin reddedilirse uygulama çökmez, galeriye yönlendirir. Fotoğraf geçici önbellekten kalıcı klasöre kopyalanır.
- **Offline:** İlan, mesaj, silme ve teslim işlemleri önce telefona yazılır; NetInfo bağlantıyı algılayınca kuyruk gönderilir. Kampüs Wi-Fi'sinin giriş sayfası (`isInternetReachable = false`) da çevrimdışı sayılır. Eşleştirme telefonda yapıldığı için internet yokken de son görülen ilanlarla çalışır.

Kanıt: [h4-offline-kayit.jpg](docs/gorseller/h4-offline-kayit.jpg) · [h4-sunucuya-ulasilamadi.png](docs/gorseller/h4-sunucuya-ulasilamadi.png) · [h4-baglanti-gelince-gonderildi.jpg](docs/gorseller/h4-baglanti-gelince-gonderildi.jpg)

---

## Test ve kalite

- `npm test` → **25 test**: Türkçe benzerlik (eş anlam, ek, zaman filtresi), yazma yarışı, iki telefon arası ilan/fotoğraf/mesaj, RLS (ilgisiz kişi göremez/yazamaz), teslim, oturum yenileme yarışı, 500/400/ulaşılamayan sunucu
- `scripts/sunucu-dogrula.mjs` → gerçek Supabase'de 12 uçtan uca kontrol
- Tarayıcıda iki "telefon" (localhost + 127.0.0.1) ile gerçek sunucu üzerinden eşleşme ve iki yönlü mesaj
- AI'ın yazdığı koddaki hatalar ve düzeltmeleri: [docs/ai-hatalari.md](docs/ai-hatalari.md)

---

## Play Console / EAS

| Adım | Durum |
| --- | --- |
| `android.package` = `com.jihatoruc.kampuskayipesya` | Hazır |
| `eas.json` preview → APK, production → AAB | Hazır |
| Keystore | EAS bulutunda oluşturuldu; Git'te değil |
| İmzalı AAB / APK | Başarılı (0.4.0 → 0.5.0) · ayrıntı [docs/imzalama-notu.md](docs/imzalama-notu.md) |
| Play iç test yüklemesi + ekran görüntüsü | Bekliyor |

---

## Dokümantasyon

| Belge | İçerik |
| --- | --- |
| [docs/hafta1-personalar-fikir.md](docs/hafta1-personalar-fikir.md) · [PDF](raporlar/Hafta1-Rapor.pdf) | Problem, 3 persona, 20 fikir tablosu, kısıt planı |
| [docs/hafta2-mimari.md](docs/hafta2-mimari.md) · [PDF](raporlar/Hafta2-Rapor.pdf) | Wireframe, rakip incelemesi, 3 mimari karşılaştırması, veri modeli |
| [PDF](raporlar/Hafta3-Rapor.pdf) | Çekirdek özellik 1 + kısıt prototipi (taslak) |
| [docs/ai-gunlugu.md](docs/ai-gunlugu.md) | AI günlüğü (eski satırlar silinmez) |
| [docs/ai-hatalari.md](docs/ai-hatalari.md) | AI kodunda bulunan hatalar: önce/sonra, commit |
| [docs/imzalama-notu.md](docs/imzalama-notu.md) | EAS imzalama adımları ve sorunlar |
| [supabase/sema.sql](supabase/sema.sql) | Veritabanı ve güvenlik kuralları |
| [docs/gorseller/](docs/gorseller/) | Ekran kanıtları |

---

## Yol haritası

| Hafta | Hedef | Durum |
| --- | --- | --- |
| 1 | Problem, persona, fikir, Git | Tamam |
| 2 | Wireframe, mimari, rakip, açılış ekranı | Tamam |
| 3 | Çekirdek özellik 1 (ilan + kamera) + offline kısıt + imzalı sürüm | Kod ve imzalı APK/AAB tamam · **Play iç test açık** |
| 4 | Çekirdek özellik 2 (eşleştirme, mesaj, teslim) + AI kod sorgulama + hata yönetimi | Tamam |
| 5 | Test planı, mağaza sayfası, gizlilik politikası, ASO | Planlı |
| 6 | Kod donması, final paket, savunma | Planlı |

---

## Bilinen sınırlar

- Push bildirim yok; yeni eşleşme ve mesajlar uygulama açıkken 10 sn'de bir gelir.
- Bina koordinatları yaklaşık; gerçek kampüs planıyla güncellenmeli.
- Eşleştirme kural tabanlı; fotoğraf benzerliği ve yapay zekâ ile metin karşılaştırma ileride eklenebilir.
- Anonim oturum telefona bağlıdır; uygulama silinirse eski ilanların sahipliği kaybolur.

---

## Gizlilik ve güvenlik

- Ad, e-posta, telefon numarası istenmez ve paylaşılmaz; iletişim uygulama içi mesajla.
- Uygulamadaki Supabase anahtarı herkese açık türdendir; verileri sunucudaki **RLS** kuralları korur ([supabase/sema.sql](supabase/sema.sql)).
- `.env`, keystore ve kimlik bilgileri Git'e girmez (`.gitignore`).

---

## Akademik not

Bu proje Mobil Uygulama Geliştirme dersi final projesi olarak 6 haftada geliştirilmektedir. Kodlamada AI aracı (Claude) kullanılmıştır; her kullanım ve AI'ın hatalı çıktıları [AI günlüğünde](docs/ai-gunlugu.md) ve [AI hataları](docs/ai-hatalari.md) belgesinde kayıtlıdır.
