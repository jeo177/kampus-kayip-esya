import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

// Ana sayfa iskeleti (Hafta 2). Veriler şimdilik sabit, Hafta 3'te veritabanından gelecek.
const ORNEK_ESLESMELER = [
  { id: '1', baslik: 'Kara renkli bluetooth kulaklık', yer: 'Mühendislik Fak. · 1 saat önce', skor: 87 },
  { id: '2', baslik: 'Siyah kulak içi kulaklık', yer: 'Spor salonu · dün', skor: 62 },
];

export default function HomeScreen({ onSelect }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Merhaba</Text>
        <Text style={styles.headerSub}>Bugün kampüste ne oldu?</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.row}>
          <Pressable
            style={[styles.actionCard, { backgroundColor: colors.amber }]}
            onPress={() => onSelect && onSelect('kayip')}
          >
            <Text style={styles.actionTitle}>Kaybettim</Text>
            <Text style={styles.actionText}>Kaybettiğin eşya için ilan oluştur</Text>
          </Pressable>
          <Pressable
            style={[styles.actionCard, { backgroundColor: colors.green }]}
            onPress={() => onSelect && onSelect('bulundu')}
          >
            <Text style={styles.actionTitle}>Buldum</Text>
            <Text style={styles.actionText}>Bulduğun eşyayı fotoğrafla bildir</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Sana uygun eşleşmeler</Text>
        {ORNEK_ESLESMELER.map((e) => (
          <View key={e.id} style={styles.card}>
            <View style={styles.thumb} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{e.baslik}</Text>
              <Text style={styles.cardMeta}>{e.yer}</Text>
            </View>
            <Text style={styles.chip}>%{e.skor}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { backgroundColor: colors.navy, paddingTop: 52, paddingBottom: 16, paddingHorizontal: 20 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.white },
  headerSub: { fontSize: 13, color: colors.subtitle, marginTop: 4 },
  body: { padding: 20, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  actionCard: { flex: 1, borderRadius: 16, padding: 16, minHeight: 120 },
  actionTitle: { fontSize: 18, fontWeight: '700', color: colors.white },
  actionText: { fontSize: 12, color: colors.white, marginTop: 6 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginTop: 8 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 12,
  },
  thumb: { width: 56, height: 56, borderRadius: 10, backgroundColor: colors.light },
  cardTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  cardMeta: { fontSize: 12, color: colors.gray, marginTop: 4 },
  chip: {
    backgroundColor: colors.amberLight,
    color: '#92400E',
    fontWeight: '600',
    fontSize: 11,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    overflow: 'hidden',
  },
});
