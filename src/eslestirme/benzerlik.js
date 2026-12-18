// Türkçe eşya açıklamalarını karşılaştıran benzerlik motoru (telefonda, internetsiz ve ücretsiz çalışır).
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
  've', 'ile', 'bir', 'bu', 'su', 'cok', 'gibi', 'olan', 'var', 'yok', 'de', 'da', 'te', 'ta', 'mi', 'icin',
  'uzerinde', 'icinde', 'renk', 'renkli', 'rengi', 'marka', 'model', 'tane', 'adet', 'biraz', 'en',
  // İlan cümlelerinde geçen ama eşyayı anlatmayan kelimeler ("fare buldum", "cüzdanımı kaybettim")
  'buldum', 'bulundu', 'bulunan', 'bulmustum', 'kaybettim', 'kaybetim', 'kayboldu', 'kaybolan', 'kayip', 'unuttum',
  'dustu', 'dusurdum', 'galiba', 'sanirim', 'herhalde', 'benim', 'bende', 'yerde', 'masada', 'masasinda', 'sirada',
  'yaninda', 'gibi', 'olabilir', 'lutfen', 'acil', 'yardim', 'eden', 'varsa', 'gordu', 'goren', 'bir', 'iki',
  // Zaman sözleri. "Salı günü" yazısındaki "sali" burada olmasa "şal" sanılırdı.
  'dun', 'bugun', 'gun', 'gunu', 'sabah', 'ogle', 'oglen', 'ogleden', 'aksam', 'once', 'sonra', 'civari', 'civarinda', 'saatinde', 'saatlerinde',
  'pazartesi', 'sali', 'carsamba', 'persembe', 'cuma', 'cumartesi', 'pazar',
  // Tek başına eşya olmayan ön adlar: "akıllı saat", "cep telefonu", "sırt çantası", "güneş gözlüğü", "öğrenci kartı"
  'akilli', 'cep', 'sirt', 'bel', 'gunes', 'ogrenci', 'ders', 'dersten',
  // Ton sözleri tek başına bir şey anlatmaz: "koyu mavi" ile "mavi" aynı renktir.
  'acik', 'koyu',
]);

// Eş anlamlı / aynı nesneyi anlatan kelimeler tek bir köke bağlanır.
// Yeni kelime eklerken: küçük harf, Türkçe karaktersiz (ş -> s) ve yalnızca tek bir grupta olmalı.
// Birden çok eşya üreten markalar (Samsung, Casio, JBL...) eklenmez, yanlış eşleşme doğurur.
export const ES_ANLAM = {
  siyah: ['siyah', 'kara'],
  beyaz: ['beyaz', 'ak'],
  gri: ['gri', 'fume', 'gumus'],
  mavi: ['mavi', 'lacivert', 'turkuaz'],
  kirmizi: ['kirmizi', 'bordo'],
  yesil: ['yesil', 'haki'],
  kahverengi: ['kahverengi', 'kahve', 'taba'],
  pembe: ['pembe', 'mor'],
  sari: ['sari'],
  turuncu: ['turuncu'],
  bej: ['bej'],
  // Elektronik
  kulaklik: ['kulaklik', 'kulakici', 'kulakustu', 'airpods', 'airpod', 'airpots', 'earpods', 'earbuds', 'buds', 'freebuds', 'headset', 'headphone'],
  kablosuz: ['kablosuz', 'bluetooth', 'blutooth', 'blutut', 'wireless'],
  kablolu: ['kablolu'],
  hoparlor: ['hoparlor', 'speaker'],
  telefon: ['telefon', 'iphone', 'ayfon', 'android'],
  laptop: ['laptop', 'leptop', 'labtop', 'bilgisayar', 'dizustu', 'notebook', 'macbook'],
  tablet: ['tablet', 'ipad'],
  sarj: ['sarj', 'sarz', 'powerbank', 'kablo', 'adaptor', 'adapter'],
  kilif: ['kilif', 'kapak', 'kutu', 'case'],
  fare: ['fare', 'mouse', 'mause', 'maus'],
  klavye: ['klavye', 'keyboard'],
  saat: ['saat', 'watch', 'smartwatch', 'amazfit', 'garmin', 'fitbit'],
  bellek: ['bellek', 'usb', 'flash', 'flas', 'fles', 'harddisk', 'disk', 'hdd', 'ssd'],
  hesap: ['hesap', 'hesapmakinesi', 'calculator'],
  // Kart, cüzdan, anahtar
  cuzdan: ['cuzdan', 'portfoy', 'portmone', 'kartlik'],
  kart: ['kart', 'kartim', 'kimlik', 'paso', 'pasokart'],
  ehliyet: ['ehliyet'],
  anahtar: ['anahtar', 'anahtarlik'],
  // Çanta ve kap
  canta: ['canta', 'cantasi', 'backpack', 'eastpak'],
  valiz: ['valiz', 'bavul'],
  poset: ['poset', 'torba'],
  sise: ['sise', 'termos', 'matara', 'suluk', 'bardak', 'kupa', 'stanley'],
  // Giyim ve aksesuar
  gozluk: ['gozluk', 'rayban', 'oakley'],
  mont: ['mont', 'ceket', 'kaban', 'palto', 'parka', 'anorak', 'pardosu', 'pardesu', 'trenckot', 'yagmurluk'],
  kazak: ['kazak', 'hirka', 'suveter', 'sweatshirt', 'sweetshirt', 'sweat', 'swit', 'hoodie'],
  tisort: ['tisort', 'tshirt'],
  esofman: ['esofman', 'esortman'],
  ayakkabi: ['ayakkabi', 'krampon', 'sneaker', 'bot', 'cizme'],
  sapka: ['sapka', 'kep', 'bere'],
  atki: ['atki', 'kaskol', 'boyunluk', 'sal', 'esarp', 'fular', 'basortu', 'tulbent'],
  eldiven: ['eldiven'],
  semsiye: ['semsiye', 'umbrella'],
  yuzuk: ['yuzuk', 'alyans'],
  kolye: ['kolye'],
  kupe: ['kupe'],
  bileklik: ['bileklik', 'bilezik', 'miband'],
  tespih: ['tespih', 'tesbih'],
  // Kitap, defter, kırtasiye
  kitap: ['kitap', 'roman'],
  defter: ['defter', 'ajanda', 'bloknot', 'not'],
  kalem: ['kalem', 'kalemlik', 'kursun', 'tukenmez', 'dolmakalem', 'rotring', 'versatil'],
  dosya: ['dosya', 'klasor', 'fotokopi', 'evrak', 'belge'],
};
const KOK = new Map();
for (const [kok, liste] of Object.entries(ES_ANLAM)) for (const k of liste) KOK.set(k, kok);

// Eşyayı değil özelliğini anlatan kökler: renkler ve kablosuz/kablolu.
// Yalnızca bunlar ortaksa iki ilan aynı eşya sayılmaz ("siyah kulaklık" ile "siyah mouse").
export const SIFAT = new Set([
  'siyah', 'beyaz', 'gri', 'mavi', 'kirmizi', 'yesil', 'kahverengi', 'pembe', 'sari', 'turuncu', 'bej', 'kablosuz', 'kablolu',
]);

// İki kelimeyle yazılan tek eşyalar listedeki karşılığına çevrilir; sonuna ek gelebilir ("power bankımı").
const IKILI = [
  { ara: /\bray ban/g, yaz: 'rayban', ekran: 'ray-ban' },
  { ara: /\bpower bank/g, yaz: 'powerbank', ekran: 'power bank' },
  { ara: /\bmi band/g, yaz: 'miband', ekran: 'mi band' },
  { ara: /\bt shirt/g, yaz: 'tshirt', ekran: 't-shirt' },
  { ara: /\bbas ortu/g, yaz: 'basortu', ekran: 'baş örtüsü' },
  { ara: /\bnufus cuzdan/g, yaz: 'kimlik', ekran: 'nüfus cüzdanı' },
  { ara: /\bsurucu belge/g, yaz: 'ehliyet', ekran: 'sürücü belgesi' },
  { ara: /\busb kablo/g, yaz: 'kablo', ekran: 'usb kablo' },
];

// Kaba Türkçe ek atma: "kılıfı" -> "kilif", "anahtarları" -> "anahtar".
const EKLER = ['lari', 'leri', 'lar', 'ler', 'li', 'lu', 'si', 'su', 'in', 'un', 'da', 'de', 'ta', 'te', 'i', 'u', 'm'];
const ekAtilmislar = (k) => EKLER.filter((e) => k.endsWith(e) && k.length - e.length >= 3).map((e) => k.slice(0, -e.length));
const SERT = { g: 'k', b: 'p', d: 't' }; // ünsüz yumuşaması: "gözlüğü" -> "gozlug" -> "gozluk"

// Ek ata ata listedeki bir kelimeye ulaşmayı dener: "termosumu" -> "termos", "kimliğimi" -> "kimlik".
// Bütün ek seçenekleri denenir; yalnızca ilk uyan ek atılsa "termosu" -> "termo" olur ve liste kaçardı.
function listedeBul(k, kalanEk = 4) {
  const sert = SERT[k[k.length - 1]];
  const kok = KOK.get(k) ?? (sert && KOK.get(k.slice(0, -1) + sert));
  if (kok || kalanEk === 0) return kok;
  for (const kisa of ekAtilmislar(k)) {
    const bulunan = listedeBul(kisa, kalanEk - 1);
    if (bulunan) return bulunan;
  }
  return undefined;
}

function kokBul(kelime) {
  const kok = listedeBul(kelime);
  if (kok) return kok;
  // Listede olmayan kelimeden en çok iki ek atılır; fazlası kelimeyi tanınmaz hâle getirir.
  let k = kelime;
  for (let tur = 0; tur < 2; tur++) k = ekAtilmislar(k)[0] ?? k;
  return k;
}

export function kelimeler(metin) {
  let sade = normalize(metin).replace(/\bsaat \d{1,2}\b/g, ' '); // "saat 3 gibi" kol saati değildir
  for (const { ara, yaz } of IKILI) sade = sade.replace(ara, yaz);
  const sonuc = new Set();
  for (const k of sade.split(' ')) {
    if (!k || DURAK.has(k) || /^\d+$/.test(k)) continue;
    const kok = kokBul(k);
    if (!DURAK.has(kok)) sonuc.add(kok);
  }
  return [...sonuc];
}

// Kökten, metinde geçen asıl Türkçe yazılışa (kulaklik -> "kulaklık") eşlem: ekranda gösterim için.
function yazilislar(metin) {
  const m = new Map();
  for (const ham of (metin ?? '').toLocaleLowerCase('tr-TR').split(/[^a-z0-9çğıöşüâîû]+/)) {
    const n = normalize(ham);
    if (!n || DURAK.has(n) || /^\d+$/.test(n)) continue;
    const kok = kokBul(n);
    if (!m.has(kok)) m.set(kok, ham);
  }
  const sade = normalize(metin);
  for (const { ara, yaz, ekran } of IKILI) {
    const kok = kokBul(yaz);
    if (!m.has(kok) && sade.search(ara) >= 0) m.set(kok, ekran);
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
// ayirt: ortak kelimelerin en az biri eşyayı anlatıyor mu (renk ve kablosuz/kablolu sayılmaz).
export function metinBenzerligi(m1, m2) {
  const A = kelimeler(m1);
  const B = kelimeler(m2);
  if (!A.length || !B.length) return { skor: 0, ortak: [], ayirt: false };
  let toplam = 0;
  let ayirt = false;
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
    if (enIyi > 0) {
      ortak.push(yazilisA.get(a) ?? yazilisA.get(enIyiKelime) ?? yazilisB.get(enIyiKelime) ?? enIyiKelime);
      if (!SIFAT.has(a) && !SIFAT.has(enIyiKelime)) ayirt = true;
    }
    toplam += enIyi;
  }
  // Küçük kümenin ne kadarı karşılandı (ağırlık 0.7) + genel örtüşme (0.3)
  const kapsama = toplam / kucuk.length;
  const dengeli = (2 * toplam) / (A.length + B.length);
  return { skor: Math.min(1, 0.7 * kapsama + 0.3 * dengeli), ortak, ayirt };
}

function konumSkoru(b1, b2) {
  if (!b1 || !b2) return { skor: 0.3, mesafe: null };
  if (b1.id === b2.id) return { skor: 1, mesafe: 0 };
  const m = Math.hypot(b1.x - b2.x, b1.y - b2.y);
  return { skor: m <= 300 ? 0.8 : m <= 700 ? 0.5 : 0.2, mesafe: Math.round(m) };
}

// İki ilanın verildiği an arasındaki fark. Bulan kişi ilanı sahibinden önce de verebilir, bu yüzden yön önemli değil.
// Fark büyüdükçe skor düşer; 30 günden uzunsa aynı eşya sayılmaz.
function zamanSkoru(kayip, bulunan) {
  const GUN = 86400000;
  const fark = Math.abs(bulunan.zamanBitis - kayip.zamanBitis);
  if (fark > 30 * GUN) return { skor: 0, farkSaat: Math.round(fark / 3600000) };
  const skor = fark <= GUN ? 1 : fark <= 3 * GUN ? 0.8 : fark <= 7 * GUN ? 0.5 : fark <= 14 * GUN ? 0.25 : 0.05;
  return { skor, farkSaat: Math.round(fark / 3600000) };
}

export const ESIK = 0.5;
export const METIN_ALT_SINIR = 0.3;

// Bir kayıp ile bir bulunan ilanı karşılaştırır. binaBul: id -> {id, ad, x, y}
// Fotoğraftan tanınan eşya ve renk açıklamaya eklenir; açıklamada zaten geçen kelimeler tekrar eklenmez.
// Böylece "Kütüphanede buldum" yazılmış ama fotoğrafı "siyah telefon" olan ilan "telefonumu kaybettim" ile eşleşir.
export function fotoyluMetin(ilan) {
  if (!ilan.fotoEtiket) return ilan.aciklama ?? '';
  const var_ = new Set(kelimeler(ilan.aciklama ?? ''));
  const ek = kelimeler(ilan.fotoEtiket).filter((k) => !var_.has(k));
  return ek.length ? `${ilan.aciklama ?? ''} ${ek.join(' ')}` : ilan.aciklama ?? '';
}

export function ilanSkoru(kayip, bulunan, binaBul) {
  const metin = metinBenzerligi(fotoyluMetin(kayip), fotoyluMetin(bulunan));
  const kategori = kayip.kategori && kayip.kategori === bulunan.kategori ? 1 : 0;
  const konum = konumSkoru(binaBul(kayip.binaId), binaBul(bulunan.binaId));
  const zaman = zamanSkoru(kayip, bulunan);
  let skor = 0.55 * metin.skor + 0.15 * kategori + 0.15 * konum.skor + 0.15 * zaman.skor;
  // Metin hiç benzemiyorsa sadece aynı binada olmak eşleşme sayılmaz.
  // Ortak olan yalnızca renkse ("siyah kulaklık" ile "siyah mouse") farklı eşyalar aynı sayılmaz.
  if (metin.skor < METIN_ALT_SINIR || !metin.ayirt || zaman.skor === 0) skor = Math.min(skor, ESIK - 0.01);
  return {
    skor: Math.round(skor * 100) / 100,
    parcalar: { metin: metin.skor, kategori, konum: konum.skor, zaman: zaman.skor },
    ortakKelimeler: metin.ortak,
    mesafe: konum.mesafe,
    farkSaat: zaman.farkSaat,
  };
}
