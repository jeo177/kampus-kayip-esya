// Kişisel kısıt: internetsiz çalışma + gönderim kuyruğu. Her test kısıt tanımındaki bir cümleyi sınar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kuyruguBosalt, siradakiIlan, sunucudaOlabilir, yenidenKuyruga } from '../src/data/kuyruk.js';
import { yazmakIcinOku } from '../src/data/guvenliOku.js';
import { siraliYazici } from '../src/data/siraliYazma.js';
import { SunucuHatasi } from '../src/data/api.js';
import { sahteSunucu } from '../scripts/sahte-sunucu.mjs';

const ilan = (id, olusturma, ek = {}) => ({
  id, olusturma, tur: 'kayip', aciklama: `deneme ${id}`, kategori: 'Elektronik', binaId: 'kutuphane',
  zamanBaslangic: 0, zamanBitis: 1000, durum: 'aktif', senkron: 'bekliyor', denemeSayisi: 0, ...ek,
});

// Telefonun deposu: uygulamadakiyle aynı okuma ve sıralı yazma kodunu kullanır.
function telefon(ilkListe = []) {
  const kayit = new Map([['ilanlar', JSON.stringify(ilkListe)]]);
  const depo = {
    bozuk: false,
    getItem: async (k) => { if (depo.bozuk) throw new Error('disk okunamadı'); return kayit.get(k) ?? null; },
    setItem: async (k, v) => { kayit.set(k, v); },
  };
  const sirala = siraliYazici();
  const getir = () => yazmakIcinOku(depo, 'ilanlar', []);
  const yaz = (fn) => sirala(async () => depo.setItem('ilanlar', JSON.stringify(fn(await getir()))));
  return {
    depo, kayit, getir,
    ekle: (i) => yaz((l) => [i, ...l]),
    guncelle: (id, alan) => yaz((l) => l.map((i) => (i.id === id ? { ...i, ...alan } : i))),
    degistir: yaz,
    bul: async (id) => (await getir()).find((i) => i.id === id),
  };
}
const bosalt = (t, gonder) => kuyruguBosalt({ getir: t.getir, guncelle: t.guncelle, gonder });

test('en eskiden başlar: listenin dizilişi karışık olsa da sıra oluşturma zamanına göredir', async () => {
  const t = telefon([ilan('orta', 20), ilan('yeni', 30), ilan('eski', 10)]);
  const gidenler = [];
  const s = await bosalt(t, async (i) => { gidenler.push(i.id); return {}; });
  assert.deepEqual(gidenler, ['eski', 'orta', 'yeni']);
  assert.equal(s.gonderilen, 3);
  assert.ok((await t.getir()).every((i) => i.senkron === 'gonderildi'));
});

test('gönderim başarısızsa deneme sayısı artar, ilan telefonda kalır, kalanlar boşuna denenmez', async () => {
  const t = telefon([ilan('b', 20), ilan('a', 10)]);
  for (let tur = 1; tur <= 3; tur++) {
    const s = await bosalt(t, async () => { throw new SunucuHatasi('ag'); });
    assert.equal(s.hata, 'ag');
    assert.equal((await t.bul('a')).denemeSayisi, tur);
  }
  assert.equal((await t.bul('b')).denemeSayisi, 0);
  assert.ok((await t.getir()).every((i) => i.senkron === 'bekliyor'));
});

test('bağlantı gönderimin ortasında koparsa gidenler tekrar gitmez, kalanlar sonra sırayla gider', async () => {
  const t = telefon([ilan('c', 30), ilan('b', 20), ilan('a', 10)]);
  const gidenler = [];
  let internet = true;
  const gonder = async (i) => {
    if (!internet) throw new SunucuHatasi('ag');
    gidenler.push(i.id);
    if (i.id === 'a') internet = false;
    return {};
  };
  assert.equal((await bosalt(t, gonder)).gonderilen, 1);
  internet = true;
  assert.equal((await bosalt(t, gonder)).gonderilen, 2);
  assert.deepEqual(gidenler, ['a', 'b', 'c']);
  assert.equal((await t.getir()).length, 3);
});

test('gönderim sürerken eklenen ilan kaybolmaz ve aynı turda gönderilir', async () => {
  const t = telefon([ilan('a', 10)]);
  const gidenler = [];
  await bosalt(t, async (i) => {
    gidenler.push(i.id);
    if (i.id === 'a') await t.ekle(ilan('yeni', 99));
    return {};
  });
  assert.deepEqual(gidenler, ['a', 'yeni']);
  assert.equal((await t.getir()).length, 2);
});

test('fotoğrafı yüklenemeyen ilan arkasındakileri tıkamaz, kendisi kuyrukta kalır', async () => {
  const t = telefon([ilan('b', 20), ilan('fotolu', 10)]);
  const s = await bosalt(t, async (i) => { if (i.id === 'fotolu') throw new SunucuHatasi('foto'); return {}; });
  assert.equal(s.gonderilen, 1);
  assert.equal((await t.bul('fotolu')).senkron, 'bekliyor');
  assert.equal((await t.bul('fotolu')).denemeSayisi, 1);
});

test('sunucunun reddettiği ilan silinmez; "Şimdi dene" onu yeniden kuyruğa alır', async () => {
  const t = telefon([ilan('b', 20), ilan('ret', 10)]);
  await bosalt(t, async (i) => { if (i.id === 'ret') throw new SunucuHatasi('reddedildi', 400); return {}; });
  assert.equal((await t.bul('ret')).senkron, 'reddedildi');
  assert.equal((await t.bul('b')).senkron, 'gonderildi');
  await t.degistir(yenidenKuyruga);
  assert.equal((await bosalt(t, async () => ({}))).gonderilen, 1);
  assert.equal((await t.bul('ret')).senkron, 'gonderildi');
});

test('yetki/ayar hatası (401, 403, 404) ilanı reddedilmiş saymaz, kuyrukta bekletir', async () => {
  for (const kod of [401, 403, 404]) {
    const t = telefon([ilan('a', 10)]);
    await bosalt(t, async () => { throw new SunucuHatasi('reddedildi', kod); });
    assert.equal((await t.bul('a')).senkron, 'bekliyor', String(kod));
  }
});

test('teslim edilen ilan artık gönderilmez', () => {
  assert.equal(siradakiIlan([ilan('a', 10, { durum: 'teslim-edildi' })]), null);
});

test('en az bir kez denenmiş ilan silinirse sunucudaki olası kopyası da silinir', () => {
  assert.equal(sunucudaOlabilir(ilan('hic', 1)), false);
  assert.equal(sunucudaOlabilir(ilan('denendi', 1, { denemeSayisi: 1 })), true);
  assert.equal(sunucudaOlabilir(ilan('gitti', 1, { senkron: 'gonderildi' })), true);
  assert.equal(sunucudaOlabilir(ilan('ornek', 1, { sahip: 'ornek', senkron: 'gonderildi' })), false);
});

test('VERİ KAYBI: depo bir an okunamazsa eski kod bütün ilanları siliyordu, yeni kod koruyor', async () => {
  // Eski desen: okuma hatasında boş liste dön, sonra "boş liste + yeni ilan" yaz.
  const eski = telefon([ilan('a', 10), ilan('b', 20)]);
  eski.depo.bozuk = true;
  const okunan = await eski.depo.getItem('ilanlar').then(JSON.parse).catch(() => []);
  await eski.depo.setItem('ilanlar', JSON.stringify([ilan('yeni', 30), ...okunan]));
  eski.depo.bozuk = false;
  assert.equal((await eski.getir()).length, 1, 'eski desen iki ilanı kaybetmeliydi');

  const yeni = telefon([ilan('a', 10), ilan('b', 20)]);
  yeni.depo.bozuk = true;
  await assert.rejects(yeni.ekle(ilan('yeni', 30))); // kullanıcı formda kalır ve uyarılır
  yeni.depo.bozuk = false;
  assert.equal((await yeni.getir()).length, 2);
  await yeni.ekle(ilan('yeni', 30));
  assert.equal((await yeni.getir()).length, 3);
});

test('bozulmuş kayıt üzerine yazılmadan önce yedeklenir', async () => {
  const t = telefon();
  t.kayit.set('ilanlar', '[{"id":"yarım');
  await t.ekle(ilan('yeni', 1));
  const yedek = [...t.kayit.entries()].find(([k]) => k.startsWith('ilanlar:bozuk:'));
  assert.equal(yedek?.[1], '[{"id":"yarım');
  assert.equal((await t.getir()).length, 1);
});

test('uçtan uca: yanıt yolda kaybolursa ilan yeniden gönderilir ama sunucuda tek kopya olur', async () => {
  const s = sahteSunucu('ok');
  await new Promise((r) => s.sunucu.listen(0, r));
  try {
    process.env.EXPO_PUBLIC_SUPABASE_URL = `http://127.0.0.1:${s.sunucu.address().port}`;
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test';
    const api = await import('../src/data/api.js?cihaz=kuyruk');
    const t = telefon([ilan('b', 20), ilan('a', 10)]);
    let yanitKaybolsun = true;
    const gonder = async (i) => {
      const y = await api.sunucuyaGonder(i);
      if (yanitKaybolsun) throw new SunucuHatasi('zaman-asimi'); // sunucu aldı, telefon bunu öğrenemedi
      return y;
    };
    await bosalt(t, gonder);
    assert.equal((await t.bul('a')).senkron, 'bekliyor');
    yanitKaybolsun = false;
    assert.equal((await bosalt(t, gonder)).gonderilen, 2);
    assert.deepEqual(s.gelenler.map((g) => g.yerel_id), ['a', 'b']);
  } finally {
    s.sunucu.close();
  }
});
