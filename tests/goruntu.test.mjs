// Çalıştırma: npm test
import { test } from 'node:test';
import { GENIS_ESYALAR } from '../src/goruntu/genisEsyalar.js';
import assert from 'node:assert/strict';
import { baskinRenk, esyaBul, oneriOlustur, renkAdi, TANINAN_ESYALAR } from '../src/goruntu/etiketler.js';
import { ilanSkoru, ESIK, kelimeler, SIFAT } from '../src/eslestirme/benzerlik.js';
import { KATEGORILER } from '../src/data/sabitler.js';

const etiket = (text, confidence, index = 0) => ({ text, confidence, index });

test('tanınan etiket Türkçe eşya adına ve kategoriye çevrilir', () => {
  const o = oneriOlustur({ etiketler: [etiket('Bag', 0.91, 434)], renk: { ad: 'siyah', oran: 0.7 } });
  assert.deepEqual({ a: o.aciklama, k: o.kategori, e: o.esya, r: o.renk }, { a: 'Siyah çanta', k: 'Çanta', e: 'çanta', r: 'siyah' });
});

test('en güvenilir tanınan etiket kazanır; güveni düşük ve listede olmayan etiketler yok sayılır', () => {
  const e = esyaBul([etiket('Fun', 0.95), etiket('Jacket', 0.62, 197), etiket('Mobile phone', 0.88, 257), etiket('Bag', 0.55, 434)]);
  assert.equal(e.ad, 'telefon');
  assert.equal(esyaBul([etiket('Bag', 0.45, 434)]), null, 'güven %50 altındaysa öneri yok');
});

test('listede olmayan eşya (kulaklık, cüzdan, anahtar) için öneri uydurulmaz', () => {
  assert.equal(oneriOlustur({ etiketler: [etiket('Headphones', 0.97, 999), etiket('Technology', 0.8)], renk: { ad: 'siyah', oran: 0.9 } }), null);
  assert.equal(oneriOlustur({ etiketler: [], renk: null }), null);
  assert.equal(oneriOlustur({ etiketler: undefined, renk: undefined }), null);
});

test('etiket yazısı değişse bile sıra numarasıyla tanınır', () => {
  assert.equal(esyaBul([etiket('Cell phone', 0.9, 257)]).ad, 'telefon');
});

test('renk belirsizse (baskın renk %40 altında) açıklamaya eklenmez', () => {
  assert.equal(oneriOlustur({ etiketler: [etiket('Hat', 0.9)], renk: { ad: 'mavi', oran: 0.3 } }).aciklama, 'Şapka');
});

test('renk adları: piksel -> Türkçe renk', () => {
  const beklenen = [
    [[0, 0, 0], 'siyah'], [[255, 255, 255], 'beyaz'], [[128, 128, 128], 'gri'], [[200, 30, 30], 'kırmızı'], [[30, 60, 200], 'mavi'],
    [[30, 150, 60], 'yeşil'], [[240, 220, 40], 'sarı'], [[255, 140, 0], 'turuncu'], [[110, 70, 40], 'kahverengi'],
    [[235, 215, 180], 'bej'], [[170, 60, 200], 'mor'], [[255, 150, 190], 'pembe'], [[20, 20, 25], 'siyah'],
  ];
  for (const [[r, g, b], ad] of beklenen) assert.equal(renkAdi(r, g, b), ad, `${r},${g},${b}`);
});

test('baskın renk yalnızca ortadaki alana bakar (kenardaki masa rengi karışmaz)', () => {
  const [w, h] = [8, 8];
  const rgba = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const orta = x >= 2 && x < 6 && y >= 2 && y < 6;
    [rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]] = orta ? [20, 20, 20, 255] : [250, 250, 250, 255]; // beyaz masada siyah eşya
  }
  assert.deepEqual(baskinRenk(rgba, w, h), { ad: 'siyah', oran: 1 });
});

test('liste tutarlı: kategoriler gerçek, eşya adları eşleştirme motorunda bir kelimeye iniyor', () => {
  for (const [etiketAdi, { ad, kategori }] of Object.entries(TANINAN_ESYALAR)) {
    assert.ok(KATEGORILER.includes(kategori), `${etiketAdi}: kategori ${kategori}`);
    assert.ok(kelimeler(ad).length > 0, `${etiketAdi}: "${ad}" hiçbir kelimeye inmiyor`);
  }
});

test('renk adları eşleştirme motorunun renk köklerine iner (siyah, kırmızı, sarı, mor...)', () => {
  for (const r of ['siyah', 'beyaz', 'gri', 'kırmızı', 'turuncu', 'sarı', 'yeşil', 'mavi', 'mor', 'pembe', 'kahverengi', 'bej']) {
    const kok = kelimeler(r);
    assert.equal(kok.length, 1, r);
    assert.ok(SIFAT.has(kok[0]), `${r} -> ${kok[0]} renk kökü değil`);
  }
});

test('öneri metni, aynı eşyanın elle yazılmış ilanıyla eşleşir', () => {
  const o = oneriOlustur({ etiketler: [etiket('Bag', 0.9, 434)], renk: { ad: 'siyah', oran: 0.8 } });
  const SAAT = 3600000;
  const simdi = Date.now();
  const ilan = (aciklama, bina, saatOnce) => ({ aciklama, kategori: 'Çanta', binaId: bina, zamanBaslangic: simdi - saatOnce * SAAT, zamanBitis: simdi - (saatOnce - 1) * SAAT });
  const binaBul = (id) => ({ kutuphane: { id: 'kutuphane', x: 0, y: 0 } }[id]);
  const skor = ilanSkoru(ilan('Siyah çantamı kaybettim', 'kutuphane', 3), ilan(o.aciklama, 'kutuphane', 2), binaBul).skor;
  assert.ok(skor >= ESIK, `skor=${skor}`);
});

test('öneri, eşleştirmede kullanılacak kısa etiketi de verir', () => {
  const o = oneriOlustur({ etiketler: [{ text: 'Mobile phone', confidence: 0.9, index: 257 }], renk: { ad: 'siyah', oran: 0.7 } });
  assert.equal(o.etiket, 'siyah telefon');
  const renksiz = oneriOlustur({ etiketler: [{ text: 'Mobile phone', confidence: 0.9, index: 257 }], renk: { ad: 'siyah', oran: 0.2 } });
  assert.equal(renksiz.etiket, 'telefon');
});

test('geniş model: cüzdan, sırt çantası, matara gibi eşyalar tanınır; listede olmayan ve düşük güven öneri üretmez', () => {
  const sira = (ad) => Number(Object.entries(GENIS_ESYALAR).find(([, v]) => v.ad === ad)[0]);
  const o = oneriOlustur({ etiketler: [], renk: { ad: 'kahverengi', oran: 0.8 }, genis: [{ text: '', confidence: 0.81, index: sira('cüzdan') }] });
  assert.equal(o.aciklama, 'Kahverengi cüzdan');
  assert.equal(o.kategori, 'Cüzdan / Para');
  assert.equal(oneriOlustur({ etiketler: [], renk: null, genis: [{ confidence: 0.6, index: sira('sırt çantası') }] }).kategori, 'Çanta');
  assert.equal(oneriOlustur({ etiketler: [], renk: null, genis: [{ confidence: 0.99, index: 1 }] }), null); // hayvan sınıfı
  assert.equal(oneriOlustur({ etiketler: [], renk: null, genis: [{ confidence: 0.3, index: sira('cüzdan') }] }), null);
});

test('geniş model listesi: 100+ eşya, her biri geçerli kategoride, kategori adları uygulamadakiyle aynı', () => {
  const kategoriler = ['Elektronik', 'Kimlik / Kart', 'Cüzdan / Para', 'Anahtar', 'Giyim', 'Çanta', 'Kitap / Defter', 'Diğer'];
  const liste = Object.entries(GENIS_ESYALAR);
  assert.ok(liste.length >= 100, String(liste.length));
  for (const [i, v] of liste) {
    assert.ok(Number(i) >= 1 && Number(i) <= 1000, i);
    assert.ok(kategoriler.includes(v.kategori), v.kategori);
  }
});

test('akıllı telefon: modelin bölünmüş olasılıkları toplanır; bilgisayar ekranı da bilgisayar sayılır', () => {
  // cellular telephone 0.25 + iPod 0.2 -> tek başına eşiği geçmez, toplamı geçer
  const o = oneriOlustur({ etiketler: [], renk: { ad: 'siyah', oran: 0.7 }, genis: [{ confidence: 0.25, index: 488 }, { confidence: 0.2, index: 606 }, { confidence: 0.1, index: 1 }] });
  assert.equal(o.esya, 'telefon');
  assert.equal(o.aciklama, 'Siyah telefon');
  assert.equal(oneriOlustur({ etiketler: [], renk: null, genis: [{ confidence: 0.3, index: 621 }, { confidence: 0.2, index: 682 }] }).esya, 'bilgisayar');
  assert.equal(oneriOlustur({ etiketler: [], renk: null, genis: [{ confidence: 0.3, index: 488 }] }), null);
  assert.equal(oneriOlustur({ etiketler: [{ text: 'Mobile phone', confidence: 0.55, index: 257 }], renk: null }).esya, 'telefon');
});

test('iki model de eşya bulursa güveni yüksek olan seçilir; geniş model yoksa eskisi gibi çalışır', () => {
  const cuzdan = Number(Object.entries(GENIS_ESYALAR).find(([, v]) => v.ad === 'cüzdan')[0]);
  const o = oneriOlustur({ etiketler: [{ text: 'Mobile phone', confidence: 0.7, index: 257 }], renk: null, genis: [{ confidence: 0.95, index: cuzdan }] });
  assert.equal(o.esya, 'cüzdan');
  assert.equal(oneriOlustur({ etiketler: [{ text: 'Mobile phone', confidence: 0.9, index: 257 }], renk: null }).esya, 'telefon');
});
