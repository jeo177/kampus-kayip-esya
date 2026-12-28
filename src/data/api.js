// Supabase REST bağlantısı (kütüphane yok, doğrudan fetch). Adres ve anahtar .env'den gelir:
//   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
//   EXPO_PUBLIC_SUPABASE_ANON_KEY=...   (anon anahtar: uygulamaya gömülür, gizli değildir;
//                                        verileri koruyan şey sunucudaki RLS kurallarıdır – supabase/sema.sql)
// Anahtar yoksa ilanlar telefonda 'bekliyor' durumunda kalır, hiçbir veri kaybolmaz.
//
// Bu dosya React Native'e bağımlı değildir (Node ile test edilir). Telefona özgü iki şey dışarıdan verilir:
//   depo:     oturumu saklamak için { getItem, setItem, removeItem } (AsyncStorage)
//   fotoGonder: (uri, url, başlıklar) -> { status }  fotoğrafı yükler (fotoKaydet.js)
const URL = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '');
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const ZAMAN_ASIMI_MS = 10000;
const FOTO_ZAMAN_ASIMI_MS = 30000;
const OTURUM = 'sunucu-oturumu:v1';

export const sunucuHazirMi = () => Boolean(URL && KEY);

let ayar = { depo: null, fotoGonder: null };
export function apiAyarla(yeni) {
  ayar = { ...ayar, ...yeni };
}

// Ağ hataları ham metinle ("Network request failed") değil, koduyla taşınır;
// ekranlar bu kodu hataMesaji() ile kullanıcının anlayacağı cümleye çevirir.
export class SunucuHatasi extends Error {
  constructor(kod, durum) {
    super(kod);
    this.kod = kod; // 'sunucu-yok' | 'zaman-asimi' | 'ag' | 'sunucu' | 'reddedildi' | 'oturum'
    this.durum = durum ?? null; // HTTP durum kodu
    // 4xx: istek hatalı, tekrar denemek düzeltmez. 408/429 ise geçicidir.
    // 401/403/404 ilanın değil oturumun ya da sunucu ayarının sorunudur: ilan kuyrukta beklemeye devam eder.
    this.kalici = kod === 'reddedildi' && ![401, 403, 404].includes(this.durum);
  }
}

async function ham(yol, { method = 'GET', govde, basliklar = {}, token, sure = ZAMAN_ASIMI_MS } = {}) {
  if (!sunucuHazirMi()) throw new SunucuHatasi('sunucu-yok');
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), sure);
  try {
    return await fetch(`${URL}${yol}`, {
      method,
      signal: kontrol.signal,
      // Yeni 'publishable' anahtar JWT değildir: Authorization'a yalnızca kullanıcı oturumu konur.
      headers: { apikey: KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...basliklar },
      body: govde,
    });
  } catch (e) {
    throw new SunucuHatasi(e?.name === 'AbortError' ? 'zaman-asimi' : 'ag');
  } finally {
    clearTimeout(zamanlayici);
  }
}

function hataFirlat(yanit) {
  const gecici = yanit.status >= 500 || yanit.status === 408 || yanit.status === 429;
  throw new SunucuHatasi(gecici ? 'sunucu' : 'reddedildi', yanit.status);
}

// ───────────── Oturum: her telefon anonim bir kullanıcıdır (şifre/e-posta yok) ─────────────
let bellekOturum = null;
let oturumSozu = null;

async function oturumOku() {
  if (bellekOturum) return bellekOturum;
  try {
    const v = await ayar.depo?.getItem(OTURUM);
    bellekOturum = v ? JSON.parse(v) : null;
  } catch {
    bellekOturum = null;
  }
  return bellekOturum;
}

async function oturumYaz(yanitJson) {
  bellekOturum = {
    token: yanitJson.access_token,
    yenileme: yanitJson.refresh_token,
    bitis: Date.now() + (yanitJson.expires_in ?? 3600) * 1000,
    kullaniciId: yanitJson.user?.id,
  };
  try { await ayar.depo?.setItem(OTURUM, JSON.stringify(bellekOturum)); } catch { /* bellekte kalır */ }
  return bellekOturum;
}

async function oturumKur() {
  const mevcut = await oturumOku();
  // Süresi bitmeye 1 dakikadan az kaldıysa yenile.
  if (mevcut?.token && mevcut.bitis - Date.now() > 60000) return mevcut;
  const json = { 'Content-Type': 'application/json' };
  if (mevcut?.yenileme) {
    const y = await ham('/auth/v1/token?grant_type=refresh_token', { method: 'POST', basliklar: json, govde: JSON.stringify({ refresh_token: mevcut.yenileme }) });
    if (y.ok) return oturumYaz(await y.json());
    if (y.status >= 500) hataFirlat(y);
    // Yenileme anahtarı geçersizse yeni anonim kullanıcı açılır (eski ilanlar sunucuda kalır).
  }
  const y = await ham('/auth/v1/signup', { method: 'POST', basliklar: json, govde: JSON.stringify({ data: {} }) });
  if (!y.ok) {
    if (y.status >= 500 || y.status === 429) hataFirlat(y);
    throw new SunucuHatasi('oturum', y.status); // ör. panelde anonim giriş kapalı
  }
  return oturumYaz(await y.json());
}

// Aynı anda gelen çağrılar tek bir oturum isteği paylaşsın.
export function oturumAl() {
  if (!oturumSozu) oturumSozu = oturumKur().finally(() => { oturumSozu = null; });
  return oturumSozu;
}

export async function oturumuSifirla() {
  bellekOturum = null;
  try { await ayar.depo?.removeItem(OTURUM); } catch { /* yok say */ }
}

// Oturumlu istek; token reddedilirse (401) bir kez yenileyip tekrar dener.
async function istek(yol, secenek = {}) {
  let oturum = await oturumAl();
  let yanit = await ham(yol, { ...secenek, token: oturum.token });
  if (yanit.status === 401) {
    // Yalnızca hâlâ aynı (reddedilen) token kullanılıyorsa geçersiz say. Aynı anda 401 alan başka bir istek
    // oturumu zaten yenilediyse, eski kopyayı geri yazmak kullanılmış yenileme anahtarını tekrar gönderir;
    // sunucu bunu reddeder (400) ve telefon yeni bir kullanıcı olur — kendi ilanlarının sahipliğini kaybeder.
    if (bellekOturum?.token === oturum.token) bellekOturum = { ...bellekOturum, bitis: 0 };
    oturum = await oturumAl();
    yanit = await ham(yol, { ...secenek, token: oturum.token });
  }
  return { yanit, oturum };
}

// ───────────── İlanlar ─────────────
async function fotoYukle(ilan, oturum) {
  if (!ayar.fotoGonder) return null;
  const uzanti = /.png$/i.test(ilan.fotoUri) ? 'png' : /.webp$/i.test(ilan.fotoUri) ? 'webp' : 'jpg';
  const yolOlustur = (o) => `${o.kullaniciId}/${encodeURIComponent(ilan.id)}.${uzanti}`;
  const gonder = async (o) => {
    try {
      const { status } = await ayar.fotoGonder(
        ilan.fotoUri,
        `${URL}/storage/v1/object/fotograflar/${yolOlustur(o)}`,
        { apikey: KEY, Authorization: `Bearer ${o.token}`, 'x-upsert': 'true' },
        FOTO_ZAMAN_ASIMI_MS,
      );
      return status;
    } catch (e) {
      if (e?.name === 'AbortError' || e?.kod === 'zaman-asimi') throw new SunucuHatasi('zaman-asimi');
      throw Object.assign(new SunucuHatasi('foto'), { ayrinti: String(e?.message ?? e) });
    }
  };
  let aktifOturum = oturum;
  let durum = await gonder(aktifOturum);
  if (durum === 401) {
    // Oturum süresi dolmuş: istek() ile aynı kural, bir kez yenileyip yeni kullanıcı yoluyla tekrar dene.
    if (bellekOturum?.token === aktifOturum.token) bellekOturum = { ...bellekOturum, bitis: 0 };
    aktifOturum = await oturumAl();
    durum = await gonder(aktifOturum);
  }
  if (durum < 200 || durum >= 300) {
    const gecici = durum >= 500 || durum === 408 || durum === 429;
    throw new SunucuHatasi(gecici ? 'sunucu' : 'reddedildi', durum);
  }
  return `${URL}/storage/v1/object/public/fotograflar/${yolOlustur(aktifOturum)}`;
}

// İlanı (varsa önce fotoğrafını) gönderir. Dönen fotoUrl yerelde saklanır ki tekrar denemede yeniden yüklenmesin.
export async function sunucuyaGonder(ilan) {
  const oturum = await oturumAl();
  let fotoUrl = ilan.fotoUrl ?? null;
  if (!fotoUrl && ilan.fotoUri) fotoUrl = await fotoYukle(ilan, oturum);
  const gonder = (ek) => istek('/rest/v1/ilanlar', {
    method: 'POST',
    basliklar: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    govde: JSON.stringify({
      ...ek,
      yerel_id: ilan.id,
      tur: ilan.tur,
      aciklama: ilan.aciklama,
      kategori: ilan.kategori,
      bina_id: ilan.binaId,
      zaman_baslangic: new Date(ilan.zamanBaslangic).toISOString(),
      zaman_bitis: new Date(ilan.zamanBitis).toISOString(),
      foto_url: fotoUrl,
    }),
  });
  let { yanit } = await gonder(ilan.fotoEtiket ? { foto_etiket: ilan.fotoEtiket } : {});
  // Sunucuda foto_etiket sütunu henüz yoksa (supabase/fotograf.sql çalıştırılmadı) ilan etiketsiz gönderilir.
  if (yanit.status === 400 && ilan.fotoEtiket && (await yanit.clone().json().catch(() => null))?.code === 'PGRST204') {
    ({ yanit } = await gonder({}));
  }
  // 409: aynı yerel_id zaten kayıtlı -> önceki deneme aslında ulaşmış, başarılı say.
  if (yanit.ok || yanit.status === 409) return { fotoUrl };
  // Sunucudaki ilan sınırı (supabase/giris.sql): en çok 10 aktif ilan. Kullanıcıya nedeni söylensin diye ayrı kodla bildirilir.
  if (yanit.status === 400 && (await yanit.json().catch(() => null))?.message === 'ilan-siniri') {
    throw Object.assign(new SunucuHatasi('reddedildi', 400), { kod: 'ilan-siniri' });
  }
  hataFirlat(yanit);
}

// Sunucudaki satırı telefondaki ilan biçimine çevirir.
export function satirdanIlan(s, benimId) {
  return {
    id: s.yerel_id,
    tur: s.tur,
    aciklama: s.aciklama,
    kategori: s.kategori,
    binaId: s.bina_id,
    zamanBaslangic: Date.parse(s.zaman_baslangic),
    zamanBitis: Date.parse(s.zaman_bitis),
    fotoUri: s.foto_url,
    fotoEtiket: typeof s.foto_etiket === 'string' ? s.foto_etiket : null,
    durum: s.durum,
    olusturma: Date.parse(s.olusturma),
    sahip: s.sahip === benimId ? 'ben' : 'uzak',
    sahipId: s.sahip, // engelleme ve şikâyet için; ekranda gösterilmez
    senkron: 'gonderildi',
  };
}

// Fotoğraf depolama yolunu (kullaniciId/ilanId.jpg) çıkarır; hem public hem signed hem ham yolu destekler.
const FOTO_YOL_IFADE = /\/storage\/v1\/object\/(?:public|sign)\/fotograflar\/([^?]+)/;
export function fotoYoluCikar(fotoUrl) {
  if (!fotoUrl || typeof fotoUrl !== 'string') return null;
  const eslesme = fotoUrl.match(FOTO_YOL_IFADE);
  if (eslesme) return decodeURIComponent(eslesme[1]);
  if (!/^https?:\/\//i.test(fotoUrl) && !fotoUrl.startsWith('data:') && !fotoUrl.startsWith('file:')) return fotoUrl;
  return null;
}

// Özel (private) depolama kovası için toplu süreli bağlantı (Signed URL, 1 saat geçerli) alır.
// Sunucu henüz imzalamayı desteklemiyorsa (eski/public kova) sessizce boş harita döner ve mevcut URL kullanılır.
async function fotolariImzala(yollar) {
  const benzersiz = [...new Set(yollar.filter(Boolean))];
  if (!benzersiz.length) return new Map();
  try {
    const { yanit } = await istek('/storage/v1/object/sign/fotograflar', {
      method: 'POST',
      basliklar: { 'Content-Type': 'application/json' },
      govde: JSON.stringify({ expiresIn: 3600, paths: benzersiz }),
    });
    if (!yanit.ok) return new Map();
    const liste = await yanit.json();
    const harita = new Map();
    for (const o of Array.isArray(liste) ? liste : []) {
      if (!o?.path || !o?.signedURL) continue;
      const tam = o.signedURL.startsWith('http')
        ? o.signedURL
        : `${URL}${o.signedURL.startsWith('/storage/v1') ? o.signedURL : `/storage/v1${o.signedURL.startsWith('/') ? '' : '/'}${o.signedURL}`}`;
      harita.set(o.path, tam);
    }
    return harita;
  } catch {
    return new Map();
  }
}

// Başkalarının aktif ilanlarını getirir (eşleştirme telefonda yapılır).
// Fotoğraflar için sunucudan 1 saatlik süreli (Signed) URL alınır.
export async function uzakIlanlariGetir() {
  const ilkOturum = await oturumAl();
  const sorgu = `select=*`
    + `&durum=eq.aktif&sahip=neq.${ilkOturum.kullaniciId}&order=olusturma.desc&limit=300`;
  const { yanit, oturum } = await istek(`/rest/v1/ilanlar?${sorgu}`);
  if (!yanit.ok) hataFirlat(yanit);
  const satirlar = await yanit.json();
  const imzali = await fotolariImzala(satirlar.map((s) => fotoYoluCikar(s.foto_url)));
  return satirlar.map((s) => {
    const yol = fotoYoluCikar(s.foto_url);
    const ilan = satirdanIlan(s, oturum.kullaniciId);
    return yol && imzali.has(yol) ? { ...ilan, fotoUri: imzali.get(yol) } : ilan;
  });
}

// İlanı "teslim edildi" yapar: artık başkalarının listesine gelmez (yalnızca kendi ilanı – RLS).
export async function ilanDurumGuncelle(yerelId, durum) {
  const { yanit } = await istek(`/rest/v1/ilanlar?yerel_id=eq.${encodeURIComponent(yerelId)}`, {
    method: 'PATCH',
    basliklar: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    govde: JSON.stringify({ durum }),
  });
  if (!yanit.ok && yanit.status !== 404) hataFirlat(yanit);
}

export async function sunucudanIlanSil(yerelId) {
  const { yanit, oturum } = await istek(`/rest/v1/ilanlar?yerel_id=eq.${encodeURIComponent(yerelId)}`, { method: 'DELETE' });
  if (!yanit.ok && yanit.status !== 404) hataFirlat(yanit);
  // Fotoğrafı da sil (yalnızca kendi klasörü silinebilir – RLS). Başarısız olursa ilan yine silinmiş sayılır.
  const ad = `${oturum.kullaniciId}/${encodeURIComponent(yerelId)}`;
  await istek('/storage/v1/object/fotograflar', {
    method: 'DELETE',
    basliklar: { 'Content-Type': 'application/json' },
    govde: JSON.stringify({ prefixes: [`${ad}.jpg`, `${ad}.png`, `${ad}.webp`] }),
  }).catch(() => {});
}

// ───────────── Şikâyet, engelleme, hesap silme (supabase/guvenlik.sql) ─────────────
async function ekle(tablo, satir) {
  const { yanit } = await istek(`/rest/v1/${tablo}`, {
    method: 'POST',
    basliklar: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    govde: JSON.stringify(satir),
  });
  // 409: zaten kayıtlı ya da karşı hesap silinmiş; iki durumda da yapılacak bir şey kalmadı.
  if (!yanit.ok && yanit.status !== 409) hataFirlat(yanit);
}

export const sikayetiGonder = (s) => ekle('sikayetler', {
  yerel_id: s.id, sikayet_edilen: s.sikayetEdilen, ilan_id: s.ilanId, eslesme: s.eslesme, neden: s.neden, icerik: s.icerik,
});

export const engeliGonder = (kullaniciId) => ekle('engeller', { engellenen: kullaniciId });

export async function engeliSunucudanKaldir(kullaniciId) {
  const { yanit } = await istek(`/rest/v1/engeller?engellenen=eq.${encodeURIComponent(kullaniciId)}`, { method: 'DELETE' });
  if (!yanit.ok) hataFirlat(yanit);
}

// Önce fotoğraflar (ilan ilan), sonra kullanıcı. İlanlar, mesajlar ve engeller sunucuda kullanıcıyla birlikte silinir.
export async function hesabiSunucudanSil() {
  const oturum = await oturumAl();
  const { yanit } = await istek(`/rest/v1/ilanlar?select=yerel_id&sahip=eq.${oturum.kullaniciId}`);
  if (!yanit.ok) hataFirlat(yanit);
  for (const { yerel_id: id } of await yanit.json()) await sunucudanIlanSil(id);
  const { yanit: son } = await istek('/rest/v1/rpc/hesabimi_sil', {
    method: 'POST', basliklar: { 'Content-Type': 'application/json' }, govde: '{}',
  });
  if (!son.ok) hataFirlat(son);
  await oturumuSifirla();
}

// ───────────── Mesajlar ─────────────
export async function mesajiSunucuyaGonder({ id, anahtar, metin }) {
  const [kayipId, bulunanId] = anahtar.split('|');
  const { yanit } = await istek('/rest/v1/mesajlar', {
    method: 'POST',
    basliklar: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    govde: JSON.stringify({ yerel_id: id, eslesme: anahtar, kayip_id: kayipId, bulunan_id: bulunanId, metin }),
  });
  if (yanit.ok || yanit.status === 409) return;
  hataFirlat(yanit);
}

// Kullanıcının taraf olduğu mesajları getirir (süzmeyi sunucudaki RLS yapar).
// sonra: yalnızca bu andan (ISO) sonra yazılanlar -> her seferinde tüm geçmiş inmez.
export async function mesajlariSunucudanGetir(sonra) {
  const filtre = sonra ? `&olusturma=gt.${encodeURIComponent(sonra)}` : '';
  const { yanit, oturum } = await istek(`/rest/v1/mesajlar?select=yerel_id,eslesme,gonderen,metin,olusturma${filtre}&order=olusturma.asc&limit=500`);
  if (!yanit.ok) hataFirlat(yanit);
  return (await yanit.json()).map((m) => ({
    id: m.yerel_id,
    anahtar: m.eslesme,
    metin: m.metin,
    zaman: Date.parse(m.olusturma),
    olusturma: m.olusturma,
    benden: m.gonderen === oturum.kullaniciId,
    senkron: 'gonderildi',
  }));
}

// ───────────── Kampüs kodu (supabase/giris.sql) ─────────────
// Giriş kapısı: her telefon yine anonim kullanıcıdır, ama sunucu yalnızca kampüs kodunu bilenlere hizmet eder.
// true: üye (ya da sunucuda kapı henüz kurulu değil, 404); false: kod gerekli. Sunucuya ulaşılamazsa hata fırlatır.
export async function kampusUyesiMi() {
  const { yanit } = await istek('/rest/v1/kampus_uyeleri?select=kullanici');
  if (yanit.status === 404) return true;
  if (!yanit.ok) hataFirlat(yanit);
  return (await yanit.json()).length > 0;
}

// Kodu dener: 'ok' | 'yanlis' | 'cok-deneme'. Kod sunucuda yalnızca özet olarak tutulur.
export async function kampusaKatil(kod) {
  const { yanit } = await istek('/rest/v1/rpc/kampusa_katil', {
    method: 'POST',
    basliklar: { 'Content-Type': 'application/json' },
    govde: JSON.stringify({ p_kod: String(kod ?? '') }),
  });
  if (!yanit.ok) hataFirlat(yanit);
  const sonuc = await yanit.json();
  return sonuc === 'ok' || sonuc === 'cok-deneme' ? sonuc : 'yanlis';
}

// ───────────── Teslim sayacı (supabase/teslim.sql) ─────────────
// Bu dönem iki tarafın da onayladığı teslim sayısı. Sunucuda fonksiyon yoksa (404) null.
export async function teslimSayisiGetir() {
  const { yanit } = await istek('/rest/v1/rpc/teslim_sayisi', {
    method: 'POST', basliklar: { 'Content-Type': 'application/json' }, govde: '{}',
  });
  if (yanit.status === 404) return null;
  if (!yanit.ok) hataFirlat(yanit);
  const sayi = Number(await yanit.json());
  return Number.isFinite(sayi) ? sayi : null;
}

// ───────────── Anlık bildirim jetonu (supabase/bildirim.sql) ─────────────
// Sunucuda bildirim kurulu değilse (404) sessizce geçilir; yerel bildirimler çalışmaya devam eder.
export async function jetonKaydet(jeton) {
  const { yanit, oturum } = await istek('/rest/v1/rpc/jeton_kaydet', {
    method: 'POST', basliklar: { 'Content-Type': 'application/json' }, govde: JSON.stringify({ p_jeton: jeton }),
  });
  if (!yanit.ok && yanit.status !== 404) hataFirlat(yanit);
  return { kaydedildi: yanit.ok, kullaniciId: oturum.kullaniciId };
}

export async function jetonSil(jeton) {
  const { yanit } = await istek('/rest/v1/rpc/jeton_sil', {
    method: 'POST', basliklar: { 'Content-Type': 'application/json' }, govde: JSON.stringify({ p_jeton: jeton }),
  });
  if (!yanit.ok && yanit.status !== 404) hataFirlat(yanit);
}

// Kuyruk sonucunu ekranda gösterilecek Türkçe cümleye çevirir.
export function hataMesaji(kod, durum) {
  switch (kod) {
    case 'ilan-siniri': return 'En fazla 10 aktif ilanın olabilir. Eşyası bulunmuş ilanları "teslim edildi" yap ya da sil, sonra tekrar dene.';
    case 'cevrimdisi': return 'İnternet yok. İlanların telefonda güvende, bağlantı gelince otomatik gönderilecek.';
    case 'sunucu-yok': return 'Sunucu henüz bağlı değil. İlanların telefonda güvende.';
    case 'zaman-asimi': return 'Sunucu zamanında yanıt vermedi. Bağlantın zayıf olabilir, birazdan tekrar denenecek.';
    case 'ag': return 'Sunucuya ulaşılamadı. Kampüs Wi-Fi\'si giriş istiyor olabilir; bağlantını kontrol et.';
    case 'depo': return 'Telefonun deposuna ulaşılamadı. İlanların silinmedi, birazdan tekrar denenecek.';
    case 'foto': return 'Fotoğraf yüklenemedi. İlanın telefonda duruyor, tekrar denenecek.';
    case 'oturum': return 'Sunucuya giriş yapılamadı. Biraz sonra tekrar denenecek.';
    case 'sunucu': return `Sunucuda geçici bir sorun var${durum ? ` (${durum})` : ''}. İlanın kaybolmadı, sonra tekrar denenecek.`;
    case 'reddedildi': return `Sunucu bir ilanı kabul etmedi${durum ? ` (${durum})` : ''}. Diğer ilanlar gönderilmeye devam ediyor.`;
    default: return 'Beklenmeyen bir sorun oldu, ilanın telefonda duruyor.';
  }
}
