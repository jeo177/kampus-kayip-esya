import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

// Liste boşken gösterilen ikonlu açıklama ve isteğe bağlı eylem butonu.
export default function BosDurum({ ikon, baslik, metin, buton, onPress }) {
  return (
    <View style={styles.kutu}>
      <View style={styles.daire}>
        <Ionicons name={ikon} size={30} color={colors.navy} />
      </View>
      <Text style={styles.baslik}>{baslik}</Text>
      {metin ? <Text style={styles.metin}>{metin}</Text> : null}
      {buton ? (
        <Pressable style={styles.buton} onPress={onPress} accessibilityRole="button">
          <Text style={styles.butonYazi}>{buton}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kutu: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24, gap: 8 },
  daire: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.navySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  baslik: { fontSize: 16, fontWeight: '700', color: colors.text, textAlign: 'center' },
  metin: { fontSize: 13, color: colors.gray, textAlign: 'center', lineHeight: 19 },
  buton: { marginTop: 8, backgroundColor: colors.navy, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 11 },
  butonYazi: { color: colors.white, fontWeight: '700', fontSize: 14 },
});
