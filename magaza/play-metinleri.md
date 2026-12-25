# EşleBul – Play Console metinleri ve form yanıtları

Play Console'da istenen alanlara buradan kopyalanır. Yanıtlar uygulamanın 0.10.0 sürümünün gerçekte yaptıklarına göre güncellendi.

## Mağaza girişi

**Uygulama adı** (en fazla 30 karakter)

```
EşleBul: Kampüs Kayıp Eşya
```

**Kısa açıklama** (en fazla 80 karakter)

```
Kampüste kaybettiğin eşyayı, onu bulan kişinin ilanıyla otomatik eşleştirir.
```

**Tam açıklama** (en fazla 4000 karakter)

```
Kütüphanede kulaklığını mı unuttun? Yemekhanede bir cüzdan ya da öğrenci kartı mı buldun? EşleBul, Muş Alparslan Üniversitesi yerleşkesinde eşyasını kaybeden ile bulan kişiyi bir araya getirir.

NASIL ÇALIŞIR?
1. Kaybettiğin ya da bulduğun eşyayı birkaç kelimeyle anlat ve binayı seç (tarih/saat otomatik kaydedilir).
2. EşleBul ilanını diğer ilanlarla karşılaştırır, benzer olanları yüzdesiyle ve kampüs haritasında gösterir.
3. Doğru eşleşmeyi onayla, uygulama içinden yazış ve iki tarafın onayıyla eşyanı teslim al.

ÖNE ÇIKANLAR
• Otomatik eşleşme: İlanları tek tek aramazsın, uygun olanlar sana gösterilir.
• Açık gerekçe ve kampüs haritası: Ortak kelimeler, binalar arası mesafe, zaman ve kategori puanını ayrı ayrı görürsün.
• Fotoğraftan hızlı öneri: Eklenen fotoğraf telefonda, internetsiz incelenip boş alanlar için eşya ve renk önerisi sunar.
• Anlık ve arka plan bildirimleri: Yeni eşleşme, mesaj ve teslim onayı geldiğinde haber alırsın.
• Numara paylaşmadan mesajlaşma: Ad, telefon ve e-posta istenmez; giriş kampüs koduyla yapılır.
• İnternetsiz kayıt: Bağlantı yokken verdiğin ilan telefonda saklanır, internet gelince gönderilir.
• Karşılıklı teslim onayı: Teslim için binanın güvenlik masası önerilir; iki taraf onaylayınca ilanlar kapanır.
• Şikâyet ve engelleme: Uygunsuz bir ilanı ya da kişiyi şikâyet edebilir, engelleyebilirsin.
• Verilerin senin elinde: Hesabını ve bütün verilerini Profil ekranından silebilirsin.

BİLMEN GEREKENLER
• Bina listesi yalnızca Muş Alparslan Üniversitesi yerleşkesine göre hazırlandı.
• İlanların ve eklediğin fotoğraflar uygulamayı kullanan herkese açıktır. Öğrenci kartı, kimlik ya da cüzdan fotoğrafında numaraları kapat.
• EşleBul bir öğrenci projesidir, üniversitenin resmî uygulaması değildir.

Ücretsizdir ve reklam içermez.
```

**Sürüm notu** (en fazla 500 karakter)

```
Sürüm 0.10.0: çevrimdışı kampüs haritası, anlık/yerel bildirimler, kampüs kodu girişi, cihaz içi fotoğraftan eşya önerisi, karşılıklı teslim onayı, teslim sayacı ve senkron/kararlılık düzeltmeleri.
```

## Görseller

| Alan | Dosya | Ölçü |
| --- | --- | --- |
| Uygulama simgesi | [simge-512.png](simge-512.png) | 512 × 512 |
| Öne çıkan grafik | [tanitim-1024x500.png](tanitim-1024x500.png) | 1024 × 500 |
| Telefon ekran görüntüleri | [ekranlar](ekranlar) klasöründeki 6 dosya, numara sırasıyla | 1080 × 1920 |

Ekranlar uygulamanın kendisinden, örnek ilanlarla alındı.

## Mağaza ayarları

| Alan | Yanıt |
| --- | --- |
| Varsayılan dil | Türkçe |
| Uygulama / oyun | Uygulama |
| Ücret | Ücretsiz |
| Kategori | Araçlar |
| Ülke | Türkiye |
| İletişim e-postası | `jihatoruc085@gmail.com` (mağazada herkese görünür) |

## Uygulama içeriği formları

| Form | Yanıt |
| --- | --- |
| Gizlilik politikası | `https://github.com/jeo177/kampus-kayip-esya/blob/main/docs/gizlilik-politikasi.md` |
| Reklam | Hayır, reklam yok |
| Uygulama erişimi | Bütün özellikler kısıtlama olmadan kullanılabilir; giriş bilgisi gerekmez |
| Hedef kitle | 18 yaş ve üzeri; çocuklara yönelik değil |
| Haber uygulaması, sağlık, finans, devlet uygulaması | Hayır |
| Reklam kimliği | Kullanılmıyor |

### İçerik derecelendirmesi

Formda iletişim e-postası istenir. Soruların metni değişebilir; esas alınacak bilgiler:

- Şiddet, cinsellik, kumar, uyuşturucu, küfür içeren hazır içerik: **yok**
- Kullanıcılar birbiriyle yazışabiliyor ve içerik (metin, fotoğraf) paylaşabiliyor: **evet**
- Şikâyet etme ve kişi engelleme: **var**
- Kullanıcının anlık konumu başkalarıyla paylaşılıyor: **hayır** (yalnızca listeden bina seçiliyor)
- Uygulama içi satın alma: **yok**

### Veri güvenliği

| Soru | Yanıt |
| --- | --- |
| Kullanıcı verisi toplanıyor mu? | Evet |
| Aktarımda şifreleniyor mu? | Evet (HTTPS) |
| Silme istenebiliyor mu? | Evet, uygulamada: Profil → Hesabımı ve verilerimi sil |
| Hesap oluşturma yöntemi | Kullanıcı adı ya da şifre yok; telefon için otomatik anonim hesap açılıyor ("Diğer") |
| Hesap silme bağlantısı | `https://github.com/jeo177/kampus-kayip-esya/blob/main/docs/gizlilik-politikasi.md#ne-kadar-saklanır-nasıl-silinir` |

| Toplanan veri türü | Amaç | Zorunlu mu? | Üçüncü tarafla paylaşım |
| --- | --- | --- | --- |
| Kullanıcı kimlikleri (rastgele numara) | Uygulama işlevi, güvenlik | Zorunlu | Yok |
| Fotoğraflar | Uygulama işlevi | İsteğe bağlı | Yok |
| Uygulama içi mesajlar | Uygulama işlevi, güvenlik | İsteğe bağlı | Yok |
| Kullanıcının oluşturduğu diğer içerik (ilan, şikâyet, engel listesi) | Uygulama işlevi, güvenlik | İsteğe bağlı | Yok |

Google, otomatik açılan anonim hesapların "hesap oluşturma" sayılıp sayılmadığını açıkça yazmıyor. Güvenli seçenek olarak hesap var denip silme yolu ve bağlantısı gösteriliyor.

Toplanmayanlar: ad, e-posta, telefon, cihaz konumu, rehber, reklam kimliği, kullanım istatistiği, çökme kaydı. Supabase veriyi uygulama adına saklayan hizmet sağlayıcıdır.
