// Hangi olaylar için bildirim gösterileceğine karar veren saf mantık (telefon API'si yok, Node'da test edilir).
// onceki: daha önce bildirilenlerin kaydı. İlk çalışmada her şey "görüldü" sayılır, eski olaylar için bildirim yağmaz.

export const TESLIM_ISARETI = '§teslim-edildi§'; // eslestirmeDeposu.js ile aynı
const EN_FAZLA_KAYIT = 500;

// Teslim karşılıklı onaylıdır: iki taraf da sohbette onay gönderince tamamlanır.
export function teslimDurumu(liste = []) {
  const ben = liste.some((m) => m.metin === TESLIM_ISARETI && m.benden);
  const karsi = liste.some((m) => m.metin === TESLIM_ISARETI && !m.benden);
  return { ben, karsi, tamam: ben && karsi };
}

const kisalt = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

// oneriler: { ilanId: [{ anahtar, benim, karsi, sonuc, karar }] }
// mesajlar: { anahtar: [{ id, metin, zaman, benden }] }
// okunanlar: { anahtar: zaman }
// binaAdi: id -> ad
// mesajlariSunucuBildirir: anlık bildirim kuruluysa mesaj ve teslim bildirimini sunucu gönderir (bkz. supabase/bildirim.sql);
//   telefon yine de "görüldü" diye işaretler ama aynı mesaj için ikinci bildirim göstermez. Yeni eşleşmeyi yalnızca telefon bilebilir.
export function yeniOlaylar({ oneriler, mesajlar, okunanlar, onceki, binaAdi = (id) => id, mesajlariSunucuBildirir = false }) {
  const tumOneriler = Object.values(oneriler).flat().filter((o) => o.karar !== 'reddedildi');
  const tumMesajlar = Object.entries(mesajlar).flatMap(([anahtar, l]) => l.map((m) => ({ ...m, anahtar })));
  const sonMesaj = Math.max(0, ...tumMesajlar.map((m) => m.zaman));

  if (!onceki) {
    return {
      bildirimler: [],
      sonraki: { eslesmeler: tumOneriler.map((o) => o.anahtar).slice(-EN_FAZLA_KAYIT), mesajZamani: sonMesaj },
    };
  }

  const bilinen = new Set(onceki.eslesmeler);
  const bildirimler = [];

  // Yeni olası eşleşmeler (onaylanmış olanlar zaten sohbette).
  const yeniler = tumOneriler.filter((o) => !bilinen.has(o.anahtar) && o.karar !== 'onaylandi');
  if (yeniler.length === 1) {
    const o = yeniler[0];
    bildirimler.push({
      baslik: o.benim.tur === 'kayip' ? 'Eşyan için olası eşleşme bulundu' : 'Bulduğun eşyanın sahibi olabilir',
      govde: `%${Math.round(o.sonuc.skor * 100)} · ${kisalt(o.karsi.aciklama, 60)} · ${binaAdi(o.karsi.binaId)}`,
      veri: { tur: 'eslesme', anahtar: o.anahtar },
    });
  } else if (yeniler.length > 1) {
    bildirimler.push({
      baslik: `${yeniler.length} yeni olası eşleşme`,
      govde: 'İlanlarına benzeyen yeni ilanlar var. İncelemek için dokun.',
      veri: { tur: 'eslesmeler' },
    });
  }

  // Karşı taraftan gelen, okunmamış ve daha önce bildirilmemiş mesajlar; sohbet başına bir bildirim.
  const sohbetler = new Map();
  for (const m of tumMesajlar) {
    if (m.benden || m.zaman <= onceki.mesajZamani || m.zaman <= (okunanlar[m.anahtar] ?? 0)) continue;
    sohbetler.set(m.anahtar, [...(sohbetler.get(m.anahtar) ?? []), m]);
  }
  for (const [anahtar, liste] of mesajlariSunucuBildirir ? [] : sohbetler) {
    const teslim = liste.find((m) => m.metin === TESLIM_ISARETI);
    if (teslim) {
      const tamam = teslimDurumu(mesajlar[anahtar]).tamam;
      bildirimler.push({
        baslik: tamam ? 'Teslim tamamlandı' : 'Teslim onayı',
        govde: tamam ? 'İki taraf da onayladı, ilanlar kapatıldı.' : 'Karşı taraf eşyanın teslim edildiğini onayladı. Sen de onaylayınca ilan kapanır.',
        veri: { tur: 'mesaj', anahtar },
      });
      continue;
    }
    const son = liste[liste.length - 1];
    bildirimler.push({
      baslik: liste.length > 1 ? `${liste.length} yeni mesaj` : 'Yeni mesaj',
      govde: kisalt(son.metin, 90),
      veri: { tur: 'mesaj', anahtar },
    });
  }

  return {
    bildirimler,
    sonraki: {
      eslesmeler: [...new Set([...onceki.eslesmeler, ...tumOneriler.map((o) => o.anahtar)])].slice(-EN_FAZLA_KAYIT),
      mesajZamani: Math.max(onceki.mesajZamani, sonMesaj),
    },
  };
}
