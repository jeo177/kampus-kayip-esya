import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import Baslik from '../components/Baslik';
import EslesmeKarti from '../components/EslesmeKarti';
import { binaAdi } from '../data/sabitler';

// Ana sayfa: iki ana aksiyon + sistemin bulduğu en iyi eşleşmeler + son ilanlar.
export default function HomeScreen({ ilanlar, tumOneriler, onSelect, onDetay, cevrimici, bildirim }) {
  const bekleyen = ilanlar.filter((i) => i.senkron === 'bekliyor').length;

  return (
    <View style={styles.container}>
      <Baslik baslik="Merhaba" alt="Bugün kampüste ne oldu?" />
      <ScrollView contentContainerStyle={styles.body}>
        {!cevrimici || bekleyen > 0 ? (
          <View style={styles.banner}>
            <View style={styles.nokta} />
            <Text style={styles.bannerYazi}>
              {!cevrimici ? 'Çevrimdışısın · ' : ''}
              {bekleyen > 0 ? `${bekleyen} ilan gönderilmeyi bekliyor` : 'Yeni ilanlar telefona kaydedilir'}
            </Text>
          </View>
        ) : null}
        {bildirim ? <Text style={styles.bildirim}>{bildirim}</Text> : null}

        <View style={styles.row}>
          <Pressable style={[styles.actionCard, { backgroundColor: colors.amber }]} onPress={() => onSelect('kayip')}>
            <Text style={styles.actionTitle}>Kaybettim</Text>
            <Text style={styles.actionText}>Kaybettiğin eşya için ilan oluştur</Text>
          </Pressable>
          <Pressable style={[styles.actionCard, { backgroundColor: colors.green }]} onPress={() => onSelect('bulundu')}>
            <Text style={styles.actionTitle}>Buldum</Text>
            <Text style={styles.actionText}>Bulduğun eşyayı fotoğrafla bildir</Text>
          </Pressable>
        </View>

        {tumOneriler.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Sana uygun eşleşmeler ({tumOneriler.length})</Text>
            {tumOneriler.slice(0, 2).map((o) => (
              <EslesmeKarti key={o.anahtar} oneri={o} onPress={() => onDetay(o)} />
            ))}
          </>
        ) : null}

        <Text style={styles.sectionTitle}>Son ilanların</Text>
        {ilanlar.length === 0 ? (
          <Text style={styles.bos}>Henüz ilan yok. Yukarıdaki kartlardan biriyle başla.</Text>
        ) : (
          ilanlar.slice(0, 3).map((e) => (
            <View key={e.id} style={styles.card}>
              <View style={styles.thumb} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle} numberOfLines={1}>{e.aciklama}</Text>
                <Text style={styles.cardMeta}>{e.tur === 'kayip' ? 'Kaybettim' : 'Buldum'} · {binaAdi(e.binaId)}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 12 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.amberLight, padding: 10, borderRadius: 10 },
  nokta: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.amber },
  bannerYazi: { fontSize: 12, fontWeight: '500', color: '#92400E' },
  bildirim: { fontSize: 13, color: '#166534', backgroundColor: '#DCFCE7', padding: 10, borderRadius: 10 },
  row: { flexDirection: 'row', gap: 12 },
  actionCard: { flex: 1, borderRadius: 16, padding: 16, minHeight: 120 },
  actionTitle: { fontSize: 18, fontWeight: '700', color: colors.white },
  actionText: { fontSize: 12, color: colors.white, marginTop: 6 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginTop: 8 },
  bos: { fontSize: 13, color: colors.gray },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 12 },
  thumb: { width: 44, height: 44, borderRadius: 10, backgroundColor: colors.light },
  cardTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  cardMeta: { fontSize: 12, color: colors.gray, marginTop: 4 },
});
