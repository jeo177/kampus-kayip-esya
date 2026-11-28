import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import SplashScreen from './src/screens/SplashScreen';
import HomeScreen from './src/screens/HomeScreen';
import IlanOlusturScreen from './src/screens/IlanOlusturScreen';
import IlanlarimScreen from './src/screens/IlanlarimScreen';
import TabBar from './src/components/TabBar';
import { senkronuBaslat } from './src/data/senkron';
import { colors } from './src/theme';

// Basit ekran yönetimi: açılış -> sekmeler. İlan formu ana sayfanın üstüne açılır.
export default function App() {
  const [acilis, setAcilis] = useState(true);
  const [sekme, setSekme] = useState('anasayfa');
  const [formTur, setFormTur] = useState(null); // null: form kapalı
  const [cevrimici, setCevrimici] = useState(true);
  const [bildirim, setBildirim] = useState(null);

  const acilisBitti = useCallback(() => setAcilis(false), []);

  // Bağlantı geri gelince bekleyen ilanlar otomatik gönderilir (offline kısıtı).
  useEffect(() => senkronuBaslat(setCevrimici), []);

  if (acilis) {
    return (
      <>
        <StatusBar style="light" />
        <SplashScreen onFinish={acilisBitti} />
      </>
    );
  }

  let ekran;
  if (formTur) {
    ekran = (
      <IlanOlusturScreen
        key={formTur}
        baslangicTur={formTur}
        onKaydedildi={(mesaj) => {
          setFormTur(null);
          setBildirim(mesaj);
          setSekme('ilanlarim');
        }}
      />
    );
  } else if (sekme === 'anasayfa') {
    ekran = <HomeScreen cevrimici={cevrimici} bildirim={bildirim} onSelect={setFormTur} />;
  } else if (sekme === 'ilanlarim') {
    ekran = <IlanlarimScreen cevrimici={cevrimici} bildirim={bildirim} />;
  } else {
    ekran = (
      <View style={styles.yakinda}>
        <Text style={styles.yakindaYazi}>Bu bölüm sonraki haftalarda eklenecek.</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <View style={{ flex: 1 }}>{ekran}</View>
      <TabBar
        aktif={formTur ? null : sekme}
        onSec={(s) => {
          setFormTur(null);
          setBildirim(null);
          setSekme(s);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  yakinda: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  yakindaYazi: { color: colors.gray, textAlign: 'center' },
});
