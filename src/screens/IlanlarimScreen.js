import { useEffect, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { ilanlariDinle, ilanlariGetir, ilanSil } from '../data/ilanRepository';
import { kuyruguIsle } from '../data/senkron';
import { binaAdi } from '../data/sabitler';

function zamanYazi(ms) {
  const dk = Math.round((Date.now() - ms) / 60000);
  if (dk < 1) return 'az önce';
  if (dk < 60) return `${dk} dk önce`;
  if (dk < 1440) return `${Math.round(dk / 60)} saat önce`;
  return `${Math.round(dk / 1440)} gün önce`;
}

function DurumCipi({ ilan }) {
  const [yazi, bg, fg] =
    ilan.senkron === 'bekliyor'
      ? ['Gönderilmeyi bekliyor', '#FEE2E2', '#B91C1C']
      : ilan.durum === 'eslesti'
        ? ['Olası eşleşme var', colors.amberLight, '#92400E']
        : ['Eşleşme aranıyor', colors.light, colors.gray];
  return <Text style={[styles.cip, { backgroundColor: bg, color: fg }]}>{yazi}</Text>;
}

export default function IlanlarimScreen({ cevrimici, bildirim }) {
  const [ilanlar, setIlanlar] = useState([]);
  const [mesaj, setMesaj] = useState(null);

  useEffect(() => {
    ilanlariGetir().then(setIlanlar);
    return ilanlariDinle(setIlanlar);
  }, []);

  const bekleyen = ilanlar.filter((i) => i.senkron === 'bekliyor').length;

  async function simdiGonder() {
    const sonuc = await kuyruguIsle();
    if (sonuc.hata === 'cevrimdisi') setMesaj('İnternet yok. Bağlantı gelince otomatik gönderilecek.');
    else if (sonuc.hata === 'sunucu-yok') setMesaj('Sunucu henüz bağlı değil, ilanlar telefonda güvende.');
    else if (sonuc.hata) setMesaj(`Gönderilemedi: ${sonuc.hata}`);
    else setMesaj(`${sonuc.gonderilen} ilan gönderildi.`);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>İlanlarım</Text>
        <Text style={styles.headerSub}>Kaybettiğin ve bulduğun eşyalar</Text>
      </View>

      {!cevrimici || bekleyen > 0 ? (
        <View style={styles.banner}>
          <Text style={styles.bannerYazi}>
            {!cevrimici ? 'Çevrimdışısın · ' : ''}
            {bekleyen} ilan gönderilmeyi bekliyor
          </Text>
          {bekleyen > 0 ? (
            <Pressable onPress={simdiGonder}><Text style={styles.bannerLink}>Şimdi dene</Text></Pressable>
          ) : null}
        </View>
      ) : null}
      {bildirim && !mesaj ? <Text style={styles.bildirim}>{bildirim}</Text> : null}
      {mesaj ? <Text style={styles.mesaj}>{mesaj}</Text> : null}

      <FlatList
        data={ilanlar}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.liste}
        ListEmptyComponent={<Text style={styles.bos}>Henüz ilanın yok. Ana sayfadan "Kaybettim" ya da "Buldum" ile başla.</Text>}
        renderItem={({ item }) => (
          <View style={styles.kart}>
            {item.fotoUri ? <Image source={{ uri: item.fotoUri }} style={styles.resim} /> : <View style={styles.resim} />}
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.baslik} numberOfLines={2}>{item.aciklama}</Text>
              <Text style={styles.meta}>
                {item.tur === 'kayip' ? 'Kaybettim' : 'Buldum'} · {binaAdi(item.binaId)} · {zamanYazi(item.olusturma)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <DurumCipi ilan={item} />
                <Pressable onPress={() => ilanSil(item.id)} accessibilityLabel="İlanı sil">
                  <Text style={styles.sil}>Sil</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { backgroundColor: colors.navy, paddingTop: 52, paddingBottom: 16, paddingHorizontal: 20 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.white },
  headerSub: { fontSize: 13, color: colors.subtitle, marginTop: 4 },
  banner: { margin: 20, marginBottom: 0, padding: 12, borderRadius: 10, backgroundColor: colors.amberLight, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bannerYazi: { fontSize: 12, fontWeight: '500', color: '#92400E', flex: 1 },
  bannerLink: { fontSize: 12, fontWeight: '700', color: colors.navy },
  mesaj: { marginHorizontal: 20, marginTop: 8, fontSize: 12, color: colors.gray },
  bildirim: { marginHorizontal: 20, marginTop: 8, fontSize: 13, color: '#166534', backgroundColor: '#DCFCE7', padding: 10, borderRadius: 10 },
  liste: { padding: 20, gap: 12 },
  bos: { textAlign: 'center', color: colors.gray, marginTop: 40, lineHeight: 20 },
  kart: { flexDirection: 'row', gap: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 12 },
  resim: { width: 56, height: 56, borderRadius: 10, backgroundColor: colors.light },
  baslik: { fontSize: 14, fontWeight: '600', color: colors.text },
  meta: { fontSize: 12, color: colors.gray },
  cip: { fontSize: 11, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden', alignSelf: 'flex-start' },
  sil: { fontSize: 12, color: '#DC2626', fontWeight: '600' },
});
