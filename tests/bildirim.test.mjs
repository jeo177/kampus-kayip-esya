import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yeniOlaylar, TESLIM_ISARETI } from '../src/bildirim/olaylar.js';

const oneri = (anahtar, tur = 'kayip', karar) => ({
  anahtar,
  karar,
  benim: { tur },
  karsi: { aciklama: 'Kahverengi deri cüzdan', binaId: 'kutuphane' },
  sonuc: { skor: 0.87 },
});

test('ilk çalışmada eski olaylar için bildirim gösterilmez', () => {
  const { bildirimler, sonraki } = yeniOlaylar({
    oneriler: { a: [oneri('k1|b1')] },
    mesajlar: { 'k1|b1': [{ id: 1, metin: 'merhaba', zaman: 50, benden: false }] },
    okunanlar: {},
    onceki: null,
  });
  assert.equal(bildirimler.length, 0);
  assert.deepEqual(sonraki, { eslesmeler: ['k1|b1'], mesajZamani: 50 });
});

test('yeni eşleşme bir kez bildirilir', () => {
  const girdi = { oneriler: { a: [oneri('k1|b1'), oneri('k1|b2')] }, mesajlar: {}, okunanlar: {}, binaAdi: () => 'Kütüphane' };
  const ilk = yeniOlaylar({ ...girdi, onceki: { eslesmeler: ['k1|b1'], mesajZamani: 0 } });
  assert.equal(ilk.bildirimler.length, 1);
  assert.equal(ilk.bildirimler[0].baslik, 'Eşyan için olası eşleşme bulundu');
  assert.match(ilk.bildirimler[0].govde, /%87 · Kahverengi deri cüzdan · Kütüphane/);
  assert.deepEqual(ilk.bildirimler[0].veri, { tur: 'eslesme', anahtar: 'k1|b2' });
  const ikinci = yeniOlaylar({ ...girdi, onceki: ilk.sonraki });
  assert.equal(ikinci.bildirimler.length, 0);
});

test('birden çok yeni eşleşme tek bildirimde toplanır, reddedilen sayılmaz', () => {
  const { bildirimler } = yeniOlaylar({
    oneriler: { a: [oneri('k1|b1', 'bulundu'), oneri('k2|b1', 'bulundu'), oneri('k3|b1', 'bulundu', 'reddedildi')] },
    mesajlar: {}, okunanlar: {}, onceki: { eslesmeler: [], mesajZamani: 0 },
  });
  assert.equal(bildirimler.length, 1);
  assert.equal(bildirimler[0].baslik, '2 yeni olası eşleşme');
});

test('yalnızca karşı taraftan gelen, okunmamış yeni mesajlar bildirilir', () => {
  const { bildirimler, sonraki } = yeniOlaylar({
    oneriler: {},
    mesajlar: {
      x: [
        { id: 1, metin: 'eski', zaman: 10, benden: false },
        { id: 2, metin: 'benim', zaman: 30, benden: true },
        { id: 3, metin: 'yarın 10da kütüphane?', zaman: 40, benden: false },
      ],
      y: [{ id: 4, metin: 'okundu', zaman: 45, benden: false }],
    },
    okunanlar: { y: 45 },
    onceki: { eslesmeler: [], mesajZamani: 20 },
  });
  assert.equal(bildirimler.length, 1);
  assert.deepEqual(bildirimler[0], { baslik: 'Yeni mesaj', govde: 'yarın 10da kütüphane?', veri: { tur: 'mesaj', anahtar: 'x' } });
  assert.equal(sonraki.mesajZamani, 45);
});

test('teslim işareti "Eşya teslim edildi" olarak bildirilir', () => {
  const { bildirimler } = yeniOlaylar({
    oneriler: {},
    mesajlar: { x: [{ id: 1, metin: TESLIM_ISARETI, zaman: 60, benden: false }] },
    okunanlar: {},
    onceki: { eslesmeler: [], mesajZamani: 0 },
  });
  assert.equal(bildirimler.length, 1);
  assert.equal(bildirimler[0].baslik, 'Eşya teslim edildi');
});
