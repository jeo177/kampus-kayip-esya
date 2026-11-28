// Kampüsteki binalar. x/y: kütüphaneye göre metre cinsinden YAKLAŞIK konum (gerçek kampüs planıyla güncellenecek).
// Kategoriler ve zaman aralıkları aşağıda. Eşleştirmede konum skoru bu x/y değerlerinden hesaplanır.
export const BINALAR = [
  { id: 'kutuphane', x: 0, y: 0, ad: 'Merkez Kütüphane' },
  { id: 'muhendislik', x: 250, y: 120, ad: 'Mühendislik Fakültesi' },
  { id: 'fen-edebiyat', x: -220, y: 180, ad: 'Fen-Edebiyat Fakültesi' },
  { id: 'iibf', x: -300, y: -150, ad: 'İktisadi ve İdari Bilimler Fak.' },
  { id: 'yemekhane', x: 120, y: -200, ad: 'Merkez Yemekhane' },
  { id: 'spor', x: 600, y: -350, ad: 'Spor Salonu' },
  { id: 'rektorluk', x: -80, y: 420, ad: 'Rektörlük' },
  { id: 'yurt', x: 1100, y: 800, ad: 'Öğrenci Yurtları' },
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
