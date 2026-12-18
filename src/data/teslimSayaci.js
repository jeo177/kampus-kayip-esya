import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sunucuHazirMi, teslimSayisiGetir } from './api';

const ANAHTAR = 'teslim-sayisi:v1';

// "Bu dönem X eşya sahibine ulaştı" sayacı. Son bilinen sayı telefonda tutulur, internet yokken o gösterilir.
// Sunucuda sayaç kurulu değilse ya da hiç ulaşılamadıysa null döner ve ekranda gösterilmez.
export function useTeslimSayisi(yenile) {
  const [sayi, setSayi] = useState(null);
  useEffect(() => {
    let iptal = false;
    AsyncStorage.getItem(ANAHTAR).then((s) => { if (!iptal && s != null) setSayi((o) => o ?? Number(s)); }).catch(() => {});
    if (sunucuHazirMi()) {
      teslimSayisiGetir()
        .then((n) => {
          if (iptal || n == null) return;
          setSayi(n);
          AsyncStorage.setItem(ANAHTAR, String(n)).catch(() => {});
        })
        .catch(() => {});
    }
    return () => { iptal = true; };
  }, [yenile]);
  return sayi;
}
