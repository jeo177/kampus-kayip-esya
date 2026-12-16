import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jetonKaydet, oturumAl, sunucuHazirMi } from '../data/api';

// Anlık bildirim (sunucu tarafı: supabase/bildirim.sql). Telefon, Expo'dan aldığı bildirim jetonunu sunucuya bırakır;
// yeni mesaj ya da ilan olunca sunucu Expo'nun push servisine (ücretsiz) haber verir, Android'e FCM üzerinden iletilir.
// Jeton kimlik bilgisi taşımaz: kim olduğunu değil, hangi telefona bildirim gideceğini söyler.
const KAYIT = 'anlik-bildirim:v1'; // { jeton, kullaniciId }
const destekli = Platform.OS !== 'web';

async function kayitOku() {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(KAYIT)) ?? 'null');
    return v?.jeton && v?.kullaniciId ? v : null;
  } catch {
    return null;
  }
}

// Bu telefonda anlık bildirim kurulu mu? Kuruluysa mesaj bildirimini sunucu gönderir;
// telefondaki kendi kontrol aynı mesaj için ikinci bir bildirim göstermez.
export const anlikKuruluMu = async () => destekli && !!(await kayitOku());

// Kurulum: izin varsa jeton alınır ve (değiştiyse) sunucuya kaydedilir. Tekrar çağrılması zararsızdır, değişmediyse ağa çıkmaz.
// 'kurulu' | 'izin-yok' | 'sunucuda-yok' | 'desteklenmiyor' | 'hata'
export async function anlikBildirimiKur() {
  if (!destekli || !sunucuHazirMi()) return 'desteklenmiyor';
  try {
    const izin = await Notifications.getPermissionsAsync();
    if (!izin.granted) return 'izin-yok';
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const jeton = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
    const oturum = await oturumAl();
    const onceki = await kayitOku();
    if (onceki?.jeton === jeton && onceki.kullaniciId === oturum.kullaniciId) return 'kurulu';
    const { kaydedildi } = await jetonKaydet(jeton);
    if (!kaydedildi) return 'sunucuda-yok';
    await AsyncStorage.setItem(KAYIT, JSON.stringify({ jeton, kullaniciId: oturum.kullaniciId }));
    return 'kurulu';
  } catch (e) {
    // Firebase ayarı olmayan derlemelerde ya da internet yokken buraya düşer; yerel bildirimler çalışmaya devam eder.
    console.warn('[anlik] kurulamadı', e?.message);
    return 'hata';
  }
}

// Jeton yenilenirse yeniden kaydeder.
export function anlikBildirimiDinle() {
  if (!destekli) return () => {};
  const abonelik = Notifications.addPushTokenListener(() => { anlikBildirimiKur(); });
  return () => abonelik.remove();
}

// Hesap silindi: sunucudaki jeton kullanıcıyla birlikte gitti, telefondaki kaydı da temizle.
export const anlikBildirimKaydiniSil = () => AsyncStorage.removeItem(KAYIT).catch(() => {});
