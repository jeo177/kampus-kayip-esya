import AsyncStorage from '@react-native-async-storage/async-storage';
import { siraliYazici } from './siraliYazma';

// Sunucudan gelen (başkalarına ait) ilanların telefondaki kopyası.
// İnternet yokken de son görülen ilanlarla eşleştirme yapılabilsin diye saklanır.
const UZAK = 'uzak-ilanlar:v1';
// Telefonda silinen ama sunucudan henüz silinemeyen ilanların yerel id'leri (offline silme kuyruğu).
const SILINECEK = 'silinecek-ilanlar:v1';
const sirala = siraliYazici();

const dinleyiciler = new Set();
export function uzakIlanlariDinle(fn) {
  dinleyiciler.add(fn);
  return () => dinleyiciler.delete(fn);
}

async function oku(anahtar) {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(anahtar)) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export const uzakIlanlariOku = () => oku(UZAK);

export function uzakIlanlariYaz(liste) {
  return sirala(async () => {
    await AsyncStorage.setItem(UZAK, JSON.stringify(liste));
    dinleyiciler.forEach((fn) => fn(liste));
  });
}

export const silinecekleriOku = () => oku(SILINECEK);

export function silinecekEkle(id) {
  return sirala(async () => {
    const l = await oku(SILINECEK);
    if (!l.includes(id)) await AsyncStorage.setItem(SILINECEK, JSON.stringify([...l, id]));
  });
}

export function silinecektenCikar(id) {
  return sirala(async () => {
    const l = await oku(SILINECEK);
    await AsyncStorage.setItem(SILINECEK, JSON.stringify(l.filter((x) => x !== id)));
  });
}

export function uzakVerileriSil() {
  return sirala(async () => {
    await AsyncStorage.multiRemove([UZAK, SILINECEK]);
    dinleyiciler.forEach((fn) => fn([]));
  });
}
