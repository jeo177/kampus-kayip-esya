# Hafta 2 – UI/UX tasarımı ve teknik mimari

## Ekran akışı (wireframe)

Figma: https://www.figma.com/design/iJAONnfhuE6SHnUwS7a0wy — 7 ekran, geçişler turuncu oklarla gösterildi.
Görsel: `docs/gorseller/wireframe-akis.png`

1. Açılış → (2 sn) → 2. Ana Sayfa → ("Kaybettim"/"Buldum") → 3. İlan Oluştur → ("İlanı gönder", offline ise kuyruk) →
4. İlanlarım → (eşleşme bulununca push bildirim) → 5. Eşleşme Önerileri → (karta dokun) → 6. Eşleşme Detayı →
("Onayla ve mesajlaş") → 7. Mesajlaşma. "Hayır, bu değil" seçilince öneri gizlenir ve kullanıcı İlanlarım ekranına döner.

## Rakip incelemesi (Google Play)

| | Lost And Found (Techju) | Ai Lost & Found – Lost Property (Amir Sayed) |
|---|---|---|
| İndirme | 10 B+ | 5 B+ |
| Açıklama özeti | İlan + fotoğraf + konum raptiyesi, yakındaki ilanları listeleme, sahte ilan bildirme | Havaalanı, metro, okul gibi her yer için kayıp/bulunan ilanı, arama/mesaj/görüntülü görüşme, "#etiket" ile otomatik bildirim |
| Eşleştirme | Yok, kullanıcı yakındaki ilanları **elle tarar** | Etiket (#) eşleşmesi, yani kelime düzeyinde. Anlamsal benzerlik yok |
| Kapsam | Genel, konum tabanlı | Dünya geneli, çok genel |
| Dil | Otomatik çeviri Türkçe | Otomatik çeviri Türkçe |
| Reklam | Var | Var |

**Farkımız (tek cümle):** Rakipler kullanıcının ilanları elle taramasını ya da doğru etiketi yazmasını bekliyor. Biz açıklamayı anlamsal olarak karşılaştırıp bina ve zaman filtresiyle eşleşmeyi kendimiz öneriyoruz. Uygulama tek kampüse özel ve tamamen Türkçe.

## Üç mimari karşılaştırması

| | A) Firebase (Firestore + Storage + FCM) | B) REST API: Supabase (PostgreSQL + pgvector + Storage + Edge Functions) | C) Yalnız yerel SQLite |
|---|---|---|---|
| Artılar | Expo ile kolay kurulum, gerçek zamanlı dinleme, hazır offline önbellek | SQL ile ilişkisel veri (ilan–eşleşme–mesaj). **pgvector** ile embedding benzerliği doğrudan veritabanında hesaplanır. Ücretsiz katman, kart gerektirmez. Satır düzeyi güvenlik (RLS) | İnternetsiz tam çalışır, sunucu maliyeti yok, en basit |
| Eksiler | Eşleştirme için Cloud Functions gerekir, bu da Blaze (kartlı) plan demek. NoSQL'de ilişkisel sorgular (eşleşme + mesaj) zor. Vektör araması yeni ve sınırlı | Offline önbellek hazır değil, kendimiz yazmalıyız. Kurulumu Firebase'den biraz uzun | **Kaybeden ve bulan farklı telefonlarda.** Veri paylaşılmadan eşleştirme imkânsız, bu yüzden problemi çözmüyor |
| Kısıtın etkisi | Offline önbellek var ama kuyruk mantığı sınırlı | Offline için yerel SQLite `outbox` kuyruğu eklenir | Offline doğal, ama paylaşım yok |

**Seçim: B + yerel SQLite kuyruğu (hibrit).**
Asıl teknik iş anlamsal eşleştirme. pgvector bunu tek bir SQL sorgusuyla yapıyor (`ORDER BY embedding <=> $1`), konum ve zaman filtresi aynı sorguya eklenebiliyor.
A seçeneği eşleştirme için ücretli plan ve karmaşık NoSQL sorguları gerektiriyor. C seçeneği tek başına problemi çözemiyor, ama offline kısıtı için kuyruk olarak B'nin içinde kullanılıyor.

## Mimari diyagram (katmanlar)

```
UI (Ekranlar: Açılış, Ana Sayfa, İlan Oluştur, İlanlarım, Eşleşmeler, Detay, Mesaj)
   │  kullanıcı olayları
   ▼
Durum / hook katmanı (ViewModel karşılığı: useIlanlar, useEslesmeler, useBaglanti)
   │
   ▼
Repository (IlanRepository, EslesmeRepository, MesajRepository)
   ├──► Yerel SQLite (expo-sqlite): outbox kuyruğu + önbellek   ◄── offline
   └──► Supabase istemcisi (REST)
            ├── PostgreSQL + pgvector (ilanlar, eşleşmeler, mesajlar)
            ├── Storage (eşya fotoğrafları)
            └── Edge Function "eslestir": yeni ilan → embedding → benzer ilanlar
                    └── Expo Push → kullanıcıya "bu senin eşyan olabilir" bildirimi
```

## Veri modeli

| Tablo | Alanlar | Nerede | Kim erişir |
|---|---|---|---|
| `kullanicilar` | id, ad, e-posta (okul), push_token, olusturma | Supabase Auth + tablo | Kişi kendi kaydını görür |
| `binalar` | id, ad, enlem, boylam | Supabase (sabit liste) | Herkes okur |
| `ilanlar` | id, kullanici_id, tur (kayip/bulundu), aciklama, kategori, bina_id, zaman_baslangic, zaman_bitis, foto_url, embedding vector(384), durum (aktif/eslesti/teslim) | Supabase | Herkes aktif ilanın özetini görür, düzenlemeyi yalnız sahibi yapar (RLS) |
| `eslesmeler` | id, kayip_ilan_id, bulunan_ilan_id, skor, durum (onerildi/onaylandi/reddedildi), olusturma | Supabase | Yalnız iki ilanın sahipleri |
| `mesajlar` | id, eslesme_id, gonderen_id, metin, olusturma | Supabase | Yalnız eşleşmenin iki tarafı |
| `outbox` (yerel) | yerel_id, islem, veri_json, foto_yolu, deneme_sayisi, olusturma | Telefondaki SQLite | Yalnız o cihaz |

Kişisel veri en azda tutulur. Telefon numarası istenmez, iletişim uygulama içi mesajla yapılır.
