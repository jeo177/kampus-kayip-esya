import { AppState, Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { ilanlariGetir } from '../data/ilanRepository';
import { uzakIlanlariOku } from '../data/uzakDepo';
import { engelleriOku } from '../data/guvenlik';
import { binaAdi } from '../data/sabitler';
import { sunucuHazirMi } from '../data/api';
import { sunucuyuYenile } from '../data/senkron';
import { kararlariGetir, mesajlariGetir, okunanlariGetir } from '../eslestirme/eslestirmeDeposu';
import { ilanlariBirlestir, onerileriHesapla } from '../eslestirme/useEslesmeler';
import { yeniOlaylar } from './olaylar';
import { anlikBildirimiKur, anlikKuruluMu } from './anlik';

// İki yol var, ikisi de aynı kontrolü (kontrolEt) kullanır:
//  1) Anlık: yeni mesaj ya da ilan olunca sunucu Expo push servisi üzerinden telefonu uyandırır (supabase/bildirim.sql,
//     src/bildirim/anlik.js). Mesaj ve teslim bildirimini sunucu doğrudan gösterir; yeni ilan ise telefona görünmez bir
//     uyandırma gönderir, telefon eşleştirmeyi kendi hesaplar ve gerçek eşleşme varsa bildirimi kendisi gösterir.
//  2) Yedek: uygulama kapalıyken Android arka planda (WorkManager, en sık ~15 dk'da bir) eşitleme yapar.
//     Anlık bildirim kurulu olmasa ya da Android uyandırmayı geciktirse (pil tasarrufu) bildirimler yine gelir.
export const ARKA_PLAN_GOREVI = 'eslebul-arka-plan-esitleme';
export const PUSH_GOREVI = 'eslebul-push-uyandirma';
const KAYIT = 'bildirilenler:v1';
const KANAL = 'eslesmeler';
const destekli = Platform.OS !== 'web';

if (destekli) {
  // Uygulama açıkken sunucudan gelen bildirim gösterilmez: mesaj ve eşleşme zaten ekranda, sekmede rozet olarak görünür.
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      const goster = !(AppState.currentState === 'active' && n.request.trigger?.type === 'push');
      return { shouldShowBanner: goster, shouldShowList: goster, shouldPlaySound: goster, shouldSetBadge: false };
    },
  });

  // Bildirim kanalı uygulama açılır açılmaz var olmalı: sunucu push'u "eslesmeler" kanalına gönderir.
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(KANAL, {
      name: 'Eşleşmeler ve mesajlar',
      importance: Notifications.AndroidImportance.HIGH,
    }).catch(() => {});
  }

  // Sunucudan gelen görünmez uyandırma (yeni ilan): eşitle, eşleşme varsa bildirimi telefon gösterir.
  // Görev, modülün en üstünde tanımlanıp kaydedilmeli: uygulama kapalıyken Android yalnızca bunu çalıştırır.
  TaskManager.defineTask(PUSH_GOREVI, async () => {
    try {
      await sunucuyuYenile();
      await bildirimleriKontrolEt();
      return Notifications.BackgroundNotificationTaskResult.NewData;
    } catch (e) {
      console.warn('[bildirim] uyandırma işlenemedi', e.message);
      return Notifications.BackgroundNotificationTaskResult.Failed;
    }
  });
  Notifications.registerTaskAsync(PUSH_GOREVI).catch((e) => console.warn('[bildirim] uyandırma görevi kaydedilemedi', e.message));

  // Görev tanımı modülün en üstünde olmalı: uygulama kapalıyken Android yalnızca bu kodu çalıştırır.
  TaskManager.defineTask(ARKA_PLAN_GOREVI, async () => {
    try {
      await sunucuyuYenile();
      await bildirimleriKontrolEt();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch (e) {
      console.warn('[bildirim] arka plan eşitlemesi başarısız', e.message);
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

async function kayitOku() {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(KAYIT)) ?? 'null');
    return v && Array.isArray(v.eslesmeler) ? v : null;
  } catch {
    return null;
  }
}

// Telefondaki güncel durumdan yeni olayları bulur. Uygulama açık ve öndeyse kullanıcı zaten ekranda görür:
// bildirim gösterilmez, yalnızca "görüldü" olarak işaretlenir.
let kontrolSuruyor = null;
export function bildirimleriKontrolEt() {
  if (!destekli) return Promise.resolve([]);
  if (!kontrolSuruyor) kontrolSuruyor = kontrolEt().finally(() => { kontrolSuruyor = null; });
  return kontrolSuruyor;
}

async function kontrolEt() {
  const [yerel, uzak, engeller, kararlar, mesajlar, okunanlar, onceki] = await Promise.all([
    ilanlariGetir(), uzakIlanlariOku(), engelleriOku(), kararlariGetir(), mesajlariGetir(), okunanlariGetir(), kayitOku(),
  ]);
  const oneriler = onerileriHesapla(ilanlariBirlestir(yerel, uzak, engeller), kararlar);
  const mesajlariSunucuBildirir = await anlikKuruluMu();
  const { bildirimler, sonraki } = yeniOlaylar({ oneriler, mesajlar, okunanlar, onceki, binaAdi, mesajlariSunucuBildirir });
  await AsyncStorage.setItem(KAYIT, JSON.stringify(sonraki));

  if (!bildirimler.length || AppState.currentState === 'active') return [];
  const izin = await Notifications.getPermissionsAsync().catch(() => ({ granted: false }));
  if (!izin.granted) return [];
  for (const b of bildirimler) {
    await Notifications.scheduleNotificationAsync({
      content: { title: b.baslik, body: b.govde, data: b.veri },
      trigger: Platform.OS === 'android' ? { channelId: KANAL } : null,
    }).catch((e) => console.warn('[bildirim] gösterilemedi', e.message));
  }
  return bildirimler;
}

// Arka plan eşitlemesini kaydeder (tekrar çağrılması zararsız). Sunucu yoksa gerek yok.
export async function arkaPlaniBaslat() {
  if (!destekli || !sunucuHazirMi()) return;
  try {
    const durum = await BackgroundTask.getStatusAsync();
    if (durum !== BackgroundTask.BackgroundTaskStatus.Available) return;
    if (!(await TaskManager.isTaskRegisteredAsync(ARKA_PLAN_GOREVI))) {
      await BackgroundTask.registerTaskAsync(ARKA_PLAN_GOREVI, { minimumInterval: 15 });
    }
  } catch (e) {
    console.warn('[bildirim] arka plan görevi kaydedilemedi', e.message);
  }
}

// 'acik' | 'kapali' | 'reddedildi' (kullanıcı "bir daha sorma" dedi: yalnızca ayarlardan açılır) | 'desteklenmiyor'
export async function bildirimDurumu() {
  if (!destekli) return 'desteklenmiyor';
  const izin = await Notifications.getPermissionsAsync().catch(() => null);
  if (!izin) return 'kapali';
  if (izin.granted) return 'acik';
  return izin.canAskAgain ? 'kapali' : 'reddedildi';
}

// İzni ister. Kullanıcı daha önce kalıcı olarak reddettiyse telefonun ayarlarını açar.
export async function bildirimIzniIste() {
  if (!destekli) return 'desteklenmiyor';
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(KANAL, {
        name: 'Eşleşmeler ve mesajlar',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const durum = await bildirimDurumu();
    if (durum === 'acik') return durum;
    if (durum === 'reddedildi') {
      await Linking.openSettings();
      return durum;
    }
    const izin = await Notifications.requestPermissionsAsync();
    if (izin.granted) anlikBildirimiKur(); // izin yeni verildi: anlık bildirim için jetonu sunucuya bırak
    return izin.granted ? 'acik' : izin.canAskAgain ? 'kapali' : 'reddedildi';
  } catch (e) {
    console.warn('[bildirim] izin istenemedi', e.message);
    return 'kapali';
  }
}

// Bildirime dokununca ilgili ekranı açmak için: { tur, anahtar } verisini dinleyiciye iletir.
export function bildirimDokunuslariniDinle(ac) {
  if (!destekli) return () => {};
  Notifications.getLastNotificationResponseAsync()
    .then((y) => {
      if (y) {
        ac(y.notification.request.content.data);
        Notifications.clearLastNotificationResponseAsync?.().catch(() => {});
      }
    })
    .catch(() => {});
  const abonelik = Notifications.addNotificationResponseReceivedListener((y) => ac(y.notification.request.content.data));
  return () => abonelik.remove();
}

// İzin ilk ilan verildiğinde bir kez sorulur: kullanıcı neden bildirim istendiğini o an anlar.
const SORULDU = 'bildirim-izni-soruldu:v1';
export async function ilkIlandaIzinIste() {
  if (!destekli) return;
  if (await AsyncStorage.getItem(SORULDU).catch(() => '1')) return;
  await AsyncStorage.setItem(SORULDU, '1').catch(() => {});
  if ((await bildirimDurumu()) === 'kapali') await bildirimIzniIste();
}
