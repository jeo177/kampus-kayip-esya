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
