import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

// Ortak lacivert üst başlık. onGeri verilirse "‹ Geri" butonu çıkar.
// Lacivert zemin durum çubuğunun (saat, çentik, kamera deliği) altına uzanır; yazılar ise safe area içinde kalır.
export default function Baslik({ baslik, alt, onGeri }) {
  const { top, left, right } = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: top + 12, paddingLeft: 20 + left, paddingRight: 20 + right }]}>
      {onGeri ? (
        <Pressable onPress={onGeri} hitSlop={12} accessibilityRole="button" accessibilityLabel="Geri">
          <Text style={styles.geri}>‹ Geri</Text>
        </Pressable>
      ) : null}
      <Text style={styles.baslik} numberOfLines={1}>{baslik}</Text>
      {alt ? <Text style={styles.alt} numberOfLines={2}>{alt}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.navy, paddingBottom: 16, gap: 4 },
  geri: { color: colors.subtitle, fontSize: 14, fontWeight: '600', marginBottom: 4 },
  baslik: { fontSize: 20, fontWeight: '700', color: colors.white },
  alt: { fontSize: 13, color: colors.subtitle },
});
