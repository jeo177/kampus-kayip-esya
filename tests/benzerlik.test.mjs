// Çalıştırma: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kelimeler, metinBenzerligi, ilanSkoru, ES_ANLAM, ESIK, SIFAT } from '../src/eslestirme/benzerlik.js';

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

test('bulan kişi ilanı sahibinden önce verse de eşleşir', () => {
  const kayip = ilan('siyah kulaklık', 'kutuphane', 'Elektronik', 2);
  const bulunan = ilan('siyah kulaklık', 'kutuphane', 'Elektronik', 10); // bulundu ilanı 8 saat önce verilmiş
  assert.ok(ilanSkoru(kayip, bulunan, binaBul).skor >= ESIK);
});

test('ilanlar arasında 30 günden fazla varsa eşleşmez', () => {
  const kayip = ilan('siyah kulaklık', 'kutuphane', 'Elektronik', 1);
  const bulunan = ilan('siyah kulaklık', 'kutuphane', 'Elektronik', 24 * 40);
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

// Aynı kategori, yakın bina, aynı gün: yalnızca açıklamalar belirleyici olsun.
const eslesirMi = (kayip, bulunan) =>
  ilanSkoru(ilan(kayip, 'kutuphane', 'Diğer', 2), ilan(bulunan, 'muhendislik', 'Diğer', 1), binaBul).skor >= ESIK;

test('ek almış kelimeler de listeye bağlanır ("ceketimi kaybettim" = "ceket bulundu")', () => {
  for (const [kayip, bulunan] of [
    ['Ceketimi kaybettim', 'Ceket bulundu'], ['Kimliğimi düşürdüm', 'Öğrenci kartı bulundu'], ['Bilgisayarımı unuttum', 'Siyah laptop'],
    ['Termosumu kaybettim', 'Mavi termos'], ['AirPodslarımı kaybettim', 'Beyaz kulaklık'], ['Eşarbımı unuttum', 'Eşarp bulundu'],
  ]) assert.ok(eslesirMi(kayip, bulunan), `${kayip} <> ${bulunan}`);
});

test('marka, yazım hatası ve iki kelimelik adlar tanınır', () => {
  for (const [kayip, bulunan] of [
    ['Güneş gözlüğü', 'Siyah Ray-Ban'], ['Power bankımı kaybettim', 'powerbank bulundu'], ['Şarz aleti', 'Şarj aleti'], ['T-shirt', 'Tişört'],
    ['Nüfus cüzdanım', 'Kimlik bulundu'], ['Sürücü belgesi', 'Ehliyet bulundu'], ['Tesbih', 'Tespih'], ['Şapka', 'Siyah bere'],
  ]) assert.ok(eslesirMi(kayip, bulunan), `${kayip} <> ${bulunan}`);
});

test('farklı eşyalar eş anlamlı sayılmaz', () => {
  for (const [kayip, bulunan] of [
    ['Yüzük', 'Kolye'], ['Eldiven', 'Atkı'], ['Akıllı saat', 'Telefon'], ['Kablolu kulaklık', 'Şarj aleti'], ['USB kablo', 'USB bellek'],
    ['Ehliyet', 'Öğrenci kartı'], ['Nüfus cüzdanı', 'Deri cüzdan'],
  ]) assert.ok(!eslesirMi(kayip, bulunan), `${kayip} <> ${bulunan}`);
});

test('gün ve saat sözleri eşya sanılmaz ("salı" şal, "saat 3" kol saati değil)', () => {
  assert.deepEqual(kelimeler('Salı günü saat 3 gibi cüzdanımı kaybettim'), ['cuzdan']);
  assert.deepEqual(kelimeler('Ders saatinde telefonumu unuttum'), ['telefon']);
  assert.deepEqual(kelimeler('Kol saatimi kaybettim'), ['kol', 'saat']);
});

test('eş anlamlı listesi tutarlı: her kelime yalnızca kendi grubuna gider', () => {
  for (const [kok, liste] of Object.entries(ES_ANLAM)) for (const k of liste) assert.deepEqual(kelimeler(k), [kok], k);
});

test('yalnızca rengi (veya kablosuz/kablolu) aynı olan farklı eşyalar eşleşmez', () => {
  for (const [kayip, bulunan] of [
    ['Siyah kulaklık', 'Siyah mouse'], ['Siyah mont', 'Siyah pantolon'], ['Mavi termos', 'Mavi şemsiye'], ['Sarı çanta', 'Sarı kitap'],
    ['Koyu mavi kulaklık', 'Koyu mavi mouse'], ['Kablosuz kulaklık', 'Kablosuz mouse'], ['Kara kulaklık', 'Siyah klavye'],
  ]) assert.ok(!eslesirMi(kayip, bulunan), `${kayip} <> ${bulunan}`);
  assert.equal(metinBenzerligi('Siyah kulaklık', 'Siyah mouse').ayirt, false);
});

test('renk yanında eşya da ortaksa eşleşme sürer', () => {
  for (const [kayip, bulunan] of [
    ['Siyah kulaklık', 'Kara bluetooth kulaklık'], ['Koyu mavi termos', 'Mavi termos bulundu'], ['Sarı şemsiye', 'Şemsiye bulundu'],
    ['Siyah Lenovo laptop', 'Lenovo marka bilgisayar'],
  ]) assert.ok(eslesirMi(kayip, bulunan), `${kayip} <> ${bulunan}`);
  assert.equal(metinBenzerligi('Siyah kulaklık', 'Siyah kulaklık').ayirt, true);
});

test('sıfat listesindeki her kök eş anlamlı listesinde var', () => {
  for (const s of SIFAT) assert.ok(s in ES_ANLAM, s);
});

test('ortak kelime ekranda doğru yazılışla gösterilir', () => {
  assert.deepEqual(metinBenzerligi('Güneş gözlüğü', 'siyah Ray-Ban').ortak, ['gözlüğü']);
  assert.deepEqual(metinBenzerligi('Ray-Ban', 'ray ban').ortak, ['ray-ban']);
});

test('fotoğraftan tanınan eşya eşleştirmeye katılır: yazı farklı ama fotoğraftaki eşya aynı', () => {
  const kayip = ilan('Telefonumu kaybettim', 'kutuphane', 'Elektronik', 3);
  const bulunan = ilan('Kütüphanede masada buldum', 'kutuphane', 'Elektronik', 1);
  assert.ok(ilanSkoru(kayip, bulunan, binaBul).skor < ESIK, 'etiketsiz eşleşmemeli');
  const s = ilanSkoru(kayip, { ...bulunan, fotoEtiket: 'siyah telefon' }, binaBul);
  assert.ok(s.skor >= ESIK, `skor=${s.skor}`);
});

test('fotoğraftan yalnızca renk ortaksa eşleşme sayılmaz', () => {
  const kayip = ilan('siyah kulaklık', 'kutuphane', 'Elektronik', 3);
  const bulunan = { ...ilan('Kütüphanede buldum', 'kutuphane', 'Elektronik', 1), fotoEtiket: 'siyah çanta' };
  assert.ok(ilanSkoru(kayip, bulunan, binaBul).skor < ESIK);
});
