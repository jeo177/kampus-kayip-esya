import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, kart, TUR } from '../theme';
import { binaAdi } from '../data/sabitler';

const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
// İlanın verildiği tarih ve saat: "18 Ara, 14:05"
export function tarihSaat(ms) {
  const t = new Date(ms);
  return `${t.getDate()} ${AYLAR[t.getMonth()]}, ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
}

export function zamanYazi(ms) {
  const dk = Math.round((Date.now() - ms) / 60000);
  if (dk < 1) return 'az önce';
  if (dk < 60) return `${dk} dk önce`;
  if (dk < 1440) return `${Math.round(dk / 60)} sa önce`;
  return `${Math.round(dk / 1440)} gün önce`;
}

// Fotoğraf yoksa ilan türünün ikonunu gösteren küçük kutu (listelerde ortak).
export function IlanFoto({ ilan, boyut = 56, yaricap = 14 }) {
  const t = TUR[ilan.tur] ?? TUR.kayip;
  if (ilan.fotoUri) return <Image source={{ uri: ilan.fotoUri }} style={{ width: boyut, height: boyut, borderRadius: yaricap, backgroundColor: colors.light }} />;
  return (
    <View style={{ width: boyut, height: boyut, borderRadius: yaricap, backgroundColor: t.zemin, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={t.ikon} size={boyut * 0.42} color={t.renk} />
    </View>
  );
}

// Benzerlik yüzdesi rozeti: yüksek eşleşme yeşil, orta eşleşme kehribar.
export function Yuzde({ skor }) {
  const yuksek = skor >= 0.75;
  return (
    <View style={[styles.yuzde, { backgroundColor: yuksek ? colors.greenLight : colors.amberLight }]}>
      <Text style={[styles.yuzdeYazi, { color: yuksek ? colors.greenDark : colors.amberDark }]}>%{Math.round(skor * 100)}</Text>
    </View>
  );
}

// Bir eşleşme önerisini gösteren kart: karşı ilan + benzerlik yüzdesi + isteğe bağlı butonlar.
export default function EslesmeKarti({ oneri, onPress, onBenim, onDegil }) {
  const { karsi, sonuc } = oneri;
  const t = TUR[karsi.tur] ?? TUR.kayip;
  return (
    <Pressable style={({ pressed }) => [styles.kart, pressed && { opacity: 0.9 }]} onPress={onPress} accessibilityRole="button">
      <View style={styles.ust}>
        <IlanFoto ilan={karsi} boyut={64} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.etiketSatir}>
            <View style={[styles.tur, { backgroundColor: t.zemin }]}>
              <Text style={[styles.turYazi, { color: t.renk }]}>{t.ad}</Text>
            </View>
            {karsi.sahip === 'ornek' ? <Text style={styles.ornek}>Örnek ilan</Text> : null}
          </View>
          <Text style={styles.baslik} numberOfLines={2}>{karsi.aciklama}</Text>
          <View style={styles.meta}>
            <Ionicons name="location-outline" size={13} color={colors.gray} />
            <Text style={styles.metaYazi} numberOfLines={1}>{binaAdi(karsi.binaId)} · {tarihSaat(karsi.olusturma)}</Text>
          </View>
        </View>
        <Yuzde skor={sonuc.skor} />
      </View>
      {onBenim || onDegil ? (
        <View style={styles.butonlar}>
          {onDegil ? (
            <Pressable style={[styles.buton, styles.ikincil]} onPress={onDegil} accessibilityRole="button">
              <Ionicons name="close" size={16} color={colors.red} />
              <Text style={styles.ikincilYazi}>Bu değil</Text>
            </Pressable>
          ) : null}
          {onBenim ? (
            <Pressable style={[styles.buton, styles.birincil]} onPress={onBenim} accessibilityRole="button">
              <Ionicons name="eye-outline" size={16} color={colors.white} />
              <Text style={styles.birincilYazi}>İncele</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kart: { ...kart, gap: 12 },
  ust: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  etiketSatir: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tur: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  turYazi: { fontSize: 11, fontWeight: '700' },
  ornek: { fontSize: 11, color: colors.grayLight, fontWeight: '600' },
  baslik: { fontSize: 15, fontWeight: '600', color: colors.text, lineHeight: 20 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaYazi: { fontSize: 12, color: colors.gray, flexShrink: 1 },
  yuzde: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  yuzdeYazi: { fontWeight: '800', fontSize: 13 },
  butonlar: { flexDirection: 'row', gap: 8 },
  buton: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 12 },
  birincil: { backgroundColor: colors.navy },
  birincilYazi: { color: colors.white, fontWeight: '700', fontSize: 13 },
  ikincil: { backgroundColor: colors.redLight },
  ikincilYazi: { color: colors.red, fontWeight: '700', fontSize: 13 },
});
