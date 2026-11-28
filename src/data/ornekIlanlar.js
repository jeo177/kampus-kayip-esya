// TEST/DEMO verisi: sunucu bağlanana kadar eşleştirmeyi tek telefonda denemek için
// "kampüsteki diğer kullanıcıların" ilanlarını taklit eder. Ekranda "Örnek" etiketiyle gösterilir,
// Profil ekranından tek dokunuşla eklenir ya da kaldırılır. Gerçek kullanıcı verisi değildir.
const SAAT = 3600000;

export function ornekIlanlariUret(simdi = Date.now()) {
  const ilan = (id, tur, aciklama, kategori, binaId, saatOnce, sure = 2) => ({
    id: `ornek-${id}`,
    sahip: 'ornek',
    tur,
    aciklama,
    kategori,
    binaId,
    zamanBaslangic: simdi - saatOnce * SAAT,
    zamanBitis: simdi - Math.max(0, saatOnce - sure) * SAAT,
    fotoUri: null,
    durum: 'aktif',
    senkron: 'gonderildi',
    denemeSayisi: 0,
    olusturma: simdi - Math.max(0, saatOnce - sure) * SAAT,
  });
  return [
    ilan('1', 'bulundu', 'Kara renkli bluetooth kulaklık, mavi kılıflı', 'Elektronik', 'muhendislik', 1, 1),
    ilan('2', 'bulundu', 'Siyah kulak içi kulaklık', 'Elektronik', 'spor', 20, 1),
    ilan('3', 'bulundu', 'Kahverengi deri cüzdan, içinde kart var', 'Cüzdan / Para', 'yemekhane', 3, 1),
    ilan('4', 'bulundu', 'Gri metal termos', 'Diğer', 'kutuphane', 5, 1),
    ilan('5', 'bulundu', 'Öğrenci kimlik kartı', 'Kimlik / Kart', 'iibf', 2, 1),
    ilan('6', 'bulundu', 'Lacivert şemsiye', 'Diğer', 'fen-edebiyat', 6, 1),
    ilan('7', 'kayip', 'Anahtarlık, iki anahtar ve kırmızı kalp süsü', 'Anahtar', 'muhendislik', 4, 4),
    ilan('8', 'kayip', 'Gri sırt çantası, içinde laptop', 'Çanta', 'kutuphane', 6, 6),
  ];
}
