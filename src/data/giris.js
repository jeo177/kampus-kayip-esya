import AsyncStorage from '@react-native-async-storage/async-storage';
import { kampusUyesiMi, kampusaKatil, sunucuHazirMi } from './api';

// Kampüs kodu kapısı (sunucu tarafı: supabase/giris.sql). Telefon "üyeyim" bilgisini hatırlar;
// böylece internet yokken uygulama açılır ve ilanlar kuyruğa yazılır. Gerçek karar her zaman sunucudadır.
const UYE = 'kampus-uyeligi:v1';

export const uyeligiHatirla = () => AsyncStorage.getItem(UYE).then((v) => v === 'evet').catch(() => false);
export const uyeliginiUnut = () => AsyncStorage.removeItem(UYE).catch(() => {});
const uyeligiKaydet = () => AsyncStorage.setItem(UYE, 'evet').catch(() => {});

// Sunucuya sorar: 'acik' (üye ya da kapı kurulu değil) | 'kod' (kod gerekli) | 'bilinmiyor' (sunucuya ulaşılamadı).
export async function kapiDurumu() {
  if (!sunucuHazirMi()) return 'acik';
  try {
    const uye = await kampusUyesiMi();
    if (uye) await uyeligiKaydet();
    else await uyeliginiUnut();
    return uye ? 'acik' : 'kod';
  } catch {
    return 'bilinmiyor';
  }
}

// Kodu dener: 'ok' | 'yanlis' | 'cok-deneme' | 'ag'.
export async function kodGonder(kod) {
  try {
    const sonuc = await kampusaKatil(kod);
    if (sonuc === 'ok') await uyeligiKaydet();
    return sonuc;
  } catch {
    return 'ag';
  }
}
