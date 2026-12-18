import { NativeModules, Platform } from 'react-native';
import { baskinRenk, GENIS_EN_AZ_GUVEN, oneriOlustur } from './etiketler';

// Fotoğraftan eşya önerisi (telefonda, internetsiz, ücretsiz): Google ML Kit varsayılan görüntü etiketleme modeli
// uygulamanın içinde gelir, fotoğraf telefondan çıkmaz. Renk, fotoğrafın ortadaki küçültülmüş hâlinden bulunur.
// Yerel modül yoksa (web, Expo Go, kütüphanesiz derleme) ya da tanıma hata verirse null döner: öneri çıkmaz,
// uygulama eskisi gibi çalışır. Hiçbir hata kullanıcıya yansımaz.
const ZAMAN_ASIMI_MS = 8000;

const etiketleyici = () => {
  if (Platform.OS === 'web' || !NativeModules.ImageLabeling) return null;
  try {
    return require('@react-native-ml-kit/image-labeling').default;
  } catch {
    return null;
  }
};

async function renkBul(uri) {
  try {
    const { manipulateAsync, SaveFormat } = require('expo-image-manipulator');
    const jpeg = require('jpeg-js');
    const kucuk = await manipulateAsync(uri, [{ resize: { width: 32 } }], { format: SaveFormat.JPEG, compress: 0.9, base64: true });
    const ikili = atob(kucuk.base64);
    const bayt = new Uint8Array(ikili.length);
    for (let i = 0; i < ikili.length; i++) bayt[i] = ikili.charCodeAt(i);
    const { data, width, height } = jpeg.decode(bayt, { useTArray: true, formatAsRGBA: true });
    return baskinRenk(data, width, height);
  } catch (e) {
    console.warn('[goruntu] renk bulunamadı', e?.message);
    return null;
  }
}

// Geniş model (1000 sınıflı MobileNet): uygulamayla gelir (plugins/ozel-model.js). Yerel metot ya da model dosyası
// yoksa, ya da hata verirse boş liste döner; hazır model yine çalışır.
async function genisEtiketle(uri) {
  const yerel = NativeModules.ImageLabeling;
  if (typeof yerel?.labelCustom !== 'function') return [];
  try {
    return await yerel.labelCustom(uri, 'esya.tflite', GENIS_EN_AZ_GUVEN);
  } catch (e) {
    console.warn('[goruntu] geniş model çalışmadı', e?.message);
    return [];
  }
}

async function tani(uri) {
  const model = etiketleyici();
  if (!model) return null;
  try {
    const [etiketler, renk, genis] = await Promise.all([model.label(uri), renkBul(uri), genisEtiketle(uri)]);
    return oneriOlustur({ etiketler, renk, genis });
  } catch (e) {
    console.warn('[goruntu] tanıma başarısız', e?.message);
    return null;
  }
}

// { esya, renk, kategori, guven, aciklama } ya da null.
export function fotografiTani(uri) {
  return Promise.race([tani(uri), new Promise((coz) => setTimeout(() => coz(null), ZAMAN_ASIMI_MS))]);
}
