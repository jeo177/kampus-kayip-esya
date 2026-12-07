// Uygulamanın kapsamı: Muş Alparslan Üniversitesi yerleşkesi.
export const KAMPUS = {
  ad: 'Muş Alparslan Üniversitesi',
  yerleske: 'Külliye Yerleşkesi',
};

const BELGE = 'https://github.com/jeo177/kampus-kayip-esya/blob/main/docs/';
export const KOSULLAR_URL = `${BELGE}kullanim-kosullari.md`;
export const GIZLILIK_URL = `${BELGE}gizlilik-politikasi.md`;

// Yerleşkedeki binalar. x/y: Merkez Kütüphane'ye göre metre cinsinden YAKLAŞIK konum
// (yerleşke planıyla güncellenecek). Eşleştirmede konum puanı bu değerlerden hesaplanır.
// id'ler değiştirilmez: sunucudaki ilanlar bina_id olarak bunları tutar.
export const BINALAR = [
  { id: 'kutuphane', x: 0, y: 0, ad: 'Merkez Kütüphane' },
  { id: 'muhendislik', x: 250, y: 120, ad: 'Mühendislik-Mimarlık Fakültesi' },
  { id: 'fen-edebiyat', x: -220, y: 180, ad: 'Fen-Edebiyat Fakültesi' },
  { id: 'egitim', x: -380, y: 60, ad: 'Eğitim Fakültesi' },
  { id: 'iibf', x: -300, y: -150, ad: 'İktisadi ve İdari Bilimler Fakültesi' },
  { id: 'saglik', x: 330, y: -120, ad: 'Sağlık Bilimleri Fakültesi' },
  { id: 'yemekhane', x: 120, y: -200, ad: 'Merkez Yemekhane' },
  { id: 'rektorluk', x: -80, y: 420, ad: 'Rektörlük' },
  { id: 'spor', x: 600, y: -350, ad: 'Spor Salonu' },
  { id: 'yurt', x: 1100, y: 800, ad: 'KYK Öğrenci Yurdu' },
  // Ayrı yerleşkede; uzak olduğu için diğer binalarla eşleşme puanı düşük kalır.
  { id: 'islami-ilimler', x: 4000, y: 2500, ad: 'İslami İlimler Fakültesi' },
];

export const KATEGORILER = ['Elektronik', 'Kimlik / Kart', 'Cüzdan / Para', 'Anahtar', 'Giyim', 'Çanta', 'Kitap / Defter', 'Diğer'];

// Kullanıcının "ne zaman?" seçenekleri: kaç saat önceye kadar olabileceği.
export const ZAMAN_ARALIKLARI = [
  { id: '1s', ad: 'Son 1 saat', saat: 1 },
  { id: '3s', ad: 'Son 3 saat', saat: 3 },
  { id: 'bugun', ad: 'Bugün', saat: 24 },
  { id: '3g', ad: 'Son 3 gün', saat: 72 },
  { id: '1h', ad: 'Son 1 hafta', saat: 168 },
];

export const binaAdi = (id) => BINALAR.find((b) => b.id === id)?.ad ?? 'Bilinmeyen yer';

export const binaBul = (id) => BINALAR.find((b) => b.id === id);
