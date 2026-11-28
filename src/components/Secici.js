import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

// Yatay kaydırılabilir seçim çipleri (kategori, bina, zaman için ortak bileşen).
export default function Secici({ etiket, secenekler, secili, onSec, hata }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.etiket}>{etiket}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {secenekler.map((s) => {
          const aktif = s.id === secili;
          return (
            <Pressable
              key={s.id}
              onPress={() => onSec(s.id)}
              style={[styles.cip, aktif && styles.cipAktif]}
              accessibilityRole="button"
              accessibilityState={{ selected: aktif }}
            >
              <Text style={[styles.cipYazi, aktif && { color: colors.white }]}>{s.ad}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  etiket: { fontSize: 12, fontWeight: '500', color: colors.gray },
  cip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  cipAktif: { backgroundColor: colors.navy, borderColor: colors.navy },
  cipYazi: { fontSize: 13, color: colors.text },
  hata: { fontSize: 12, color: '#DC2626' },
});
