# İmzalama notu (Hafta 3–4)

Kılavuz imzalı sürümü Android Studio ile anlatıyor. Bu bilgisayarda Java ve Android SDK yok;
proje Expo olduğu için aynı iş **EAS Build** (Expo'nun bulut derleme servisi) ile yapıldı.

## Ayarlar

| Ayar | Değer | Nerede |
|---|---|---|
| Paket adı (applicationId) | `com.jihatoruc.eslebul` (0.6.0 ve öncesinde `com.jihatoruc.kampuskayipesya`; Play yüklemesinden önce değiştirildi) | `app.json` → `android.package` |
| Sürüm adı (versionName) | `0.4.0` | `app.json` → `version` |
| Sürüm kodu (versionCode) | `1` (her yüklemede artırılacak) | `app.json` → `android.versionCode` |
| AAB profili | `production` → `app-bundle` | `eas.json` |
| APK profili | `preview` → `apk` (telefona doğrudan kurulur) | `eas.json` |
| EAS projesi | `@jihat/kampus-kayip-esya` | `app.json` → `extra.eas.projectId` |

## Adımlar

1. `npx eas-cli init` → proje EAS hesabına bağlandı.
2. `npx eas-cli build -p android --profile production` → ilk derlemede **keystore EAS bulutunda oluşturuldu**.
3. Aynı keystore ile `--profile preview` → demo APK.

## Sonuç (29.11.2026)

| Çıktı | Sürüm | Durum |
|---|---|---|
| AAB (mağaza) | 0.4.0 (1) | Başarılı · derleme `f4711a20` |
| APK (demo) | 0.4.0 (1) | Başarılı · derleme `f1d0b84d` |

İndirme bağlantıları expo.dev → Projects → kampus-kayip-esya → Builds sayfasındadır.

## Çıkan sorunlar ve çözümler

- **Java / Android Studio yok:** Yerel imzalama yapılamadı → bulut derleme (EAS) kullanıldı.
- **Keystore'un kaybolma riski (kılavuzdaki "sık yapılan hata"):** Keystore Git'e girmiyor (`.gitignore`: `*.keystore`, `credentials.json`), EAS hesabında saklanıyor. Yedek için `npx eas-cli credentials` → Android → "Download credentials" ile şifreli bir kopya güvenli bir yere alınmalı.
- **Play App Signing:** Play Console'a ilk AAB yüklenince Google uygulama imzalamayı devralır; EAS keystore'u o andan itibaren **yükleme anahtarı** olur.

## Henüz yapılmadı

- Play Console hesabı ve iç test kanalına yükleme (ertelendi).
- APK'nin gerçek telefonda denenmesi.
- Bu derlemeler `ce13311` commit'indeki kodu içerir; sonraki hata yönetimi düzeltmeleri bir sonraki derlemede (versionCode 2) yer alacak.
