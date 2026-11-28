import { useEffect, useMemo, useState } from 'react';
import { ilanlariDinle, ilanlariGetir } from '../data/ilanRepository';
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
  const [ilanlar, setIlanlar] = useState([]);
  const [kararlar, setKararlar] = useState({});
  const [mesajlar, setMesajlar] = useState({});

  useEffect(() => {
    let aktif = true;
    const depoyuYenile = () =>
      Promise.all([kararlariGetir(), mesajlariGetir()]).then(([k, m]) => {
        if (aktif) { setKararlar(k); setMesajlar(m); }
      });
    ilanlariGetir().then((l) => aktif && setIlanlar(l));
    depoyuYenile();
    const b1 = ilanlariDinle((l) => aktif && setIlanlar(l));
    const b2 = eslesmeDepoDinle(depoyuYenile);
    return () => { aktif = false; b1(); b2(); };
  }, []);

  const oneriler = useMemo(() => onerileriHesapla(ilanlar, kararlar), [ilanlar, kararlar]);
  const tumOneriler = useMemo(
    () => Object.values(oneriler).flat().filter((o) => o.karar !== 'onaylandi').sort((a, b) => b.sonuc.skor - a.sonuc.skor),
    [oneriler],
  );
  const onaylananlar = useMemo(() => Object.values(oneriler).flat().filter((o) => o.karar === 'onaylandi'), [oneriler]);

  return { ilanlar, benimIlanlarim: ilanlar.filter(benimMi), oneriler, tumOneriler, onaylananlar, mesajlar };
}
