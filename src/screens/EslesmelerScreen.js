import { FlatList, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import Baslik from '../components/Baslik';
import BosDurum from '../components/BosDurum';
import EslesmeKarti from '../components/EslesmeKarti';
import { kararVer } from '../eslestirme/eslestirmeDeposu';

// Bir ilan için olası eşleşmeler. "Bu değil" öneriyi gizler ve bir daha önermez.
export default function EslesmelerScreen({ ilan, oneriler, onGeri, onDetay }) {
  const bekleyen = (oneriler ?? []).filter((o) => o.karar !== 'onaylandi');
  return (
    <View style={styles.container}>
      <Baslik baslik="Olası eşleşmeler" alt={ilan?.aciklama ?? ''} onGeri={onGeri} />
      <FlatList
        data={bekleyen}
        keyExtractor={(o) => o.anahtar}
        contentContainerStyle={styles.liste}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <BosDurum
            ikon="search-outline"
            baslik="Şimdilik benzer ilan yok"
            metin="Yeni bir ilan geldiğinde sistem otomatik karşılaştırıp burada gösterecek. Aynı telefondan verilen kendi ilanların birbiriyle eşleşmez."
          />
        }
        ListFooterComponent={bekleyen.length ? <Text style={styles.not}>“Bu değil” dediğin öneriler gizlenir ve bir daha önerilmez.</Text> : null}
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
  liste: { padding: 20, gap: 12, paddingBottom: 28 },
  not: { fontSize: 12, color: colors.gray, textAlign: 'center', marginTop: 4 },
});
