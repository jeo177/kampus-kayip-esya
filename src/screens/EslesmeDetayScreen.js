import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, kart, TUR } from '../theme';
import Baslik from '../components/Baslik';
import SikayetMenusu from '../components/SikayetMenusu';
import { tarihSaat, Yuzde } from '../components/EslesmeKarti';
import { binaAdi } from '../data/sabitler';
import KampusHaritasi from '../harita/KampusHaritasi';
import { kararVer } from '../eslestirme/eslestirmeDeposu';

function Foto({ ilan, etiket }) {
  const t = TUR[ilan.tur] ?? TUR.kayip;
  return (
    <View style={{ flex: 1, gap: 6 }}>
      {ilan.fotoUri ? (
        <Image source={{ uri: ilan.fotoUri }} style={styles.foto} />
      ) : (
        <View style={[styles.foto, { backgroundColor: t.zemin, alignItems: 'center', justifyContent: 'center', gap: 4 }]}>
          <Ionicons name={t.ikon} size={28} color={t.renk} />
          <Text style={[styles.fotoYok, { color: t.renk }]}>Fotoğraf yok</Text>
        </View>
      )}
      <Text style={styles.etiket}>{etiket}</Text>
    </View>
  );
}

// Bir eşleşme parçasının çubuğu: ad, açıklama ve 0–100 doluluk.
function Parca({ ikon, ad, aciklama, deger }) {
  const yuzde = Math.round(deger * 100);
  const renk = deger >= 0.75 ? colors.green : deger >= 0.4 ? colors.amber : colors.grayLight;
  return (
    <View style={styles.parca}>
      <View style={styles.parcaUst}>
        <Ionicons name={ikon} size={16} color={colors.navy} />
        <Text style={styles.parcaAd}>{ad}</Text>
        <Text style={styles.parcaYuzde}>%{yuzde}</Text>
      </View>
      <View style={styles.cubuk}><View style={[styles.cubukDolu, { width: `${Math.max(yuzde, 3)}%`, backgroundColor: renk }]} /></View>
      <Text style={styles.parcaAciklama}>{aciklama}</Text>
    </View>
  );
}

// Neden eşleştiğini açıklar; kullanıcı onaylar ya da reddeder.
export default function EslesmeDetayScreen({ oneri, onGeri, onOnaylandi, onEngellendi }) {
  const { kayip, bulunan, sonuc, benim, anahtar } = oneri;
  const p = sonuc.parcalar;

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
      <Baslik baslik="Eşleşme detayı" alt="Sistem bu iki ilanı neden eşleştirdi?" onGeri={onGeri} sag={(
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Yuzde skor={sonuc.skor} />
          <SikayetMenusu oneri={oneri} onEngellendi={onEngellendi} />
        </View>
      )} />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.fotolar}>
          <Foto ilan={kayip} etiket={benim.tur === 'kayip' ? 'Senin ilanın' : 'Kaybedilen eşya'} />
          <View style={styles.ok}><Ionicons name="swap-horizontal" size={18} color={colors.navy} /></View>
          <Foto ilan={bulunan} etiket={benim.tur === 'bulundu' ? 'Senin ilanın' : 'Bulunan eşya'} />
        </View>

        <View style={styles.kart}>
          <Text style={styles.kucukBaslik}>KAYBEDİLEN</Text>
          <Text style={styles.metin}>{kayip.aciklama}</Text>
          <View style={styles.ayirici} />
          <Text style={styles.kucukBaslik}>BULUNAN</Text>
          <Text style={styles.metin}>{bulunan.aciklama}</Text>
        </View>

        <View style={styles.kart}>
          <Text style={styles.kartBaslik}>Nerede?</Text>
          <KampusHaritasi isaretler={[{ binaId: kayip.binaId, tur: 'kayip' }, { binaId: bulunan.binaId, tur: 'bulundu' }]} mesafe={sonuc.mesafe} />
          <View style={styles.lejant}>
            <View style={styles.lejantSatir}><View style={[styles.lejantNokta, { backgroundColor: TUR.kayip.renk }]} /><Text style={styles.lejantYazi} numberOfLines={1}>Kaybedildiği yer: {binaAdi(kayip.binaId)}</Text></View>
            <View style={styles.lejantSatir}><View style={[styles.lejantNokta, { backgroundColor: TUR.bulundu.renk }]} /><Text style={styles.lejantYazi} numberOfLines={1}>Bulunduğu yer: {binaAdi(bulunan.binaId)}</Text></View>
          </View>
        </View>

        <View style={styles.kart}>
          <Text style={styles.kartBaslik}>Neden eşleşti?</Text>
          <Parca
            ikon="text-outline"
            ad="Açıklama"
            deger={p.metin}
            aciklama={`${sonuc.ortakKelimeler.length ? `Ortak kelimeler: ${sonuc.ortakKelimeler.join(', ')}` : 'Ortak kelime bulunamadı'}${[kayip, bulunan].some((i) => i.fotoEtiket) ? `\nFotoğraftan tanınan: ${[kayip, bulunan].filter((i) => i.fotoEtiket).map((i) => i.fotoEtiket).join(', ')}` : ''}`}
          />
          <Parca
            ikon="location-outline"
            ad="Konum"
            deger={p.konum}
            aciklama={kayip.binaId === bulunan.binaId ? `Aynı bina: ${binaAdi(kayip.binaId)}` : `${binaAdi(kayip.binaId)} ↔ ${binaAdi(bulunan.binaId)}${sonuc.mesafe ? ` (~${sonuc.mesafe} m)` : ''}`}
          />
          <Parca
            ikon="time-outline"
            ad="Zaman"
            deger={p.zaman}
            aciklama={
              `Kayıp ilanı: ${tarihSaat(kayip.olusturma ?? kayip.zamanBitis)} · Bulundu ilanı: ${tarihSaat(bulunan.olusturma ?? bulunan.zamanBitis)}${
                sonuc.farkSaat == null || sonuc.farkSaat < 1 ? '' : sonuc.farkSaat < 48 ? ` (${sonuc.farkSaat} saat arayla)` : ` (${Math.round(sonuc.farkSaat / 24)} gün arayla)`}`
            }
          />
          <Parca
            ikon="pricetag-outline"
            ad="Kategori"
            deger={p.kategori}
            aciklama={p.kategori ? `Aynı kategori: ${kayip.kategori}` : `Farklı: ${kayip.kategori} / ${bulunan.kategori}`}
          />
        </View>

        <Pressable style={styles.birincil} onPress={onayla} accessibilityRole="button">
          <Ionicons name="chatbubbles" size={18} color={colors.white} />
          <Text style={styles.birincilYazi}>Onayla ve mesajlaş</Text>
        </Pressable>
        <Pressable style={styles.ikincil} onPress={reddet} accessibilityRole="button">
          <Ionicons name="close-circle-outline" size={18} color={colors.red} />
          <Text style={styles.ikincilYazi}>Hayır, bu değil</Text>
        </Pressable>
        <Text style={styles.not}>Onaylarsan karşı tarafla uygulama içinden mesajlaşırsın; telefon numaran paylaşılmaz. “Hayır, bu değil” dediğin eşleşme bir daha önerilmez.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 12, paddingBottom: 32 },
  fotolar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ok: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  foto: { width: '100%', height: 130, borderRadius: 16, backgroundColor: colors.light },
  fotoYok: { fontSize: 11, fontWeight: '600' },
  etiket: { fontSize: 12, color: colors.gray, fontWeight: '600', textAlign: 'center' },
  kart: { ...kart, gap: 10 },
  kucukBaslik: { fontSize: 11, fontWeight: '700', color: colors.grayLight, letterSpacing: 0.6 },
  kartBaslik: { fontSize: 16, fontWeight: '700', color: colors.text },
  metin: { fontSize: 15, color: colors.text, lineHeight: 21 },
  ayirici: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  lejant: { gap: 4 },
  lejantSatir: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lejantNokta: { width: 10, height: 10, borderRadius: 5 },
  lejantYazi: { flex: 1, fontSize: 12, color: colors.gray },
  parca: { gap: 5 },
  parcaUst: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  parcaAd: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  parcaYuzde: { fontSize: 13, fontWeight: '700', color: colors.navy },
  cubuk: { height: 6, borderRadius: 3, backgroundColor: colors.light, overflow: 'hidden' },
  cubukDolu: { height: 6, borderRadius: 3 },
  parcaAciklama: { fontSize: 12, color: colors.gray, lineHeight: 17 },
  birincil: { flexDirection: 'row', gap: 8, backgroundColor: colors.navy, borderRadius: 14, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  birincilYazi: { color: colors.white, fontWeight: '700', fontSize: 15 },
  ikincil: { flexDirection: 'row', gap: 8, backgroundColor: colors.redLight, borderRadius: 14, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  ikincilYazi: { color: colors.red, fontWeight: '700', fontSize: 15 },
  not: { fontSize: 12, color: colors.gray, lineHeight: 17, textAlign: 'center' },
});
