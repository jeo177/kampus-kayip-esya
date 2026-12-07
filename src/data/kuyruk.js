// Kişisel kısıt: internetsiz çalışma + gönderim kuyruğu.
// Bu dosya React Native'e bağımlı değildir; kuralların hepsi tests/kuyruk.test.mjs ile sınanır.
//
// Kurallar:
//   1) En eski ilan önce gider (listenin dizilişine değil, oluşturma zamanına bakılır).
//   2) Gönderim başarısızsa deneme sayısı artar, ilan telefonda kalır.
//   3) Ağ/sunucu sorununda durulur: kalanlar da başarısız olacağı için boşuna denenmez.
//   4) Sorun yalnızca o ilana aitse (fotoğraf, kalıcı ret) sıradaki ilana geçilir, kuyruk tıkanmaz.

const aktifMi = (i) => (i.durum ?? 'aktif') === 'aktif';

export const bekliyorMu = (i) => i.senkron === 'bekliyor' && aktifMi(i);

export function siradakiIlan(liste, denenenler = new Set()) {
  return liste
    .filter((i) => bekliyorMu(i) && !denenenler.has(i.id))
    .sort((a, b) => a.olusturma - b.olusturma)[0] ?? null;
}

// Sorun ilanın kendisinde mi (sıradakine geç), yoksa bağlantıda/sunucuda mı (dur)?
const ilanaOzelHata = (e) => !!e.kalici || e.kod === 'foto';

// getir():              telefondaki güncel ilan listesi
// gonder(ilan):         sunucuya gönderir -> { fotoUrl }; başarısızsa hata fırlatır
// guncelle(id, alanlar): telefondaki ilanı günceller
// gonderildi(ilan):     (isteğe bağlı) gönderim bitince, ilan bu sırada silindi/teslim edildiyse toparlar
export async function kuyruguBosalt({ getir, gonder, guncelle, gonderildi, uyar }) {
  const denenenler = new Set(); // bir turda her ilan en çok bir kez denenir
  const sonuc = { gonderilen: 0, hata: null, durum: null };

  // Liste her adımda yeniden okunur: gönderim sürerken eklenen ilan da aynı turda gider.
  for (let ilan = siradakiIlan(await getir()); ilan; ilan = siradakiIlan(await getir(), denenenler)) {
    denenenler.add(ilan.id);
    let yanit;
    try {
      yanit = await gonder(ilan);
    } catch (e) {
      sonuc.hata = e.kod ?? 'bilinmiyor';
      sonuc.durum = e.durum ?? null;
      uyar?.(ilan, e);
      await guncelle(ilan.id, {
        denemeSayisi: (ilan.denemeSayisi ?? 0) + 1,
        sonHata: sonuc.hata,
        sonHataAyrinti: String(e.ayrinti ?? (e.kod ? '' : e.message ?? '')).slice(0, 200),
        // Kalıcı ret otomatik denenmez; "Şimdi dene" ile yeniden kuyruğa girer (bkz. yenidenKuyruga).
        ...(e.kalici ? { senkron: 'reddedildi' } : {}),
      });
      if (ilanaOzelHata(e)) continue;
      break;
    }
    await gonderildi?.(ilan);
    await guncelle(ilan.id, { senkron: 'gonderildi', sonHata: null, sonHataAyrinti: '', fotoUrl: yanit?.fotoUrl ?? null });
    sonuc.gonderilen++;
  }
  return sonuc;
}

// "Şimdi dene": sunucunun reddettiği ilanlar da yeniden kuyruğa girer. Deneme sayısı korunur.
export const yenidenKuyruga = (liste) =>
  liste.map((i) => (i.senkron === 'reddedildi' && aktifMi(i) ? { ...i, senkron: 'bekliyor' } : i));

// Sunucuda kopyası olabilir mi? En az bir kez denenmiş ilan, yanıtı kaybolduğu için "bekliyor" görünse de
// sunucuya ulaşmış olabilir. Silme ve teslim işlemleri bu durumda sunucuya da iletilir.
export const sunucudaOlabilir = (i) => i.sahip !== 'ornek' && (i.senkron === 'gonderildi' || (i.denemeSayisi ?? 0) > 0);
