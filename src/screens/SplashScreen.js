import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

// Açılış ekranı: logo + slogan, yükleme çubuğu dolunca onFinish çağrılır.
export default function SplashScreen({ onFinish, duration = 2000 }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration,
      useNativeDriver: false, // genişlik animasyonu native driver desteklemez
    });
    anim.start(({ finished }) => {
      if (finished && onFinish) onFinish();
    });
    return () => anim.stop(); // ekran erken kapanırsa animasyonu durdur
  }, [duration, onFinish, progress]);

  const barWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={styles.container}>
      <View style={styles.logo}>
        <Text style={styles.logoText}>KE</Text>
      </View>
      <Text style={styles.title}>Kampüs Kayıp Eşya Ağı</Text>
      <Text style={styles.subtitle}>
        Kaybettin mi? Buldun mu?{'\n'}Sistem senin yerine eşleştirsin.
      </Text>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { width: barWidth }]} />
      </View>
      <Text style={styles.loading}>Yükleniyor…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logoText: { fontSize: 34, fontWeight: '800', color: colors.navy },
  title: { fontSize: 24, fontWeight: '700', color: colors.white, textAlign: 'center' },
  subtitle: {
    fontSize: 14,
    color: colors.subtitle,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
  },
  barTrack: {
    width: 140,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#33519E',
    marginTop: 28,
    overflow: 'hidden',
  },
  barFill: { height: 6, backgroundColor: colors.amber },
  loading: { fontSize: 12, color: colors.subtitle, marginTop: 10 },
});
