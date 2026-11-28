import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

const SEKMELER = [
  { id: 'anasayfa', ad: 'Ana Sayfa' },
  { id: 'ilanlarim', ad: 'İlanlarım' },
  { id: 'mesajlar', ad: 'Mesajlar' },
  { id: 'profil', ad: 'Profil' },
];

export default function TabBar({ aktif, onSec }) {
  return (
    <View style={styles.bar}>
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
  bar: { flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8, paddingBottom: 14 },
  sekme: { flex: 1, alignItems: 'center', gap: 4 },
  ikon: { width: 22, height: 22, borderRadius: 6, backgroundColor: colors.line },
  yazi: { fontSize: 11, color: colors.gray },
  yaziSecili: { color: colors.navy, fontWeight: '600' },
});
