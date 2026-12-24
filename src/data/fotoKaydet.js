import { Platform } from 'react-native';

// expo-image-picker fotoğrafı GEÇİCİ bir yere koyar (Android/iOS önbellek klasörü, web'de blob: adresi).
// Önbellek sistem tarafından silinebilir, blob: adresi sayfa yenilenince ölür.
// Bu yüzden fotoğraf ilanla birlikte kalıcı bir yere kopyalanır.
export async function fotoyuKaliciYap(uri) {
  if (!uri) return null;
  try {
    if (Platform.OS === 'web') {
      if (!uri.startsWith('blob:')) return uri; // data: adresi zaten kalıcı
      const blob = await (await fetch(uri)).blob();
      return await new Promise((coz, reddet) => {
        const okuyucu = new FileReader();
        okuyucu.onload = () => coz(okuyucu.result);
        okuyucu.onerror = reddet;
        okuyucu.readAsDataURL(blob);
      });
    }
    const { File, Directory, Paths } = require('expo-file-system');
    const klasor = new Directory(Paths.document, 'fotograflar');
    if (!klasor.exists) klasor.create({ intermediates: true, idempotent: true });
    const kaynak = new File(uri);
    const hedef = new File(klasor, `${Date.now()}-${kaynak.name}`);
    kaynak.copy(hedef);
    return hedef.uri;
  } catch {
    // Kopyalanamazsa ilan yine kaydedilsin; fotoğrafsız kalması ilanı kaybetmekten iyidir.
    return uri;
  }
}

export function fotoyuSil(uri) {
  if (!uri || Platform.OS === 'web' || !uri.includes('/fotograflar/')) return;
  try {
    const { File } = require('expo-file-system');
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // silinemezse sadece yer kaplar, uygulamayı etkilemez
  }
}

// Fotoğrafı verilen adrese yükler ve HTTP durum kodunu döndürür.
// Telefonda dosya yerel yükleyiciyle (expo-file-system File.upload) gönderilir: dosyayı JS'e okuyup
// fetch gövdesine koymak React Native'de güvenilir değil (ilk sürümde gönderim burada takılıyordu).
export async function fotoGonder(uri, url, basliklar, sure = 30000) {
  if (Platform.OS === 'web') {
    const kontrol = new AbortController();
    const zamanlayici = setTimeout(() => kontrol.abort(), sure);
    try {
      const blob = await (await fetch(uri, { signal: kontrol.signal })).blob(); // data: ya da http adresi
      const y = await fetch(url, {
        method: 'POST',
        signal: kontrol.signal,
        headers: { ...basliklar, 'Content-Type': blob.type || 'image/jpeg' },
        body: blob,
      });
      return { status: y.status };
    } finally {
      clearTimeout(zamanlayici);
    }
  }
  const { File } = require('expo-file-system');
  const tur = /.png$/i.test(uri) ? 'image/png' : /.webp$/i.test(uri) ? 'image/webp' : 'image/jpeg';
  let zamanlayici;
  const zamanAsimi = new Promise((_, reddet) => {
    zamanlayici = setTimeout(() => reddet(Object.assign(new Error('zaman-asimi'), { name: 'AbortError' })), sure);
  });
  try {
    const sonuc = await Promise.race([
      new File(uri).upload(url, { httpMethod: 'POST', headers: { ...basliklar, 'Content-Type': tur } }),
      zamanAsimi,
    ]);
    return { status: sonuc.status };
  } finally {
    clearTimeout(zamanlayici);
  }
}
