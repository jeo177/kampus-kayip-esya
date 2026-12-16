// Çalıştırma: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BINALAR, HASSAS_KATEGORILER, KATEGORILER } from '../src/data/sabitler.js';

test('hassas kategoriler gerçek kategori adlarıyla birebir aynı (yazım hatası uyarıyı sessizce kapatır)', () => {
  assert.ok(HASSAS_KATEGORILER.length > 0);
  for (const k of HASSAS_KATEGORILER) assert.ok(KATEGORILER.includes(k), k);
});

test('bina kimlikleri benzersiz: sunucudaki ilanlar bina_id olarak bunları tutar', () => {
  const idler = BINALAR.map((b) => b.id);
  assert.equal(new Set(idler).size, idler.length);
});
