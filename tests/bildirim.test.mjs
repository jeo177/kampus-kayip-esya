import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teslimDurumu, yeniOlaylar, TESLIM_ISARETI } from '../src/bildirim/olaylar.js';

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

test('karşı tarafın teslim onayı "Teslim onayı", iki taraf da onaylayınca "Teslim tamamlandı" olarak bildirilir', () => {
  const tek = yeniOlaylar({
    oneriler: {},
    mesajlar: { x: [{ id: 1, metin: TESLIM_ISARETI, zaman: 60, benden: false }] },
    okunanlar: {},
    onceki: { eslesmeler: [], mesajZamani: 0 },
  });
  assert.equal(tek.bildirimler.length, 1);
  assert.equal(tek.bildirimler[0].baslik, 'Teslim onayı');
  const iki = yeniOlaylar({
    oneriler: {},
    mesajlar: { x: [{ id: 1, metin: TESLIM_ISARETI, zaman: 50, benden: true }, { id: 2, metin: TESLIM_ISARETI, zaman: 60, benden: false }] },
    okunanlar: {},
    onceki: { eslesmeler: [], mesajZamani: 55 },
  });
  assert.equal(iki.bildirimler[0].baslik, 'Teslim tamamlandı');
});

test('teslim yalnızca iki taraf da onaylayınca tamamlanır', () => {
  const t = (m) => ({ metin: TESLIM_ISARETI, benden: m });
  assert.deepEqual(teslimDurumu([]), { ben: false, karsi: false, tamam: false });
  assert.equal(teslimDurumu([t(true)]).tamam, false);
  assert.equal(teslimDurumu([t(false)]).tamam, false);
  assert.equal(teslimDurumu([{ metin: 'selam', benden: false }, t(true), t(false)]).tamam, true);
});

test('anlık bildirim kuruluysa mesaj ve teslim bildirimini sunucu gösterir: telefon ikinci kez göstermez, yeni eşleşmeyi yine bildirir', () => {
  const girdi = {
    oneriler: { a: [oneri('k1|b1'), oneri('k1|b2')] },
    mesajlar: {
      'k1|b1': [{ id: 1, metin: 'merhaba', zaman: 100, benden: false }],
      'k2|b3': [{ id: 2, metin: TESLIM_ISARETI, zaman: 110, benden: false }],
    },
    okunanlar: {}, onceki: { eslesmeler: ['k1|b1'], mesajZamani: 0 },
  };
  const sunucuGosterir = yeniOlaylar({ ...girdi, mesajlariSunucuBildirir: true });
  assert.deepEqual(sunucuGosterir.bildirimler.map((b) => b.veri.tur), ['eslesme'], 'yalnızca yeni eşleşme');
  assert.equal(sunucuGosterir.sonraki.mesajZamani, 110, 'mesajlar yine de görüldü sayılır');
  // Kurulu değilse (eski sürüm, izin yok, Firebase ayarı yok) telefon her şeyi kendisi bildirir: yedek yol çalışır.
  const yedek = yeniOlaylar({ ...girdi, mesajlariSunucuBildirir: false });
  assert.deepEqual(yedek.bildirimler.map((b) => b.veri.tur).sort(), ['eslesme', 'mesaj', 'mesaj']);
  // Sonradan kurulum kapansa bile aynı mesaj için eski bildirim gelmez.
  assert.equal(yeniOlaylar({ ...girdi, onceki: sunucuGosterir.sonraki }).bildirimler.length, 0);
});
