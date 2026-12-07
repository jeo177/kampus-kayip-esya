// Telefon deposunu "üzerine yazmadan önce" güvenle okur.
//
// Eski kod okuma hatasında boş liste dönüyordu. Ekranda göstermek için bu zararsızdır, ama ardından gelen
// kayıt işlemi "boş liste + yeni ilan" yazıp telefondaki bütün ilanları siliyordu.
//   - Depo okunamadıysa (geçici hata): hata fırlatılır, yazma iptal olur, eski veri yerinde kalır.
//   - Veri bozuksa: ham hâli ayrı bir anahtara yedeklenir, sonra boş değerle devam edilir.
export async function yazmakIcinOku(depo, anahtar, bos) {
  const ham = await depo.getItem(anahtar);
  if (ham === null || ham === undefined) return bos;
  try {
    const deger = JSON.parse(ham);
    const uygun = Array.isArray(bos) ? Array.isArray(deger) : deger && typeof deger === 'object' && !Array.isArray(deger);
    if (uygun) return deger;
  } catch { /* aşağıda yedeklenir */ }
  await depo.setItem(`${anahtar}:bozuk:${Date.now()}`, ham); // yedek yazılamazsa da yazma iptal olur
  return bos;
}
