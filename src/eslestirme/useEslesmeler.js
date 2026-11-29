import { useEffect, useMemo, useState } from 'react';
import { ilanlariDinle, ilanlariGetir } from '../data/ilanRepository';
import { uzakIlanlariDinle, uzakIlanlariOku } from '../data/uzakDepo';
import { binaBul } from '../data/sabitler';
import { ESIK, ilanSkoru } from './benzerlik';
import { eslesmeAnahtari, eslesmeDepoDinle, kararlariGetir, mesajlariGetir } from './eslestirmeDeposu';

const benimMi = (i) => (i.sahip ?? 'ben') === 'ben';

// Kullanıcının her ilanı için karşı türdeki (kayıp <-> bulundu) ilanlarla benzerlik hesaplar.
// Reddedilen eşleşmeler bir daha önerilmez. Konum + zaman filtresi skorun içinde.
export function onerileriHesapla(ilanlar, kararlar) {
  const sonuc = {};
  for (const benim of ilanlar.filter(benimMi)) {
    const karsiTur = benim.tur === 'kayip' ? 'bulundu' : 'kayip';
    const liste = [];
    for (const diger of ilanlar) {
      if (diger.tur !== karsiTur || benimMi(diger)) continue; // kendi ilanını kendine eşleştirme
      const [kayip, bulunan] = benim.tur === 'kayip' ? [benim, diger] : [diger, benim];
      const anahtar = eslesmeAnahtari(kayip.id, bulunan.id);
      const karar = kararlar[anahtar]?.karar;
      if (karar === 'reddedildi') continue;
      const s = ilanSkoru(kayip, bulunan, binaBul);
      if (s.skor < ESIK && karar !== 'onaylandi') continue;
      liste.push({ anahtar, benim, karsi: diger, kayip, bulunan, sonuc: s, karar });
    }
    liste.sort((a, b) => b.sonuc.skor - a.sonuc.skor);
    sonuc[benim.id] = liste;
  }
  return sonuc;
}

export function useEslesmeler() {
  const [yerel, setYerel] = useState([]);
  const [uzak, setUzak] = useState([]);
  const [kararlar, setKararlar] = useState({});
  const [mesajlar, setMesajlar] = useState({});

  useEffect(() => {
    let aktif = true;
    const depoyuYenile = () =>
      Promise.all([kararlariGetir(), mesajlariGetir()]).then(([k, m]) => {
        if (aktif) { setKararlar(k); setMesajlar(m); }
      });
    ilanlariGetir().then((l) => aktif && setYerel(l));
    uzakIlanlariOku().then((l) => aktif && setUzak(l));
    depoyuYenile();
    const b1 = ilanlariDinle((l) => aktif && setYerel(l));
    const b2 = eslesmeDepoDinle(depoyuYenile);
    const b3 = uzakIlanlariDinle((l) => aktif && setUzak(l));
    return () => { aktif = false; b1(); b2(); b3(); };
  }, []);

  // Telefondaki ilanlar (benim + örnek) ve sunucudan gelen başkalarının ilanları.
  // Aynı id iki yerde olamaz ama güvenlik için yerel olan önceliklidir.
  const ilanlar = useMemo(() => {
    const yerelIdler = new Set(yerel.map((i) => i.id));
    return [...yerel, ...uzak.filter((i) => !yerelIdler.has(i.id))];
  }, [yerel, uzak]);

  const oneriler = useMemo(() => onerileriHesapla(ilanlar, kararlar), [ilanlar, kararlar]);
  const tumOneriler = useMemo(
    () => Object.values(oneriler).flat().filter((o) => o.karar !== 'onaylandi').sort((a, b) => b.sonuc.skor - a.sonuc.skor),
    [oneriler],
  );
  // Sohbet listesi: benim onayladıklarım + karşı tarafın bana yazdığı eşleşmeler
  // (karşı taraf "Bu benim" deyip yazdıysa ben henüz onaylamamış olsam da mesajı görmeliyim).
  const onaylananlar = useMemo(
    () => Object.values(oneriler).flat().filter((o) => o.karar === 'onaylandi' || (mesajlar[o.anahtar] ?? []).some((m) => !m.benden)),
    [oneriler, mesajlar],
  );

  return { ilanlar, benimIlanlarim: ilanlar.filter(benimMi), oneriler, tumOneriler, onaylananlar, mesajlar };
}
