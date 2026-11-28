import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { ilanlariDinle, ilanlariGetir } from '../data/ilanRepository';
import { binaAdi } from '../data/sabitler';

// Ana sayfa: iki ana aksiyon + son ilanlar. Eşleşme önerileri Hafta 4'te gelecek.
export default function HomeScreen({ onSelect, cevrimici, bildirim }) {
  const [ilanlar, setIlanlar] = useState([]);

  useEffect(() => {
    ilanlariGetir().then(setIlanlar);
    return ilanlariDinle(setIlanlar);
  }, []);

  const bekleyen = ilanlar.filter((i) => i.senkron === 'bekliyor').length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Merhaba</Text>
        <Text style={styles.headerSub}>Bugün kampüste ne oldu?</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {!cevrimici || bekleyen > 0 ? (
          <View style={styles.banner}>
            <View style={styles.nokta} />
            <Text style={styles.bannerYazi}>
              {!cevrimici ? 'Çevrimdışısın · ' : ''}
              {bekleyen} ilan gönderilmeyi bekliyor
            </Text>
          </View>
        ) : null}
        {bildirim ? <Text style={styles.bildirim}>{bildirim}</Text> : null}

        <View style={styles.row}>
          <Pressable style={[styles.actionCard, { backgroundColor: colors.amber }]} onPress={() => onSelect?.('kayip')}>
            <Text style={styles.actionTitle}>Kaybettim</Text>
            <Text style={styles.actionText}>Kaybettiğin eşya için ilan oluştur</Text>
          </Pressable>
          <Pressable style={[styles.actionCard, { backgroundColor: colors.green }]} onPress={() => onSelect?.('bulundu')}>
            <Text style={styles.actionTitle}>Buldum</Text>
            <Text style={styles.actionText}>Bulduğun eşyayı fotoğrafla bildir</Text>
          </Pressable>
        </View>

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
  header: { backgroundColor: colors.navy, paddingTop: 52, paddingBottom: 16, paddingHorizontal: 20 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.white },
  headerSub: { fontSize: 13, color: colors.subtitle, marginTop: 4 },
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
