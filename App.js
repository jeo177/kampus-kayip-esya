import { useCallback, useEffect, useState } from 'react';
import { AppState, BackHandler, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import SplashScreen from './src/screens/SplashScreen';
import HomeScreen from './src/screens/HomeScreen';
import IlanOlusturScreen from './src/screens/IlanOlusturScreen';
import IlanlarimScreen from './src/screens/IlanlarimScreen';
import EslesmelerScreen from './src/screens/EslesmelerScreen';
import EslesmeDetayScreen from './src/screens/EslesmeDetayScreen';
import SohbetScreen from './src/screens/SohbetScreen';
import MesajlarScreen from './src/screens/MesajlarScreen';
import ProfilScreen from './src/screens/ProfilScreen';
import KosullarScreen from './src/screens/KosullarScreen';
import KampusKoduScreen from './src/screens/KampusKoduScreen';
import TabBar from './src/components/TabBar';
import HataSiniri from './src/components/HataSiniri';
import { senkronuBaslat, sunucuyuYenile } from './src/data/senkron';
import { apiAyarla, sunucuHazirMi } from './src/data/api';
import { fotoGonder } from './src/data/fotoKaydet';
import { kosullarOnayliMi } from './src/data/guvenlik';
import { kapiDurumu, uyeligiHatirla } from './src/data/giris';
import { useEslesmeler } from './src/eslestirme/useEslesmeler';
import { arkaPlaniBaslat, bildirimDokunuslariniDinle, bildirimleriKontrolEt, ilkIlandaIzinIste } from './src/bildirim/bildirimler';
import { anlikBildirimiDinle, anlikBildirimiKur } from './src/bildirim/anlik';
import { colors } from './src/theme';

// Sunucu katmanına telefona özgü parçaları ver: oturum AsyncStorage'da, fotoğraf dosyadan okunur.
apiAyarla({ depo: AsyncStorage, fotoGonder });
const ESITLEME_ARALIGI_MS = 10000;
// Sunucu 403 derse (hesap silinip yeni anonim kullanıcı açıldı, ya da üyelik kaldırıldı) kampüs kodu durumu yeniden sorulur.
let kapiyiYenile = () => {};
// Her eşitlemeden sonra yeni eşleşme/mesaj var mı bakılır (uygulama öndeyse yalnızca "görüldü" sayılır).
const esitleVeBildir = () => sunucuyuYenile()
  .then((s) => { if (s?.durum === 403 || s?.ilan?.durum === 403) kapiyiYenile(); })
  .then(bildirimleriKontrolEt)
  .catch(() => {});

// Safe area: tüm uygulama SafeAreaProvider içinde; üst boşluğu Baslik, alt boşluğu TabBar,
// yanları (yatay çentik) her ikisi alır. Böylece hiçbir buton durum/gezinme çubuğunun altında kalmaz.
export default function App() {
  return (
    <SafeAreaProvider>
      <Uygulama />
    </SafeAreaProvider>
  );
}

// Ekran yönetimi: alt sekmeler + üstüne açılan ekran yığını (form, eşleşmeler, detay, sohbet).
function Uygulama() {
  const [acilis, setAcilis] = useState(true);
  const [sekme, setSekme] = useState('anasayfa');
  const [yigin, setYigin] = useState([]); // [{ ekran, veri }]
  const [cevrimici, setCevrimici] = useState(true);
  const [bildirim, setBildirim] = useState(null);
  const [kosullar, setKosullar] = useState(null); // null: okunuyor, false: kabul edilmedi, true: kabul edildi
  const [acilacak, setAcilacak] = useState(null); // dokunulan bildirimin verisi: { tur, anahtar }
  const [kapi, setKapi] = useState('bekliyor'); // kampüs kodu: 'bekliyor' | 'acik' | 'kod' (kod gerekli)
  const es = useEslesmeler();

  const acilisBitti = useCallback(() => setAcilis(false), []);
  const okunmamisToplam = Object.values(es.okunmamis).reduce((a, b) => a + b, 0);
  const sekmeyeGit = (s) => { setYigin([]); setBildirim(null); setSekme(s); };
  const ac = (ekran, veri) => setYigin((y) => [...y, { ekran, veri }]);
  const geri = () => setYigin((y) => y.slice(0, -1));

  useEffect(() => { kosullarOnayliMi().then(setKosullar); }, []);

  // Kampüs kodu: telefon "üyeyim" bilgisini hatırlar (internet yokken de açılsın); gerçek karar sunucuda verilir.
  useEffect(() => { uyeligiHatirla().then((v) => v && setKapi((k) => (k === 'bekliyor' ? 'acik' : k))); }, []);
  useEffect(() => {
    if (kosullar !== true) return undefined;
    const yenile = () => kapiDurumu().then((d) => { if (d !== 'bilinmiyor') setKapi(d); });
    kapiyiYenile = yenile;
    yenile(); // açılışta ve bağlantı geri geldiğinde sor
    return () => { kapiyiYenile = () => {}; };
  }, [cevrimici, kosullar]);

  // Anlık bildirim: kampüse girildikten sonra bildirim jetonu sunucuya bırakılır (izin yoksa hiçbir şey yapılmaz).
  useEffect(() => { if (kapi === 'acik' && cevrimici) anlikBildirimiKur(); }, [kapi, cevrimici]);
  useEffect(() => anlikBildirimiDinle(), []);

  // Bildirimler: arka plan eşitlemesini kaydet, dokunulan bildirimi hatırla.
  useEffect(() => { arkaPlaniBaslat(); }, []);
  useEffect(() => bildirimDokunuslariniDinle(setAcilacak), []);

  // Dokunulan bildirimin ekranını aç. Uygulama yeni açıldıysa öneriler yüklenene kadar bekler.
  useEffect(() => {
    if (!acilacak || acilis || !kosullar || kapi !== 'acik') return;
    if (acilacak.tur === 'eslesmeler') {
      setAcilacak(null);
      sekmeyeGit('ilanlarim');
      return;
    }
    const o = Object.values(es.oneriler).flat().find((x) => x.anahtar === acilacak.anahtar);
    if (!o) return;
    setAcilacak(null);
    setSekme(acilacak.tur === 'mesaj' ? 'mesajlar' : 'anasayfa');
    setYigin([{ ekran: acilacak.tur === 'mesaj' ? 'sohbet' : 'detay', veri: o }]);
  }, [acilacak, acilis, kosullar, kapi, es.oneriler]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bağlantı geri gelince bekleyen ilanlar otomatik gönderilir (offline kısıtı).
  useEffect(() => senkronuBaslat(setCevrimici), []);

  // Bağlantı gelince "İnternet yok" diyen eski bildirim ekranda kalmasın.
  useEffect(() => { if (cevrimici) setBildirim(null); }, [cevrimici]);

  // Uygulama açıkken 10 sn'de bir sunucuyla eşitle (yeni ilan ve mesajlar). Koşullar ve kampüs kapısı geçilmeden başlamaz.
  useEffect(() => {
    if (!sunucuHazirMi() || kosullar !== true || kapi !== 'acik') return undefined;
    let zamanlayici = null;
    const baslat = () => {
      if (zamanlayici) return;
      esitleVeBildir();
      zamanlayici = setInterval(esitleVeBildir, ESITLEME_ARALIGI_MS);
    };
    const durdur = () => { clearInterval(zamanlayici); zamanlayici = null; };
    baslat();
    const abonelik = AppState.addEventListener('change', (d) => (d === 'active' ? baslat() : durdur()));
    return () => { durdur(); abonelik.remove(); };
  }, [kosullar, kapi]);

  // Android geri tuşu önce açık ekranı kapatsın, uygulamadan çıkmasın.
  useEffect(() => {
    const abonelik = BackHandler.addEventListener('hardwareBackPress', () => {
      if (yigin.length) { geri(); return true; }
      return false;
    });
    return () => abonelik.remove();
  }, [yigin.length]);

  if (acilis || kosullar === null) {
    return (
      <>
        <StatusBar style="light" />
        <SplashScreen onFinish={acilisBitti} />
      </>
    );
  }

  if (!kosullar) {
    return (
      <>
        <StatusBar style="light" />
        <KosullarScreen onKabul={() => setKosullar(true)} />
      </>
    );
  }

  if (kapi === 'kod') {
    return (
      <>
        <StatusBar style="light" />
        <KampusKoduScreen onKatildi={() => { setKapi('acik'); esitleVeBildir(); }} />
      </>
    );
  }

  const engellendi = () => {
    setYigin([]);
    setSekme('anasayfa');
    setBildirim('Kişi engellendi. Engeli Profil ekranından kaldırabilirsin.');
  };

  // Yığındaki ekranın verisi eskiyebilir (ör. karar verildi); güncel öneriyi anahtarıyla bul.
  const guncelOneri = (o) => Object.values(es.oneriler).flat().find((x) => x.anahtar === o.anahtar) ?? o;
  const ust = yigin.at(-1);
  let ekran;
  if (ust?.ekran === 'form') {
    ekran = (
      <IlanOlusturScreen
        key={ust.veri}
        baslangicTur={ust.veri}
        onGeri={geri}
        onKaydedildi={(mesaj) => {
          setYigin([]);
          setBildirim(mesaj);
          setSekme('ilanlarim');
          ilkIlandaIzinIste();
        }}
      />
    );
  } else if (ust?.ekran === 'eslesmeler') {
    ekran = <EslesmelerScreen ilan={ust.veri} oneriler={es.oneriler[ust.veri.id]} onGeri={geri} onDetay={(o) => ac('detay', o)} />;
  } else if (ust?.ekran === 'detay') {
    ekran = (
      <EslesmeDetayScreen
        oneri={guncelOneri(ust.veri)}
        onGeri={geri}
        onOnaylandi={(o) => setYigin((y) => [...y.slice(0, -1), { ekran: 'sohbet', veri: o }])}
        onEngellendi={engellendi}
      />
    );
  } else if (ust?.ekran === 'sohbet') {
    ekran = <SohbetScreen oneri={guncelOneri(ust.veri)} mesajlar={es.mesajlar} onGeri={geri} onEngellendi={engellendi} />;
  } else if (sekme === 'anasayfa') {
    ekran = (
      <HomeScreen
        ilanlar={es.benimIlanlarim}
        tumOneriler={es.tumOneriler}
        okunmamisToplam={okunmamisToplam}
        onSekme={sekmeyeGit}
        cevrimici={cevrimici}
        bildirim={bildirim}
        onSelect={(tur) => ac('form', tur)}
        onDetay={(o) => ac('detay', o)}
      />
    );
  } else if (sekme === 'ilanlarim') {
    ekran = (
      <IlanlarimScreen
        ilanlar={es.benimIlanlarim}
        oneriler={es.oneriler}
        cevrimici={cevrimici}
        bildirim={bildirim}
        onEslesmeler={(ilan) => ac('eslesmeler', ilan)}
        onYeni={() => ac('form', 'kayip')}
      />
    );
  } else if (sekme === 'mesajlar') {
    ekran = <MesajlarScreen onaylananlar={es.onaylananlar} mesajlar={es.mesajlar} okunmamis={es.okunmamis} onAc={(o) => ac('sohbet', o)} onSekme={sekmeyeGit} />;
  } else {
    ekran = <ProfilScreen ilanlar={es.ilanlar} engeller={es.engeller} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <HataSiniri key={`${sekme}-${yigin.length}`} onSifirla={() => { setYigin([]); setSekme('anasayfa'); }}>
        <View style={{ flex: 1 }}>{ekran}</View>
      </HataSiniri>
      <TabBar aktif={yigin.length ? null : sekme} onSec={sekmeyeGit} rozetler={{ mesajlar: okunmamisToplam }} />
    </View>
  );
}
