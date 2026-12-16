import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { colors, kart } from '../theme';
import Baslik from '../components/Baslik';
import { ilanlarEkle, ilanlariGetir, ilanSil } from '../data/ilanRepository';
import { ornekIlanlariUret } from '../data/ornekIlanlar';
import { hataMesaji, hesabiSunucudanSil, sunucuHazirMi } from '../data/api';
import { engeliKaldir, guvenlikVerileriniSil } from '../data/guvenlik';
import { uzakVerileriSil } from '../data/uzakDepo';
import { eslesmeVerileriniSil } from '../eslestirme/eslestirmeDeposu';
import { esitlemeDurmusken, sonMesajZamaniniSil, sunucuyuYenile } from '../data/senkron';
import { GIZLILIK_URL, KAMPUS, KOSULLAR_URL } from '../data/sabitler';
import { bildirimDurumu, bildirimIzniIste } from '../bildirim/bildirimler';
import { anlikBildirimKaydiniSil } from '../bildirim/anlik';
import { uyeliginiUnut } from '../data/giris';

const BILDIRIM_YAZI = {
  acik: 'Açık · yeni eşleşme, mesaj ve teslimde haber verilir',
  kapali: 'Kapalı · açmak için dokun',
  reddedildi: 'Kapalı · telefon ayarlarından açılabilir, dokun',
};

function Satir({ ikon, renk = colors.navy, baslik, alt, sag, onPress, tehlike }) {
  const icerik = (
    <View style={styles.satir}>
      <View style={[styles.satirIkon, { backgroundColor: tehlike ? colors.redLight : colors.navySoft }]}>
        <Ionicons name={ikon} size={18} color={tehlike ? colors.red : renk} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.satirBaslik, tehlike && { color: colors.red }]}>{baslik}</Text>
        {alt ? <Text style={styles.satirAlt}>{alt}</Text> : null}
      </View>
      {sag ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.grayLight} /> : null)}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => pressed && { opacity: 0.7 }}>{icerik}</Pressable>
  ) : icerik;
}

export default function ProfilScreen({ ilanlar, engeller = [] }) {
  const [mesaj, setMesaj] = useState(null);
  const [silOnay, setSilOnay] = useState(false);
  const [siliniyor, setSiliniyor] = useState(false);
  const [esitleniyor, setEsitleniyor] = useState(false);
  const [bildirim, setBildirim] = useState(null);

  // Kullanıcı telefon ayarlarından izni değiştirip döndüğünde durum güncellensin.
  useEffect(() => {
    bildirimDurumu().then(setBildirim);
    const abonelik = AppState.addEventListener('change', (d) => d === 'active' && bildirimDurumu().then(setBildirim));
    return () => abonelik.remove();
  }, []);

  const benim = ilanlar.filter((i) => (i.sahip ?? 'ben') === 'ben');
  const aktif = benim.filter((i) => (i.durum ?? 'aktif') === 'aktif').length;
  const teslim = benim.filter((i) => i.durum === 'teslim-edildi').length;
  const ornekSayisi = ilanlar.filter((i) => i.sahip === 'ornek').length;
  const kampus = ilanlar.filter((i) => i.sahip === 'uzak').length;
  const sunucu = sunucuHazirMi();

  async function esitle() {
    setEsitleniyor(true);
    const s = await sunucuyuYenile();
    setEsitleniyor(false);
    const hata = s.ilan?.hata ?? s.hata;
    setMesaj(hata ? hataMesaji(hata, s.durum) : `Eşitlendi. Kampüste ${s.uzakIlan ?? 0} aktif ilan var${s.yeniMesaj ? `, ${s.yeniMesaj} yeni mesajın var` : ''}.`);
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
  // Önce sunucu: orada silinemezse telefondaki kayıt da durur ki kullanıcı yeniden deneyebilsin.
  async function hepsiniSil() {
    if (siliniyor) return;
    setSiliniyor(true);
    try {
      await esitlemeDurmusken(async () => {
        if (sunucu) await hesabiSunucudanSil();
        for (const i of await ilanlariGetir()) await ilanSil(i.id);
        await eslesmeVerileriniSil();
        await uzakVerileriSil();
        await guvenlikVerileriniSil();
        await sonMesajZamaniniSil();
        await uyeliginiUnut(); // yeni anonim hesap kampüs kodunu yeniden girmeli
        await anlikBildirimKaydiniSil();
      });
      setMesaj('Hesabın ve tüm verilerin silindi.');
    } catch (e) {
      setMesaj(`Silinemedi. ${e.kod === 'ag' ? 'İnternet bağlantını kontrol edip tekrar dene.' : 'Biraz sonra tekrar dene.'}`);
    } finally {
      setSiliniyor(false);
      setSilOnay(false);
    }
  }

  return (
    <View style={styles.container}>
      <Baslik baslik="Profil" alt="Hesabın ve uygulama ayarları" />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.kullanici}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={28} color={colors.navy} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.ad}>Anonim kullanıcı</Text>
            <Text style={styles.altYazi}>{KAMPUS.ad} · {KAMPUS.yerleske}</Text>
            <Text style={styles.altYazi}>Şifre gerekmez. Telefon numaran ve adın kimseyle paylaşılmaz.</Text>
          </View>
        </View>

        <View style={styles.istatistikler}>
          {[[aktif, 'Aktif ilan'], [teslim, 'Teslim edilen'], [kampus, 'Kampüste ilan']].map(([sayi, ad]) => (
            <View key={ad} style={styles.istatistik}>
              <Text style={styles.istatistikSayi}>{sayi}</Text>
              <Text style={styles.istatistikAd}>{ad}</Text>
            </View>
          ))}
        </View>

        {mesaj ? (
          <View style={styles.mesaj}>
            <Ionicons name="information-circle" size={18} color={colors.navy} />
            <Text style={styles.mesajYazi}>{mesaj}</Text>
          </View>
        ) : null}

        <Text style={styles.bolum}>Bağlantı</Text>
        <View style={styles.grup}>
          <Satir
            ikon={sunucu ? 'cloud-done-outline' : 'cloud-offline-outline'}
            baslik="Sunucu"
            alt={sunucu ? 'Bağlı · ilanlar ve mesajlar 10 sn\'de bir eşitlenir' : 'Bağlı değil · ilanlar telefonda tutulur'}
          />
          {sunucu ? (
            <>
              <View style={styles.ayirici} />
              <Satir ikon="sync-outline" baslik="Şimdi eşitle" alt="Yeni ilan ve mesajları hemen getir" onPress={esitleniyor ? undefined : esitle} sag={esitleniyor ? <ActivityIndicator color={colors.navy} /> : undefined} />
            </>
          ) : null}
        </View>

        {bildirim && bildirim !== 'desteklenmiyor' ? (
          <>
            <Text style={styles.bolum}>Bildirimler</Text>
            <View style={styles.grup}>
              <Satir
                ikon={bildirim === 'acik' ? 'notifications-outline' : 'notifications-off-outline'}
                baslik="Eşleşme ve mesaj bildirimleri"
                alt={BILDIRIM_YAZI[bildirim]}
                onPress={bildirim === 'acik' ? undefined : () => bildirimIzniIste().then(setBildirim)}
              />
            </View>
          </>
        ) : null}

        <Text style={styles.bolum}>Deneme</Text>
        <View style={styles.grup}>
          <Satir
            ikon="flask-outline"
            baslik={ornekSayisi ? `Örnek ilanları kaldır (${ornekSayisi})` : 'Örnek ilanları yükle'}
            alt="Eşleştirmeyi tek telefonda denemek için 8 örnek ilan. Ekranda “Örnek ilan” etiketiyle görünür."
            onPress={ornekSayisi ? ornekKaldir : ornekYukle}
          />
        </View>

        {engeller.length ? (
          <>
            <Text style={styles.bolum}>Engellenen kişiler</Text>
            <View style={styles.grup}>
              {engeller.map((e) => (
                <Satir
                  key={e.id}
                  ikon="ban-outline"
                  baslik={e.etiket}
                  alt="Bu ilanın sahibi"
                  sag={<Pressable onPress={() => engeliKaldir(e.id).then(sunucuyuYenile)} hitSlop={8} accessibilityRole="button"><Text style={styles.kaldir}>Engeli kaldır</Text></Pressable>}
                />
              ))}
            </View>
          </>
        ) : null}

        <Text style={styles.bolum}>Hakkında</Text>
        <View style={styles.grup}>
          <Satir ikon="school-outline" baslik="Kapsam" alt={`Uygulama yalnızca ${KAMPUS.ad} yerleşkesi için hazırlandı; bina listesi ve eşleştirme bu yerleşkeye göre çalışır.`} />
          <View style={styles.ayirici} />
          <Satir ikon="shield-checkmark-outline" baslik="Gizlilik" alt="Eşleştirmede yalnızca açıklama, bina, zaman ve kategori kullanılır. İlanın ve fotoğrafın diğer kullanıcılara açıktır." />
          <View style={styles.ayirici} />
          <Satir ikon="document-text-outline" baslik="Gizlilik politikası" onPress={() => Linking.openURL(GIZLILIK_URL)} />
          <View style={styles.ayirici} />
          <Satir ikon="reader-outline" baslik="Kullanım koşulları" onPress={() => Linking.openURL(KOSULLAR_URL)} />
          <View style={styles.ayirici} />
          <Satir ikon="information-circle-outline" baslik="Sürüm" sag={<Text style={styles.surum}>{Constants.expoConfig?.version ?? '-'}</Text>} />
        </View>

        <Text style={styles.bolum}>Veriler</Text>
        {silOnay ? (
          <View style={styles.onay}>
            <Text style={styles.onayYazi}>Hesabın, ilanların, fotoğrafların ve mesajların telefondan ve sunucudan silinecek. Bu işlem geri alınamaz.</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable style={[styles.kucuk, { backgroundColor: colors.white }]} onPress={() => setSilOnay(false)} accessibilityRole="button"><Text style={[styles.kucukYazi, { color: colors.gray }]}>Vazgeç</Text></Pressable>
              <Pressable style={[styles.kucuk, { backgroundColor: colors.red }]} onPress={hepsiniSil} accessibilityRole="button">{siliniyor ? <ActivityIndicator color={colors.white} /> : <Text style={styles.kucukYazi}>Evet, sil</Text>}</Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.grup}>
            <Satir ikon="trash-outline" baslik="Hesabımı ve verilerimi sil" alt="Telefondan ve sunucudan kalıcı olarak silinir" onPress={() => setSilOnay(true)} tehlike />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 12, paddingBottom: 32 },
  kullanici: { ...kart, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.navySoft, alignItems: 'center', justifyContent: 'center' },
  ad: { fontSize: 17, fontWeight: '700', color: colors.text },
  altYazi: { fontSize: 12, color: colors.gray, marginTop: 2, lineHeight: 17 },
  istatistikler: { flexDirection: 'row', gap: 10 },
  istatistik: { ...kart, flex: 1, alignItems: 'center', paddingVertical: 14, gap: 2 },
  istatistikSayi: { fontSize: 22, fontWeight: '800', color: colors.navy },
  istatistikAd: { fontSize: 11, color: colors.gray, fontWeight: '600', textAlign: 'center' },
  mesaj: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.navySoft, padding: 12, borderRadius: 14 },
  mesajYazi: { fontSize: 13, color: colors.navy, flex: 1, fontWeight: '500' },
  bolum: { fontSize: 13, fontWeight: '700', color: colors.gray, marginTop: 8, marginLeft: 4, letterSpacing: 0.2 },
  grup: { ...kart, paddingVertical: 4 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  satirIkon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  satirBaslik: { fontSize: 15, fontWeight: '600', color: colors.text },
  satirAlt: { fontSize: 12, color: colors.gray, marginTop: 2, lineHeight: 17 },
  ayirici: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginLeft: 48 },
  kaldir: { fontSize: 13, fontWeight: '700', color: colors.navy },
  surum: { fontSize: 14, fontWeight: '700', color: colors.gray },
  onay: { backgroundColor: colors.redLight, borderRadius: 16, padding: 14, gap: 12 },
  onayYazi: { color: '#991B1B', fontSize: 13, fontWeight: '500', lineHeight: 18 },
  kucuk: { flex: 1, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  kucukYazi: { color: colors.white, fontWeight: '700' },
});
