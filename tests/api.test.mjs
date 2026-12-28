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

test('teslim sayacı yalnızca iki tarafın da onayladığı teslimleri sayar', async () => {
  const T = '§teslim-edildi§';
  assert.equal(await A.teslimSayisiGetir(), 0);
  await A.mesajiSunucuyaGonder({ id: 't1', anahtar: 'k1|b1', metin: T });
  await A.mesajiSunucuyaGonder({ id: 't2', anahtar: 'k1|b1', metin: T }); // aynı kişinin ikinci onayı sayılmaz
  assert.equal(await C.teslimSayisiGetir(), 0);
  await B.mesajiSunucuyaGonder({ id: 't3', anahtar: 'k1|b1', metin: T });
  assert.equal(await C.teslimSayisiGetir(), 1);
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
  for (const kod of ['cevrimdisi', 'sunucu-yok', 'zaman-asimi', 'ag', 'oturum', 'sunucu', 'reddedildi', 'ilan-siniri', 'tanimsiz']) {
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

// ───────────── Kampüs kodu, ilan sınırı, bildirim jetonu ─────────────
test('kampüs kapısı kurulu değilse (404) herkes üye sayılır: uygulama eskisi gibi çalışır', async () => {
  assert.equal(await A.kampusUyesiMi(), true);
});

test('kampüs kodu: üye olmayan hiçbir şey yapamaz; yanlış kod reddedilir; doğru kod (harf boyutu ve boşluk fark etmez) kabul edilir', async () => {
  const k = await ac('kapili');
  const X = await telefon(k, 'kapi-x');
  assert.equal(await X.kampusUyesiMi(), false);
  // 403 oturum/ayar sorunudur, ilanın değil: kalıcı ret sayılmaz, ilan kuyrukta bekler.
  await assert.rejects(X.sunucuyaGonder(kayip), (e) => e.durum === 403 && !e.kalici);
  assert.equal(await X.kampusaKatil('yanlış kod'), 'yanlis');
  assert.equal(await X.kampusUyesiMi(), false);
  assert.equal(await X.kampusaKatil('  kampus-test '), 'ok');
  assert.equal(await X.kampusUyesiMi(), true);
  await X.sunucuyaGonder(kayip); // üye olduktan sonra ilan gider
  assert.equal(sunucular.kapili.gelenler.length, 1);
});

test('kodu bilmeyen ikinci telefon ilanları göremez, üye telefon görür', async () => {
  const k = sunucular.kapili;
  const adres = `http://127.0.0.1:${k.sunucu.address().port}`;
  const Y = await telefon(adres, 'kapi-y');
  await assert.rejects(Y.uzakIlanlariGetir(), (e) => e.durum === 403);
  await Y.kampusaKatil('KAMPUS-TEST');
  assert.equal((await Y.uzakIlanlariGetir()).length, 1);
});

test('8 yanlış denemeden sonra doğru kod bile reddedilir ("cok-deneme")', async () => {
  const adres = `http://127.0.0.1:${sunucular.kapili.sunucu.address().port}`;
  const Z = await telefon(adres, 'kapi-z');
  for (let i = 0; i < 8; i++) assert.equal(await Z.kampusaKatil(`yanlis${i}`), 'yanlis');
  assert.equal(await Z.kampusaKatil('KAMPUS-TEST'), 'cok-deneme');
  assert.equal(await Z.kampusUyesiMi(), false);
});

test('ilan sınırı: 11. aktif ilan "ilan-siniri" koduyla reddedilir ve kullanıcıya nedeni söylenir', async () => {
  const adres = `http://127.0.0.1:${sunucular.kapili.sunucu.address().port}`;
  const S = await telefon(adres, 'sinir');
  await S.kampusaKatil('KAMPUS-TEST');
  for (let i = 0; i < 10; i++) await S.sunucuyaGonder({ ...kayip, id: `sinir-${i}` });
  await assert.rejects(S.sunucuyaGonder({ ...kayip, id: 'sinir-10' }), (e) => e.kod === 'ilan-siniri' && e.kalici && e.durum === 400);
  assert.match(S.hataMesaji('ilan-siniri'), /10 aktif ilan/);
});

test('bildirim jetonu kaydedilir; telefon yeni kullanıcı olursa jeton ona geçer; başkası silemez', async () => {
  const jeton = 'ExponentPushToken[deneme-jetonu-123456]';
  const sonuc = await A.jetonKaydet(jeton);
  assert.equal(sonuc.kaydedildi, true);
  assert.equal(sunucular.ok.jetonlar.get(jeton), (await A.oturumAl()).kullaniciId);
  await B.jetonKaydet(jeton); // aynı telefon başka bir (yeni) kullanıcıyla açıldı gibi
  assert.equal(sunucular.ok.jetonlar.get(jeton), (await B.oturumAl()).kullaniciId);
  await A.jetonSil(jeton); // A artık sahibi değil
  assert.ok(sunucular.ok.jetonlar.has(jeton));
  await B.jetonSil(jeton);
  assert.ok(!sunucular.ok.jetonlar.has(jeton));
});

test('fotoğraf etiketi sunucuya gider ve karşı telefona ulaşır', async () => {
  await B.sunucuyaGonder({ ...bulunan, id: 'b-etiket', aciklama: 'Kütüphanede buldum', fotoEtiket: 'siyah telefon' });
  const gelen = (await A.uzakIlanlariGetir()).find((i) => i.id === 'b-etiket');
  assert.equal(gelen.fotoEtiket, 'siyah telefon');
});

test('sunucuda etiket sütunu yoksa ilan etiketsiz gönderilir, kaybolmaz', async () => {
  const adres2 = await ac('etiketsiz');
  const D = await telefon(adres2, 'D');
  await D.sunucuyaGonder({ ...bulunan, id: 'b-eski', fotoEtiket: 'siyah telefon' });
  const kayit = sunucular.etiketsiz.gelenler.find((g) => g.yerel_id === 'b-eski');
  assert.ok(kayit);
  assert.equal('foto_etiket' in kayit, false);
});

test('fotoğraf yükleme zaman aşımına uğrarsa zaman-asimi hatası döner', async () => {
  const T = await telefon(adres, 'foto-timeout');
  T.apiAyarla({
    fotoGonder: async () => { throw Object.assign(new Error('zaman-asimi'), { name: 'AbortError' }); },
  });
  await assert.rejects(T.sunucuyaGonder({ ...bulunan, id: 'b-timeout' }), (e) => e.kod === 'zaman-asimi' && !e.kalici);
});

test('fotoğraf yüklemede 401 sonrası yeni oturumun kullanıcı yolu kullanılır', async () => {
  const T = await telefon(adres, 'foto-401');
  const ilk = await T.oturumAl();
  const urlListesi = [];
  let ilkCagri = true;
  T.apiAyarla({
    fotoGonder: async (uri, url, basliklar) => {
      urlListesi.push(url);
      if (ilkCagri) {
        ilkCagri = false;
        return { status: 401 };
      }
      const y = await fetch(url, { method: 'POST', headers: { ...basliklar, 'Content-Type': 'image/jpeg' }, body: Buffer.from('jpeg') });
      return { status: y.status };
    },
  });
  sunucular.ok.tokenlariGecersizYap();
  const { fotoUrl } = await T.sunucuyaGonder({ ...bulunan, id: 'b-401' });
  const son = await T.oturumAl();
  assert.equal(urlListesi.length, 2);
  assert.ok(urlListesi[0].includes(`/${ilk.kullaniciId}/b-401.jpg`));
  assert.ok(urlListesi[1].includes(`/${son.kullaniciId}/b-401.jpg`));
  assert.ok(fotoUrl.includes(`/${son.kullaniciId}/b-401.jpg`));
});

test('özel fotoğraf kovasında herkese açık URL engellenir, yetkili kullanıcı süreli Signed URL ile erişir', async () => {
  const s = sahteSunucu('ok', { gizliFoto: true });
  await new Promise((r) => s.sunucu.listen(0, r));
  sunucular.gizli = s;
  const gizliAdres = `http://127.0.0.1:${s.sunucu.address().port}`;
  const U1 = await telefon(gizliAdres, 'gizli-1');
  const U2 = await telefon(gizliAdres, 'gizli-2');

  const { fotoUrl: acikUrl } = await U1.sunucuyaGonder({ ...bulunan, id: 'b-gizli' });
  // Herkese açık URL reddedilmeli
  const disErisim = await fetch(acikUrl);
  assert.equal(disErisim.status, 404);

  // Yetkili kullanıcı uzakIlanlariGetir() ile süreli (Signed) URL almalı ve erişebilmeli
  const liste = await U2.uzakIlanlariGetir();
  const gelen = liste.find((i) => i.id === 'b-gizli');
  assert.match(gelen.fotoUri, /\/storage\/v1\/object\/sign\/fotograflar\/.+\/b-gizli\.jpg\?token=/);
  const imzaliErisim = await fetch(gelen.fotoUri);
  assert.equal(imzaliErisim.status, 200);
});
