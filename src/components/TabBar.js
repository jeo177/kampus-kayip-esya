import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

const SEKMELER = [
  { id: 'anasayfa', ad: 'Ana Sayfa' },
  { id: 'ilanlarim', ad: 'İlanlarım' },
  { id: 'mesajlar', ad: 'Mesajlar' },
  { id: 'profil', ad: 'Profil' },
];

// Alt sekme çubuğu Android gezinme çubuğunun / iPhone ana ekran çizgisinin üstünde durur.
export default function TabBar({ aktif, onSec }) {
  const { bottom, left, right } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottom, 10), paddingLeft: left, paddingRight: right }]}>
      {SEKMELER.map((s) => {
        const secili = s.id === aktif;
        return (
          <Pressable key={s.id} style={styles.sekme} onPress={() => onSec(s.id)} accessibilityRole="tab" accessibilityState={{ selected: secili }}>
            <View style={[styles.ikon, secili && { backgroundColor: colors.navy }]} />
            <Text style={[styles.yazi, secili && styles.yaziSecili]}>{s.ad}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8 },
  sekme: { flex: 1, alignItems: 'center', gap: 4 },
  ikon: { width: 22, height: 22, borderRadius: 6, backgroundColor: colors.line },
  yazi: { fontSize: 11, color: colors.gray },
  yaziSecili: { color: colors.navy, fontWeight: '600' },
});
