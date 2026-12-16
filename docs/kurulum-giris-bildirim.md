# Kampüs kodu ve anlık bildirim: kurulum

Durum (16 Aralık 2026): kod, Supabase, Firebase ve EAS tarafı kuruldu; kapıyı zorunlu yapan adım ve Play yüklemesi bekliyor. Aşağıdaki adımlar, bir şey bozulursa yeniden yapmak için duruyor. Sırayı bozma.

## 1. Kampüs kodu (Supabase): 1. ve 2. adım YAPILDI, 3. adım bekliyor

Supabase paneli → **SQL Editor** → **New query**, her adımı ayrı sorguda çalıştır.

1. `supabase/giris.sql` dosyasının tamamını yapıştır, **Run**. Hiçbir şeyi kapatmaz, eski uygulama çalışmaya devam eder. Uygulamayı daha önce kullanan testçiler otomatik üye sayılır.
2. Kodunu belirle (en az 6 karakter, tahmin edilmesi zor olsun):
   ```sql
   select public.kampus_kodunu_ayarla('KODUNU-BURAYA-YAZ');
   ```
   Harf boyutu ve boşluk fark etmez. Kod sunucuda yalnızca özet olarak durur; unutursan aynı komutla yenisini yazarsın.
3. **Testçiler uygulamayı güncelledikten sonra** `supabase/giris-zorunlu.sql` dosyasını çalıştır. Bundan sonra kodu bilmeyen hiçbir şey yapamaz. Eski sürüm kod ekranını bilmediği için çalışmayı bırakır, bu yüzden sırayı bozma.
   - Geri almak için dosyanın başındaki `drop policy` satırları.
   - Birini çıkarmak için: `delete from public.kampus_uyeleri where kullanici = '<kullanici-id>';`

## 2. Anlık bildirim, sunucu tarafı (Supabase): YAPILDI

`supabase/bildirim.sql` dosyasını çalıştır. Herhangi bir zamanda çalıştırılabilir, zararsızdır. `pg_net` hatası verirse: **Database → Extensions → pg_net** açık olsun.

## 3. Anlık bildirim, Firebase ve EAS: YAPILDI

Firebase projesi `eslebul`, Gmail hesabında. FCM anahtarı EAS Credentials'ta, `google-services.json` ise EAS'ta `GOOGLE_SERVICES_JSON` gizli dosya değişkeni olarak (production ve preview). Gizli anahtar dosyası bilgisayardan silindi; gerekirse Firebase'ten yeniden üretilir. Yapılan adımlar:

1. [console.firebase.google.com](https://console.firebase.google.com) → proje oluştur → **Android uygulaması ekle**. Paket adı: `com.jihatoruc.eslebul`. İnen `google-services.json` dosyasını proje klasörüne koy (Git'e girmez).
2. Firebase → **Proje ayarları → Hizmet hesapları → Yeni özel anahtar oluştur**. İnen JSON dosyasını **kimseyle paylaşma ve Git'e koyma**.
3. Terminalde `eas credentials` → Android → production → **Google Service Account Key for Push Notifications (FCM V1)** → o JSON'u yükle.
4. `google-services.json` dosyasını EAS'a gizli dosya olarak ekle: `GOOGLE_SERVICES_JSON` adıyla, `production` ortamına (`app.config.js` bunu okur).

Bu ayar yapılmadan derleme yine çalışır; yalnızca anlık bildirim kurulmaz, bildirimler eskisi gibi yaklaşık 15 dakikada bir gelir.

## 4. Sürüm çıkarırken

- Sürüm numarasını artır, AAB derle (`eas build --platform android --profile production`).
- Play Console → **Uygulama erişimi** bölümüne kampüs kodunu yaz, yoksa inceleyen kişi kapıdan geçemez.
- **Veri güvenliği** formu: cihaz kimliği olarak bildirim jetonu (bildirim iletmek için Expo ve Google ile paylaşılıyor). Bildirim izni (`POST_NOTIFICATIONS`) beyanı.
- Gizlilik politikası ve kullanım koşulları bu sürüme göre güncellendi (`docs/`).

## 5. Denemeler (iki telefonla)

| Deneme | Beklenen |
| --- | --- |
| Yeni kurulumda yanlış kod | "Kod yanlış" uyarısı, 8 yanlıştan sonra bir saat bekletir |
| Doğru kod | Uygulama açılır, yenilenince kod bir daha sorulmaz |
| A, B'ye mesaj yazar (B'nin uygulaması kapalı) | B'de birkaç saniye içinde "Yeni mesaj" bildirimi |
| A kayıp, B uygulama kapalıyken benzer "bulundu" ilanı verir | A'da eşleşme bildirimi |
| Bildirim izni kapalı | Bildirim gelmez, uygulama içinde her şey çalışır |
| Hesabı sil, yeniden aç | Kampüs kodu yeniden istenir |

Anlık bildirim gelmiyorsa: telefonda pil tasarrufu uygulamayı kısıtlıyor olabilir (özellikle Xiaomi, Huawei, Oppo). Kısıtı kaldırınca düzelir; kaldırılmasa da 15 dakikalık yedek yol bildirimi getirir.
