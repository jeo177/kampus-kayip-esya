// app.json temel alınır. Anlık bildirim için Firebase'in google-services.json dosyası varsa eklenir:
//   • EAS derlemesinde: GOOGLE_SERVICES_JSON adlı "dosya" ortam değişkeninden gelir (depoya konmaz),
//   • bilgisayarda: proje klasöründeki google-services.json (.gitignore'da).
// Dosya yoksa derleme yine çalışır; yalnızca anlık bildirim kurulmaz, yerel bildirimler sürer.
const fs = require('fs');

// DENEME_SURUMU=1 (eas.json "deneme" profili): Play'deki uygulamanın yanına ayrı kurulan deneme sürümü.
// Paket adı farklıdır, telefondaki asıl uygulamaya ve verilerine dokunmaz; sunucuya ve Firebase'e bağlanmaz.
module.exports = ({ config }) => {
  if (process.env.DENEME_SURUMU === '1') {
    return {
      ...config,
      name: 'EşleBul Deneme',
      android: { ...config.android, package: `${config.android.package}.deneme` },
    };
  }
  const dosya = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
  return {
    ...config,
    android: { ...config.android, ...(fs.existsSync(dosya) ? { googleServicesFile: dosya } : {}) },
  };
};
