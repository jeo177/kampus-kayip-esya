import NetInfo from '@react-native-community/netinfo';
import { ilanlariGetir, ilanGuncelle } from './ilanRepository';
import { sunucuyaGonder, sunucuHazirMi } from './api';

// Offline kuyruk: 'bekliyor' durumundaki ilanları internet gelince sırayla gönderir.
let calisiyor = false;

export async function kuyruguIsle() {
  if (calisiyor) return { atlandi: true }; // aynı anda iki kez çalışmasın
  calisiyor = true;
  let gonderilen = 0;
  let hata = null;
  try {
    const ag = await NetInfo.fetch();
    if (!ag.isConnected) return { gonderilen, hata: 'cevrimdisi' };
    if (!sunucuHazirMi()) return { gonderilen, hata: 'sunucu-yok' };

    const bekleyenler = (await ilanlariGetir()).filter((i) => i.senkron === 'bekliyor');
    // En eski ilan önce gitsin.
    for (const ilan of bekleyenler.reverse()) {
      try {
        await sunucuyaGonder(ilan);
        await ilanGuncelle(ilan.id, { senkron: 'gonderildi' });
        gonderilen++;
      } catch (e) {
        hata = e.message;
        await ilanGuncelle(ilan.id, { denemeSayisi: (ilan.denemeSayisi ?? 0) + 1 });
        break; // ağ sorunu varsa kalanları boşuna deneme
      }
    }
  } finally {
    calisiyor = false;
  }
  return { gonderilen, hata };
}

// Bağlantı durumu değiştiğinde (çevrimdışı -> çevrimiçi) kuyruğu otomatik işler.
export function senkronuBaslat(durumDegisti) {
  return NetInfo.addEventListener((ag) => {
    const cevrimici = !!ag.isConnected;
    durumDegisti?.(cevrimici);
    if (cevrimici) kuyruguIsle();
  });
}
