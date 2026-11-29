import { useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import Baslik from '../components/Baslik';
import { zamanYazi } from '../components/EslesmeKarti';
import { ilanSil } from '../data/ilanRepository';
import { sunucuyuYenile } from '../data/senkron';
import { hataMesaji } from '../data/api';
import { binaAdi } from '../data/sabitler';

// Senkron durumu ve eşleşme durumu birbirinden bağımsız: eşleştirme telefonda da çalıştığı için
// ilan gönderilmeyi beklerken de olası eşleşmeler gösterilir.
function DurumCipleri({ ilan, oneriSayisi, onayliSayisi, onPress }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 }}>
      {ilan.senkron === 'bekliyor' ? <Text style={[styles.cip, { backgroundColor: '#FEE2E2', color: '#B91C1C' }]}>{ilan.denemeSayisi ? `Gönderilemedi · ${ilan.denemeSayisi} deneme` : 'Gönderilmeyi bekliyor'}</Text> : null}
      {ilan.senkron === 'reddedildi' ? <Text style={[styles.cip, { backgroundColor: '#FEE2E2', color: '#B91C1C' }]}>Sunucu kabul etmedi</Text> : null}
      {oneriSayisi > 0 ? (
        <Pressable onPress={onPress} accessibilityRole="button">
          <Text style={[styles.cip, { backgroundColor: colors.amberLight, color: '#92400E' }]}>{oneriSayisi} olası eşleşme ›</Text>
        </Pressable>
      ) : null}
      {onayliSayisi > 0 ? <Text style={[styles.cip, { backgroundColor: '#DCFCE7', color: '#166534' }]}>Eşleşme onaylandı</Text> : null}
      {oneriSayisi === 0 && onayliSayisi === 0 ? <Text style={[styles.cip, { backgroundColor: colors.light, color: colors.gray }]}>Eşleşme aranıyor</Text> : null}
    </View>
  );
}

export default function IlanlarimScreen({ ilanlar, oneriler, cevrimici, bildirim, onEslesmeler }) {
  const [mesaj, setMesaj] = useState(null);
  const [silinecek, setSilinecek] = useState(null);
  const bekleyen = ilanlar.filter((i) => i.senkron === 'bekliyor').length;
  const oneriSayisi = (id) => (oneriler[id] ?? []).filter((o) => o.karar !== 'onaylandi').length;

  async function simdiGonder() {
    const s = await sunucuyuYenile();
    const hata = s.ilan?.hata ?? s.hata;
    const gonderilen = s.ilan?.gonderilen ?? 0;
    if (hata) setMesaj((gonderilen ? `${gonderilen} ilan gönderildi. ` : '') + hataMesaji(hata, s.ilan?.durum ?? s.durum));
    else setMesaj(gonderilen ? `${gonderilen} ilan gönderildi.` : 'Gönderilecek ilan yok, eşleşmeler güncellendi.');
  }

  return (
    <View style={styles.container}>
      <Baslik baslik="İlanlarım" alt="Kaybettiğin ve bulduğun eşyalar" />

      {!cevrimici || bekleyen > 0 ? (
        <View style={styles.banner}>
          <Text style={styles.bannerYazi}>
            {!cevrimici ? 'Çevrimdışısın · ' : ''}
            {bekleyen > 0 ? `${bekleyen} ilan gönderilmeyi bekliyor` : 'Yeni ilanlar telefona kaydedilir'}
          </Text>
          {bekleyen > 0 ? <Pressable onPress={simdiGonder}><Text style={styles.bannerLink}>Şimdi dene</Text></Pressable> : null}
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
              {item.senkron !== 'gonderildi' && item.sonHata ? (
                <Text style={styles.hataAyrinti}>
                  {hataMesaji(item.sonHata)}{item.sonHataAyrinti ? ` (${item.sonHataAyrinti})` : ''}
                </Text>
              ) : null}
              {silinecek === item.id ? (
                <View style={styles.onay}>
                  <Text style={styles.onayYazi}>Silinsin mi?</Text>
                  <Pressable onPress={() => { ilanSil(item.id); setSilinecek(null); }}><Text style={styles.sil}>Evet, sil</Text></Pressable>
                  <Pressable onPress={() => setSilinecek(null)}><Text style={styles.vazgec}>Vazgeç</Text></Pressable>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <DurumCipleri
                    ilan={item}
                    oneriSayisi={oneriSayisi(item.id)}
                    onayliSayisi={(oneriler[item.id] ?? []).filter((o) => o.karar === 'onaylandi').length}
                    onPress={() => onEslesmeler(item)}
                  />
                  <Pressable onPress={() => setSilinecek(item.id)} accessibilityLabel="İlanı sil" hitSlop={8}>
                    <Text style={styles.sil}>Sil</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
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
  hataAyrinti: { fontSize: 11, color: '#B91C1C' },
  cip: { fontSize: 11, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden', alignSelf: 'flex-start' },
  sil: { fontSize: 12, color: '#DC2626', fontWeight: '600' },
  vazgec: { fontSize: 12, color: colors.gray, fontWeight: '600' },
  onay: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  onayYazi: { fontSize: 12, color: colors.text },
});
