// Play'in kullanıcı içeriği kuralları: şikâyet, engelleme, hesap silme.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { sahteSunucu } from '../scripts/sahte-sunucu.mjs';

let s, A, B, C;
async function telefon(ad) {
  const m = new Map();
  const api = await import(`../src/data/api.js?guvenlik=${ad}`);
  api.apiAyarla({ depo: { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => m.set(k, v), removeItem: async (k) => m.delete(k) } });
  return api;
}
const ilan = (id, tur) => ({ id, tur, aciklama: 'siyah kulaklık', kategori: 'Elektronik', binaId: 'kutuphane', zamanBaslangic: 0, zamanBitis: 1000, fotoUrl: tur === 'bulundu' ? 'http://x/f.jpg' : null });
const anahtar = 'gk|gb';

before(async () => {
  s = sahteSunucu('ok');
  await new Promise((r) => s.sunucu.listen(0, r));
  process.env.EXPO_PUBLIC_SUPABASE_URL = `http://127.0.0.1:${s.sunucu.address().port}`;
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test';
  [A, B, C] = [await telefon('A'), await telefon('B'), await telefon('C')];
  await A.sunucuyaGonder(ilan('gk', 'kayip'));
  await B.sunucuyaGonder(ilan('gb', 'bulundu'));
  await B.mesajiSunucuyaGonder({ id: 'g1', anahtar, metin: 'engelden önce' });
});
after(() => s.sunucu.close());

test('şikâyet bir kez kaydedilir; yanıt kaybolup tekrar gönderilse de kopya oluşmaz', async () => {
  const bId = (await B.oturumAl()).kullaniciId;
  const sikayet = { id: 's1', neden: 'taciz', sikayetEdilen: bId, ilanId: 'gb', eslesme: anahtar, icerik: 'Mesaj: …' };
  await A.sikayetiGonder(sikayet);
  await A.sikayetiGonder(sikayet);
  assert.equal(s.sikayetler.length, 1);
  assert.equal(s.sikayetler[0].sikayet_edilen, bId);
});

test('engelleme iki yönlüdür: ilan ve mesaj görünmez, yazılamaz; üçüncü kişi etkilenmez', async () => {
  const bId = (await A.uzakIlanlariGetir()).find((i) => i.id === 'gb').sahipId;
  await A.engeliGonder(bId);
  await A.engeliGonder(bId); // tekrar: sorun çıkarmaz
  assert.ok(!(await A.uzakIlanlariGetir()).some((i) => i.id === 'gb'));
  assert.ok(!(await B.uzakIlanlariGetir()).some((i) => i.id === 'gk'));
  assert.equal((await A.mesajlariSunucudanGetir(null)).length, 0);
  await assert.rejects(B.mesajiSunucuyaGonder({ id: 'g2', anahtar, metin: 'hâlâ yazıyorum' }), (e) => e.durum === 403);
  await assert.rejects(A.mesajiSunucuyaGonder({ id: 'g3', anahtar, metin: 'ben de' }), (e) => e.durum === 403);
  assert.equal((await C.uzakIlanlariGetir()).length, 2);
});

test('engellenen kişi, kendisine konan engeli kaldıramaz; engelleyen kaldırabilir', async () => {
  const [aId, bId] = [(await A.oturumAl()).kullaniciId, (await B.oturumAl()).kullaniciId];
  await B.engeliSunucudanKaldir(aId);
  assert.ok(!(await B.uzakIlanlariGetir()).some((i) => i.id === 'gk'));
  await A.engeliSunucudanKaldir(bId);
  assert.ok((await A.uzakIlanlariGetir()).some((i) => i.id === 'gb'));
  await B.mesajiSunucuyaGonder({ id: 'g4', anahtar, metin: 'yeniden yazabiliyorum' });
});

test('hesap silinince ilan ve mesajlar gider, başkasınınki kalır, yeni kullanıcıyla devam edilir', async () => {
  const eski = (await B.oturumAl()).kullaniciId;
  await B.hesabiSunucudanSil();
  assert.deepEqual(s.gelenler.map((g) => g.yerel_id), ['gk']);
  assert.equal(s.mesajlar.filter((m) => m.gonderen === eski).length, 0);
  assert.notEqual((await B.oturumAl()).kullaniciId, eski);
});
