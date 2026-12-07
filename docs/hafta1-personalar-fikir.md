# Hafta 1 – Problem, kullanıcı, fikir ve kısıt

## Problem cümlesi (≤3 cümle)

Kampüste eşyasını kaybeden öğrenci, binaların güvenlik birimlerini tek tek arayıp soruşturuyor.
Eşyayı bulan kişi ise kime teslim edeceğini bilmediği için genelde bırakıyor ya da hiç bildirmiyor.
İki taraf da birbirinden habersiz kalıyor.

**Hedef kullanıcı grubu:** Tek bir üniversite kampüsündeki öğrenciler ve personel; ikincil olarak bina güvenlik birimleri / bölüm sekreterlikleri.

## 3 persona

| | Ayşe (kaybeden) | Mehmet (bulan) | Murat Bey (güvenlik görevlisi) |
|---|---|---|---|
| Profil | 20 yaş, Bilgisayar Müh. 2. sınıf, günün çoğu kütüphanede | 22 yaş, İnşaat Müh. 4. sınıf, derslikler arası hızlı geçiş | 45 yaş, Merkez Kütüphane güvenlik masası |
| Durum | Kablosuz kulaklığını kütüphanede ya da kantinde unuttu, tam yerini bilmiyor | Mühendislik girişinde bir kulaklık kılıfı buldu, dersi var | Masasında haftada 5–10 sahipsiz eşya birikiyor |
| Şu an ne yapıyor | Güvenlik birimlerini tek tek arıyor, WhatsApp gruplarına yazıyor | Eşyayı yerinde bırakıyor ya da en yakın masaya bırakıp unutuyor | Eşyaları defterde tutuyor, sahibi gelirse veriyor |
| Uygulamayı neden kullanır? | Bir kez ilan açıp eşleşme bildirimini beklemek, yüzlerce ilanı elle taramamak | 30 saniyede fotoğraf + bina seçip "bildirdim" demek, sahibini aramak zorunda kalmamak | Masadaki eşyaları sahipleriyle eşleştirip teslim etmek, masayı boşaltmak |

### AI'ın gerçek dışı varsayımları ve düzeltmeler

Personaların ilk taslağı AI (Claude) ile üretildi. Taslaktaki gerçekçi olmayan varsayımlar ve düzeltmeleri:

| # | AI taslağındaki varsayım | Neden gerçek dışı | Düzeltme |
|---|---|---|---|
| 1 | "Kaybeden öğrenci ilan açarken eşyasının fotoğrafını ekler." | Kişi eşyasını kaybettiği için elinde genelde fotoğrafı yoktur. | Kaybeden için fotoğraf **isteğe bağlı**. Eşleştirme öncelikle metin + bina + zamana dayanır, fotoğraf yalnızca bulan tarafta beklenir. |
| 2 | "Güvenlik birimleri uygulamayı sürekli kullanır ve her ilanı onaylar." | Güvenlik personelinin buna zamanı yok, kurum onayı da gerekir. | Güvenlik birimi **isteğe bağlı teslim noktası**. Sistem onlar olmadan da kişiden kişiye çalışır. |
| 3 | "Kampüsün her yerinde internet güçlüdür." | Kütüphane bodrumu, amfiler ve otopark gibi yerlerde Wi-Fi zayıf. | İlan **offline kuyruğa** alınır, bağlantı gelince gönderilir (kişisel kısıtla da örtüşüyor). |
| 4 | "Bulan kişi uzun bir form doldurmaya isteklidir." | Bulanın motivasyonu düşüktür, form uzarsa vazgeçer. | "Buldum" akışı en fazla 3 adım: fotoğraf → kısa açıklama → bina. |

> Not: Bu düzeltmeler en az 3 gerçek kişiyle yapılacak kısa görüşmelerle doğrulanacaktır.

## AI ile 20 fikir

AI'dan kampüs problemleri için 20 fikir istendi:

1. Yemekhane yoğunluk tahmini
2. Kütüphane boş masa takibi
3. Ders notu paylaşım pazarı
4. **Kampüs kayıp eşya ilan panosu**
5. Ring/servis canlı konum
6. Kulüp etkinlik takvimi
7. Ders programı çakışma uyarısı
8. Ev arkadaşı eşleştirme
9. İkinci el kitap alım-satım
10. Laboratuvar cihaz rezervasyonu
11. Sınav dönemi çalışma arkadaşı bulma
12. Kampüs içi yol tarifi (sınıf bulma)
13. Burs/staj ilanı toplayıcı
14. Spor salonu doluluk
15. Kampüs içi yemek paylaşımı (artan yemek)
16. Engelli erişim haritası
17. Otopark boş yer bildirimi
18. Hoca ofis saati randevusu
19. Kampüs geri dönüşüm takibi
20. Yurt arıza bildirimi

**Seçilen fikir: 4. Kampüs kayıp eşya ilan panosu.** Bu fikir, değiştirilerek **Kampüs Kayıp Eşya Ağı** oldu.

### AI önerisi / benim değişikliğim / neden

| AI önerisi | Benim değişikliğim | Neden değiştirdim |
|---|---|---|
| Kullanıcılar ilan açar, diğerleri listede filtreleyerek **elle arar**. | İki tarafın ilanları **otomatik eşleştirilir**, "bu muhtemelen senin eşyan" bildirimi gelir. | Elle arama zaten var olan uygulamaların yaptığı şey. Asıl sorun, iki tarafın birbirini aramak zorunda kalması. |
| Kelime/etiket ile arama | **Anlamsal metin benzerliği** (embedding): "siyah kulaklık" ≈ "kara renkli bluetooth kulaklık" | İnsanlar aynı eşyayı farklı kelimelerle anlatıyor, kelime eşleşmesi kaçırır. |
| Genel/şehir çapında platform, İngilizce arayüz | **Tek kampüs**, bina listesi, tamamen **Türkçe** | Konum + zaman filtresi bina düzeyinde olunca yanlış eşleşmeler azalır. Hedef kitle Türk öğrenciler. |
| Eşleşme doğru kabul edilir | Kullanıcı **"Hayır, bu değil"** diyebilir, öneri gizlenir | Sistem iki farklı siyah kulaklığı karıştırabilir, kullanıcı düzeltebilmeli. |
| Teslim kullanıcılara bırakılır | Uygulama içi mesajlaşma + **güvenlik birimi teslim noktası** önerisi | Yabancıyla buluşma kaygısını azaltır, güvenli bir teslim yeri sunar. |

## Kişisel kısıt ve kullanım planı

Eğitmenin atadığı kısıt: **İnternetsiz çalışma + gönderim kuyruğu** (07.12.2026'da bildirildi; bkz. [kisisel-kisit.md](kisisel-kisit.md))

Uygulama bu kısıtları zorlamadan, problemin doğal parçası olarak kullanır:

- **Kamera:** "Buldum" akışında eşyanın fotoğrafı doğrudan kameradan çekilir (expo-image-picker). Fotoğraf hem karşı tarafın eşyayı tanımasını sağlar hem de ileride görüntü benzerliği için kullanılır.
- **Offline:** İlan internet yokken telefondaki SQLite tablosuna (`outbox`) yazılır. Bağlantı geri gelince sırayla sunucuya gönderilir. Kullanıcı "gönderilmeyi bekliyor" durumunu görür.
- **Bildirim:** Eşleşme bulunduğunda push bildirim gelir.
- **Dinamik içerik:** "Kaybettim" ve "Buldum" seçimine göre form alanları ve sonraki ekranlar değişir.
