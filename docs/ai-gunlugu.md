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
