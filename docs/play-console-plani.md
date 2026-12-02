# Play Console iç test planı (Hafta 3–4)

Kılavuz, 3. haftada imzalı AAB'nin Play Console **iç test** kanalına yüklenmesini, 4. haftada da sürüm kodu artırılmış yeni AAB'nin aynı kanala güncellenmesini istiyor. İç test, uygulamayı herkese yayınlamak değildir; yalnızca listeye eklenen kişiler Play Store üzerinden indirebilir.

## Hazır olanlar

| Adım | Durum |
| --- | --- |
| Paket adı `com.jihatoruc.kampuskayipesya` | Hazır (`app.json`) |
| İmza anahtarı (keystore) | EAS üzerinde; Git'te değil |
| İmzalı AAB | EAS `production` profili ile üretildi (bkz. [imzalama-notu.md](imzalama-notu.md)) |
| Sürüm kodu | Her yüklemede artırılıyor (`android.versionCode`) |

## Yapılacaklar

1. **Hesap kararı:** Öğrenci hesabı mı, bölüm hesabı mı kullanılacak? Eğitmenle netleştirilecek.
2. **Geliştirici hesabı:** play.google.com/console → hesap oluşturma, bir kerelik kayıt ücreti, kimlik doğrulama (birkaç gün sürebilir).
3. **Uygulama kaydı:** "Create app" → ad: *Kampüs Kayıp Eşya*, dil: Türkçe, uygulama, ücretsiz.
4. **Kurulum görevleri:** gizlilik politikası bağlantısı, uygulama erişimi, reklam yok, içerik derecelendirmesi, hedef kitle, veri güvenliği formu.
5. **İç test sürümü:** Testing → Internal testing → Create new release → Play App Signing'i kabul et → AAB'yi yükle → sürüm notu → yayınla.
6. **Test kişileri:** Testers sekmesinde e-posta listesi oluştur, kendini ekle, "Copy link" ile telefondan katıl ve Play Store'dan kur.
7. **Kanıt:** İç test kanalında uygulamanın ve sürüm numarasının göründüğü ekran görüntüsü (Hafta 3 ve Hafta 4 raporları).

## Veri güvenliği formu için notlar

Uygulamanın gerçekte topladığı veriler (formun bununla tutarlı doldurulması gerekir):

| Veri | Toplanıyor mu? | Not |
| --- | --- | --- |
| Ad, e-posta, telefon | Hayır | Oturum anonim |
| Fotoğraf | Evet | Yalnızca kullanıcının ilana eklediği eşya fotoğrafı |
| Uygulama içi mesajlar | Evet | Yalnızca eşleşmenin iki tarafı okuyabilir |
| Konum (GPS) | Hayır | Kullanıcı bina seçer, cihaz konumu okunmaz |
| Cihaz kimliği / reklam kimliği | Hayır | |

Veriler aktarım sırasında HTTPS ile şifrelenir. Kullanıcı ilanlarını uygulamadan silebilir ("Tüm verileri sil" ilanları sunucudan da kaldırır).

## Bonus

Kapalı test (en az 12 testçi, 14 gün) zorunlu değildir; zaman kalırsa başlatılabilir.
