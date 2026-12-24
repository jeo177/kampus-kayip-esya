import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { guncelListe, ilanlariGetir, ilanGuncelle, ilanTeslimEt, reddedilenleriKuyrugaAl } from './ilanRepository';
import { kuyruguBosalt } from './kuyruk';
import { engelIslendi, engelleriOku, sikayetIletildi, sikayetleriOku } from './guvenlik';
import {
  engeliGonder, engeliSunucudanKaldir, ilanDurumGuncelle, mesajiSunucuyaGonder, sikayetiGonder, mesajlariSunucudanGetir, sunucudanIlanSil, sunucuHazirMi, sunucuyaGonder, uzakIlanlariGetir,
} from './api';
import { silinecekleriOku, silinecekEkle, silinecektenCikar, teslimdenCikar, teslimEkle, teslimleriOku, uzakIlanlariYaz } from './uzakDepo';
import { bekleyenMesajlar, mesajGonderildi, mesajReddedildi, mesajlariGetir, sunucuMesajlariniBirlestir, TESLIM_ISARETI } from '../eslestirme/eslestirmeDeposu';
import { teslimDurumu } from '../bildirim/olaylar';

// Offline kuyruk: 'bekliyor' durumundaki ilanları internet gelince sırayla gönderir.
let calisiyor = false;
const SON_MESAJ = 'son-mesaj-zamani:v1';

// Kampüs Wi-Fi'sinde giriş sayfası açılana kadar telefon "bağlı" görünür ama internete çıkamaz.
// isInternetReachable === false ise bunu çevrimdışı say (null = henüz bilinmiyor, denemeye izin ver).
export const internetVarMi = (ag) => !!ag.isConnected && ag.isInternetReachable !== false;

async function onKontrol() {
  const ag = await NetInfo.fetch().catch(() => ({ isConnected: false }));
  if (!internetVarMi(ag)) return 'cevrimdisi';
  if (!sunucuHazirMi()) return 'sunucu-yok';
  return null;
}

export async function kuyruguIsle() {
  if (calisiyor) return { atlandi: true }; // aynı anda iki kez çalışmasın
  calisiyor = true;
  try {
    const engel = await onKontrol();
    if (engel) return { gonderilen: 0, hata: engel };
    return await kuyruguBosalt({
      getir: guncelListe,
      gonder: sunucuyaGonder,
      guncelle: ilanGuncelle,
      // Gönderim sürerken kullanıcı ilanı sildiyse ya da teslim ettiyse sunucuya da yansıt.
      gonderildi: async ({ id }) => {
        const guncel = (await guncelListe()).find((i) => i.id === id);
        if (!guncel) await silinecekEkle(id);
        else if (guncel.durum === 'teslim-edildi') await teslimEkle(id);
      },
      uyar: (ilan, e) => console.warn('[senkron] ilan gönderilemedi', ilan.id, e.kod ?? '', e.durum ?? '', e.ayrinti ?? e.message),
    });
  } finally {
    calisiyor = false;
  }
}

// Tam eşitleme: ilan kuyruğu → silinenler → bekleyen mesajlar → başkalarının ilanları → yeni mesajlar.
// Her adım kendi hatasını yutar; biri başarısız olsa bile uygulama çökmez, veri telefonda kalır.
let yenileniyor = null;
export function sunucuyuYenile() {
  if (!yenileniyor) yenileniyor = yenile().finally(() => { yenileniyor = null; });
  return yenileniyor;
}

// Bekleyen engel ve şikâyetleri iletir. Sorun çıkarsa kayıtlar telefonda kalır, ilan ve mesaj akışını durdurmaz.
async function guvenlikKuyrugu() {
  try {
    for (const e of await engelleriOku()) {
      if (e.senkron === 'gonderildi') continue;
      await (e.senkron === 'kaldirilacak' ? engeliSunucudanKaldir(e.id) : engeliGonder(e.id));
      await engelIslendi(e.id, e.senkron);
    }
    for (const s of await sikayetleriOku()) {
      await sikayetiGonder(s);
      await sikayetIletildi(s.id);
    }
  } catch (e) {
    console.warn('[senkron] şikâyet/engel iletilemedi', e.kod ?? '', e.durum ?? '', e.message);
  }
}

// Yeni kayıttan hemen sonra: süren bir eşitleme varsa bitmesini bekleyip yeniden başlatır.
// (Süren tura güvenmek, az önce eklenen ilanı bir sonraki 10 sn'lik tura bırakabiliyordu.)
export async function hemenEsitle() {
  if (yenileniyor) await yenileniyor;
  return sunucuyuYenile();
}

// Verilen iş sürerken eşitleme yapılmaz (hesap silinirken bir ilan yeniden gönderilmesin).
export async function esitlemeDurmusken(is) {
  while (yenileniyor) await yenileniyor;
  const sonuc = is();
  const bos = () => ({ ilan: { gonderilen: 0 } });
  yenileniyor = sonuc.then(bos, bos).finally(() => { yenileniyor = null; });
  return sonuc;
}

// "Şimdi dene": reddedilen ilanlar dahil bütün kuyruk yeniden denenir.
export async function simdiDene() {
  await reddedilenleriKuyrugaAl().catch(() => {}); // depo okunamadıysa aşağıdaki tur bunu bildirir
  return hemenEsitle();
}

async function yenile() {
  const ilanSonucu = await kuyruguIsle().catch((e) => {
    console.warn('[senkron] telefon deposu kullanılamadı', e.message);
    return { gonderilen: 0, hata: 'depo' };
  });
  const sonuc = { ilan: ilanSonucu, yeniMesaj: 0, uzakIlan: null, hata: null };
  if (sonuc.ilan.atlandi) sonuc.ilan = { gonderilen: 0 };
  const engel = await onKontrol();
  if (engel) return { ...sonuc, hata: engel };
  await guvenlikKuyrugu();

  try {
    for (const id of await silinecekleriOku()) {
      try {
        await sunucudanIlanSil(id);
        await silinecektenCikar(id);
      } catch (e) {
        if (e.kalici) {
          console.warn('[senkron] silme kalıcı reddedildi, kuyruktan çıkarıldı', id, e.durum ?? '');
          await silinecektenCikar(id);
          continue;
        }
        throw e;
      }
    }
    for (const id of await teslimleriOku()) {
      try {
        await ilanDurumGuncelle(id, 'teslim-edildi');
        await teslimdenCikar(id);
      } catch (e) {
        if (e.kalici) {
          console.warn('[senkron] teslim kalıcı reddedildi, kuyruktan çıkarıldı', id, e.durum ?? '');
          await teslimdenCikar(id);
          continue;
        }
        throw e;
      }
    }

    // Mesaj yazma kuralı (RLS) kullanıcının ilanının sunucuda olmasını ister; ilanlar önce gitti.
    for (const m of await bekleyenMesajlar()) {
      try {
        await mesajiSunucuyaGonder(m);
        await mesajGonderildi(m.anahtar, m.id);
      } catch (e) {
        if (e.durum === 401 || e.durum === 403) continue; // ilanı henüz sunucuda değil: sonra tekrar
        if (e.kalici) {
          console.warn('[senkron] mesaj kalıcı reddedildi, kuyruktan çıkarıldı', m.id, e.durum ?? '');
          await mesajReddedildi(m.anahtar, m.id);
          continue;
        }
        throw e;
      }
    }

    const uzak = await uzakIlanlariGetir();
    await uzakIlanlariYaz(uzak);
    sonuc.uzakIlan = uzak.length;

    const son = await AsyncStorage.getItem(SON_MESAJ).catch(() => null);
    const gelen = await mesajlariSunucudanGetir(son);
    sonuc.yeniMesaj = await sunucuMesajlariniBirlestir(gelen);
    // Karşı taraf teslimi onayladıysa ve bu telefondan da onay verildiyse ilgili ilan kapanır (karşılıklı onay).
    const aktifIdler = new Set((await ilanlariGetir()).filter((i) => (i.durum ?? 'aktif') === 'aktif').map((i) => i.id));
    const tumMesajlar = await mesajlariGetir();
    for (const m of gelen.filter((x) => !x.benden && x.metin === TESLIM_ISARETI)) {
      if (!teslimDurumu(tumMesajlar[m.anahtar]).tamam) continue;
      for (const id of m.anahtar.split('|')) if (aktifIdler.has(id)) await ilanTeslimEt(id);
    }
    if (gelen.length) await AsyncStorage.setItem(SON_MESAJ, gelen[gelen.length - 1].olusturma);
  } catch (e) {
    sonuc.hata = e.kod ?? 'bilinmiyor';
    sonuc.durum = e.durum ?? null;
    console.warn('[senkron] eşitleme yarıda kaldı', sonuc.hata, sonuc.durum ?? '', e.ayrinti ?? e.message);
  }
  return sonuc;
}

export const sonMesajZamaniniSil = () => AsyncStorage.removeItem(SON_MESAJ).catch(() => {});

// Bağlantı durumu değiştiğinde (çevrimdışı -> çevrimiçi) sunucuyla eşitler.
export function senkronuBaslat(durumDegisti) {
  let onceki = null;
  return NetInfo.addEventListener((ag) => {
    const cevrimici = internetVarMi(ag);
    durumDegisti?.(cevrimici);
    // Yalnızca bağlantı geri geldiğinde dene; her NetInfo olayında sunucuya gitme.
    if (cevrimici && onceki !== true) sunucuyuYenile();
    onceki = cevrimici;
  });
}
