import NetInfo from '@react-native-community/netinfo';
import { ilanlariGetir, ilanGuncelle } from './ilanRepository';
import { sunucuyaGonder, sunucuHazirMi } from './api';

// Offline kuyruk: 'bekliyor' durumundaki ilanları internet gelince sırayla gönderir.
let calisiyor = false;

// Kampüs Wi-Fi'sinde giriş sayfası açılana kadar telefon "bağlı" görünür ama internete çıkamaz.
// isInternetReachable === false ise bunu çevrimdışı say (null = henüz bilinmiyor, denemeye izin ver).
export const internetVarMi = (ag) => !!ag.isConnected && ag.isInternetReachable !== false;

export async function kuyruguIsle() {
  if (calisiyor) return { atlandi: true }; // aynı anda iki kez çalışmasın
  calisiyor = true;
  let gonderilen = 0;
  let hata = null;
  let durum = null;
  try {
    const ag = await NetInfo.fetch().catch(() => ({ isConnected: false }));
    if (!internetVarMi(ag)) return { gonderilen, hata: 'cevrimdisi' };
    if (!sunucuHazirMi()) return { gonderilen, hata: 'sunucu-yok' };

    const bekleyenler = (await ilanlariGetir()).filter((i) => i.senkron === 'bekliyor');
    // En eski ilan önce gitsin.
    for (const ilan of bekleyenler.reverse()) {
      try {
        await sunucuyaGonder(ilan);
        await ilanGuncelle(ilan.id, { senkron: 'gonderildi', sonHata: null });
        gonderilen++;
      } catch (e) {
        hata = e.kod ?? 'bilinmiyor';
        durum = e.durum ?? null;
        await ilanGuncelle(ilan.id, {
          denemeSayisi: (ilan.denemeSayisi ?? 0) + 1,
          sonHata: hata,
          // Kalıcı ret: sonsuza dek yeniden denenmesin, kullanıcıya gösterilsin.
          ...(e.kalici ? { senkron: 'reddedildi' } : {}),
        });
        // Sunucu bu ilanı kalıcı olarak reddettiyse kuyruğu tıkamasın, sıradakine geç.
        // Ağ/zaman aşımı/5xx ise kalanları boşuna deneme.
        if (!e.kalici) break;
      }
    }
  } finally {
    calisiyor = false;
  }
  return { gonderilen, hata, durum };
}

// Bağlantı durumu değiştiğinde (çevrimdışı -> çevrimiçi) kuyruğu otomatik işler.
export function senkronuBaslat(durumDegisti) {
  let onceki = null;
  return NetInfo.addEventListener((ag) => {
    const cevrimici = internetVarMi(ag);
    durumDegisti?.(cevrimici);
    // Yalnızca bağlantı geri geldiğinde dene; her NetInfo olayında sunucuya gitme.
    if (cevrimici && onceki !== true) kuyruguIsle();
    onceki = cevrimici;
  });
}
