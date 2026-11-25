import { useCallback, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import SplashScreen from './src/screens/SplashScreen';
import HomeScreen from './src/screens/HomeScreen';

// Basit ekran yönetimi: önce açılış ekranı, sonra ana sayfa.
// Ekran sayısı artınca (Hafta 3) React Navigation'a geçilecek.
export default function App() {
  const [ekran, setEkran] = useState('acilis');
  const acilisBitti = useCallback(() => setEkran('anasayfa'), []);

  return (
    <>
      <StatusBar style="light" />
      {ekran === 'acilis' ? <SplashScreen onFinish={acilisBitti} /> : <HomeScreen />}
    </>
  );
}
