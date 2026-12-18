import AsyncStorage from '@react-native-async-storage/async-storage';
import { kelimeler } from '../eslestirme/benzerlik';
import { siraliYazici } from './siraliYazma';
import { fotoyuKaliciYap, fotoyuSil } from './fotoKaydet';
import { silinecekEkle, teslimEkle } from './uzakDepo';
import { yazmakIcinOku } from './guvenliOku';
import { sunucudaOlabilir, yenidenKuyruga } from './kuyruk';

const sirala = siraliYazici();

// İlanlar telefonda tutulur. Her ilanın bir senkron durumu vardır:
//   'bekliyor'   -> henüz sunucuya gönderilmedi (offline kuyrukta)
//   'gonderildi' -> sunucu kabul etti
//   'reddedildi' -> sunucu kabul etmedi; telefonda durur, "Şimdi dene" ile yeniden kuyruğa girer
//   'iptal'      -> gönderilmeden teslim edildi, artık gönderilmez
const ANAHTAR = 'ilanlar:v1';

let dinleyiciler = new Set();
const bildir = (liste) => dinleyiciler.forEach((fn) => fn(liste));

export function ilanlariDinle(fn) {
  dinleyiciler.add(fn);
  return () => dinleyiciler.delete(fn);
}

// Ekranda göstermek için okuma. Üzerine yazılacaksa bunu değil, guncelListe() kullan.
export async function ilanlariGetir() {
  try {
    const ham = await AsyncStorage.getItem(ANAHTAR);
    const liste = ham ? JSON.parse(ham) : [];
    return Array.isArray(liste) ? liste : [];
  } catch {
    // Bozuk veri uygulamayı çökertmesin: boş liste ile devam et.
    return [];
  }
}

// Okunamazsa hata fırlatır (boş liste dönmez): "ilan yok" ile "okuyamadım" birbirine karışmasın.
export const guncelListe = () => yazmakIcinOku(AsyncStorage, ANAHTAR, []);

async function kaydet(liste) {
  await AsyncStorage.setItem(ANAHTAR, JSON.stringify(liste));
  bildir(liste);
}

// Form verisini doğrular. Hata varsa { alan: mesaj } nesnesi döner.
export function ilanDogrula(v) {
  const hatalar = {};
  const aciklama = (v.aciklama ?? '').trim();
  if (v.tur !== 'kayip' && v.tur !== 'bulundu') hatalar.tur = 'Kaybettim ya da Buldum seç.';
  // Uzunluk tek başına yetmez: "....." ya da "aaaaa" 5 karakterdir ama eşleştirmede hiçbir kelime üretmez.
  const anlamli = kelimeler(aciklama).filter((k) => k.length >= 3 && !/^(.)\1+$/.test(k));
  if (aciklama.length < 5 || anlamli.length === 0) hatalar.aciklama = 'Eşyayı en az bir kelimeyle anlat (ör. "siyah kulaklık").';
  if (aciklama.length > 300) hatalar.aciklama = 'Açıklama en fazla 300 karakter olabilir.';
  if (!v.kategori) hatalar.kategori = 'Bir kategori seç.';
  if (!v.binaId) hatalar.binaId = 'Yaklaşık yeri seç.';
  // Bulan kişi için fotoğraf zorunlu: karşı taraf eşyayı ancak böyle tanır.
  if (v.tur === 'bulundu' && !v.fotoUri) hatalar.fotoUri = 'Bulduğun eşyanın fotoğrafını çek.';
  return hatalar;
}

export async function ilanEkle(v) {
  const hatalar = ilanDogrula(v);
  if (Object.keys(hatalar).length) {
    const e = new Error('Form eksik');
    e.hatalar = hatalar;
    throw e;
  }
  // Geçici fotoğraf adresi kalıcı klasöre kopyalanır (bkz. fotoKaydet.js).
  const fotoUri = await fotoyuKaliciYap(v.fotoUri);
  const simdi = Date.now();
  const ilan = {
    id: `${simdi}-${Math.random().toString(36).slice(2, 8)}`,
    tur: v.tur,
    aciklama: v.aciklama.trim(),
    kategori: v.kategori,
    binaId: v.binaId,
    // Zaman seçilmez: ilanın verildiği an (tarih ve saat) kaydedilir.
    zamanBaslangic: simdi,
    zamanBitis: simdi,
    fotoUri: fotoUri ?? null,
    // Fotoğraftan tanınan eşya ve renk ("siyah telefon"); eşleştirmede açıklamaya eklenir.
    fotoEtiket: fotoUri && typeof v.fotoEtiket === 'string' ? v.fotoEtiket.slice(0, 60) : null,
    durum: 'aktif',
    senkron: 'bekliyor',
    denemeSayisi: 0,
    olusturma: simdi,
  };
  return sirala(async () => {
    const liste = await guncelListe();
    await kaydet([ilan, ...liste]);
    return ilan;
  });
}

// Tüm yazmalar sıralı: kuyruk güncellemesi ile kullanıcının eklemesi çakışırsa veri kaybolmaz.
export function ilanGuncelle(id, degisiklik) {
  return sirala(async () => {
    const liste = await guncelListe();
    await kaydet(liste.map((i) => (i.id === id ? { ...i, ...degisiklik } : i)));
  });
}

export function ilanSil(id) {
  return sirala(async () => {
    const liste = await guncelListe();
    const ilan = liste.find((i) => i.id === id);
    await kaydet(liste.filter((i) => i.id !== id));
    fotoyuSil(ilan?.fotoUri); // önce kayıt: kayıt başarısızsa ilan fotoğrafıyla birlikte kalsın
    // Sunucuya gitmiş ilan oradan da silinmeli; internet yoksa kuyruğa alınır (senkron.js işler).
    if (ilan && sunucudaOlabilir(ilan)) await silinecekEkle(id);
  });
}

// "Eşya sahibine teslim edildi": ilan yayından kalkar (eşleştirmeye girmez), geçmişte "Teslim edilenler"de durur.
// Sunucuya gitmiş ilan orada da kapatılır; internet yoksa kuyruğa alınır (senkron.js işler).
export function ilanTeslimEt(id) {
  return sirala(async () => {
    const liste = await guncelListe();
    const ilan = liste.find((i) => i.id === id);
    if (!ilan || ilan.durum === 'teslim-edildi') return;
    // Hiç gönderilmemiş ilan artık gönderilmesin.
    const senkron = ilan.senkron === 'bekliyor' ? 'iptal' : ilan.senkron;
    await kaydet(liste.map((i) => (i.id === id ? { ...i, durum: 'teslim-edildi', teslimZamani: Date.now(), senkron } : i)));
    if (sunucudaOlabilir(ilan)) await teslimEkle(id);
  });
}

// "Şimdi dene": sunucunun reddettiği ilanları yeniden kuyruğa alır.
export function reddedilenleriKuyrugaAl() {
  return sirala(async () => {
    const liste = await guncelListe();
    if (liste.some((i) => i.senkron === 'reddedildi')) await kaydet(yenidenKuyruga(liste));
  });
}

// Birden çok ilanı tek seferde ekler (örnek veri yükleme için).
export function ilanlarEkle(yeniler) {
  return sirala(async () => {
    const liste = await guncelListe();
    const mevcut = new Set(liste.map((i) => i.id));
    await kaydet([...yeniler.filter((i) => !mevcut.has(i.id)), ...liste]);
  });
}
