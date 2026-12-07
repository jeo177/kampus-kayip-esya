import AsyncStorage from '@react-native-async-storage/async-storage';
import { siraliYazici } from './siraliYazma';
import { yazmakIcinOku } from './guvenliOku';

// Şikâyet ve engelleme. İlan kuyruğuyla aynı kural: önce telefona yazılır, internet gelince sunucuya iletilir.
const ENGEL = 'engellenenler:v1'; // [{ id, etiket, zaman, senkron: 'bekliyor' | 'gonderildi' | 'kaldirilacak' }]
const SIKAYET = 'sikayet-kuyrugu:v1'; // yalnızca henüz iletilmemiş şikâyetler
const KOSUL = 'kosullar-onay:v1';
const sirala = siraliYazici();

export const NEDENLER = [
  { id: 'uygunsuz', ad: 'Uygunsuz fotoğraf veya yazı' },
  { id: 'taciz', ad: 'Taciz, hakaret veya tehdit' },
  { id: 'dolandiricilik', ad: 'Dolandırıcılık veya para isteme' },
  { id: 'yaniltici', ad: 'Sahte ya da yanıltıcı ilan' },
  { id: 'diger', ad: 'Başka bir sorun' },
];

const dinleyiciler = new Set();
export function engelleriDinle(fn) {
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
const degistir = (anahtar, fn) => sirala(async () => {
  const yeni = fn(await yazmakIcinOku(AsyncStorage, anahtar, []));
  await AsyncStorage.setItem(anahtar, JSON.stringify(yeni));
  if (anahtar === ENGEL) dinleyiciler.forEach((d) => d(yeni));
});

// ── Engelleme ──
export const engelleriOku = () => oku(ENGEL);
export const etkinEngeller = (liste) => liste.filter((e) => e.senkron !== 'kaldirilacak');

export const engelle = (id, etiket) =>
  degistir(ENGEL, (l) => [{ id, etiket, zaman: Date.now(), senkron: 'bekliyor' }, ...l.filter((e) => e.id !== id)]);
export const engeliKaldir = (id) =>
  degistir(ENGEL, (l) => l.map((e) => (e.id === id ? { ...e, senkron: 'kaldirilacak' } : e)));
// Sunucu işlemi kabul etti. Bu sırada kullanıcı fikrini değiştirdiyse yeni isteği ezme.
export const engelIslendi = (id, senkron) =>
  degistir(ENGEL, (l) => (senkron === 'kaldirilacak'
    ? l.filter((e) => !(e.id === id && e.senkron === senkron))
    : l.map((e) => (e.id === id && e.senkron === senkron ? { ...e, senkron: 'gonderildi' } : e))));

// ── Şikâyet ──
export const sikayetleriOku = () => oku(SIKAYET);
export const sikayetEt = (s) =>
  degistir(SIKAYET, (l) => [...l, { ...s, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }]);
export const sikayetIletildi = (id) => degistir(SIKAYET, (l) => l.filter((s) => s.id !== id));

// ── Kullanım koşulları ──
export const kosullarOnayliMi = () => AsyncStorage.getItem(KOSUL).then(Boolean).catch(() => false);
export const kosullariOnayla = () => AsyncStorage.setItem(KOSUL, new Date().toISOString());

export const guvenlikVerileriniSil = () => sirala(async () => {
  await AsyncStorage.multiRemove([ENGEL, SIKAYET]);
  dinleyiciler.forEach((d) => d([]));
});
