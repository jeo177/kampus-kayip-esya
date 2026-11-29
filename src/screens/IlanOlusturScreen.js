import { useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../theme';
import Secici from '../components/Secici';
import Baslik from '../components/Baslik';
import { BINALAR, KATEGORILER, ZAMAN_ARALIKLARI } from '../data/sabitler';
import { ilanEkle } from '../data/ilanRepository';
import { sunucuyuYenile } from '../data/senkron';
import { hataMesaji } from '../data/api';

// Çekirdek özellik 1: "Kaybettim" / "Buldum" ilanı oluşturma.
// Kişisel kısıt: fotoğraf kameradan çekilir; ilan önce telefona yazılır (offline kuyruk).
export default function IlanOlusturScreen({ baslangicTur = 'kayip', onKaydedildi, onGeri }) {
  const [tur, setTur] = useState(baslangicTur);
  const [aciklama, setAciklama] = useState('');
  const [kategori, setKategori] = useState(null);
  const [binaId, setBinaId] = useState(null);
  const [zamanId, setZamanId] = useState(null);
  const [fotoUri, setFotoUri] = useState(null);
  const [hatalar, setHatalar] = useState({});
  const [mesaj, setMesaj] = useState(null);
  const [kaydediliyor, setKaydediliyor] = useState(false);

  const bulundu = tur === 'bulundu';

  // Kullanıcı bir alanı düzeltince o alanın hata mesajı hemen kalksın.
  const temizle = (alan, setter) => (deger) => {
    setter(deger);
    if (hatalar[alan]) setHatalar(({ [alan]: _, ...kalan }) => kalan);
  };

  async function fotografCek() {
    setMesaj(null);
    try {
      const izin = await ImagePicker.requestCameraPermissionsAsync();
      if (!izin.granted) {
        // İzin reddedilirse çökmek yerine galeriye yönlendir.
        setMesaj('Kamera izni verilmedi. Galeriden seçebilirsin.');
        return galeridenSec();
      }
      const sonuc = await ImagePicker.launchCameraAsync({ quality: 0.6, allowsEditing: true, aspect: [4, 3] });
      if (!sonuc.canceled) temizle('fotoUri', setFotoUri)(sonuc.assets[0].uri);
    } catch {
      // Web'de ve kamerası olmayan cihazlarda kamera açılamayabilir.
      galeridenSec();
    }
  }

  async function galeridenSec() {
    const sonuc = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!sonuc.canceled) temizle('fotoUri', setFotoUri)(sonuc.assets[0].uri);
  }

  async function gonder() {
    if (kaydediliyor) return; // çift tıklamada iki ilan oluşmasın
    setKaydediliyor(true);
    setHatalar({});
    try {
      await ilanEkle({ tur, aciklama, kategori, binaId, zamanId, fotoUri });
    } catch (e) {
      setKaydediliyor(false);
      if (e.hatalar) setHatalar(e.hatalar);
      else setMesaj('İlan telefona kaydedilemedi (depolama dolu olabilir). Fotoğrafı kaldırıp tekrar dene.');
      return;
    }
    // İlan artık telefonda. Gönderim başarısız olsa bile kullanıcıya "kaydedilemedi" denmemeli,
    // yoksa tekrar basar ve aynı ilan iki kez oluşur.
    // Hemen gönder ve karşı tarafın ilanlarını çek: eşleşme 10 sn'lik eşitlemeyi beklemeden görünsün.
    let sonuc = { ilan: {} };
    try { sonuc = await sunucuyuYenile(); } catch { /* kuyruk sonra tekrar dener */ }
    setKaydediliyor(false);
    const hata = sonuc.ilan?.hata ?? sonuc.hata;
    onKaydedildi?.(sonuc.ilan?.gonderilen > 0 && !hata ? 'İlan gönderildi, eşleşmeler aranıyor.' : `İlan telefona kaydedildi. ${hataMesaji(hata ?? 'sunucu-yok', sonuc.ilan?.durum ?? sonuc.durum)}`);
  }

  return (
    <View style={styles.container}>
      <Baslik baslik="Yeni ilan" alt={bulundu ? 'Bulduğun eşyayı bildir' : 'Kaybettiğin eşyayı anlat'} onGeri={onGeri} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.segment}>
          {[['kayip', 'Kaybettim'], ['bulundu', 'Buldum']].map(([id, ad]) => (
            <Pressable key={id} onPress={() => setTur(id)} style={[styles.segmentBtn, tur === id && styles.segmentAktif]}>
              <Text style={[styles.segmentYazi, tur === id && { color: colors.white }]}>{ad}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.foto} onPress={fotografCek} accessibilityLabel="Fotoğraf çek">
          {fotoUri ? (
            <Image source={{ uri: fotoUri }} style={styles.fotoResim} />
          ) : (
            <>
              <Text style={styles.fotoBaslik}>Fotoğraf çek</Text>
              <Text style={styles.fotoAlt}>{bulundu ? 'Zorunlu: sahibi eşyayı tanısın' : 'İsteğe bağlı'}</Text>
            </>
          )}
        </Pressable>
        {fotoUri ? (
          <Pressable onPress={() => setFotoUri(null)}><Text style={styles.link}>Fotoğrafı kaldır</Text></Pressable>
        ) : null}
        {hatalar.fotoUri ? <Text style={styles.hata}>{hatalar.fotoUri}</Text> : null}

        <View style={{ gap: 6 }}>
          <Text style={styles.etiket}>{bulundu ? 'Ne buldun?' : 'Ne kaybettin?'}</Text>
          <TextInput
            style={[styles.input, hatalar.aciklama && { borderColor: '#DC2626' }]}
            value={aciklama}
            onChangeText={temizle('aciklama', setAciklama)}
            placeholder="ör. Siyah kablosuz kulaklık, kılıfı mavi"
            maxLength={300}
            multiline
          />
          {hatalar.aciklama ? <Text style={styles.hata}>{hatalar.aciklama}</Text> : null}
        </View>

        <Secici etiket="Kategori" secenekler={KATEGORILER.map((k) => ({ id: k, ad: k }))} secili={kategori} onSec={temizle('kategori', setKategori)} hata={hatalar.kategori} />
        <Secici etiket={bulundu ? 'Nerede buldun?' : 'Yaklaşık nerede?'} secenekler={BINALAR} secili={binaId} onSec={temizle('binaId', setBinaId)} hata={hatalar.binaId} />
        <Secici etiket="Ne zaman?" secenekler={ZAMAN_ARALIKLARI} secili={zamanId} onSec={temizle('zamanId', setZamanId)} hata={hatalar.zamanId} />

        {mesaj ? <Text style={styles.bilgi}>{mesaj}</Text> : null}

        <Pressable style={[styles.buton, kaydediliyor && { opacity: 0.6 }]} onPress={gonder} disabled={kaydediliyor}>
          {kaydediliyor ? <ActivityIndicator color={colors.white} /> : <Text style={styles.butonYazi}>İlanı gönder</Text>}
        </Pressable>
        <Text style={styles.not}>İnternet yoksa ilan telefona kaydedilir, bağlantı gelince otomatik gönderilir.</Text>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 14, paddingBottom: 40 },
  segment: { flexDirection: 'row', backgroundColor: colors.light, borderRadius: 12, padding: 4, gap: 4 },
  segmentBtn: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9 },
  segmentAktif: { backgroundColor: colors.navy },
  segmentYazi: { fontSize: 14, fontWeight: '600', color: colors.gray },
  foto: { height: 140, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.gray, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  fotoResim: { width: '100%', height: '100%' },
  fotoBaslik: { fontSize: 15, fontWeight: '600', color: colors.navy },
  fotoAlt: { fontSize: 12, color: colors.gray, marginTop: 4 },
  link: { fontSize: 13, color: colors.navy, fontWeight: '600' },
  etiket: { fontSize: 12, fontWeight: '500', color: colors.gray },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 12, fontSize: 15, minHeight: 70, textAlignVertical: 'top' },
  hata: { fontSize: 12, color: '#DC2626' },
  bilgi: { fontSize: 13, color: '#92400E', backgroundColor: colors.amberLight, padding: 10, borderRadius: 10 },
  buton: { backgroundColor: colors.navy, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  butonYazi: { color: colors.white, fontSize: 16, fontWeight: '600' },
  not: { fontSize: 11, color: colors.gray },
});
