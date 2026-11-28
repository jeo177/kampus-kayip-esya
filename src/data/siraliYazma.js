// Okuma-değiştirme-yazma işlemlerini sıraya koyar: bir işlem bitmeden diğeri listeyi okumaz.
// Böylece offline kuyruk bir ilanı güncellerken kullanıcının eklediği yeni ilan kaybolmaz.
export function siraliYazici() {
  let zincir = Promise.resolve();
  return function sirala(is) {
    const sonuc = zincir.then(is, is); // önceki hata verse bile sıradaki çalışsın
    zincir = sonuc.catch(() => {});
    return sonuc;
  };
}
