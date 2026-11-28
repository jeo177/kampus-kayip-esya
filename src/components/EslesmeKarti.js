import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { binaAdi } from '../data/sabitler';

export function zamanYazi(ms) {
  const dk = Math.round((Date.now() - ms) / 60000);
  if (dk < 1) return 'az önce';
  if (dk < 60) return `${dk} dk önce`;
  if (dk < 1440) return `${Math.round(dk / 60)} saat önce`;
  return `${Math.round(dk / 1440)} gün önce`;
}

// Bir eşleşme önerisini gösteren kart: karşı ilan + benzerlik yüzdesi + isteğe bağlı butonlar.
export default function EslesmeKarti({ oneri, onPress, onBenim, onDegil }) {
  const { karsi, sonuc } = oneri;
  const fiil = karsi.tur === 'bulundu' ? 'Bulundu' : 'Kaybedildi';
  return (
    <Pressable style={styles.kart} onPress={onPress} accessibilityRole="button">
      {karsi.fotoUri ? <Image source={{ uri: karsi.fotoUri }} style={styles.foto} /> : <View style={[styles.foto, styles.fotoBos]}><Text style={styles.fotoYazi}>Fotoğraf yok</Text></View>}
      <View style={styles.ust}>
        <Text style={styles.baslik} numberOfLines={2}>{karsi.aciklama}</Text>
        <Text style={styles.yuzde}>%{Math.round(sonuc.skor * 100)}</Text>
      </View>
      <Text style={styles.meta}>
        {fiil}: {binaAdi(karsi.binaId)} · {zamanYazi(karsi.olusturma)}
        {karsi.sahip === 'ornek' ? '  ·  Örnek ilan' : ''}
      </Text>
      {onBenim || onDegil ? (
        <View style={styles.butonlar}>
          {onBenim ? (
            <Pressable style={[styles.buton, styles.birincil]} onPress={onBenim}><Text style={styles.birincilYazi}>Bu benim</Text></Pressable>
          ) : null}
          {onDegil ? (
            <Pressable style={[styles.buton, styles.ikincil]} onPress={onDegil}><Text style={styles.ikincilYazi}>Hayır, bu değil</Text></Pressable>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kart: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14, gap: 8 },
  foto: { width: '100%', height: 110, borderRadius: 10 },
  fotoBos: { backgroundColor: colors.light, alignItems: 'center', justifyContent: 'center' },
  fotoYazi: { color: colors.gray, fontSize: 12 },
  ust: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  baslik: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  yuzde: { backgroundColor: colors.amberLight, color: '#92400E', fontWeight: '700', fontSize: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  meta: { fontSize: 12, color: colors.gray },
  butonlar: { flexDirection: 'row', gap: 8 },
  buton: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10 },
  birincil: { backgroundColor: colors.navy },
  birincilYazi: { color: colors.white, fontWeight: '600', fontSize: 13 },
  ikincil: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  ikincilYazi: { color: '#DC2626', fontWeight: '600', fontSize: 13 },
});
