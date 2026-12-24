import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, kart, TUR } from '../theme';
import Baslik from '../components/Baslik';
import BosDurum from '../components/BosDurum';
import { IlanFoto, tarihSaat, zamanYazi } from '../components/EslesmeKarti';
import { ilanSil, ilanTeslimEt } from '../data/ilanRepository';
import { simdiDene, sunucuyuYenile } from '../data/senkron';
import { hataMesaji } from '../data/api';
import { binaAdi } from '../data/sabitler';

function Cip({ ikon, yazi, renk, zemin, onPress }) {
  const icerik = (
    <View style={[styles.cip, { backgroundColor: zemin }]}>
      <Ionicons name={ikon} size={12} color={renk} />
      <Text style={[styles.cipYazi, { color: renk }]}>{yazi}</Text>
    </View>
  );
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button">{icerik}</Pressable> : icerik;
}

// Senkron durumu ve eşleşme durumu birbirinden bağımsız: eşleştirme telefonda da çalıştığı için
// ilan gönderilmeyi beklerken de olası eşleşmeler gösterilir.
function DurumCipleri({ ilan, oneriSayisi, onayliSayisi, onPress }) {
  if (ilan.durum === 'teslim-edildi') {
    return <Cip ikon="checkmark-done" yazi={`Teslim edildi · ${zamanYazi(ilan.teslimZamani ?? ilan.olusturma)}`} renk={colors.greenDark} zemin={colors.greenLight} />;
  }
  return (
    <View style={styles.cipler}>
      {ilan.senkron === 'bekliyor' ? (
        <Cip ikon="cloud-upload-outline" yazi={ilan.denemeSayisi ? `Gönderilemedi · ${ilan.denemeSayisi} deneme` : 'Gönderilmeyi bekliyor'} renk={colors.red} zemin={colors.redLight} />
      ) : null}
      {ilan.senkron === 'reddedildi' ? <Cip ikon="alert-circle-outline" yazi="Sunucu kabul etmedi" renk={colors.red} zemin={colors.redLight} /> : null}
      {oneriSayisi > 0 ? <Cip ikon="git-compare" yazi={`${oneriSayisi} olası eşleşme`} renk={colors.amberDark} zemin={colors.amberLight} onPress={onPress} /> : null}
      {onayliSayisi > 0 ? <Cip ikon="chatbubbles-outline" yazi="Mesajlaşılıyor" renk={colors.greenDark} zemin={colors.greenLight} /> : null}
      {oneriSayisi === 0 && onayliSayisi === 0 && ilan.senkron !== 'bekliyor' ? (
        <Cip ikon="time-outline" yazi="Eşleşme aranıyor" renk={colors.gray} zemin={colors.light} />
      ) : null}
    </View>
  );
}

export default function IlanlarimScreen({ ilanlar, oneriler, cevrimici, bildirim, onEslesmeler, onYeni }) {
  const [sekme, setSekme] = useState('aktif');
  const [mesaj, setMesaj] = useState(null);
  const [onay, setOnay] = useState(null); // { id, islem: 'sil' | 'teslim' }

  const aktifler = ilanlar.filter((i) => (i.durum ?? 'aktif') === 'aktif');
  const teslimler = ilanlar.filter((i) => i.durum === 'teslim-edildi');
  const liste = sekme === 'aktif' ? aktifler : teslimler;
  const bekleyen = aktifler.filter((i) => i.senkron === 'bekliyor' || i.senkron === 'reddedildi').length;
  const sayilar = (id) => {
    const l = oneriler[id] ?? [];
    return { oneri: l.filter((o) => o.karar !== 'onaylandi').length, onayli: l.filter((o) => o.karar === 'onaylandi').length };
  };

  async function simdiGonder() {
    setMesaj('Gönderiliyor…');
    const s = await simdiDene();
    const hata = s.ilan?.hata ?? s.hata;
    const gonderilen = s.ilan?.gonderilen ?? 0;
    if (hata) setMesaj((gonderilen ? `${gonderilen} ilan gönderildi. ` : '') + hataMesaji(hata, s.ilan?.durum ?? s.durum));
    else setMesaj(gonderilen ? `${gonderilen} ilan gönderildi.` : 'Her şey güncel.');
  }

  async function onayla() {
    if (!onay) return;
    const { id, islem } = onay;
    setOnay(null);
    try {
      if (islem === 'sil') await ilanSil(id);
      else {
        await ilanTeslimEt(id);
        setMesaj('İlan yayından kaldırıldı ve "Teslim edilen" sekmesine taşındı.');
      }
      sunucuyuYenile();
    } catch {
      setMesaj('İşlem tamamlanamadı. Tekrar dene.');
    }
  }

  return (
    <View style={styles.container}>
      <Baslik
        baslik="İlanlarım"
        alt="Kaybettiğin ve bulduğun eşyalar"
        sag={(
          <Pressable style={styles.yeni} onPress={onYeni} accessibilityRole="button" accessibilityLabel="Yeni ilan">
            <Ionicons name="add" size={24} color={colors.navy} />
          </Pressable>
        )}
      >
        <View style={styles.segment}>
          {[['aktif', `Aktif (${aktifler.length})`], ['teslim', `Teslim edilen (${teslimler.length})`]].map(([id, ad]) => (
            <Pressable key={id} style={[styles.segmentBtn, sekme === id && styles.segmentAktif]} onPress={() => setSekme(id)} accessibilityRole="tab" accessibilityState={{ selected: sekme === id }}>
              <Text style={[styles.segmentYazi, sekme === id && styles.segmentYaziAktif]}>{ad}</Text>
            </Pressable>
          ))}
        </View>
      </Baslik>

      <FlatList
        data={liste}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.liste}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={(sekme === 'aktif' && (!cevrimici || bekleyen > 0)) || mesaj || bildirim ? (
          <View style={{ gap: 10 }}>
            {sekme === 'aktif' && (!cevrimici || bekleyen > 0) ? (
              <View style={styles.banner}>
                <Ionicons name={cevrimici ? 'cloud-upload-outline' : 'cloud-offline-outline'} size={18} color={colors.amberDark} />
                <Text style={styles.bannerYazi}>
                  {!cevrimici ? 'Çevrimdışısın. ' : ''}
                  {bekleyen > 0 ? `${bekleyen} ilan gönderilmeyi bekliyor.` : 'Yeni ilanlar telefona kaydedilir.'}
                </Text>
                {bekleyen > 0 ? (
                  <Pressable onPress={simdiGonder} hitSlop={8} accessibilityRole="button"><Text style={styles.bannerLink}>Şimdi dene</Text></Pressable>
                ) : null}
              </View>
            ) : null}
            {mesaj || bildirim ? (
              <View style={styles.bildirim}>
                <Ionicons name="information-circle" size={18} color={colors.navy} />
                <Text style={styles.bildirimYazi}>{mesaj ?? bildirim}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
        ListEmptyComponent={
          sekme === 'aktif' ? (
            <BosDurum ikon="albums-outline" baslik="Henüz aktif ilanın yok" metin="Kaybettiğin ya da bulduğun bir eşya için ilan ver; sistem benzerlerini senin için arasın." buton="İlan ver" onPress={onYeni} />
          ) : (
            <BosDurum ikon="checkmark-done-outline" baslik="Teslim edilen ilan yok" metin="Eşya sahibine ulaştığında ilan buraya taşınır." />
          )
        }
        renderItem={({ item }) => {
          const t = TUR[item.tur] ?? TUR.kayip;
          const { oneri, onayli } = sayilar(item.id);
          const aktif = (item.durum ?? 'aktif') === 'aktif';
          const onayda = onay?.id === item.id;
          return (
            <View style={[styles.kart, !aktif && { opacity: 0.85 }]}>
              <View style={styles.ust}>
                <IlanFoto ilan={item} boyut={60} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={[styles.tur, { backgroundColor: t.zemin }]}>
                    <Ionicons name={t.ikon} size={11} color={t.renk} />
                    <Text style={[styles.turYazi, { color: t.renk }]}>{t.fiil}</Text>
                  </View>
                  <Text style={styles.baslik} numberOfLines={2}>{item.aciklama}</Text>
                  <View style={styles.meta}>
                    <Ionicons name="location-outline" size={13} color={colors.gray} />
                    <Text style={styles.metaYazi} numberOfLines={1}>{binaAdi(item.binaId)} · {tarihSaat(item.olusturma)}</Text>
                  </View>
                </View>
              </View>

              <DurumCipleri ilan={item} oneriSayisi={oneri} onayliSayisi={onayli} onPress={() => onEslesmeler(item)} />
              {aktif && item.senkron !== 'gonderildi' && item.sonHata ? (
                <Text style={styles.hataAyrinti}>{hataMesaji(item.sonHata)}{item.sonHataAyrinti ? ` (${item.sonHataAyrinti})` : ''}</Text>
              ) : null}

              {onayda ? (
                <View style={[styles.onay, { backgroundColor: onay.islem === 'sil' ? colors.redLight : colors.greenLight }]}>
                  <Text style={styles.onayYazi}>
                    {onay.islem === 'sil' ? 'Bu ilan kalıcı olarak silinsin mi?' : 'Eşya sahibine ulaştı mı? İlan yayından kaldırılacak.'}
                  </Text>
                  <View style={styles.onayButonlar}>
                    <Pressable style={styles.vazgec} onPress={() => setOnay(null)} accessibilityRole="button"><Text style={styles.vazgecYazi}>Vazgeç</Text></Pressable>
                    <Pressable style={[styles.evet, { backgroundColor: onay.islem === 'sil' ? colors.red : colors.green }]} onPress={onayla} accessibilityRole="button">
                      <Text style={styles.evetYazi}>{onay.islem === 'sil' ? 'Evet, sil' : 'Evet, teslim edildi'}</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.eylemler}>
                  {aktif ? (
                    <>
                      <Pressable style={styles.eylem} onPress={() => onEslesmeler(item)} accessibilityRole="button">
                        <Ionicons name="git-compare-outline" size={16} color={colors.navy} />
                        <Text style={styles.eylemYazi}>Eşleşmeler{oneri ? ` (${oneri})` : ''}</Text>
                      </Pressable>
                      <Pressable style={styles.eylem} onPress={() => setOnay({ id: item.id, islem: 'teslim' })} accessibilityRole="button">
                        <Ionicons name="checkmark-done-outline" size={16} color={colors.greenDark} />
                        <Text style={[styles.eylemYazi, { color: colors.greenDark }]}>Teslim edildi</Text>
                      </Pressable>
                    </>
                  ) : <View style={{ flex: 1 }} />}
                  <Pressable style={styles.sil} onPress={() => setOnay({ id: item.id, islem: 'sil' })} accessibilityRole="button" accessibilityLabel="İlanı sil" hitSlop={6}>
                    <Ionicons name="trash-outline" size={18} color={colors.red} />
                  </Pressable>
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  yeni: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 14, padding: 4, gap: 4 },
  segmentBtn: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 11 },
  segmentAktif: { backgroundColor: colors.white },
  segmentYazi: { fontSize: 13, fontWeight: '600', color: colors.subtitle },
  segmentYaziAktif: { color: colors.navy, fontWeight: '700' },
  liste: { padding: 20, gap: 12, paddingBottom: 28 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.amberLight, padding: 12, borderRadius: 14 },
  bannerYazi: { fontSize: 13, fontWeight: '500', color: colors.amberDark, flex: 1 },
  bannerLink: { fontSize: 13, fontWeight: '700', color: colors.navy },
  bildirim: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.navySoft, padding: 12, borderRadius: 14 },
  bildirimYazi: { fontSize: 13, color: colors.navy, flex: 1, fontWeight: '500' },
  kart: { ...kart, gap: 12 },
  ust: { flexDirection: 'row', gap: 12 },
  tur: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  turYazi: { fontSize: 11, fontWeight: '700' },
  baslik: { fontSize: 15, fontWeight: '600', color: colors.text, lineHeight: 20 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaYazi: { fontSize: 12, color: colors.gray, flexShrink: 1 },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, alignSelf: 'flex-start' },
  cipYazi: { fontSize: 12, fontWeight: '600' },
  hataAyrinti: { fontSize: 12, color: colors.red, lineHeight: 17 },
  eylemler: { flexDirection: 'row', gap: 8, alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: 10 },
  eylem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.light },
  eylemYazi: { fontSize: 13, fontWeight: '700', color: colors.navy },
  sil: { width: 38, height: 36, borderRadius: 10, backgroundColor: colors.redLight, alignItems: 'center', justifyContent: 'center' },
  onay: { borderRadius: 12, padding: 12, gap: 10 },
  onayYazi: { fontSize: 13, color: colors.text, fontWeight: '500' },
  onayButonlar: { flexDirection: 'row', gap: 8 },
  vazgec: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, backgroundColor: colors.white },
  vazgecYazi: { fontWeight: '700', color: colors.gray, fontSize: 13 },
  evet: { flex: 1.4, alignItems: 'center', paddingVertical: 10, borderRadius: 10 },
  evetYazi: { fontWeight: '700', color: colors.white, fontSize: 13 },
});
