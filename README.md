<div align="center">

# EşleBul

Kaybedilen eşyayı, onu bulan kişiyle **otomatik eşleştirerek** buluşturan kampüs uygulaması (Muş Alparslan Üniversitesi).

![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-1E3A8A?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88-1E3A8A?logo=react&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-16A34A?logo=supabase&logoColor=white)
![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20iOS-F59E0B)
![Sürüm](https://img.shields.io/badge/S%C3%BCr%C3%BCm-0.10.0-64748B)

</div>

<p align="center">
  <img src="docs/gorseller/ekranlar/1-ana-sayfa.jpg" width="200" alt="Ana sayfa" />
  <img src="docs/gorseller/ekranlar/3-eslesme-detayi.jpg" width="200" alt="Eşleşme detayı" />
  <img src="docs/gorseller/ekranlar/4-sohbet.jpg" width="200" alt="Sohbet" />
  <img src="docs/gorseller/ekranlar/2-ilanlarim.jpg" width="200" alt="İlanlarım" />
</p>

## Proje hakkında

Kampüste bir şey kaybettiğimizde genelde aynı yolu izliyoruz: önce son bulunduğumuz binanın güvenliğine soruyoruz, sonra bölüm sekreterliğine, en son da öğrenci gruplarına mesaj atıyoruz. Eşyayı bulan kişi ise çoğu zaman kime vereceğini bilmediği için onu bir masanın üstüne bırakıp gidiyor. İki taraf aynı kampüste olmasına rağmen birbirinden haberi olmuyor.

Bu uygulama o boşluğu kapatmak için yazıldı. Kaybeden kişi eşyasını birkaç kelimeyle anlatıyor, bulan kişi fotoğrafını çekip nerede bulduğunu işaretliyor. Uygulama iki ilanı açıklama, bina ve zamana göre karşılaştırıyor ve benzer olanları yüzdesiyle birlikte öneriyor. Kullanıcı öneriyi onaylarsa karşı tarafla telefon numarası paylaşmadan yazışıyor, eşya binanın güvenlik masasında teslim ediliyor. Teslimden sonra iki ilan da yayından kalkıyor.

## Kapsam

Uygulama yalnızca **Muş Alparslan Üniversitesi** öğrencileri ve çalışanları için hazırlandı. Bina listesi Külliye Yerleşkesi'ndeki fakülte ve birimlerden oluşuyor (Merkez Kütüphane, Mühendislik-Mimarlık, Fen-Edebiyat, Eğitim, İktisadi ve İdari Bilimler, Sağlık Bilimleri, Merkez Yemekhane, Rektörlük, Spor Salonu, KYK Öğrenci Yurdu); ayrı yerleşkedeki İslami İlimler Fakültesi de listede. Eşleştirmedeki konum puanı bu binalar arasındaki mesafeye göre hesaplandığı için uygulama başka bir kampüste anlamlı sonuç vermez. Bu bilinçli bir tercih: tek bir yerleşkeye odaklanınca ilanlar alakasız sonuçlarla dolmuyor ve teslim noktaları herkesin bildiği yerler oluyor.

Uygulamaya girmek için **kampüs kodu** gerekiyor. Kod, uygulamayı kampüste duyuran kişilerde bulunuyor ve ilk açılışta bir kez soruluyor; ad, e-posta ya da telefon numarası yine istenmiyor. Sunucu, kodu bilmeyen hiçbir telefona ilan göstermiyor, ilan vermesine ya da yazışmasına izin vermiyor. Kod, sunucuda yalnızca özet (SHA-256) olarak saklanıyor ve sızarsa değiştirilebiliyor. Kodun yanlış girilmesi sınırlı: kullanıcı başına saatte 8 deneme.

## Neler yapabiliyor?

**İlan vermek**
- "Kaybettim" ya da "Buldum" seçilip açıklama, kategori ve bina giriliyor; tarih ve saat otomatik kaydediliyor.
- Bulunan eşya için fotoğraf zorunlu; kamera izni verilmezse fotoğraf galeriden seçilebiliyor.
- Anlamsız açıklamalar ("....", "aaaa") kabul edilmiyor, çünkü bu tür ilanlar hiçbir şeyle eşleşmiyor.
- **Fotoğraftan öneri:** fotoğraf eklenince telefon eşyayı tanımaya çalışıyor ve açıklama ile kategori öneriyor ("Siyah çanta · %86"). Tanıma telefonda, internetsiz yapılıyor (Google ML Kit); fotoğraf bu amaçla telefondan çıkmıyor. Öneri yalnızca boş alanları dolduruyor, kullanıcının yazdığı hiçbir şey değişmiyor.
- Kimlik / Kart ve Cüzdan / Para kategorisinde, fotoğrafın herkese açık olduğunu ve kişisel bilgilerin kapatılması gerektiğini söyleyen bir uyarı çıkıyor.

**Eşleşmeleri görmek**
- Her ilan için olası eşleşmeler yüzdeyle listeleniyor.
- Detay ekranı eşleşmenin gerekçesini gösteriyor: ortak kelimeler, binalar arası mesafe, zaman farkı ve kategori.
- "Hayır, bu değil" denen öneri bir daha gösterilmiyor.
- Kampüs haritasında iki ilanın binası ve aralarındaki mesafe gösteriliyor. Harita OpenStreetMap verisinden üretilip uygulamaya gömüldüğü için internet gerektirmiyor.

**Bildirim almak**
- Yeni olası eşleşme, yeni mesaj ve "Eşya teslim edildi" durumunda telefona **anlık** bildirim geliyor.
- **Mesaj ve teslim:** yeni mesaj yazılınca sunucu, Expo'nun ücretsiz push servisi üzerinden alıcının telefonuna içeriksiz bir bildirim ("Yeni mesaj") gönderiyor. Mesajın metni bildirimle taşınmıyor.
- **Yeni eşleşme:** eşleştirme telefonda yapıldığı için sunucu eşleşmeyi bilmiyor. Yeni ilan eklenince karşı türde ilanı olan kişilerin telefonuna görünmez bir uyandırma gidiyor; telefon eşleştirmeyi kendisi hesaplıyor ve gerçekten eşleşme varsa bildirimi kendisi gösteriyor.
- **Yedek yol:** anlık bildirim kurulu değilse ya da Android uyandırmayı geciktirirse (pil tasarrufu), uygulama kapalıyken Android arka planda yaklaşık 15 dakikada bir eşitleme yapıyor; bildirim o zaman birkaç dakika gecikebiliyor.
- Bildirim izni ilk ilan verildiğinde soruluyor; Profil ekranından da açılabiliyor.

**Yazışmak ve teslim etmek**
- Onaylanan eşleşme için uygulama içinden mesajlaşılıyor; numara ya da isim paylaşılmıyor.
- Bulunan eşyanın binasındaki güvenlik masası teslim noktası olarak öneriliyor.
- "Eşya teslim edildi" butonuyla karşılıklı teslim onayı başlatılıyor; iki taraf da onaylayınca her iki ilan kapanıyor ve dönem teslim sayacı artıyor.

**Şikâyet etmek ve engellemek**
- Eşleşme detayında ve sohbette bayrak simgesiyle ilan ya da kişi şikâyet edilebiliyor.
- Engellenen kişiyle iki taraf da birbirinin ilanını göremiyor, yazışamıyor. Engel Profil ekranından kaldırılabiliyor.
- İlk açılışta kullanım koşulları onaylanıyor. Hesap ve bütün veriler Profil ekranından silinebiliyor.

**İnternet olmadan çalışmak**
- İlan, mesaj, silme ve teslim işlemleri önce telefona kaydediliyor, bağlantı gelince gönderiliyor.
- Kampüs Wi-Fi'sinde giriş sayfası açılmadan internete çıkılamıyorsa bu durum da çevrimdışı sayılıyor.
- Karşılaştırma telefonda yapıldığı için internet yokken de son görülen ilanlarla eşleşme önerilebiliyor.

## Eşleşme puanı nasıl hesaplanıyor?

Puan sunucuda değil telefonda hesaplanıyor (`src/eslestirme/benzerlik.js`). Sunucunun görevi yalnızca ilanları ve mesajları taşımak.

| Ölçüt | Ağırlık | Açıklama |
| :-- | :-: | :-- |
| Açıklama | %55 | Türkçe karakterler sadeleştirilir, "buldum / kaybettim" gibi eşyayı anlatmayan kelimeler ve ekler atılır. Eş anlamlılar ve bilinen markalar aynı sayılır (mouse = fare, kara = siyah, Ray-Ban = gözlük). Küçük yazım hataları harf üçlüleriyle tolere edilir. Yalnızca rengi aynı olan farklı eşyalar (siyah kulaklık / siyah mouse) eşleşmez; en az bir ortak kelimenin eşyayı anlatması gerekir. |
| Konum | %15 | Aynı bina tam puan alır; binalar arası mesafe arttıkça puan düşer. |
| Zaman | %15 | Eşya kaybolduktan kısa süre sonra bulunduysa puan yüksek, günler geçtikçe düşük. |
| Kategori | %15 | Aynı kategori tam puan. |

Toplam puan %50'yi geçen ilanlar öneri olarak gösteriliyor. İki kural öneriyi her durumda engelliyor: açıklamalar birbirine hiç benzemiyorsa ya da eşya, kaybolduğu saatten önce bulunmuş görünüyorsa. Fotoğraftan cihaz içi tanınan eşya etiketi de açıklama puanına destek olarak katılıyor; son kararı kullanıcı fotoğrafa bakarak veriyor.

## Teknik yapı

| Katman | Kullanılan |
| :-- | :-- |
| Uygulama | React Native 0.88, React 19, Expo SDK 58 (JavaScript) |
| Arayüz | Kendi bileşenleri, Ionicons, safe area desteği |
| Telefonda veri | AsyncStorage (ilanlar, kararlar, mesajlar ve bekleyen işlemler) |
| Bağlantı takibi | `@react-native-community/netinfo` |
| Kamera / dosya | `expo-image-picker`, `expo-file-system` |
| Görüntü tanıma | Google ML Kit varsayılan modeli (telefonda), `expo-image-manipulator`, `jpeg-js` (renk) |
| Bildirim | `expo-notifications`, Expo push servisi (Android'de FCM), `expo-background-task` |
| Sunucu | Supabase: anonim oturum, PostgreSQL (REST), fotoğraf deposu, satır düzeyi güvenlik (RLS), kampüs kodu kapısı, bildirim tetikleyicileri (pg_net) |
| Derleme | EAS Build (imzalı APK ve AAB) |

```mermaid
flowchart TD
    A[Ekranlar] --> B[useEslesmeler<br/>öneri, sohbet, okunmamış]
    B --> C[(Telefon deposu<br/>AsyncStorage)]
    C --> D[Eşitleme<br/>10 sn'de bir veya bağlantı gelince]
    D -->|ilan, fotoğraf, mesaj, teslim| E[api.js]
    E --> F[(Supabase<br/>Auth · PostgreSQL · Storage)]
    F -->|başkalarının ilanları, yeni mesajlar| D
```

Eşitleme sırası şöyle: önce telefonda bekleyen ilanlar (fotoğraflarıyla) gönderiliyor, sonra silme ve teslim işlemleri, sonra bekleyen mesajlar. Ardından diğer kullanıcıların aktif ilanları ve yeni mesajlar çekiliyor. Herhangi bir adım hata verirse uygulama çökmüyor; işlem telefonda bekliyor ve kullanıcıya ne olduğu Türkçe bir mesajla söyleniyor.

Mimari karşılaştırması (Firebase, REST API, yerel veritabanı) ve veri modelinin gerekçesi [docs/hafta2-mimari.md](docs/hafta2-mimari.md) dosyasında.

## Veritabanı ve güvenlik

Sunucuda dört tablo ve bir fotoğraf deposu var. Şema [supabase/sema.sql](supabase/sema.sql), şikâyet ve engelleme kuralları [supabase/guvenlik.sql](supabase/guvenlik.sql) dosyasında.

- **ilanlar:** tür (kayıp / bulundu), açıklama, kategori, bina, zaman aralığı, fotoğraf adresi, durum (aktif / teslim edildi). Telefonda üretilen kimlik benzersiz tutulduğu için aynı ilan iki kez gönderilirse kopya oluşmuyor.
- **mesajlar:** hangi eşleşmeye ait olduğu, gönderen ve metin.
- **engeller:** kimin kimi engellediği; herkes yalnızca kendi listesini görüyor.
- **sikayetler:** neden ve ilgili içerik; kullanıcılar yalnızca ekleyebiliyor, okuyamıyor.
- **fotograflar:** herkes okuyabiliyor, ama her kullanıcı yalnızca kendi klasörüne yükleyip silebiliyor.

Kullanıcıdan ad, e-posta, telefon ya da şifre istenmiyor. Her telefon sunucuya anonim bir kullanıcı olarak bağlanıyor. Uygulamanın içindeki Supabase anahtarı zaten herkese açık olacak türden; verileri koruyan sunucudaki kurallar:

- Herkes yalnızca kendi ilanını ekleyebiliyor, değiştirebiliyor ve silebiliyor.
- Bir sohbeti yalnızca o eşleşmedeki iki ilanın sahipleri okuyup yazabiliyor.
- Fotoğrafsız "Buldum" ilanını sunucu da reddediyor.
- Kampüs kodunu bilmeyen, hiçbir ilanı okuyamıyor, ilan veremiyor, yazışamıyor ve fotoğraf yükleyemiyor.
- Bir kullanıcının en çok 10 aktif ilanı olabiliyor; sahte ilanla listeyi doldurmak engelleniyor.
- Bildirim jetonları ve kod özeti uygulamadan okunamıyor; bildirimi yalnızca sunucudaki tetikleyiciler gönderebiliyor.

`.env`, imza anahtarı ve benzeri dosyalar Git'e eklenmiyor.

## Kurulum

Gerekenler: Node.js 20 veya üstü, telefonda Expo Go (SDK 58).

```bash
git clone https://github.com/jeo177/kampus-kayip-esya.git
cd kampus-kayip-esya
npm install
npx expo start
```

Terminalde çıkan QR kodu Expo Go ile okutmak yeterli. Telefon ile bilgisayar aynı ağda değilse `npx expo start --tunnel` kullanılabilir.

Sunucuya bağlanmak için proje klasörüne bir `.env` dosyası eklenmeli:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://<proje-adresi>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<publishable anahtar>
```

Supabase tarafında önce `supabase/sema.sql`, sonra `supabase/guvenlik.sql` SQL Editor'de çalıştırılıyor ve Authentication ayarlarından anonim giriş açılıyor. `.env` dosyası yoksa uygulama yine açılır, ilanlar yalnızca telefonda tutulur.

Sunucu kurmadan denemek isteyenler için Profil ekranında "Örnek ilanları yükle" seçeneği var. Örnek ilanlar ekranda ayrıca işaretleniyor.

### İmzalı sürüm

```bash
npx eas-cli build -p android --profile preview      # telefona kurulabilen APK
npx eas-cli build -p android --profile production   # Play Store için AAB
```

İmza anahtarı EAS üzerinde tutuluyor. Adımlar ve karşılaşılan sorunlar [docs/imzalama-notu.md](docs/imzalama-notu.md) dosyasında.

## Testler

```bash
npm test
```

88 birim testi var; 12'si gönderim kuyruğunu (kişisel kısıt), 25'i sunucu/API davranışını, 20'si benzerlik motorunu ve 15'i görüntü tanımayı sınıyor. Benzerlik motorunu (eş anlamlar, ekler, zaman kuralı), aynı anda yapılan yazma işlemlerinde veri kaybını ve sunucu davranışını kontrol ediyorlar. Sunucu testleri yerelde çalışan küçük bir sahte sunucuyla iki ayrı telefonu taklit ediyor: ilanın karşı tarafa ulaşması, fotoğraf yükleme, mesajlaşma, ilgisiz bir kullanıcının sohbeti göremediği, teslim edilen ilanın listeden kalktığı ve sunucu hata verdiğinde uygulamanın çökmediği durumlar test ediliyor.

Gerçek Supabase projesine karşı aynı senaryolar şu komutla da denenebiliyor (deneme ilanlarını ve hesaplarını sonunda siliyor; bir deneme şikâyeti kayıtta kalıyor):

```bash
node --env-file=.env scripts/sunucu-dogrula.mjs
```

Sunucu olmadan hata durumlarını görmek için `npm run sahte-sunucu` komutu `ok`, `hata500`, `ret400`, `yavas` ve `kapili` (kampüs kodu kapısı açık, kod `KAMPUS-TEST`) modlarında çalıştırılabilir.

## Klasör yapısı

```
App.js                  uygulamanın girişi: sekmeler, ekran geçişleri, eşitleme
src/screens/            ekranlar (ana sayfa, ilan formu, ilanlarım, eşleşmeler, sohbet, profil)
src/components/         ortak bileşenler (başlık, sekme çubuğu, eşleşme kartı, seçiciler)
src/data/               telefondaki depo, eşitleme, sunucu bağlantısı, fotoğraf işlemleri
src/eslestirme/         benzerlik motoru ve eşleşme durumları
src/bildirim/           anlık bildirim (jeton kaydı), yerel bildirimler ve arka plan eşitlemesi
src/harita/             çevrimdışı kampüs haritası (OpenStreetMap verisinden üretilir)
supabase/               veritabanı şeması ve güvenlik kuralları
tests/                  birim testleri
scripts/                sahte sunucu, sunucu doğrulama, harita üretici
docs/                   tasarım ve mimari belgeleri, AI günlüğü, ekran görüntüleri
raporlar/               haftalık raporlar
```

## Bilinen eksikler

- Anlık bildirim için Firebase ve Expo ayarının yapılmış olması gerekiyor (`docs/kurulum-giris-bildirim.md`). Ayar yoksa ya da Android uyandırmayı geciktirirse bildirimler birkaç dakika gecikmeyle geliyor.
- Bazı fakülte binaları OpenStreetMap'te adıyla işaretli olmadığı için haritada gösterilmiyor; bu binaların mesafesi yaklaşık hesaplanıyor.
- Giriş kapısı ortak bir kampüs kodu: kodu öğrenen dışarıdan biri de girebilir. Kod değiştirilebiliyor ve istenmeyen kullanıcı sunucudan çıkarılabiliyor; kişiye özel doğrulama (okul e-postası) yok.
- Fotoğraftan öneri, Google ML Kit varsayılan modeli ve 107 taşınabilir eşyalık geniş MobileNet modeliyle çalışıyor; yine de tanınmayan nadir eşyalarda öneri uydurulmaz, kullanıcıya uyarı gösterilir ve açıklamayı kendisi yazar.
- Eşleştirme kural tabanlı. Fotoğraf benzerliği ileride eklenebilir.
- Oturum telefona bağlı olduğu için uygulama silinip yeniden kurulursa eski ilanlar o telefondan yönetilemiyor.

## Ders kapsamında

Bu depo, **Mobil Uygulama Geliştirme** dersinin 6 haftalık final projesidir.

| | |
| :-- | :-- |
| Öğrenci | JİHAT ORUÇ · 231903020 |
| Paket adı | `com.jihatoruc.eslebul` |
| Tasarım | [Figma ekran akışı](https://www.figma.com/design/iJAONnfhuE6SHnUwS7a0wy) |
| Kapsam | Muş Alparslan Üniversitesi |
| Kişisel kısıt | İnternetsiz çalışma + gönderim kuyruğu ([ayrıntılar ve kanıtlar](docs/kisisel-kisit.md)) |

| Hafta | Konu | Durum |
| :-: | :-- | :-- |
| 1 | Problem, kullanıcılar, fikir, Git deposu | Tamamlandı |
| 2 | Ekran akışı, mimari, rakip incelemesi, açılış ekranı | Tamamlandı |
| 3 | İlan verme, kamera, internetsiz kayıt, imzalı sürüm | Tamamlandı |
| 4 | Eşleştirme, mesajlaşma, teslim, hata yönetimi, AI kodunu sorgulama | Tamamlandı |
| 5 | Test planı, mağaza sayfası, gizlilik politikası | Tamamlandı |
| 6 | Kod dondurma, final paketi, sunum | Tamamlandı |

Belgeler:

- [Personalar ve fikir tablosu](docs/hafta1-personalar-fikir.md)
- [Mimari ve veri modeli](docs/hafta2-mimari.md)
- [AI günlüğü](docs/ai-gunlugu.md) ve [AI'ın yaptığı hatalar](docs/ai-hatalari.md)
- [İmzalama notları](docs/imzalama-notu.md) ve [Play Console iç test planı](docs/play-console-plani.md)
- [Gizlilik politikası](docs/gizlilik-politikasi.md) ve [kullanım koşulları](docs/kullanim-kosullari.md)
- [Mağaza metinleri, görseller ve form yanıtları](magaza/play-metinleri.md)
- Haftalık raporlar: [Hafta 1](raporlar/Hafta1-Rapor.pdf) · [Hafta 2](raporlar/Hafta2-Rapor.pdf) · [Hafta 3](raporlar/Hafta3-Rapor.pdf) · [Hafta 4](raporlar/Hafta4-Rapor.pdf) · [Hafta 5](raporlar/Hafta5-Rapor.pdf) · [Hafta 6](raporlar/Hafta6-Rapor.pdf)

Geliştirme sırasında yapay zekâ desteği alındı. Ders kuralı gereği her kullanım, alınan çıktı ve üzerinde yapılan değişiklik AI günlüğüne kaydedildi.
