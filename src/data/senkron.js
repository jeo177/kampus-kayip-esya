import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ilanlariGetir, ilanGuncelle, ilanTeslimEt } from './ilanRepository';
import {
  ilanDurumGuncelle, mesajiSunucuyaGonder, mesajlariSunucudanGetir, sunucudanIlanSil, sunucuHazirMi, sunucuyaGonder, uzakIlanlariGetir,
} from './api';
import { silinecekleriOku, silinecekEkle, silinecektenCikar, teslimdenCikar, teslimleriOku, uzakIlanlariYaz } from './uzakDepo';
import { bekleyenMesajlar, mesajGonderildi, sunucuMesajlariniBirlestir, TESLIM_ISARETI } from '../eslestirme/eslestirmeDeposu';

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
  let gonderilen = 0;
  let hata = null;
  let durum = null;
  try {
    hata = await onKontrol();
    if (hata) return { gonderilen, hata };

    const bekleyenler = (await ilanlariGetir()).filter((i) => i.senkron === 'bekliyor' && (i.durum ?? 'aktif') === 'aktif');
    // En eski ilan önce gitsin.
    for (const ilan of bekleyenler.reverse()) {
      try {
        const { fotoUrl } = await sunucuyaGonder(ilan);
        // Gönderim sürerken kullanıcı ilanı sildiyse sunucudan da silinsin.
        if (!(await ilanlariGetir()).some((i) => i.id === ilan.id)) await silinecekEkle(ilan.id);
        await ilanGuncelle(ilan.id, { senkron: 'gonderildi', sonHata: null, fotoUrl: fotoUrl ?? null });
        gonderilen++;
      } catch (e) {
        hata = e.kod ?? 'bilinmiyor';
        durum = e.durum ?? null;
        // Hatayı sessizce yutma: geliştirme kaydında görünsün, ilanın üstünde ayrıntısı saklansın.
        console.warn('[senkron] ilan gönderilemedi', ilan.id, hata, durum ?? '', e.ayrinti ?? e.message);
        await ilanGuncelle(ilan.id, {
          denemeSayisi: (ilan.denemeSayisi ?? 0) + 1,
          sonHata: hata,
          sonHataAyrinti: String(e.ayrinti ?? (e.kod ? '' : e.message ?? '')).slice(0, 200),
          // Kalıcı ret: sonsuza dek yeniden denenmesin, kullanıcıya gösterilsin.
          ...(e.kalici ? { senkron: 'reddedildi' } : {}),
        });
        // Sunucu bu ilanı kalıcı olarak reddettiyse kuyruğu tıkamasın, sıradakine geçsin.
        // Ağ/zaman aşımı/5xx ise kalanları boşuna deneme.
        if (!e.kalici) break;
      }
    }
  } finally {
    calisiyor = false;
  }
  return { gonderilen, hata, durum };
}

// Tam eşitleme: ilan kuyruğu → silinenler → bekleyen mesajlar → başkalarının ilanları → yeni mesajlar.
// Her adım kendi hatasını yutar; biri başarısız olsa bile uygulama çökmez, veri telefonda kalır.
let yenileniyor = null;
export function sunucuyuYenile() {
  if (!yenileniyor) yenileniyor = yenile().finally(() => { yenileniyor = null; });
  return yenileniyor;
}

async function yenile() {
  const sonuc = { ilan: await kuyruguIsle(), yeniMesaj: 0, uzakIlan: null, hata: null };
  if (sonuc.ilan.atlandi) sonuc.ilan = { gonderilen: 0 };
  const engel = await onKontrol();
  if (engel) return { ...sonuc, hata: engel };

  try {
    for (const id of await silinecekleriOku()) {
      await sunucudanIlanSil(id);
      await silinecektenCikar(id);
    }
    for (const id of await teslimleriOku()) {
      await ilanDurumGuncelle(id, 'teslim-edildi');
      await teslimdenCikar(id);
    }

    // Mesaj yazma kuralı (RLS) kullanıcının ilanının sunucuda olmasını ister; ilanlar önce gitti.
    for (const m of await bekleyenMesajlar()) {
      try {
        await mesajiSunucuyaGonder(m);
        await mesajGonderildi(m.anahtar, m.id);
      } catch (e) {
        if (e.durum === 401 || e.durum === 403) continue; // ilanı henüz sunucuda değil: sonra tekrar
        throw e;
      }
    }

    const uzak = await uzakIlanlariGetir();
    await uzakIlanlariYaz(uzak);
    sonuc.uzakIlan = uzak.length;

    const son = await AsyncStorage.getItem(SON_MESAJ).catch(() => null);
    const gelen = await mesajlariSunucudanGetir(son);
    sonuc.yeniMesaj = await sunucuMesajlariniBirlestir(gelen);
    // Karşı taraf "teslim edildi" dediyse bu telefondaki ilgili ilan da kapanır.
    const aktifIdler = new Set((await ilanlariGetir()).filter((i) => (i.durum ?? 'aktif') === 'aktif').map((i) => i.id));
    for (const m of gelen.filter((x) => !x.benden && x.metin === TESLIM_ISARETI)) {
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
