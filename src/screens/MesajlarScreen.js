import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import Baslik from '../components/Baslik';
import { binaAdi } from '../data/sabitler';

// Onaylanmış eşleşmelerin sohbet listesi.
export default function MesajlarScreen({ onaylananlar, mesajlar, onAc }) {
  return (
    <View style={styles.container}>
      <Baslik baslik="Mesajlar" alt="Eşleşmelerinle ilgili konuşmalar" />
      <FlatList
        data={onaylananlar}
        keyExtractor={(o) => o.anahtar}
        contentContainerStyle={styles.liste}
        ListEmptyComponent={<Text style={styles.bos}>Henüz onaylanmış eşleşme yok. Bir öneride "Bu benim" deyince sohbet burada açılır.</Text>}
        renderItem={({ item }) => {
          const son = (mesajlar?.[item.anahtar] ?? []).at(-1);
          return (
            <Pressable style={styles.kart} onPress={() => onAc(item)}>
              <Text style={styles.baslik} numberOfLines={1}>{item.karsi.aciklama}</Text>
              <Text style={styles.meta}>Teslim: {binaAdi(item.bulunan.binaId)} güvenlik masası</Text>
              <Text style={styles.son} numberOfLines={1}>{son ? `${son.benden ? 'Sen' : 'Karşı taraf'}: ${son.metin}` : 'Henüz mesaj yok'}</Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  liste: { padding: 20, gap: 12 },
  bos: { textAlign: 'center', color: colors.gray, marginTop: 40, lineHeight: 20 },
  kart: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14, gap: 4 },
  baslik: { fontSize: 14, fontWeight: '600', color: colors.text },
  meta: { fontSize: 12, color: colors.gray },
  son: { fontSize: 13, color: colors.text, marginTop: 2 },
});
