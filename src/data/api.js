// Supabase REST bağlantısı. Adres ve anahtar .env dosyasından gelir (Git'e konmaz):
//   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
//   EXPO_PUBLIC_SUPABASE_ANON_KEY=...
// Anahtar yoksa ilanlar telefonda 'bekliyor' durumunda kalır, hiçbir veri kaybolmaz.
const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const ZAMAN_ASIMI_MS = 10000;

export const sunucuHazirMi = () => Boolean(URL && KEY);

export async function sunucuyaGonder(ilan) {
  if (!sunucuHazirMi()) throw new Error('Sunucu yapılandırılmadı');
  const kontrol = new AbortController();
  const zamanlayici = setTimeout(() => kontrol.abort(), ZAMAN_ASIMI_MS);
  try {
    const yanit = await fetch(`${URL}/rest/v1/ilanlar`, {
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
    if (!yanit.ok) throw new Error(`Sunucu hatası (${yanit.status})`);
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Sunucu yanıt vermedi');
    throw e;
  } finally {
    clearTimeout(zamanlayici);
  }
}
