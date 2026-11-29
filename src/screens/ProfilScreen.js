import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { colors } from '../theme';
import Baslik from '../components/Baslik';
import { ilanlarEkle, ilanlariGetir, ilanSil } from '../data/ilanRepository';
import { ornekIlanlariUret } from '../data/ornekIlanlar';
import { sunucuHazirMi } from '../data/api';
import { eslesmeVerileriniSil } from '../eslestirme/eslestirmeDeposu';
import { sonMesajZamaniniSil, sunucuyuYenile } from '../data/senkron';
import { hataMesaji } from '../data/api';

export default function ProfilScreen({ ilanlar }) {
  const [mesaj, setMesaj] = useState(null);
  const [silOnay, setSilOnay] = useState(false);
  const [esitleniyor, setEsitleniyor] = useState(false);
  const ornekSayisi = ilanlar.filter((i) => i.sahip === 'ornek').length;
  const uzakSayisi = ilanlar.filter((i) => i.sahip === 'uzak').length;
  const benimSayim = ilanlar.length - ornekSayisi - uzakSayisi;

  async function esitle() {
    setEsitleniyor(true);
    const s = await sunucuyuYenile();
    setEsitleniyor(false);
    setMesaj(s.hata ? hataMesaji(s.hata, s.durum) : `Eşitlendi: ${s.ilan.gonderilen} ilan gönderildi, kampüste ${s.uzakIlan} ilan var${s.yeniMesaj ? `, ${s.yeniMesaj} yeni mesaj` : ''}.`);
  }

  async function ornekYukle() {
    await ilanlarEkle(ornekIlanlariUret());
    setMesaj('Örnek ilanlar eklendi. İlanlarım ekranında olası eşleşmelere bak.');
  }
  async function ornekKaldir() {
    const l = await ilanlariGetir();
    for (const i of l.filter((x) => x.sahip === 'ornek')) await ilanSil(i.id);
    setMesaj('Örnek ilanlar kaldırıldı.');
  }
  async function hepsiniSil() {
    const l = await ilanlariGetir();
    for (const i of l) await ilanSil(i.id);
    await eslesmeVerileriniSil();
    await sonMesajZamaniniSil();
    setSilOnay(false);
    setMesaj('Tüm veriler silindi.');
  }

  return (
    <View style={styles.container}>
      <Baslik baslik="Profil" alt="Ayarlar ve test araçları" />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.kart}>
          <Satir etiket="İlanlarım" deger={String(benimSayim)} />
          <Satir etiket="Kampüsteki diğer ilanlar" deger={String(uzakSayisi)} />
          <Satir etiket="Sunucu" deger={sunucuHazirMi() ? 'Ayarlı' : 'Bağlı değil (ilanlar telefonda)'} />
          <Satir etiket="Sürüm" deger={Constants.expoConfig?.version ?? '-'} />
        </View>

        {sunucuHazirMi() ? (
          <Pressable style={[styles.ikincil, esitleniyor && { opacity: 0.5 }]} onPress={esitle} disabled={esitleniyor}>
            <Text style={styles.ikincilYazi}>{esitleniyor ? 'Eşitleniyor…' : 'Sunucuyla şimdi eşitle'}</Text>
          </Pressable>
        ) : null}

        <Text style={styles.bolum}>Test: örnek ilanlar</Text>
        <Text style={styles.aciklama}>
          Eşleştirmeyi tek telefonda denemek için kampüsteki diğer kullanıcıları taklit eden {8} örnek ilan eklenir. Bunlar "Örnek ilan" etiketiyle görünür.
        </Text>
        {ornekSayisi === 0 ? (
          <Pressable style={styles.birincil} onPress={ornekYukle}><Text style={styles.birincilYazi}>Örnek ilanları yükle</Text></Pressable>
        ) : (
          <Pressable style={styles.ikincil} onPress={ornekKaldir}><Text style={styles.ikincilYazi}>Örnek ilanları kaldır ({ornekSayisi})</Text></Pressable>
        )}

        <Text style={styles.bolum}>Veriler</Text>
        {silOnay ? (
          <View style={styles.onay}>
            <Text style={styles.onayYazi}>Tüm ilanlar, kararlar ve mesajlar silinecek. Bu geri alınamaz.</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable style={[styles.kucuk, { backgroundColor: '#DC2626' }]} onPress={hepsiniSil}><Text style={styles.kucukYazi}>Evet, sil</Text></Pressable>
              <Pressable style={[styles.kucuk, { backgroundColor: colors.gray }]} onPress={() => setSilOnay(false)}><Text style={styles.kucukYazi}>Vazgeç</Text></Pressable>
            </View>
          </View>
        ) : (
          <Pressable style={styles.tehlike} onPress={() => setSilOnay(true)}><Text style={styles.tehlikeYazi}>Tüm verileri sil</Text></Pressable>
        )}
        {mesaj ? <Text style={styles.mesaj}>{mesaj}</Text> : null}
      </ScrollView>
    </View>
  );
}

function Satir({ etiket, deger }) {
  return (
    <View style={styles.satir}>
      <Text style={styles.satirEtiket}>{etiket}</Text>
      <Text style={styles.satirDeger}>{deger}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 12 },
  kart: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14, gap: 10 },
  satir: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  satirEtiket: { color: colors.gray, fontSize: 13 },
  satirDeger: { color: colors.text, fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  bolum: { fontSize: 15, fontWeight: '600', color: colors.text, marginTop: 8 },
  aciklama: { fontSize: 12, color: colors.gray, lineHeight: 18 },
  birincil: { backgroundColor: colors.navy, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  birincilYazi: { color: colors.white, fontWeight: '600' },
  ikincil: { borderWidth: 1.5, borderColor: colors.navy, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  ikincilYazi: { color: colors.navy, fontWeight: '600' },
  tehlike: { borderWidth: 1.5, borderColor: '#DC2626', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  tehlikeYazi: { color: '#DC2626', fontWeight: '600' },
  onay: { backgroundColor: '#FEE2E2', borderRadius: 12, padding: 12, gap: 10 },
  onayYazi: { color: '#991B1B', fontSize: 13 },
  kucuk: { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  kucukYazi: { color: colors.white, fontWeight: '600' },
  mesaj: { fontSize: 13, color: '#166534', backgroundColor: '#DCFCE7', padding: 10, borderRadius: 10 },
});
