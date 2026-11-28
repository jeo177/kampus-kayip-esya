import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import Baslik from '../components/Baslik';
import { binaAdi } from '../data/sabitler';
import { kararVer } from '../eslestirme/eslestirmeDeposu';

function Foto({ uri, etiket }) {
  return (
    <View style={{ flex: 1, gap: 6 }}>
      {uri ? <Image source={{ uri }} style={styles.foto} /> : <View style={[styles.foto, styles.fotoBos]}><Text style={styles.fotoYazi}>Fotoğraf yok</Text></View>}
      <Text style={styles.etiket}>{etiket}</Text>
    </View>
  );
}

// Ekran 6: neden eşleştiğini açıklar; kullanıcı onaylar ya da reddeder.
export default function EslesmeDetayScreen({ oneri, onGeri, onOnaylandi }) {
  const { kayip, bulunan, sonuc, benim, anahtar } = oneri;
  const p = sonuc.parcalar;
  const yuzde = (x) => `%${Math.round(x * 100)}`;
  const nedenler = [
    `Açıklama benzerliği: ${yuzde(p.metin)}${sonuc.ortakKelimeler.length ? ` (ortak: ${sonuc.ortakKelimeler.join(', ')})` : ''}`,
    `Konum: ${binaAdi(kayip.binaId)} ↔ ${binaAdi(bulunan.binaId)}${sonuc.mesafe ? ` (~${sonuc.mesafe} m)` : ' (aynı bina)'}`,
    `Zaman: ${sonuc.farkSaat ? `kaybettikten ~${sonuc.farkSaat} saat sonra bulunmuş` : 'aynı zaman aralığı'}`,
    `Kategori: ${p.kategori ? `aynı (${kayip.kategori})` : `farklı (${kayip.kategori} / ${bulunan.kategori})`}`,
  ];

  async function onayla() {
    await kararVer(anahtar, 'onaylandi');
    onOnaylandi(oneri);
  }
  async function reddet() {
    await kararVer(anahtar, 'reddedildi');
    onGeri();
  }

  return (
    <View style={styles.container}>
      <Baslik baslik="Eşleşme detayı" alt={`Toplam benzerlik ${yuzde(sonuc.skor)}`} onGeri={onGeri} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Foto uri={kayip.fotoUri} etiket={benim.tur === 'kayip' ? 'Senin ilanın' : 'Kaybedilen'} />
          <Foto uri={bulunan.fotoUri} etiket={benim.tur === 'bulundu' ? 'Senin ilanın' : 'Bulunan eşya'} />
        </View>
        <View style={styles.kart}>
          <Text style={styles.kartBaslik}>Kaybedilen</Text>
          <Text style={styles.metin}>{kayip.aciklama}</Text>
          <Text style={[styles.kartBaslik, { marginTop: 8 }]}>Bulunan</Text>
          <Text style={styles.metin}>{bulunan.aciklama}</Text>
        </View>
        <View style={styles.kart}>
          <Text style={styles.kartBaslik}>Neden eşleşti?</Text>
          {nedenler.map((n) => (
            <View key={n} style={styles.neden}>
              <View style={styles.nokta} />
              <Text style={styles.metin}>{n}</Text>
            </View>
          ))}
        </View>
        <Pressable style={styles.birincil} onPress={onayla}><Text style={styles.birincilYazi}>Onayla ve mesajlaş</Text></Pressable>
        <Pressable style={styles.ikincil} onPress={reddet}><Text style={styles.ikincilYazi}>Hayır, bu benim değil</Text></Pressable>
        <Text style={styles.not}>Onaylarsan karşı tarafla uygulama içinden mesajlaşırsın. Telefon numaran paylaşılmaz.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 12, paddingBottom: 40 },
  foto: { width: '100%', height: 110, borderRadius: 10 },
  fotoBos: { backgroundColor: colors.light, alignItems: 'center', justifyContent: 'center' },
  fotoYazi: { color: colors.gray, fontSize: 12 },
  etiket: { fontSize: 12, color: colors.gray, fontWeight: '500' },
  kart: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14, gap: 6 },
  kartBaslik: { fontSize: 14, fontWeight: '600', color: colors.text },
  metin: { fontSize: 13, color: colors.text, flex: 1, lineHeight: 18 },
  neden: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  nokta: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.green, marginTop: 6 },
  birincil: { backgroundColor: colors.navy, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  birincilYazi: { color: colors.white, fontWeight: '600', fontSize: 15 },
  ikincil: { borderWidth: 1.5, borderColor: colors.navy, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  ikincilYazi: { color: colors.navy, fontWeight: '600', fontSize: 15 },
  not: { fontSize: 11, color: colors.gray },
});
