// Derleme sırasında assets/model/esya.tflite dosyasını Android uygulamasının assets klasörüne kopyalar.
// ML Kit özel etiketleyicisi modeli oradan okur (src/goruntu/tani.js -> labelCustom).
// Dosya yoksa hiçbir şey yapılmaz: uygulama yalnızca hazır modelle çalışır.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

module.exports = function ozelModel(config) {
  return withDangerousMod(config, ['android', async (c) => {
    const kaynak = path.join(c.modRequest.projectRoot, 'assets', 'model', 'esya.tflite');
    if (fs.existsSync(kaynak)) {
      const hedefKlasor = path.join(c.modRequest.platformProjectRoot, 'app', 'src', 'main', 'assets');
      fs.mkdirSync(hedefKlasor, { recursive: true });
      fs.copyFileSync(kaynak, path.join(hedefKlasor, 'esya.tflite'));
    }
    return c;
  }]);
};
