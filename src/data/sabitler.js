// Uygulamanın kapsamı: Muş Alparslan Üniversitesi yerleşkesi.
export const KAMPUS = {
  ad: 'Muş Alparslan Üniversitesi',
  yerleske: 'Külliye Yerleşkesi',
};

const BELGE = 'https://github.com/jeo177/kampus-kayip-esya/blob/main/docs/';
export const KOSULLAR_URL = `${BELGE}kullanim-kosullari.md`;
export const GIZLILIK_URL = `${BELGE}gizlilik-politikasi.md`;

// Yerleşkedeki binalar. x/y: Merkez Kütüphane'ye göre metre (x doğu, y kuzey).
// osm: binanın OpenStreetMap kimliği; doluysa x/y haritadaki gerçek konumdur (scripts/harita-uret.mjs).
// osm: null ise bina haritada adıyla bulunamadı; x/y yaklaşıktır ve haritada işaretlenmez.
// Eşleştirmede konum puanı x/y'den hesaplanır. id'ler değiştirilmez: sunucudaki ilanlar bina_id olarak bunları tutar.
export const BINALAR = [
  { id: 'kutuphane', osm: 694297093, x: 0, y: 0, ad: 'Merkez Kütüphane' },
  { id: 'muhendislik', osm: null, x: 250, y: 120, ad: 'Mühendislik-Mimarlık Fakültesi' },
  { id: 'fen-edebiyat', osm: null, x: -220, y: 180, ad: 'Fen-Edebiyat Fakültesi' },
  { id: 'egitim', osm: 694297169, x: 43, y: -294, ad: 'Eğitim Fakültesi' },
  { id: 'iibf', osm: null, x: -300, y: -150, ad: 'İktisadi ve İdari Bilimler Fakültesi' },
  { id: 'saglik', osm: null, x: 330, y: -120, ad: 'Sağlık Bilimleri Fakültesi' },
  { id: 'yemekhane', osm: 694297053, x: -148, y: 15, ad: 'Merkez Yemekhane' },
  { id: 'rektorluk', osm: 694297147, x: 221, y: -194, ad: 'Rektörlük' },
  { id: 'spor', osm: 476645853, x: -613, y: -100, ad: 'Spor Salonu' },
  { id: 'yurt', osm: null, x: 1100, y: 800, ad: 'KYK Öğrenci Yurdu' },
  // Ayrı yerleşkede; uzak olduğu için diğer binalarla eşleşme puanı düşük kalır.
  { id: 'islami-ilimler', osm: null, x: 4000, y: 2500, ad: 'İslami İlimler Fakültesi' },
];

export const KATEGORILER = ['Elektronik', 'Kimlik / Kart', 'Cüzdan / Para', 'Anahtar', 'Giyim', 'Çanta', 'Kitap / Defter', 'Diğer'];

// Fotoğrafında kişisel bilgi (ad, numara, vesikalık) görünebilen kategoriler.
// İlan fotoğrafları uygulamayı kullanan herkese açıktır; bu kategorilerde formda uyarı gösterilir.
export const HASSAS_KATEGORILER = ['Kimlik / Kart', 'Cüzdan / Para'];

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
