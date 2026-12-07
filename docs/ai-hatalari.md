# AI hataları (Hafta 4 – AI kodunu sorgulama)

Hafta 3'te AI'ın (Claude) yazdığı veri katmanı (`src/data/ilanRepository.js`) kılavuzdaki kontrol sorularıyla incelendi:
*Veri doğrulanıyor mu? Hata durumunda ne oluyor? Veri kaybolabilir mi?*
Bulunan 3 sorun aşağıda. Her biri ayrı bir commit ile düzeltildi.

## 1. Doğrulama hatası: anlamsız açıklama kabul ediliyordu

- **Yer:** `ilanDogrula()`, eski satır 38
- **Önce:**
  ```js
  if (aciklama.length < 5) hatalar.aciklama = 'Eşyayı en az 5 harfle anlat ...';
  ```
- **Neden sorun:** `"....."`, `"aaaaa"` gibi metinler 5 karakter olduğu için geçiyordu. Bu ilanlar eşleştirmede hiçbir kelime üretmez, sonsuza kadar eşleşmeden kuyrukta kalır. Tarayıcıda denendi: `"....."` ilanı kaydedildi (`docs/gorseller/h4-hata1-once.jpg`).
- **Sonra:**
  ```js
  const anlamli = kelimeler(aciklama).filter((k) => k.length >= 3 && !/^(.)\1+$/.test(k));
  if (aciklama.length < 5 || anlamli.length === 0) hatalar.aciklama = 'Eşyayı en az bir kelimeyle anlat ...';
  ```
- **Test:** `"....."`, `"aaaaa"`, `"!!! ??"`, `"ab cd"` reddediliyor; `"siyah kulaklık"`, `"cüzdan"` kabul ediliyor.
- **Commit:** `fe1b998`

## 2. Veri kaybı: okuma-değiştirme-yazma yarışı (race condition)

- **Yer:** `ilanEkle()`, `ilanGuncelle()`, `ilanSil()`, eski satır 71–83
- **Önce:**
  ```js
  export async function ilanGuncelle(id, degisiklik) {
    const liste = await ilanlariGetir();   // 1) oku
    await kaydet(liste.map(...));          // 2) baştan yaz
  }
  ```
- **Neden sorun:** Offline kuyruk (`senkron.js`) bağlantı gelince arka planda `ilanGuncelle` çağırır. Aynı anda kullanıcı yeni ilan eklerse ikisi de aynı eski listeyi okur, sonra yazan öncekinin yazdığını ezer. Ya yeni ilan kaybolur ya da "gönderildi" bilgisi kaybolur ve ilan sunucuya iki kez gider.
- **Kanıt:** `tests/siraliYazma.test.mjs` içindeki "ESKİ desen" testi, gecikmeli sahte depoda bir yazmanın kaybolduğunu gösteriyor.
- **Sonra:** Tüm yazmalar `siraliYazici()` ile sıraya alındı (`src/data/siraliYazma.js`). Bir işlem bitmeden sonraki okuma yapmıyor. Bir işlem hata verse bile sıradakiler çalışıyor (test edildi).
- **Commit:** `bb93297`

## 3. Veri kaybı: fotoğraf geçici adreste tutuluyordu

- **Yer:** `ilanEkle()`, eski satır 68
- **Önce:**
  ```js
  fotoUri: v.fotoUri ?? null,   // expo-image-picker'ın döndürdüğü adres
  ```
- **Neden sorun:** `expo-image-picker` fotoğrafı uygulamanın **önbellek** klasörüne koyar. Android depolama azalınca bu klasörü silebilir. Web'de adres `blob:` olur ve sayfa yenilenince geçersizleşir. İlan kalır ama fotoğrafı boş görünür. "Buldum" ilanında fotoğraf zorunlu olduğu için bu ciddi bir kayıp.
- **Sonra:** `fotoyuKaliciYap()` (`src/data/fotoKaydet.js`) fotoğrafı `Paths.document/fotograflar/` klasörüne kopyalıyor, web'de data URL'ye çeviriyor. Kopyalama başarısız olursa ilan yine kaydediliyor. İlan silinince fotoğraf dosyası da siliniyor.
- **Henüz test edilmedi:** Native kopyalama yalnızca gerçek cihazda doğrulanabilir (Expo Go testi bekliyor).
- **Commit:** `795afaf`

---

## Ek: Hata yönetimi ve offline davranış incelemesi

Aynı yöntemle `src/data/api.js` ve `src/data/senkron.js` da incelendi (*Hata durumunda ne oluyor? Ağ kesilince ne oluyor?*). Uygulama çökmüyordu ama 3 davranış hatası bulundu:

| Sorun | Neden sorun | Düzeltme |
|---|---|---|
| Hata ham metinle gösteriliyordu: "Gönderilemedi: Network request failed" | Kullanıcı ne yapacağını anlamıyor | Hatalar koda çevrildi (`SunucuHatasi`), `hataMesaji()` Türkçe ve yönlendirici cümle üretiyor |
| Sunucu bir ilanı reddederse (4xx) `break` ile kuyruk sonsuza dek tıkanıyordu | Arkadaki doğru ilanlar hiç gönderilmiyor | 4xx kalıcı sayılıyor, ilan "Sunucu kabul etmedi" olarak işaretlenip sıradakine geçiliyor; 409 başarılı sayılıyor |
| Kayıt başarılı, gönderim başarısızsa form "İlan kaydedilemedi" diyordu | Kullanıcı tekrar basınca aynı ilan iki kez oluşuyordu | Kayıt ve gönderim ayrıldı; mesaj "İlan telefona kaydedildi. …" |

Ayrıca kampüs Wi-Fi'sinin giriş sayfası durumu (`isInternetReachable === false`) çevrimdışı sayılıyor.

**Kanıt (tarayıcı, mobil görünüm, sahte sunucu ile):**

| Çevrimdışı kayıt | Sunucuya ulaşılamadı | Bağlantı gelince gönderildi |
|---|---|---|
| ![](gorseller/h4-offline-kayit.jpg) | ![](gorseller/h4-sunucuya-ulasilamadi.png) | ![](gorseller/h4-baglanti-gelince-gonderildi.jpg) |

Testler: `tests/api.test.mjs` (başarılı, 409, 500, 400, ulaşılamayan sunucu, mesajlar). Commit'ler: `b4e78a2`, `12da8ae`.

---

## 4. Veri kaybı: depo okunamayınca bütün ilanlar siliniyordu

- **Yer:** `ilanlariGetir()` ve onu kullanan `ilanEkle()`, `ilanGuncelle()`, `ilanSil()` – `src/data/ilanRepository.js`
- **Önce:**
  ```js
  } catch {
    return [];                        // okuma hatası "ilan yok" gibi görünüyor
  }
  // ilanEkle içinde:
  const liste = await ilanlariGetir();
  await kaydet([ilan, ...liste]);     // eski ilanların üzerine yalnızca yeni ilan yazılıyor
  ```
- **Neden sorun:** Boş liste dönmek ekranda göstermek için zararsız, ama üzerine yazmadan önce tehlikeli. Depo bir an okunamazsa gönderilmeyi bekleyen bütün ilanlar kayboluyor.
- **Kanıt:** `tests/kuyruk.test.mjs` içindeki "VERİ KAYBI" testi eski desende iki ilanın kaybolduğunu, yeni kodda korunduğunu gösteriyor.
- **Sonra:** Yazmadan önceki okuma `yazmakIcinOku()` ile yapılıyor (`src/data/guvenliOku.js`). Depo okunamazsa yazma iptal oluyor; kayıt bozuksa ham hâli yedekleniyor. Aynı düzeltme mesajlar, kararlar, silme ve teslim kuyruklarına da uygulandı.
