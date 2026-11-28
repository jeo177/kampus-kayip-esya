import AsyncStorage from '@react-native-async-storage/async-storage';
import { siraliYazici } from '../data/siraliYazma';

// Kullanıcının eşleşme kararları ("Bu benim" / "Hayır, bu değil") ve eşleşme mesajları.
// Anahtar: `${kayipId}|${bulunanId}`
const KARAR = 'eslesme-kararlari:v1';
const MESAJ = 'eslesme-mesajlari:v1';
const sirala = siraliYazici(); // ilan deposundaki yarış hatasını burada baştan önlüyoruz

export const eslesmeAnahtari = (kayipId, bulunanId) => `${kayipId}|${bulunanId}`;

const dinleyiciler = new Set();
const bildir = () => dinleyiciler.forEach((fn) => fn());
export function eslesmeDepoDinle(fn) {
  dinleyiciler.add(fn);
  return () => dinleyiciler.delete(fn);
}

async function oku(anahtar) {
  try {
    const ham = await AsyncStorage.getItem(anahtar);
    const v = ham ? JSON.parse(ham) : {};
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

export const kararlariGetir = () => oku(KARAR);
export const mesajlariGetir = () => oku(MESAJ);

export function kararVer(anahtar, karar) {
  return sirala(async () => {
    const k = await oku(KARAR);
    k[anahtar] = { karar, zaman: Date.now() };
    await AsyncStorage.setItem(KARAR, JSON.stringify(k));
    bildir();
  });
}

export function mesajGonder(anahtar, metin) {
  const temiz = (metin ?? '').trim();
  if (!temiz) return Promise.resolve();
  return sirala(async () => {
    const m = await oku(MESAJ);
    m[anahtar] = [...(m[anahtar] ?? []), { id: `${Date.now()}`, metin: temiz.slice(0, 500), zaman: Date.now(), benden: true, senkron: 'bekliyor' }];
    await AsyncStorage.setItem(MESAJ, JSON.stringify(m));
    bildir();
  });
}

export function eslesmeVerileriniSil() {
  return sirala(async () => {
    await AsyncStorage.multiRemove([KARAR, MESAJ]);
    bildir();
  });
}
