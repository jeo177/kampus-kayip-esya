import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, kart } from '../theme';
import Baslik from '../components/Baslik';
import BosDurum from '../components/BosDurum';
import { IlanFoto, zamanYazi } from '../components/EslesmeKarti';
import { TESLIM_ISARETI } from '../eslestirme/eslestirmeDeposu';

export const karsiRol = (oneri) => (oneri.karsi.tur === 'bulundu' ? 'Bulan kişi' : 'Kaybeden kişi');

function onizleme(m) {
  if (!m) return 'Henüz mesaj yok. İlk mesajı sen yaz.';
  if (m.metin === TESLIM_ISARETI) return m.benden ? 'Teslim onayını gönderdin' : 'Karşı taraf teslimi onayladı';
  return `${m.benden ? 'Sen: ' : ''}${m.metin}`;
}

// Eşleşmelerin sohbet listesi: en son yazışılan üstte, okunmamışlar rozetli.
export default function MesajlarScreen({ onaylananlar, mesajlar, okunmamis, onAc, onSekme }) {
  const sirali = [...(onaylananlar ?? [])].sort((a, b) => {
    const za = (mesajlar?.[a.anahtar] ?? []).at(-1)?.zaman ?? 0;
    const zb = (mesajlar?.[b.anahtar] ?? []).at(-1)?.zaman ?? 0;
    return zb - za;
  });

  return (
    <View style={styles.container}>
      <Baslik baslik="Mesajlar" alt="Eşleştiğin kişilerle konuşmaların" />
      <FlatList
        data={sirali}
        keyExtractor={(o) => o.anahtar}
        contentContainerStyle={styles.liste}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <BosDurum
            ikon="chatbubbles-outline"
            baslik="Henüz sohbet yok"
            metin="Bir eşleşmeyi inceleyip “Onayla ve mesajlaş” dediğinde sohbet burada açılır."
            buton="Eşleşmelerime bak"
            onPress={() => onSekme('ilanlarim')}
          />
        }
        renderItem={({ item }) => {
          const son = (mesajlar?.[item.anahtar] ?? []).at(-1);
          const yeni = okunmamis?.[item.anahtar] ?? 0;
          return (
            <Pressable style={({ pressed }) => [styles.satir, pressed && { opacity: 0.85 }]} onPress={() => onAc(item)} accessibilityRole="button">
              <IlanFoto ilan={item.karsi} boyut={52} yaricap={26} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.ustSatir}>
                  <Text style={styles.rol}>{karsiRol(item)}</Text>
                  {son ? <Text style={[styles.zaman, yeni > 0 && { color: colors.navy, fontWeight: '700' }]}>{zamanYazi(son.zaman)}</Text> : null}
                </View>
                <Text style={styles.esya} numberOfLines={1}>{item.karsi.aciklama}</Text>
                <View style={styles.ustSatir}>
                  <Text style={[styles.son, yeni > 0 && styles.sonYeni]} numberOfLines={1}>
                    {son?.metin === TESLIM_ISARETI ? <Ionicons name="checkmark-done" size={13} color={colors.greenDark} /> : null}
                    {son?.metin === TESLIM_ISARETI ? ' ' : ''}{onizleme(son)}
                  </Text>
                  {yeni > 0 ? (
                    <View style={styles.rozet}><Text style={styles.rozetYazi}>{yeni}</Text></View>
                  ) : null}
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  liste: { padding: 20, gap: 10, paddingBottom: 28 },
  satir: { ...kart, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  ustSatir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rol: { fontSize: 15, fontWeight: '700', color: colors.text },
  zaman: { fontSize: 11, color: colors.grayLight },
  esya: { fontSize: 12, color: colors.gray },
  son: { fontSize: 13, color: colors.gray, flex: 1, marginTop: 2 },
  sonYeni: { color: colors.text, fontWeight: '600' },
  rozet: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  rozetYazi: { color: colors.white, fontSize: 11, fontWeight: '700' },
});
