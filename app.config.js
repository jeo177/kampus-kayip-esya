// app.json temel alınır. Anlık bildirim için Firebase'in google-services.json dosyası varsa eklenir:
//   • EAS derlemesinde: GOOGLE_SERVICES_JSON adlı "dosya" ortam değişkeninden gelir (depoya konmaz),
//   • bilgisayarda: proje klasöründeki google-services.json (.gitignore'da).
// Dosya yoksa derleme yine çalışır; yalnızca anlık bildirim kurulmaz, yerel bildirimler sürer.
const fs = require('fs');

module.exports = ({ config }) => {
  const dosya = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
  return {
    ...config,
    android: { ...config.android, ...(fs.existsSync(dosya) ? { googleServicesFile: dosya } : {}) },
  };
};
