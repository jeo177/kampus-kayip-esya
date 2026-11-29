// Türkçe eşya açıklamalarını karşılaştıran benzerlik motoru (telefonda, internetsiz çalışır).
// Sunucuda embedding tabanlı eşleştirme gelene kadar ve offline durumda bu kullanılır.
// Saf JavaScript: React Native'e bağımlı değil, Node ile test edilebilir (tests/benzerlik.test.mjs).

const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

export function normalize(metin) {
  return (metin ?? '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (h) => HARF[h])
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const DURAK = new Set([
  've', 'ile', 'bir', 'bu', 'su', 'cok', 'gibi', 'olan', 'var', 'yok', 'de', 'da', 'mi', 'icin',
  'uzerinde', 'icinde', 'renk', 'renkli', 'rengi', 'marka', 'model', 'tane', 'adet', 'biraz', 'en',
  // İlan cümlelerinde geçen ama eşyayı anlatmayan kelimeler ("fare buldum", "cüzdanımı kaybettim")
  'buldum', 'bulundu', 'bulunan', 'bulmustum', 'kaybettim', 'kaybetim', 'kayboldu', 'kaybolan', 'kayip', 'unuttum',
  'dustu', 'dusurdum', 'galiba', 'sanirim', 'herhalde', 'benim', 'bende', 'yerde', 'masada', 'masasinda', 'sirada',
  'yaninda', 'gibi', 'olabilir', 'lutfen', 'acil', 'yardim', 'eden', 'varsa', 'gordu', 'goren', 'bir', 'iki',
]);

// Eş anlamlı / aynı nesneyi anlatan kelimeler tek bir köke bağlanır.
const ES_ANLAM = {
  siyah: ['siyah', 'kara'],
  beyaz: ['beyaz', 'ak'],
  gri: ['gri', 'fume', 'gumus'],
  mavi: ['mavi', 'lacivert', 'turkuaz'],
  kirmizi: ['kirmizi', 'bordo'],
  yesil: ['yesil', 'haki'],
  kahverengi: ['kahverengi', 'kahve', 'taba'],
  pembe: ['pembe', 'mor'],
  kulaklik: ['kulaklik', 'kulakici', 'airpods', 'airpod', 'earbuds', 'headset'],
  kablosuz: ['kablosuz', 'bluetooth', 'wireless'],
  telefon: ['telefon', 'cep', 'iphone', 'android', 'akilli'],
  cuzdan: ['cuzdan', 'portfoy', 'kartlik'],
  anahtar: ['anahtar', 'anahtarlik'],
  kart: ['kart', 'kimlik', 'ogrenci', 'pasokart', 'kartim'],
  canta: ['canta', 'sirt', 'cantasi', 'bel'],
  sise: ['sise', 'termos', 'matara', 'suluk', 'bardak'],
  gozluk: ['gozluk', 'gunes'],
  mont: ['mont', 'ceket', 'kaban', 'yagmurluk'],
  kazak: ['kazak', 'hirka', 'sweatshirt', 'sweat'],
  laptop: ['laptop', 'bilgisayar', 'notebook', 'macbook'],
  sarj: ['sarj', 'powerbank', 'kablo', 'adaptor'],
  defter: ['defter', 'ajanda', 'not'],
  kilif: ['kilif', 'kapak'],
  // Elektronik
  fare: ['fare', 'mouse', 'maus'],
  klavye: ['klavye', 'keyboard'],
  tablet: ['tablet', 'ipad'],
  saat: ['saat', 'watch', 'smartwatch'],
  bellek: ['bellek', 'usb', 'flash', 'flas', 'harddisk', 'disk'],
  hesap: ['hesap', 'hesapmakinesi', 'calculator'],
  // Kişisel eşya
  semsiye: ['semsiye', 'umbrella'],
  atki: ['atki', 'bere', 'eldiven', 'sal', 'boyunluk'],
  yuzuk: ['yuzuk', 'kolye', 'bilezik', 'bileklik', 'kupe', 'taki'],
  kitap: ['kitap', 'roman', 'ders'],
  kalem: ['kalem', 'kalemlik', 'kursun', 'tukenmez', 'dolmakalem'],
  dosya: ['dosya', 'klasor', 'fotokopi'],
};
const KOK = new Map();
for (const [kok, liste] of Object.entries(ES_ANLAM)) for (const k of liste) KOK.set(k, kok);

// Kaba Türkçe ek atma: "kılıfı" -> "kilif", "anahtarları" -> "anahtar".
const EKLER = ['lari', 'leri', 'lar', 'ler', 'li', 'lu', 'si', 'su', 'in', 'un', 'da', 'de', 'ta', 'te', 'i', 'u', 'm'];
function kokBul(kelime) {
  if (KOK.has(kelime)) return KOK.get(kelime);
  let k = kelime;
  for (let tur = 0; tur < 2; tur++) {
    const ek = EKLER.find((e) => k.endsWith(e) && k.length - e.length >= 3);
    if (!ek) break;
    k = k.slice(0, -ek.length);
    if (KOK.has(k)) return KOK.get(k);
  }
  return k;
}

export function kelimeler(metin) {
  const sonuc = new Set();
  for (const k of normalize(metin).split(' ')) {
    if (!k || DURAK.has(k) || /^\d+$/.test(k)) continue;
    sonuc.add(kokBul(k));
  }
  return [...sonuc];
}

// Kökten, metinde geçen asıl Türkçe yazılışa (kulaklik -> "kulaklık") eşlem: ekranda gösterim için.
function yazilislar(metin) {
  const m = new Map();
  for (const ham of (metin ?? '').toLocaleLowerCase('tr-TR').split(/[^a-z0-9çğıöşüâîû]+/)) {
    const n = normalize(ham);
    if (!n || DURAK.has(n) || /^d+$/.test(n)) continue;
    const kok = kokBul(n);
    if (!m.has(kok)) m.set(kok, ham);
  }
  return m;
}

// Yazım hatalarına dayanıklılık: harf üçlüleri (trigram) ile Dice benzerliği.
function ucluler(k) {
  const s = `  ${k} `;
  const u = new Set();
  for (let i = 0; i < s.length - 2; i++) u.add(s.slice(i, i + 3));
  return u;
}
function kelimeBenzerligi(a, b) {
  if (a === b) return 1;
  if (a.length < 4 || b.length < 4) return 0; // kısa kelimelerde bulanık eşleşme yanıltıcı
  const A = ucluler(a);
  const B = ucluler(b);
  let ortak = 0;
  for (const x of A) if (B.has(x)) ortak++;
  const dice = (2 * ortak) / (A.size + B.size);
  return dice >= 0.6 ? dice : 0;
}

// 0..1 arası metin benzerliği ve ortak kelimeler.
export function metinBenzerligi(m1, m2) {
  const A = kelimeler(m1);
  const B = kelimeler(m2);
  if (!A.length || !B.length) return { skor: 0, ortak: [] };
  let toplam = 0;
  const ortak = [];
  const [kucuk, buyuk] = A.length <= B.length ? [A, B] : [B, A];
  const yazilisA = yazilislar(m1);
  const yazilisB = yazilislar(m2);
  for (const a of kucuk) {
    let enIyi = 0;
    let enIyiKelime = null;
    for (const b of buyuk) {
      const s = kelimeBenzerligi(a, b);
      if (s > enIyi) { enIyi = s; enIyiKelime = b; }
    }
    // Ortak kelime ilk metindeki (kaybedilen) yazılışıyla gösterilir.
    if (enIyi > 0) ortak.push(yazilisA.get(a) ?? yazilisA.get(enIyiKelime) ?? yazilisB.get(enIyiKelime) ?? enIyiKelime);
    toplam += enIyi;
  }
  // Küçük kümenin ne kadarı karşılandı (ağırlık 0.7) + genel örtüşme (0.3)
  const kapsama = toplam / kucuk.length;
  const dengeli = (2 * toplam) / (A.length + B.length);
  return { skor: Math.min(1, 0.7 * kapsama + 0.3 * dengeli), ortak };
}

function konumSkoru(b1, b2) {
  if (!b1 || !b2) return { skor: 0.3, mesafe: null };
  if (b1.id === b2.id) return { skor: 1, mesafe: 0 };
  const m = Math.hypot(b1.x - b2.x, b1.y - b2.y);
  return { skor: m <= 300 ? 0.8 : m <= 700 ? 0.5 : 0.2, mesafe: Math.round(m) };
}

// Bulunan eşya, kaybedilme aralığından önce bulunmuş olamaz. Sonra bulunduysa zaman geçtikçe skor düşer.
function zamanSkoru(kayip, bulunan) {
  const GUN = 86400000;
  if (bulunan.zamanBitis < kayip.zamanBaslangic) return { skor: 0, farkSaat: null };
  const fark = Math.max(0, bulunan.zamanBaslangic - kayip.zamanBitis);
  const skor = fark <= 0 ? 1 : fark <= GUN ? 0.8 : fark <= 3 * GUN ? 0.5 : fark <= 7 * GUN ? 0.25 : 0.05;
  return { skor, farkSaat: Math.round(fark / 3600000) };
}

export const ESIK = 0.5;
export const METIN_ALT_SINIR = 0.3;

// Bir kayıp ile bir bulunan ilanı karşılaştırır. binaBul: id -> {id, ad, x, y}
export function ilanSkoru(kayip, bulunan, binaBul) {
  const metin = metinBenzerligi(kayip.aciklama, bulunan.aciklama);
  const kategori = kayip.kategori && kayip.kategori === bulunan.kategori ? 1 : 0;
  const konum = konumSkoru(binaBul(kayip.binaId), binaBul(bulunan.binaId));
  const zaman = zamanSkoru(kayip, bulunan);
  let skor = 0.55 * metin.skor + 0.15 * kategori + 0.15 * konum.skor + 0.15 * zaman.skor;
  // Metin hiç benzemiyorsa sadece aynı binada olmak eşleşme sayılmaz.
  if (metin.skor < METIN_ALT_SINIR || zaman.skor === 0) skor = Math.min(skor, ESIK - 0.01);
  return {
    skor: Math.round(skor * 100) / 100,
    parcalar: { metin: metin.skor, kategori, konum: konum.skor, zaman: zaman.skor },
    ortakKelimeler: metin.ortak,
    mesafe: konum.mesafe,
    farkSaat: zaman.farkSaat,
  };
}
