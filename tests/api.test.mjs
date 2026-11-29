import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { sahteSunucu } from '../scripts/sahte-sunucu.mjs';

// api.js adresi import anında okur. Her "telefon" için api.js ayrı modül örneği olarak yüklenir
// (?cihaz=...), böylece her birinin kendi oturumu olur — iki öğrencinin iki telefonu gibi.
const sunucular = {};
async function ac(mod) {
  const s = sahteSunucu(mod);
  await new Promise((r) => s.sunucu.listen(0, r));
  sunucular[mod] = s;
  return `http://127.0.0.1:${s.sunucu.address().port}`;
}
function bellekDepo() {
  const m = new Map();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => m.set(k, v), removeItem: async (k) => m.delete(k) };
}
async function telefon(adres, ad, depo = bellekDepo()) {
  process.env.EXPO_PUBLIC_SUPABASE_URL = adres;
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test';
  const api = await import(`../src/data/api.js?cihaz=${ad}`);
  api.apiAyarla({
    depo,
    fotoGonder: async (uri, url, basliklar) => {
      const y = await fetch(url, { method: 'POST', headers: { ...basliklar, 'Content-Type': 'image/jpeg' }, body: Buffer.from('jpeg-baytlari') });
      return { status: y.status };
    },
  });
  return api;
}

const kayip = { id: 'k1', tur: 'kayip', aciklama: 'siyah kablosuz kulaklık', kategori: 'Elektronik', binaId: 'kutuphane', zamanBaslangic: 0, zamanBitis: 1000 };
const bulunan = { id: 'b1', tur: 'bulundu', aciklama: 'kara bluetooth kulaklık', kategori: 'Elektronik', binaId: 'kutuphane', zamanBaslangic: 2000, zamanBitis: 3000, fotoUri: 'file:///foto.jpg' };
let adres, A, B, C;

before(async () => {
  adres = await ac('ok');
  A = await telefon(adres, 'A'); // kaybeden
  B = await telefon(adres, 'B'); // bulan
  C = await telefon(adres, 'C'); // ilgisiz üçüncü kişi
});
after(() => Object.values(sunucular).forEach((s) => s.sunucu.close()));

test('her telefon şifresiz, ayrı bir anonim kullanıcı olarak giriş yapar', async () => {
  const [a, b] = [await A.oturumAl(), await B.oturumAl()];
  assert.ok(a.kullaniciId && b.kullaniciId);
  assert.notEqual(a.kullaniciId, b.kullaniciId);
});

test('oturum depoda saklanır: uygulama yeniden açılınca aynı kullanıcı kalır', async () => {
  const depo = bellekDepo();
  const ilk = await (await telefon(adres, 'D1', depo)).oturumAl();
  const ikinci = await (await telefon(adres, 'D2', depo)).oturumAl();
  assert.equal(ikinci.kullaniciId, ilk.kullaniciId);
});

test('aynı anda 401 alan istekler oturumu bir kez yeniler, kullanıcı değişmez', async () => {
  const depo = bellekDepo();
  const T = await telefon(adres, 'yaris', depo);
  const ilk = await T.oturumAl();
  sunucular.ok.tokenlariGecersizYap(); // sunucu tüm erişim tokenlarını reddetsin (süresi dolmuş gibi)
  await Promise.all([T.uzakIlanlariGetir(), T.uzakIlanlariGetir(), T.mesajlariSunucudanGetir(null)]);
  assert.equal((await T.oturumAl()).kullaniciId, ilk.kullaniciId);
});

test('ilan gönderilir; aynı ilan ikinci kez gelirse (409) başarılı sayılır', async () => {
  await A.sunucuyaGonder(kayip);
  await A.sunucuyaGonder(kayip);
  assert.equal(sunucular.ok.gelenler.filter((g) => g.yerel_id === 'k1').length, 1);
});

test('Buldum ilanının fotoğrafı önce yüklenir, ilan foto adresiyle gider', async () => {
  const { fotoUrl } = await B.sunucuyaGonder(bulunan);
  assert.match(fotoUrl, /\/storage\/v1\/object\/public\/fotograflar\/.+\/b1\.jpg$/);
  assert.equal(sunucular.ok.gelenler.find((g) => g.yerel_id === 'b1').foto_url, fotoUrl);
  assert.equal(sunucular.ok.fotolar.size, 1);
});

test('kaybeden, bulanın ilanını sunucudan görür (kendi ilanını değil)', async () => {
  const liste = await A.uzakIlanlariGetir();
  assert.deepEqual(liste.map((i) => i.id), ['b1']);
  assert.equal(liste[0].sahip, 'uzak');
  assert.equal(liste[0].binaId, 'kutuphane');
  assert.equal(liste[0].zamanBaslangic, 2000);
});

test('mesaj karşı telefona ulaşır; ilgisiz kişi göremez ve yazamaz', async () => {
  const anahtar = 'k1|b1';
  await A.mesajiSunucuyaGonder({ id: 'm1', anahtar, metin: 'Merhaba, kulaklık benim olabilir' });
  const bGelen = await B.mesajlariSunucudanGetir(null);
  assert.equal(bGelen.length, 1);
  assert.equal(bGelen[0].benden, false);
  assert.equal(bGelen[0].anahtar, anahtar);
  assert.equal((await A.mesajlariSunucudanGetir(null))[0].benden, true);
  assert.equal((await C.mesajlariSunucudanGetir(null)).length, 0);
  await assert.rejects(C.mesajiSunucuyaGonder({ id: 'm2', anahtar, metin: 'araya giriyorum' }), (e) => e.durum === 403);
});

test('yalnızca yeni mesajlar iner (son zamandan sonrası)', async () => {
  const ilk = await B.mesajlariSunucudanGetir(null);
  await B.mesajiSunucuyaGonder({ id: 'm3', anahtar: 'k1|b1', metin: 'Kütüphane güvenliğine bıraktım' });
  const yeni = await A.mesajlariSunucudanGetir(ilk.at(-1).olusturma);
  assert.deepEqual(yeni.map((m) => m.id), ['m3']);
});

test('teslim edilen ilan başkalarının listesinden kalkar; başkası teslim yapamaz', async () => {
  const ek = { ...bulunan, id: 'b2' };
  await B.sunucuyaGonder(ek);
  await A.ilanDurumGuncelle('b2', 'teslim-edildi'); // A, B'nin ilanını kapatamaz
  assert.ok((await A.uzakIlanlariGetir()).some((i) => i.id === 'b2'));
  await B.ilanDurumGuncelle('b2', 'teslim-edildi');
  assert.ok(!(await A.uzakIlanlariGetir()).some((i) => i.id === 'b2'));
});

test('başkasının ilanı silinemez; kendi ilanı silinir', async () => {
  await A.sunucudanIlanSil('b1');
  assert.equal((await A.uzakIlanlariGetir()).length, 1);
  await B.sunucudanIlanSil('b1');
  assert.equal((await A.uzakIlanlariGetir()).length, 0);
});

test('hata kodları anlamlı Türkçe mesaja çevrilir, ham metin gösterilmez', () => {
  for (const kod of ['cevrimdisi', 'sunucu-yok', 'zaman-asimi', 'ag', 'oturum', 'sunucu', 'reddedildi', 'tanimsiz']) {
    const m = A.hataMesaji(kod, 500);
    assert.ok(m.length > 20 && !/network|failed|error/i.test(m), kod);
  }
});

test('sunucu 500 dönerse geçici hata: ilan kuyrukta kalır', async () => {
  const t = await telefon(await ac('hata500'), '500');
  await assert.rejects(t.sunucuyaGonder(kayip), (e) => e.kod === 'sunucu' && e.durum === 500 && !e.kalici);
});

test('sunucu 400 dönerse kalıcı ret: kuyruğu tıkamaz', async () => {
  const t = await telefon(await ac('ret400'), '400');
  await assert.rejects(t.sunucuyaGonder(kayip), (e) => e.kod === 'reddedildi' && e.kalici);
});

test('sunucuya hiç ulaşılamazsa uygulama çökmez, "ag" hatası döner', async () => {
  const t = await telefon('http://127.0.0.1:9', 'kapali'); // 9 numaralı port kapalıdır
  await assert.rejects(t.sunucuyaGonder(kayip), (e) => e.kod === 'ag');
});
