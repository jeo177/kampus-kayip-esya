import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { sahteSunucu } from '../scripts/sahte-sunucu.mjs';

// api.js adresi import anında okur; sunucuyu önce açıp ortam değişkenini sonra veriyoruz.
let api;
const sunucular = {};
const ilan = { id: 'a1', tur: 'kayip', aciklama: 'siyah kulaklık', kategori: 'Elektronik', binaId: 'kutuphane', zamanBaslangic: 0, zamanBitis: 1 };

async function ac(mod) {
  const s = sahteSunucu(mod);
  await new Promise((r) => s.sunucu.listen(0, r));
  sunucular[mod] = s;
  return `http://127.0.0.1:${s.sunucu.address().port}`;
}

before(async () => {
  process.env.EXPO_PUBLIC_SUPABASE_URL = await ac('ok');
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test';
  api = await import('../src/data/api.js');
});
after(() => Object.values(sunucular).forEach((s) => s.sunucu.close()));

test('başarılı gönderim sunucuya ulaşır', async () => {
  await api.sunucuyaGonder(ilan);
  assert.equal(sunucular.ok.gelenler.length, 1);
});

test('aynı ilan ikinci kez gelirse (409) başarılı sayılır, kuyruk takılmaz', async () => {
  await api.sunucuyaGonder(ilan);
  assert.equal(sunucular.ok.gelenler.length, 1);
});

test('hata kodları anlamlı Türkçe mesaja çevrilir, ham metin gösterilmez', () => {
  for (const kod of ['cevrimdisi', 'sunucu-yok', 'zaman-asimi', 'ag', 'sunucu', 'reddedildi', 'tanimsiz']) {
    const m = api.hataMesaji(kod, 500);
    assert.ok(m.length > 20 && !/network|failed|error/i.test(m), kod);
  }
});

test('SunucuHatasi: 4xx kalıcı, ağ/5xx geçici', () => {
  assert.equal(new api.SunucuHatasi('reddedildi', 400).kalici, true);
  assert.equal(new api.SunucuHatasi('sunucu', 500).kalici, false);
  assert.equal(new api.SunucuHatasi('ag').kalici, false);
});

// Her senaryo için api.js'i ayrı adresle yeniden yükle (?m= ile yeni modül örneği).
async function apiIle(adres, etiket) {
  process.env.EXPO_PUBLIC_SUPABASE_URL = adres;
  return import(`../src/data/api.js?m=${etiket}`);
}

test('sunucu 500 dönerse geçici hata: ilan kuyrukta kalır', async () => {
  const a = await apiIle(await ac('hata500'), '500');
  await assert.rejects(a.sunucuyaGonder(ilan), (e) => e.kod === 'sunucu' && e.durum === 500 && !e.kalici);
});

test('sunucu 400 dönerse kalıcı ret: kuyruğu tıkamaz', async () => {
  const a = await apiIle(await ac('ret400'), '400');
  await assert.rejects(a.sunucuyaGonder(ilan), (e) => e.kod === 'reddedildi' && e.kalici);
});

test('sunucuya hiç ulaşılamazsa uygulama çökmez, "ag" hatası döner', async () => {
  const a = await apiIle('http://127.0.0.1:9', 'kapali'); // 9 numaralı port kapalıdır
  await assert.rejects(a.sunucuyaGonder(ilan), (e) => e.kod === 'ag');
});
