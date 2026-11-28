import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siraliYazici } from '../src/data/siraliYazma.js';

// AsyncStorage gibi davranan, okuma/yazması gecikmeli sahte depo.
function sahteDepo() {
  let veri = [];
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  return {
    oku: async () => { await bekle(5); return [...veri]; },
    yaz: async (v) => { await bekle(5); veri = v; },
    hepsi: () => veri,
  };
}

test('ESKİ desen: aynı anda ekle + güncelle yapılınca bir yazma kaybolur', async () => {
  const d = sahteDepo();
  await d.yaz([{ id: 'a', senkron: 'bekliyor' }]);
  const ekle = async (ilan) => { const l = await d.oku(); await d.yaz([ilan, ...l]); };
  const guncelle = async (id, x) => { const l = await d.oku(); await d.yaz(l.map((i) => (i.id === id ? { ...i, ...x } : i))); };
  await Promise.all([guncelle('a', { senkron: 'gonderildi' }), ekle({ id: 'b' })]);
  const v = d.hepsi();
  const ikisiDeKorundu = v.length === 2 && v.find((i) => i.id === 'a')?.senkron === 'gonderildi';
  // Ya yeni ilan "b" kaybolur ya da "a"nın gönderildi bilgisi kaybolur (tekrar gönderilir).
  assert.equal(ikisiDeKorundu, false, 'eski desende bir yazmanın kaybolması beklenir');
});

test('YENİ desen: sıralı yazıcı ile iki işlem de korunur', async () => {
  const d = sahteDepo();
  await d.yaz([{ id: 'a', senkron: 'bekliyor' }]);
  const sirala = siraliYazici();
  const ekle = (ilan) => sirala(async () => { const l = await d.oku(); await d.yaz([ilan, ...l]); });
  const guncelle = (id, x) => sirala(async () => { const l = await d.oku(); await d.yaz(l.map((i) => (i.id === id ? { ...i, ...x } : i))); });
  await Promise.all([guncelle('a', { senkron: 'gonderildi' }), ekle({ id: 'b' })]);
  assert.equal(d.hepsi().length, 2);
  assert.equal(d.hepsi().find((i) => i.id === 'a').senkron, 'gonderildi');
});

test('bir işlem hata verirse sıradakiler yine çalışır', async () => {
  const sirala = siraliYazici();
  const hata = sirala(async () => { throw new Error('disk dolu'); });
  const sonraki = sirala(async () => 'tamam');
  await assert.rejects(hata);
  assert.equal(await sonraki, 'tamam');
});
