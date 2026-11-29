import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

// Ortak lacivert üst başlık. onGeri verilirse geri oku çıkar; sag: sağ üstte gösterilecek öğe.
// Lacivert zemin durum çubuğunun (saat, çentik, kamera deliği) altına uzanır; yazılar ise safe area içinde kalır.
export default function Baslik({ baslik, alt, onGeri, sag, children }) {
  const { top, left, right } = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: top + 10, paddingLeft: 20 + left, paddingRight: 20 + right }]}>
      <View style={styles.satir}>
        {onGeri ? (
          <Pressable onPress={onGeri} hitSlop={12} accessibilityRole="button" accessibilityLabel="Geri" style={styles.geri}>
            <Ionicons name="chevron-back" size={22} color={colors.white} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={[styles.baslik, onGeri && styles.baslikKucuk]} numberOfLines={1}>{baslik}</Text>
          {alt ? <Text style={styles.alt} numberOfLines={2}>{alt}</Text> : null}
        </View>
        {sag ?? null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.navy, paddingBottom: 18, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, gap: 14 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  geri: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  baslik: { fontSize: 24, fontWeight: '800', color: colors.white, letterSpacing: -0.3 },
  baslikKucuk: { fontSize: 19, fontWeight: '700' },
  alt: { fontSize: 13, color: colors.subtitle, marginTop: 2 },
});
