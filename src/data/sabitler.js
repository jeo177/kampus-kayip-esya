// Kampüsteki binalar ve eşya kategorileri. Eşleştirmede konum filtresi için bina_id kullanılır.
export const BINALAR = [
  { id: 'kutuphane', ad: 'Merkez Kütüphane' },
  { id: 'muhendislik', ad: 'Mühendislik Fakültesi' },
  { id: 'fen-edebiyat', ad: 'Fen-Edebiyat Fakültesi' },
  { id: 'iibf', ad: 'İktisadi ve İdari Bilimler Fak.' },
  { id: 'yemekhane', ad: 'Merkez Yemekhane' },
  { id: 'spor', ad: 'Spor Salonu' },
  { id: 'rektorluk', ad: 'Rektörlük' },
  { id: 'yurt', ad: 'Öğrenci Yurtları' },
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
