# AI günlüğü

Kullanılan AI aracı: **Claude (Claude Code, masaüstü uygulaması)**.
Kural: satırlar silinmez, her hafta yenileri eklenir.

| # | Hafta | Aşama | AI'a verilen görev (özet) | AI çıktısı | Benim yaptığım | Neden? |
|---|---|---|---|---|---|---|
| 1 | 1 | Planlama | Final kılavuzunu (PDF) okuyup Hafta 1–2 için yapılacaklar listesi çıkar | Haftalara göre görev ve kanıt listesi | Teknolojiyi (React Native + Expo, JavaScript), rapor biçimini (PDF) ve tasarım aracını (Figma) ben belirledim | Kılavuz Android Studio/Java varsayıyor. Ben Expo seçtim, telefonda hızlı test için |
| 2 | 1 | Fikir | Kampüs problemleri için 20 uygulama fikri üret | 20 maddelik liste | "Kayıp eşya panosu" fikrini seçip otomatik eşleştirme, tek kampüs ve Türkçe olacak şekilde değiştirdim | Elle aramalı panolar zaten var. Fark, eşleşmeyi sistemin önermesi |
| 3 | 1 | Persona | 3 persona (kaybeden, bulan, güvenlik) üret | 3 persona taslağı | 4 gerçek dışı varsayımı düzelttim (fotoğraf zorunlu değil, güvenlik isteğe bağlı, offline gerekli, kısa form) | Kaybedenin elinde fotoğraf yoktur. Kampüste Wi-Fi her yerde yok |
| 4 | 1 | Git | Git deposu, .gitignore ve README taslağı | README + .gitignore | .gitignore'a keystore/credentials dosyalarını ekledim | Kılavuz: imza anahtarı Git'e konmamalı |
| 5 | 2 | UI/UX | Figma'da 5+ ekranlı wireframe ve geçiş okları çiz | 7 ekran + Button/TabBar bileşenleri + oklar | "Hayır, bu değil" dönüş akışını ve offline banner'ı ekrana ekledim | Yanlış eşleşme ve offline kısıt ekranda görünmezse savunmada anlatılamaz |
| 6 | 2 | Mimari | Firebase / REST / SQLite karşılaştırma tablosu | Artı/eksi tablosu | Tek başına SQLite'ı eledim, Supabase (pgvector) + yerel SQLite kuyruğu hibritini seçtim | Kaybeden ve bulan farklı telefonda, veri paylaşılmalı. Embedding araması SQL'de tek sorgu |
| 7 | 2 | Kod | Expo projesinde package.json adını değiştir | PowerShell `Set-Content -Encoding utf8` komutu | **AI hatası:** dosyanın başına BOM karakteri yazıldı, `expo install` "Unexpected token" hatası verdi. BOM'u kaldırıp yeniden kurdum | Windows PowerShell 5.1'de utf8, BOM'lu yazar. Expo JSON okuyucusu BOM'u kabul etmiyor |
| 8 | 2 | Kod | Açılış ekranı (logo + yükleme çubuğu) yaz | SplashScreen.js | Animasyonun ekran kapanınca durdurulmasını (`anim.stop`) ve onFinish'in useCallback ile sabitlenmesini kontrol ettim | Aksi halde efekt her render'da yeniden başlayıp açılış ekranı takılabilirdi |
| 9 | 2 | Rakip | Play Store'da benzer uygulama ara | Arama sonuçları | AI'ın ilk bulduğu "Kayıp Eşya Bürosu" bir **oyun** çıktı, eledim. Gerçek ilan uygulamalarını seçtim | Rakip, aynı problemi çözen uygulama olmalı |
| 10 | 3 | Veri | İlanları telefonda saklayan depo + offline gönderim kuyruğu yaz | ilanRepository.js, senkron.js, api.js | Rapor 2'deki SQLite yerine AsyncStorage seçtim, kuyruğu "senkron" alanıyla aynı kayıtta tuttum | expo-sqlite web'de ek ayar istiyor, test edemezdim. Veri küçük (tek kullanıcının ilanları) |
| 11 | 3 | Doğrulama | İlan formu için doğrulama kuralları | ilanDogrula() | "Buldum" için fotoğrafı zorunlu, "Kaybettim" için isteğe bağlı yaptım | Hafta 1'deki persona düzeltmesi: kaybedenin fotoğrafı olmaz, bulanın olmalı |
| 12 | 3 | Form | Kamera ile fotoğraf çekme | expo-image-picker kodu | İzin reddedilirse ya da kamera yoksa galeriye düşen yol ekledim, çift tıklamada iki ilan oluşmasını engelledim | Kılavuzdaki "izin reddi" senaryosu çökmemeli |
| 13 | 3 | Test | Geliştirme sunucusunu başlat ve değişikliği tarayıcıda kontrol et | `CI=1 expo start` | **AI hatası:** CI modunda dosya izleme kapalı, düzelttiğim başlık ekranda eski kaldı. Sunucuyu yeniden başlattım | Fark edilmeseydi eski koda bakıp "çalışıyor" denecekti |
| 14 | 3 | Test | 8081 portunda uygulamayı aç | Tarayıcı başka bir projeyi (Hüner Reklam) açtı | Portun dolu olduğunu fark edip 19234 portunu kullandım | Yanlış uygulamanın ekran görüntüsü rapora girebilirdi |
| 15 | 3 | Offline | Web'de "offline" olayını tetikleyip kuyruğu test et | JS ile navigator.onLine=false | **AI'ın eksik testi:** NetInfo web'de bu sahte olayı algılamadı. Offline testini gerçek cihazda (uçak modu) yapmaya karar verdim | Web testi kısıtın çalıştığını kanıtlamıyor |
| 16 | 3 | İmza | İmzalı AAB nasıl üretilir? | Android Studio adımları | Bilgisayarda Java/Android SDK yok, EAS Build (bulut) profillerini yazdım (eas.json) | Expo projesinde keystore'u EAS yönetir, kaybolma riski azalır |
