// Fotoğraftan eşya önerisi: saf mantık (telefon API'si yok, Node'da test edilir: tests/goruntu.test.mjs).
import { GENIS_ESYALAR } from './genisEsyalar.js';
// Tanıma telefonda, internetsiz yapılır (Google ML Kit varsayılan modeli, src/goruntu/tani.js); fotoğraf telefondan çıkmaz.
//
// Varsayılan model genel amaçlıdır (~450 etiket). Telefon, bilgisayar, çanta, gözlük, ayakkabı, şemsiye ve giysileri
// tanır; cüzdan, kulaklık, anahtar, kitap ve şişe listede YOK. Cüzdan ve 100'den fazla eşya için aşağıdaki geniş
// model de kullanılır; ikisi de tanımazsa formda "tanıyamadı" uyarısı çıkar, kullanıcı kendisi yazar.
// Etiket listesi: developers.google.com/ml-kit/vision/image-labeling/label-map

// Eşya adı eş anlamlı listesindeki (benzerlik.js) bir kelimeyle yazılır ki eşleştirme motoru anlasın.
const ESYALAR = {
  'mobile phone': { ad: 'telefon', kategori: 'Elektronik' },
  computer: { ad: 'bilgisayar', kategori: 'Elektronik' },
  clock: { ad: 'saat', kategori: 'Elektronik' },
  bag: { ad: 'çanta', kategori: 'Çanta' },
  handbag: { ad: 'çanta', kategori: 'Çanta' },
  'luggage and bags': { ad: 'valiz', kategori: 'Çanta' },
  glasses: { ad: 'gözlük', kategori: 'Diğer' },
  sunglasses: { ad: 'güneş gözlüğü', kategori: 'Diğer' },
  umbrella: { ad: 'şemsiye', kategori: 'Diğer' },
  helmet: { ad: 'kask', kategori: 'Diğer' },
  cup: { ad: 'bardak', kategori: 'Diğer' },
  necklace: { ad: 'kolye', kategori: 'Diğer' },
  bracelet: { ad: 'bileklik', kategori: 'Diğer' },
  jewellery: { ad: 'takı', kategori: 'Diğer' },
  shoe: { ad: 'ayakkabı', kategori: 'Giyim' },
  sneakers: { ad: 'ayakkabı', kategori: 'Giyim' },
  hat: { ad: 'şapka', kategori: 'Giyim' },
  beanie: { ad: 'bere', kategori: 'Giyim' },
  scarf: { ad: 'atkı', kategori: 'Giyim' },
  jacket: { ad: 'ceket', kategori: 'Giyim' },
  blazer: { ad: 'ceket', kategori: 'Giyim' },
  outerwear: { ad: 'mont', kategori: 'Giyim' },
  jeans: { ad: 'pantolon', kategori: 'Giyim' },
  dress: { ad: 'elbise', kategori: 'Giyim' },
  shorts: { ad: 'şort', kategori: 'Giyim' },
  passport: { ad: 'pasaport', kategori: 'Kimlik / Kart' },
  money: { ad: 'para', kategori: 'Cüzdan / Para' },
};

// Modelin döndürdüğü sıra numarası da tanınır: etiket yazısı bir gün değişse bile eşleme bozulmaz.
const INDEKS = {
  257: 'mobile phone', 89: 'computer', 111: 'clock', 434: 'bag', 317: 'handbag', 180: 'luggage and bags',
  422: 'glasses', 30: 'sunglasses', 410: 'umbrella', 446: 'helmet', 315: 'cup', 84: 'necklace', 85: 'bracelet',
  225: 'bracelet', 227: 'jewellery', 293: 'shoe', 343: 'sneakers', 161: 'hat', 164: 'beanie', 166: 'scarf',
  197: 'jacket', 255: 'blazer', 230: 'outerwear', 390: 'jeans', 58: 'dress', 51: 'shorts', 267: 'passport', 234: 'money',
};

export const TANINAN_ESYALAR = ESYALAR;
export const EN_AZ_GUVEN = 0.5;

// ── Geniş model (assets/model/esya.tflite, bkz. genisEsyalar.js) ──
// 1000 sınıflı hazır model; olasılık benzer sınıflara bölünür (telefon: "cellular telephone", "iPod"...).
// Bu yüzden telefondan düşük eşikle 10 sonuç istenir, aynı eşyaya giden olasılıklar toplanır, toplam eşikle karşılaştırılır.
export const GENIS_HAM_ESIK = 0.05;
export const GENIS_EN_AZ_GUVEN = 0.4;

// Geniş modelin [{ confidence, index }] çıktısı -> en güvenilir taşınabilir eşya ya da null.
export function genisEsyaBul(etiketler) {
  const toplam = new Map();
  for (const e of etiketler ?? []) {
    const esya = GENIS_ESYALAR[e?.index];
    if (!esya || !(e.confidence > 0)) continue;
    const eski = toplam.get(esya.ad);
    toplam.set(esya.ad, { ...esya, guven: Math.min(1, (eski?.guven ?? 0) + e.confidence) });
  }
  let en = null;
  for (const aday of toplam.values()) {
    if (aday.guven >= GENIS_EN_AZ_GUVEN && (!en || aday.guven > en.guven)) en = aday;
  }
  return en;
}

const buyukIlk = (s) => (s ? s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1) : s);

// [{ text, confidence, index }] -> en güvenilir tanınan eşya, yoksa null.
export function esyaBul(etiketler) {
  let en = null;
  for (const e of etiketler ?? []) {
    if (!(e?.confidence >= EN_AZ_GUVEN)) continue;
    const anahtar = ESYALAR[String(e.text ?? '').toLowerCase()] ? String(e.text).toLowerCase() : INDEKS[e.index];
    const esya = ESYALAR[anahtar];
    if (esya && (!en || e.confidence > en.guven)) en = { ...esya, guven: e.confidence };
  }
  return en;
}

// ── Renk ──
function hsv(r, g, b) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

// Piksel rengi -> Türkçe renk adı (eş anlamlı listesindeki renklerle aynı).
export function renkAdi(r, g, b) {
  const { h, s, v } = hsv(r, g, b);
  if (v < 0.18) return 'siyah';
  if (s < 0.12) return v > 0.82 ? 'beyaz' : v < 0.3 ? 'siyah' : 'gri';
  if (h >= 20 && h < 60 && s < 0.38 && v > 0.62) return 'bej';
  if (h >= 8 && h < 50 && v < 0.58) return 'kahverengi';
  if (h < 15 || h >= 345) return 'kırmızı';
  if (h < 40) return 'turuncu';
  if (h < 70) return 'sarı';
  if (h < 165) return 'yeşil';
  if (h < 255) return 'mavi';
  if (h < 290) return 'mor';
  return 'pembe';
}

// Küçültülmüş fotoğrafın pikselleri (RGBA, genişlik x yükseklik) -> baskın renk. Eşya genelde ortadadır:
// yalnızca ortadaki yarı alan sayılır, arka plan (masa, zemin) renge karışmasın.
export function baskinRenk(rgba, genislik, yukseklik) {
  const oy = Math.floor(yukseklik * 0.25);
  const ox = Math.floor(genislik * 0.25);
  const oylar = new Map();
  let toplam = 0;
  for (let y = oy; y < yukseklik - oy; y++) {
    for (let x = ox; x < genislik - ox; x++) {
      const i = (y * genislik + x) * 4;
      const renk = renkAdi(rgba[i], rgba[i + 1], rgba[i + 2]);
      oylar.set(renk, (oylar.get(renk) ?? 0) + 1);
      toplam++;
    }
  }
  if (!toplam) return null;
  const [ad, oy_] = [...oylar.entries()].sort((a, b) => b[1] - a[1])[0];
  return { ad, oran: oy_ / toplam };
}

// Etiketler ve renkten forma yazılacak öneri. Eşya tanınmadıysa null (öneri uydurulmaz).
// genis: geniş modelin çıktısı (varsa). İki model de eşya bulursa güveni yüksek olan seçilir.
export function oneriOlustur({ etiketler, renk, genis }) {
  const adaylar = [esyaBul(etiketler), genisEsyaBul(genis)].filter(Boolean);
  const esya = adaylar.sort((a, b) => b.guven - a.guven)[0] ?? null;
  if (!esya) return null;
  const renkAdi_ = renk && renk.oran >= 0.4 ? renk.ad : null;
  return {
    esya: esya.ad,
    renk: renkAdi_,
    kategori: esya.kategori,
    guven: esya.guven,
    aciklama: buyukIlk(renkAdi_ ? `${renkAdi_} ${esya.ad}` : esya.ad),
    // İlanla birlikte saklanır ve eşleştirmeye katılır (benzerlik.js): yazı farklı olsa da fotoğraftaki eşya yakalanır.
    etiket: renkAdi_ ? `${renkAdi_} ${esya.ad}` : esya.ad,
  };
}
