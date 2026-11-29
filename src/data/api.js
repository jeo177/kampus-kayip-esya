// Supabase REST bağlantısı. Adres ve anahtar .env dosyasından gelir (Git'e konmaz):
//   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
//   EXPO_PUBLIC_SUPABASE_ANON_KEY=...
// Anahtar yoksa ilanlar telefonda 'bekliyor' durumunda kalır, hiçbir veri kaybolmaz.
const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const ZAMAN_ASIMI_MS = 10000;

export const sunucuHazirMi = () => Boolean(URL && KEY);

// Ağ hataları ham metinle ("Network request failed") değil, koduyla taşınır;
// ekranlar bu kodu hataMesaji() ile kullanıcının anlayacağı cümleye çevirir.
export class SunucuHatasi extends Error {
  constructor(kod, durum) {
    super(kod);
    this.kod = kod; // 'zaman-asimi' | 'ag' | 'sunucu' | 'reddedildi'
    this.durum = durum ?? null; // HTTP durum kodu
    // 4xx: istek hatalı, tekrar denemek düzeltmez. 408/429 ise geçicidir.
    this.kalici = kod === 'reddedildi';
  }
}

export async function sunucuyaGonder(ilan) {
  if (!sunucuHazirMi()) throw new SunucuHatasi('sunucu-yok');
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), ZAMAN_ASIMI_MS);
  let yanit;
  try {
    yanit = await fetch(`${URL}/rest/v1/ilanlar`, {
      method: 'POST',
      signal: kontrol.signal,
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        yerel_id: ilan.id,
        tur: ilan.tur,
        aciklama: ilan.aciklama,
        kategori: ilan.kategori,
        bina_id: ilan.binaId,
        zaman_baslangic: new Date(ilan.zamanBaslangic).toISOString(),
        zaman_bitis: new Date(ilan.zamanBitis).toISOString(),
      }),
    });
  } catch (e) {
    throw new SunucuHatasi(e.name === 'AbortError' ? 'zaman-asimi' : 'ag');
  } finally {
    clearTimeout(zamanlayici);
  }
  // 409: aynı yerel_id zaten kayıtlı -> önceki deneme aslında ulaşmış, başarılı say.
  if (yanit.ok || yanit.status === 409) return;
  const gecici = yanit.status >= 500 || yanit.status === 408 || yanit.status === 429;
  throw new SunucuHatasi(gecici ? 'sunucu' : 'reddedildi', yanit.status);
}

// Kuyruk sonucunu ekranda gösterilecek Türkçe cümleye çevirir.
export function hataMesaji(kod, durum) {
  switch (kod) {
    case 'cevrimdisi': return 'İnternet yok. İlanların telefonda güvende, bağlantı gelince otomatik gönderilecek.';
    case 'sunucu-yok': return 'Sunucu henüz bağlı değil. İlanların telefonda güvende.';
    case 'zaman-asimi': return 'Sunucu 10 saniyede yanıt vermedi. Bağlantın zayıf olabilir, birazdan tekrar denenecek.';
    case 'ag': return 'Sunucuya ulaşılamadı. Kampüs Wi-Fi\'si giriş istiyor olabilir; bağlantını kontrol et.';
    case 'sunucu': return `Sunucuda geçici bir sorun var${durum ? ` (${durum})` : ''}. İlanın kaybolmadı, sonra tekrar denenecek.`;
    case 'reddedildi': return `Sunucu bir ilanı kabul etmedi${durum ? ` (${durum})` : ''}. Diğer ilanlar gönderilmeye devam ediyor.`;
    default: return 'Beklenmeyen bir sorun oldu, ilanın telefonda duruyor.';
  }
}
