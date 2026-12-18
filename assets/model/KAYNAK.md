# esya.tflite

Google'ın hazır MobileNet v1 (1.0, 224, quantized) ImageNet sınıflandırma modeli. Ücretsiz, Apache 2.0 lisanslı.

- Kaynak: https://storage.googleapis.com/download.tensorflow.org/models/tflite/mobilenet_v1_1.0_224_quant_and_labels.zip
- Boyut: 4,3 MB · Girdi: 224x224 RGB (uint8) · Çıktı: 1001 sınıf (0 = arka plan)
- Telefonda, internetsiz çalışır (ML Kit özel etiketleyici, `labelCustom`). Fotoğraf telefondan çıkmaz.
- Kampüste kaybolabilecek 107 taşınabilir eşya Türkçeye bağlandı: `src/goruntu/genisEsyalar.js`.
- Derlemede `plugins/ozel-model.js` bu dosyayı Android uygulamasının assets klasörüne kopyalar.
