import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

// Yatay kaydırılabilir seçim çipleri (kategori, bina, zaman için ortak bileşen).
export default function Secici({ etiket, ikon, secenekler, secili, onSec, hata }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.etiketSatir}>
        {ikon ? <Ionicons name={ikon} size={15} color={colors.gray} /> : null}
        <Text style={styles.etiket}>{etiket}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
        {secenekler.map((s) => {
          const aktif = s.id === secili;
          return (
            <Pressable
              key={s.id}
              onPress={() => onSec(s.id)}
              style={[styles.cip, aktif && styles.cipAktif, hata && !secili && { borderColor: colors.red }]}
              accessibilityRole="button"
              accessibilityState={{ selected: aktif }}
            >
              {aktif ? <Ionicons name="checkmark" size={14} color={colors.white} /> : null}
              <Text style={[styles.cipYazi, aktif && { color: colors.white, fontWeight: '700' }]}>{s.ad}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  etiketSatir: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  etiket: { fontSize: 13, fontWeight: '700', color: colors.text },
  cip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 99, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  cipAktif: { backgroundColor: colors.navy, borderColor: colors.navy },
  cipYazi: { fontSize: 13, color: colors.text, fontWeight: '500' },
  hata: { fontSize: 12, color: colors.red },
});
