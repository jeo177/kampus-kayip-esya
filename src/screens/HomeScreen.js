import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, golge, kart, TUR } from '../theme';
import Baslik from '../components/Baslik';
import EslesmeKarti, { IlanFoto, tarihSaat } from '../components/EslesmeKarti';
import { binaAdi, KAMPUS } from '../data/sabitler';
import { useTeslimSayisi } from '../data/teslimSayaci';

function Sayac({ ikon, sayi, ad, onPress }) {
  return (
    <Pressable style={styles.sayac} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${sayi} ${ad}`}>
      <Ionicons name={ikon} size={18} color={colors.amber} />
      <Text style={styles.sayacSayi}>{sayi}</Text>
      <Text style={styles.sayacAd}>{ad}</Text>
    </Pressable>
  );
}

function Bolum({ baslik, link, onLink }) {
  return (
    <View style={styles.bolum}>
      <Text style={styles.bolumBaslik}>{baslik}</Text>
      {link ? (
        <Pressable onPress={onLink} hitSlop={8} accessibilityRole="button">
          <Text style={styles.bolumLink}>{link}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const ADIMLAR = [
  { ikon: 'create-outline', metin: 'Kaybettiğin ya da bulduğun eşyayı birkaç kelimeyle yaz.' },
  { ikon: 'git-compare-outline', metin: 'Sistem açıklama, bina ve ilan tarihine göre benzer ilanları bulur.' },
  { ikon: 'chatbubbles-outline', metin: 'Eşleşmeyi onayla, mesajlaş ve güvenlik masasında buluş.' },
];

// Ana sayfa: özet sayılar, iki ana eylem, en iyi eşleşmeler ve son ilanlar.
export default function HomeScreen({ ilanlar, tumOneriler, okunmamisToplam, onSelect, onDetay, onSekme, cevrimici, bildirim }) {
  const aktifler = ilanlar.filter((i) => (i.durum ?? 'aktif') === 'aktif');
  const bekleyen = aktifler.filter((i) => i.senkron === 'bekliyor').length;
  const teslimSayisi = useTeslimSayisi(ilanlar.length - aktifler.length); // kendi teslimim olunca yeniden sorulur

  return (
    <View style={styles.container}>
      <Baslik baslik="Merhaba" alt={`${KAMPUS.ad} · bugün kampüste ne oldu?`}>
        <View style={styles.sayaclar}>
          <Sayac ikon="albums" sayi={aktifler.length} ad="Aktif ilan" onPress={() => onSekme('ilanlarim')} />
          <Sayac ikon="git-compare" sayi={tumOneriler.length} ad="Eşleşme" onPress={() => onSekme('ilanlarim')} />
          <Sayac ikon="chatbubbles" sayi={okunmamisToplam} ad="Yeni mesaj" onPress={() => onSekme('mesajlar')} />
        </View>
      </Baslik>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {teslimSayisi != null ? (
          <View style={styles.teslimSayac}>
            <Ionicons name="ribbon" size={20} color={colors.greenDark} />
            <Text style={styles.teslimSayacYazi}>
              {teslimSayisi > 0
                ? <>Bu dönem <Text style={{ fontWeight: '800' }}>{teslimSayisi} eşya</Text> sahibine ulaştı.</>
                : 'Bu dönem henüz teslim yok. Eşyayı sahibine ulaştıran ilk kişi sen ol.'}
            </Text>
          </View>
        ) : null}
        {!cevrimici || bekleyen > 0 ? (
          <View style={styles.banner}>
            <Ionicons name={cevrimici ? 'cloud-upload-outline' : 'cloud-offline-outline'} size={18} color={colors.amberDark} />
            <Text style={styles.bannerYazi}>
              {!cevrimici ? 'Çevrimdışısın. ' : ''}
              {bekleyen > 0 ? `${bekleyen} ilan gönderilmeyi bekliyor.` : 'Yeni ilanlar telefona kaydedilir.'}
            </Text>
          </View>
        ) : null}
        {bildirim ? (
          <View style={styles.bildirim}>
            <Ionicons name="checkmark-circle" size={18} color={colors.greenDark} />
            <Text style={styles.bildirimYazi}>{bildirim}</Text>
          </View>
        ) : null}

        <View style={styles.row}>
          {['kayip', 'bulundu'].map((tur) => {
            const kayip = tur === 'kayip';
            return (
              <Pressable
                key={tur}
                style={({ pressed }) => [styles.eylem, { backgroundColor: kayip ? colors.amber : colors.green }, pressed && { opacity: 0.9 }]}
                onPress={() => onSelect(tur)}
                accessibilityRole="button"
              >
                <View style={styles.eylemIkon}>
                  <Ionicons name={kayip ? 'search' : 'camera'} size={22} color={kayip ? colors.amberDark : colors.greenDark} />
                </View>
                <Text style={styles.eylemBaslik}>{kayip ? 'Kaybettim' : 'Buldum'}</Text>
                <Text style={styles.eylemMetin}>{kayip ? 'Eşyanı anlat, biz arayalım' : 'Fotoğrafla, sahibine ulaşsın'}</Text>
              </Pressable>
            );
          })}
        </View>

        {tumOneriler.length > 0 ? (
          <>
            <Bolum baslik="Sana uygun eşleşmeler" link={tumOneriler.length > 2 ? 'Tümü' : null} onLink={() => onSekme('ilanlarim')} />
            {tumOneriler.slice(0, 2).map((o) => (
              <EslesmeKarti key={o.anahtar} oneri={o} onPress={() => onDetay(o)} />
            ))}
          </>
        ) : null}

        {aktifler.length === 0 ? (
          <View style={styles.nasil}>
            <Text style={styles.nasilBaslik}>Nasıl çalışır?</Text>
            {ADIMLAR.map((a, i) => (
              <View key={a.ikon} style={styles.adim}>
                <View style={styles.adimNo}><Text style={styles.adimNoYazi}>{i + 1}</Text></View>
                <Ionicons name={a.ikon} size={18} color={colors.navy} />
                <Text style={styles.adimMetin}>{a.metin}</Text>
              </View>
            ))}
          </View>
        ) : (
          <>
            <Bolum baslik="Son ilanların" link="Tümü" onLink={() => onSekme('ilanlarim')} />
            {aktifler.slice(0, 3).map((e) => {
              const t = TUR[e.tur] ?? TUR.kayip;
              return (
                <Pressable key={e.id} style={styles.ilan} onPress={() => onSekme('ilanlarim')} accessibilityRole="button">
                  <IlanFoto ilan={e} boyut={46} yaricap={12} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.ilanBaslik} numberOfLines={1}>{e.aciklama}</Text>
                    <Text style={styles.ilanMeta} numberOfLines={1}>
                      <Text style={{ color: t.renk, fontWeight: '700' }}>{t.ad}</Text> · {binaAdi(e.binaId)} · {tarihSaat(e.olusturma)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.grayLight} />
                </Pressable>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  teslimSayac: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.greenLight, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12 },
  teslimSayacYazi: { flex: 1, color: colors.greenDark, fontSize: 13, fontWeight: '600' },
  container: { flex: 1, backgroundColor: colors.bg },
  sayaclar: { flexDirection: 'row', gap: 10 },
  sayac: { flex: 1, backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12, gap: 2 },
  sayacSayi: { fontSize: 20, fontWeight: '800', color: colors.white },
  sayacAd: { fontSize: 11, color: colors.subtitle, fontWeight: '500' },
  body: { padding: 20, gap: 12, paddingBottom: 28 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.amberLight, padding: 12, borderRadius: 14 },
  bannerYazi: { fontSize: 13, fontWeight: '500', color: colors.amberDark, flex: 1 },
  bildirim: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.greenLight, padding: 12, borderRadius: 14 },
  bildirimYazi: { fontSize: 13, color: colors.greenDark, flex: 1, fontWeight: '500' },
  row: { flexDirection: 'row', gap: 12 },
  eylem: { flex: 1, borderRadius: 20, padding: 16, minHeight: 138, gap: 6, ...golge },
  eylemIkon: { width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  eylemBaslik: { fontSize: 18, fontWeight: '800', color: colors.white },
  eylemMetin: { fontSize: 12, color: colors.white, opacity: 0.95, lineHeight: 16 },
  bolum: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  bolumBaslik: { fontSize: 16, fontWeight: '700', color: colors.text },
  bolumLink: { fontSize: 13, fontWeight: '700', color: colors.navy },
  nasil: { ...kart, gap: 12, marginTop: 4 },
  nasilBaslik: { fontSize: 16, fontWeight: '700', color: colors.text },
  adim: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  adimNo: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  adimNoYazi: { color: colors.white, fontSize: 12, fontWeight: '700' },
  adimMetin: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 18 },
  ilan: { ...kart, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  ilanBaslik: { fontSize: 14, fontWeight: '600', color: colors.text },
  ilanMeta: { fontSize: 12, color: colors.gray },
});
