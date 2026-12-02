import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { KAMPUS } from '../data/sabitler';

// Açılış ekranı: logo yumuşakça belirir, kısa bir an görünür, sonra ekran solarak ana sayfaya geçer.
// Toplam ~1,1 sn: marka görünsün ama kullanıcı beklemesin (eski sürüm 2 sn'lik yükleme çubuğuydu).
export default function SplashScreen({ onFinish }) {
  const giris = useRef(new Animated.Value(0)).current;
  const cikis = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.timing(giris, { toValue: 1, duration: 450, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }),
      Animated.delay(350),
      Animated.timing(cikis, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]);
    anim.start(({ finished }) => {
      if (finished) onFinish?.();
    });
    return () => anim.stop(); // ekran erken kapanırsa animasyonu durdur
  }, [giris, cikis, onFinish]);

  const olcek = giris.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  const kayma = giris.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });

  return (
    <Animated.View style={[styles.container, { opacity: cikis }]}>
      <View style={styles.daire1} />
      <View style={styles.daire2} />
      <Animated.View style={[styles.logo, { opacity: giris, transform: [{ scale: olcek }] }]}>
        <Ionicons name="search" size={44} color={colors.navy} />
        <View style={styles.rozet}>
          <Ionicons name="checkmark" size={16} color={colors.white} />
        </View>
      </Animated.View>
      <Animated.View style={{ opacity: giris, transform: [{ translateY: kayma }], alignItems: 'center' }}>
        <Text style={styles.title}>Kampüs Kayıp Eşya</Text>
        <Text style={styles.subtitle}>Kaybettin mi, buldun mu? Gerisini biz eşleştirelim.</Text>
        <View style={styles.kampus}>
          <Ionicons name="school" size={14} color={colors.amber} />
          <Text style={styles.kampusYazi}>{KAMPUS.ad}</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center', padding: 32, overflow: 'hidden' },
  daire1: { position: 'absolute', width: 420, height: 420, borderRadius: 210, backgroundColor: 'rgba(255,255,255,0.05)', top: -120, right: -160 },
  daire2: { position: 'absolute', width: 320, height: 320, borderRadius: 160, backgroundColor: 'rgba(245,158,11,0.10)', bottom: -110, left: -120 },
  logo: { width: 104, height: 104, borderRadius: 32, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  rozet: { position: 'absolute', right: -6, bottom: -6, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.green, borderWidth: 3, borderColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: colors.white, textAlign: 'center', letterSpacing: -0.3 },
  subtitle: { fontSize: 14, color: colors.subtitle, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  kampus: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 18, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)' },
  kampusYazi: { fontSize: 12, color: colors.white, fontWeight: '600' },
});
