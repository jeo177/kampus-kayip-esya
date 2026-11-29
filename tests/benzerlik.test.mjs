// Çalıştırma: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kelimeler, metinBenzerligi, ilanSkoru, ESIK } from '../src/eslestirme/benzerlik.js';

const BINALAR = {
  kutuphane: { id: 'kutuphane', x: 0, y: 0 },
  muhendislik: { id: 'muhendislik', x: 250, y: 100 },
  yurt: { id: 'yurt', x: 1200, y: 900 },
};
const binaBul = (id) => BINALAR[id];
const SAAT = 3600000;
const simdi = Date.now();
const ilan = (aciklama, binaId, kategori = 'Elektronik', saatOnce = 2) => ({
  aciklama, binaId, kategori, zamanBaslangic: simdi - saatOnce * SAAT, zamanBitis: simdi - (saatOnce - 1) * SAAT,
});

test('eş anlamlılar aynı köke iner', () => {
  assert.deepEqual(kelimeler('Kara renkli Bluetooth kulaklık'), ['siyah', 'kablosuz', 'kulaklik']);
  assert.ok(kelimeler('kılıfı mavi').includes('kilif'));
});

test('"siyah kulaklık" ≈ "kara renkli bluetooth kulaklık"', () => {
  const { skor } = metinBenzerligi('siyah kulaklık', 'kara renkli bluetooth kulaklık');
  assert.ok(skor >= 0.8, `skor=${skor}`);
});

test('yazım hatasına dayanıklı (kulaklk)', () => {
  const { skor } = metinBenzerligi('siyah kulaklk', 'siyah kulaklık');
  assert.ok(skor >= 0.7, `skor=${skor}`);
});

test('farklı eşyalar eşleşmez (kulaklık vs termos)', () => {
  const s = ilanSkoru(ilan('siyah kulaklık', 'kutuphane'), ilan('gri termos', 'kutuphane', 'Diğer', 1), binaBul);
  assert.ok(s.skor < ESIK, `skor=${s.skor}`);
});

test('aynı eşya, yakın bina, yakın zaman -> eşleşir', () => {
  const s = ilanSkoru(ilan('Siyah kablosuz kulaklık, kılıfı mavi', 'kutuphane'), ilan('kara bluetooth kulaklık mavi kılıf', 'muhendislik', 'Elektronik', 1), binaBul);
  assert.ok(s.skor >= ESIK, `skor=${s.skor}`);
});

test('kaybedilmeden önce bulunan eşya eşleşmez', () => {
  const kayip = ilan('siyah kulaklık', 'kutuphane', 'Elektronik', 2);
  const bulunan = ilan('siyah kulaklık', 'kutuphane', 'Elektronik', 10); // 10 saat önce bulunmuş
  assert.ok(ilanSkoru(kayip, bulunan, binaBul).skor < ESIK);
});

test('boş açıklama çökertmez', () => {
  assert.equal(metinBenzerligi('', 'kulaklık').skor, 0);
  assert.equal(metinBenzerligi(undefined, null).skor, 0);
});

test('mouse = fare; "buldum/kaybettim" eşyayı anlatan kelime sayılmaz', () => {
  assert.ok(metinBenzerligi('Mouse', 'Fare buldum').skor >= 0.9);
  assert.deepEqual(kelimeler('Fare buldum'), ['fare']);
  const kayip = { aciklama: 'Mouse', kategori: 'Kimlik / Kart', binaId: 'muhendislik', zamanBaslangic: 2 * 3600e3, zamanBitis: 3 * 3600e3 };
  const bulunan = { aciklama: 'Fare buldum', kategori: 'Elektronik', binaId: 'kutuphane', zamanBaslangic: 0, zamanBitis: 3 * 3600e3 };
  assert.ok(ilanSkoru(kayip, bulunan, binaBul).skor >= ESIK, 'telefondaki gerçek örnek eşleşmeli');
});
