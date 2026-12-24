import AsyncStorage from '@react-native-async-storage/async-storage';
import { siraliYazici } from '../data/siraliYazma';
import { yazmakIcinOku } from '../data/guvenliOku';

// Kullanıcının eşleşme kararları ("Bu benim" / "Hayır, bu değil") ve eşleşme mesajları.
// Anahtar: `${kayipId}|${bulunanId}`
const KARAR = 'eslesme-kararlari:v1';
const MESAJ = 'eslesme-mesajlari:v1';
const OKUNAN = 'okunan-sohbetler:v1'; // anahtar -> en son okunan mesaj zamanı
const sirala = siraliYazici(); // ilan deposundaki yarış hatasını burada baştan önlüyoruz

export const eslesmeAnahtari = (kayipId, bulunanId) => `${kayipId}|${bulunanId}`;

// Sohbete düşen özel mesaj: "eşya sahibine teslim edildi". Karşı telefon bunu görünce kendi ilanını da kapatır.
export const TESLIM_ISARETI = '§teslim-edildi§';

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
export const okunanlariGetir = () => oku(OKUNAN);

// Sohbet açıldığında çağrılır: o ana kadarki mesajlar okunmuş sayılır (sekmedeki rozet için).
export function sohbetOkundu(anahtar, zaman = Date.now()) {
  return sirala(async () => {
    const o = await yazmakIcinOku(AsyncStorage, OKUNAN, {});
    if ((o[anahtar] ?? 0) >= zaman) return;
    o[anahtar] = zaman;
    await AsyncStorage.setItem(OKUNAN, JSON.stringify(o));
    bildir();
  });
}

export function kararVer(anahtar, karar) {
  return sirala(async () => {
    const k = await yazmakIcinOku(AsyncStorage, KARAR, {});
    k[anahtar] = { karar, zaman: Date.now() };
    await AsyncStorage.setItem(KARAR, JSON.stringify(k));
    bildir();
  });
}

export function mesajGonder(anahtar, metin) {
  const temiz = (metin ?? '').trim();
  if (!temiz) return Promise.resolve();
  return sirala(async () => {
    const m = await yazmakIcinOku(AsyncStorage, MESAJ, {});
    m[anahtar] = [...(m[anahtar] ?? []), { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, metin: temiz.slice(0, 500), zaman: Date.now(), benden: true, senkron: 'bekliyor' }];
    await AsyncStorage.setItem(MESAJ, JSON.stringify(m));
    bildir();
  });
}

// Gönderilmeyi bekleyen mesajlar: [{ anahtar, id, metin }]
export async function bekleyenMesajlar() {
  const m = await oku(MESAJ);
  return Object.entries(m).flatMap(([anahtar, l]) => l.filter((x) => x.benden && x.senkron === 'bekliyor').map((x) => ({ anahtar, ...x })));
}

export function mesajGonderildi(anahtar, id) {
  return sirala(async () => {
    const m = await yazmakIcinOku(AsyncStorage, MESAJ, {});
    m[anahtar] = (m[anahtar] ?? []).map((x) => (x.id === id ? { ...x, senkron: 'gonderildi' } : x));
    await AsyncStorage.setItem(MESAJ, JSON.stringify(m));
    bildir();
  });
}

export function mesajReddedildi(anahtar, id) {
  return sirala(async () => {
    const m = await yazmakIcinOku(AsyncStorage, MESAJ, {});
    m[anahtar] = (m[anahtar] ?? []).map((x) => (x.id === id ? { ...x, senkron: 'reddedildi' } : x));
    await AsyncStorage.setItem(MESAJ, JSON.stringify(m));
    bildir();
  });
}

// Sunucudan gelen mesajları yerel listeye katar (aynı id varsa "gönderildi" yapar).
export function sunucuMesajlariniBirlestir(gelenler) {
  if (!gelenler.length) return Promise.resolve(0);
  return sirala(async () => {
    const m = await yazmakIcinOku(AsyncStorage, MESAJ, {});
    let yeni = 0;
    for (const g of gelenler) {
      const liste = m[g.anahtar] ?? [];
      const i = liste.findIndex((x) => x.id === g.id);
      if (i >= 0) {
        if (liste[i].senkron !== 'gonderildi') liste[i] = { ...liste[i], senkron: 'gonderildi' };
      } else {
        liste.push({ id: g.id, metin: g.metin, zaman: g.zaman, benden: g.benden, senkron: 'gonderildi' });
        if (!g.benden) yeni++;
      }
      m[g.anahtar] = liste.sort((a, b) => a.zaman - b.zaman);
    }
    await AsyncStorage.setItem(MESAJ, JSON.stringify(m));
    bildir();
    return yeni;
  });
}

export function eslesmeVerileriniSil() {
  return sirala(async () => {
    await AsyncStorage.multiRemove([KARAR, MESAJ, OKUNAN]);
    bildir();
  });
}
