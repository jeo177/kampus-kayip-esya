import AsyncStorage from '@react-native-async-storage/async-storage';
import { siraliYazici } from './siraliYazma';
import { yazmakIcinOku } from './guvenliOku';

// Sunucudan gelen (başkalarına ait) ilanların telefondaki kopyası.
// İnternet yokken de son görülen ilanlarla eşleştirme yapılabilsin diye saklanır.
const UZAK = 'uzak-ilanlar:v1';
// Telefonda silinen ama sunucudan henüz silinemeyen ilanların yerel id'leri (offline silme kuyruğu).
const SILINECEK = 'silinecek-ilanlar:v1';
// Telefonda "teslim edildi" yapılan ama sunucuda henüz kapatılamayan ilanlar.
const TESLIM = 'teslim-edilecek-ilanlar:v1';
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
    const l = await yazmakIcinOku(AsyncStorage, SILINECEK, []);
    if (!l.includes(id)) await AsyncStorage.setItem(SILINECEK, JSON.stringify([...l, id]));
  });
}

export function silinecektenCikar(id) {
  return sirala(async () => {
    const l = await yazmakIcinOku(AsyncStorage, SILINECEK, []);
    await AsyncStorage.setItem(SILINECEK, JSON.stringify(l.filter((x) => x !== id)));
  });
}

export const teslimleriOku = () => oku(TESLIM);

export function teslimEkle(id) {
  return sirala(async () => {
    const l = await yazmakIcinOku(AsyncStorage, TESLIM, []);
    if (!l.includes(id)) await AsyncStorage.setItem(TESLIM, JSON.stringify([...l, id]));
  });
}

export function teslimdenCikar(id) {
  return sirala(async () => {
    const l = await yazmakIcinOku(AsyncStorage, TESLIM, []);
    await AsyncStorage.setItem(TESLIM, JSON.stringify(l.filter((x) => x !== id)));
  });
}

export function uzakVerileriSil() {
  return sirala(async () => {
    await AsyncStorage.multiRemove([UZAK, SILINECEK, TESLIM]);
    dinleyiciler.forEach((fn) => fn([]));
  });
}
