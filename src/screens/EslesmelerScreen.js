import { FlatList, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import Baslik from '../components/Baslik';
import EslesmeKarti from '../components/EslesmeKarti';
import { kararVer } from '../eslestirme/eslestirmeDeposu';

// Ekran 5: bir ilan için olası eşleşmeler. "Hayır, bu değil" öneriyi gizler ve bir daha önermez.
export default function EslesmelerScreen({ ilan, oneriler, onGeri, onDetay }) {
  const bekleyen = (oneriler ?? []).filter((o) => o.karar !== 'onaylandi');
  return (
    <View style={styles.container}>
      <Baslik baslik="Olası eşleşmeler" alt={`"${ilan?.aciklama ?? ''}" ilanın için`} onGeri={onGeri} />
      <FlatList
        data={bekleyen}
        keyExtractor={(o) => o.anahtar}
        contentContainerStyle={styles.liste}
        ListEmptyComponent={
          <Text style={styles.bos}>
            Şimdilik benzer bir ilan yok. Yeni ilan geldiğinde sistem otomatik karşılaştırıp burada gösterecek.
          </Text>
        }
        ListFooterComponent={
          bekleyen.length ? <Text style={styles.not}>"Hayır, bu değil" dediğin öneriler gizlenir ve bir daha önerilmez.</Text> : null
        }
        renderItem={({ item }) => (
          <EslesmeKarti
            oneri={item}
            onPress={() => onDetay(item)}
            onBenim={() => onDetay(item)}
            onDegil={() => kararVer(item.anahtar, 'reddedildi')}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  liste: { padding: 20, gap: 12 },
  bos: { textAlign: 'center', color: colors.gray, marginTop: 40, lineHeight: 20 },
  not: { fontSize: 11, color: colors.gray, marginTop: 4 },
});
