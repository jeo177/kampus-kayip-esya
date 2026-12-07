// Gerçek Supabase projesine karşı uçtan uca kontrol (iki "telefon" + ilgisiz üçüncü kişi).
// Kullanım: node --env-file=.env scripts/sunucu-dogrula.mjs   (deneme verisini sonunda siler)
const bellek = () => { const m = new Map(); return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => m.set(k, v), removeItem: async (k) => m.delete(k) }; };
async function telefon(ad) {
  const api = await import(`../src/data/api.js?t=${ad}`);
  // 1x1 piksel JPEG
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64');
  api.apiAyarla({ depo: bellek(), fotoGonder: async (uri, url, b) => ({ status: (await fetch(url, { method: 'POST', headers: { ...b, 'Content-Type': 'image/jpeg' }, body: jpeg })).status }) });
  return api;
}
const adim = (ad, ok) => console.log(`${ok ? 'OK  ' : 'HATA'} ${ad}`);
const s = Date.now();
const kayip = { id: `dogrula-k-${s}`, tur: 'kayip', aciklama: 'deneme siyah kulaklık', kategori: 'Elektronik', binaId: 'kutuphane', zamanBaslangic: s - 7200e3, zamanBitis: s - 3600e3 };
const bulunan = { id: `dogrula-b-${s}`, tur: 'bulundu', aciklama: 'deneme kara kulaklık', kategori: 'Elektronik', binaId: 'kutuphane', zamanBaslangic: s - 1800e3, zamanBitis: s, fotoUri: 'x.jpg' };
let fotoAdresi = null;
const [A, B, C] = [await telefon('A'), await telefon('B'), await telefon('C')];
try {
  const [a, b] = [await A.oturumAl(), await B.oturumAl()];
  adim('anonim giriş (iki ayrı kullanıcı)', a.kullaniciId && b.kullaniciId && a.kullaniciId !== b.kullaniciId);
  await A.sunucuyaGonder(kayip);
  await A.sunucuyaGonder(kayip);
  adim('kayıp ilanı gönderildi, tekrar gönderim (409) sorun çıkarmadı', true);
  const { fotoUrl } = await B.sunucuyaGonder(bulunan);
  fotoAdresi = fotoUrl;
  const foto = await fetch(fotoUrl);
  adim(`fotoğraf yüklendi ve herkese açık adresten okunuyor (${foto.status})`, foto.ok);
  try { await B.sunucuyaGonder({ ...bulunan, id: `${bulunan.id}-fotosuz`, fotoUri: null }); adim('fotoğrafsız Buldum reddedilmeli', false); }
  catch (e) { adim(`fotoğrafsız Buldum sunucuda reddedildi (${e.durum})`, e.kod === 'reddedildi'); }
  const aGorur = await A.uzakIlanlariGetir();
  adim('kaybeden, bulanın ilanını görüyor', aGorur.some((i) => i.id === bulunan.id && i.sahip === 'uzak'));
  adim('kaybeden kendi ilanını "uzak" listede görmüyor', !aGorur.some((i) => i.id === kayip.id));
  const anahtar = `${kayip.id}|${bulunan.id}`;
  await A.mesajiSunucuyaGonder({ id: `dogrula-m-${s}`, anahtar, metin: 'deneme mesajı' });
  const bMesaj = await B.mesajlariSunucudanGetir(null);
  adim('mesaj karşı tarafa ulaştı', bMesaj.some((m) => m.anahtar === anahtar && !m.benden));
  adim('ilgisiz kişi mesajı göremiyor', !(await C.mesajlariSunucudanGetir(null)).some((m) => m.anahtar === anahtar));
  try { await C.mesajiSunucuyaGonder({ id: `dogrula-m2-${s}`, anahtar, metin: 'araya giriyorum' }); adim('ilgisiz kişi yazamamalı', false); }
  catch (e) { adim(`ilgisiz kişi mesaj yazamıyor (${e.durum})`, e.kod === 'reddedildi'); }
  await B.ilanDurumGuncelle(bulunan.id, 'teslim-edildi');
  adim('teslim edilen ilan başkalarının listesinden kalktı', !(await A.uzakIlanlariGetir()).some((i) => i.id === bulunan.id));
  await B.ilanDurumGuncelle(bulunan.id, 'aktif');
  await A.sunucudanIlanSil(bulunan.id);
  adim('başkasının ilanı silinemiyor', (await A.uzakIlanlariGetir()).some((i) => i.id === bulunan.id));

  // Şikâyet, engelleme (supabase/guvenlik.sql)
  const goruyor = async (kim, id) => (await kim.uzakIlanlariGetir()).some((i) => i.id === id);
  const sikayet = { id: `dogrula-s-${s}`, sikayetEdilen: b.kullaniciId, ilanId: bulunan.id, eslesme: anahtar, neden: 'diger', icerik: 'doğrulama betiğinin denemesi' };
  await A.sikayetiGonder(sikayet);
  await A.sikayetiGonder(sikayet);
  adim('şikâyet kaydedildi, tekrar gönderim (409) sorun çıkarmadı', true);
  const okuma = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/rest/v1/sikayetler?select=id`, { headers: { apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY, Authorization: `Bearer ${(await A.oturumAl()).token}` } });
  const satirlar = await okuma.json();
  adim(`kullanıcı şikâyetleri okuyamıyor (${okuma.status})`, !okuma.ok || satirlar.length === 0);
  await A.engeliGonder(b.kullaniciId);
  adim('engelleyen, engellenenin ilanını görmüyor', !(await goruyor(A, bulunan.id)));
  adim('engellenen, engelleyenin ilanını görmüyor', !(await goruyor(B, kayip.id)));
  for (const [ad, kim] of [['engellenen', B], ['engelleyen', A]]) {
    try { await kim.mesajiSunucuyaGonder({ id: `dogrula-e-${ad}-${s}`, anahtar, metin: 'engelliyken' }); adim(`${ad} yazamamalı`, false); }
    catch (e) { adim(`${ad} mesaj yazamıyor (${e.durum})`, e.durum === 403); }
  }
  await B.engeliSunucudanKaldir(b.kullaniciId);
  adim('engellenen, engeli kendisi kaldıramıyor', !(await goruyor(B, kayip.id)));
  adim('üçüncü kişi iki ilanı da görüyor', (await goruyor(C, kayip.id)) && (await goruyor(C, bulunan.id)));
  await A.engeliSunucudanKaldir(b.kullaniciId);
  adim('engel kalkınca ilan geri geldi', await goruyor(A, bulunan.id));

  // Hesap silme: ilan, mesaj ve fotoğraf birlikte gider, diğer kullanıcılar etkilenmez
  await A.hesabiSunucudanSil();
  adim('hesabı silinenin ilanı kalktı', !(await goruyor(B, kayip.id)));
  adim('diğer kullanıcının ilanı duruyor', await goruyor(C, bulunan.id));
  adim('hesabı silinenin mesajı kalktı', !(await B.mesajlariSunucudanGetir(null)).some((m) => m.anahtar === anahtar));
} finally {
  await A.sunucudanIlanSil(kayip.id).catch(() => {});
  await B.sunucudanIlanSil(bulunan.id).catch(() => {});
  for (const kim of [A, B, C]) await kim.hesabiSunucudanSil().catch((e) => adim(`deneme hesabı silinmeli (${e.durum ?? e.message})`, false));
  console.log('deneme ilanları ve hesapları silindi');
  if (fotoAdresi) { const r = await fetch(`${fotoAdresi}?t=${Date.now()}`); adim(`ilan silinince fotoğrafı da silindi (${r.status})`, !r.ok); }
}
