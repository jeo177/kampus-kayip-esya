import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { colors, golge, kart, TUR } from '../theme';
import Secici from '../components/Secici';
import Baslik from '../components/Baslik';
import KampusHaritasi from '../harita/KampusHaritasi';
import { tarihSaat } from '../components/EslesmeKarti';
import { BINALAR, HASSAS_KATEGORILER, KATEGORILER } from '../data/sabitler';
import { ilanEkle, ilanlariGetir } from '../data/ilanRepository';
import { hemenEsitle } from '../data/senkron';
import { hataMesaji } from '../data/api';
import { fotografiTani } from '../goruntu/tani';

// Kayıttan sonra gönderimi en fazla bu kadar bekle; uzarsa kullanıcıyı bekletmeden ilanlarına götür
// (gönderim arka planda sürer, kuyruk ilanı kaybetmez).
const GONDERIM_BEKLEME_MS = 4000;

// Çekirdek özellik 1: "Kaybettim" / "Buldum" ilanı oluşturma.
// Kişisel kısıt: fotoğraf kameradan çekilir; ilan önce telefona yazılır (offline kuyruk).
export default function IlanOlusturScreen({ baslangicTur = 'kayip', onKaydedildi, onGeri }) {
  const [tur, setTur] = useState(baslangicTur);
  const [aciklama, setAciklama] = useState('');
  const [kategori, setKategori] = useState(null);
  const [binaId, setBinaId] = useState(null);
  const [fotoUri, setFotoUri] = useState(null);
  const [hatalar, setHatalar] = useState({});
  const [mesaj, setMesaj] = useState(null);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [tani, setTani] = useState(null); // fotoğraftan tanınan: { aciklama, kategori, guven, etiket } ya da null
  const [taninmadi, setTaninmadi] = useState(false); // telefon fotoğraftaki eşyayı tanıyamadı (ör. cüzdan, kulaklık, anahtar)
  const [doldurulan, setDoldurulan] = useState(null); // otomatik doldurmadan önceki değerler ("Geri al" için)
  const guncel = useRef({ aciklama, kategori }); // tanıma bitince formun o anki hâli (kullanıcının yazdığı ezilmez)
  guncel.current = { aciklama, kategori };

  const bulundu = tur === 'bulundu';

  // Fotoğraf eklenince telefon eşyayı tanır (internetsiz) ve boş alanları hemen kendisi doldurur.
  // Kullanıcının yazdığı hiçbir şey ezilmez. Tanıyamazsa ya da özellik yoksa (web) hiçbir şey olmaz.
  useEffect(() => {
    setTani(null);
    setDoldurulan(null);
    setTaninmadi(false);
    if (!fotoUri) return undefined;
    let iptal = false;
    fotografiTani(fotoUri).then((o) => {
      if (iptal) return;
      // Web'de tanıma özelliği yok; orada uyarı gösterilmez.
      if (!o) { setTaninmadi(Platform.OS !== 'web'); return; }
      const { aciklama: a, kategori: k } = guncel.current;
      setTani(o);
      setDoldurulan({ aciklama: a, kategori: k });
      if (!a.trim()) setAciklama(o.aciklama);
      if (!k) setKategori(o.kategori);
      setHatalar(({ aciklama: _a, kategori: _k, ...kalan }) => kalan);
    });
    return () => { iptal = true; };
  }, [fotoUri]);

  function geriAl() {
    if (!doldurulan) return;
    setAciklama(doldurulan.aciklama);
    setKategori(doldurulan.kategori);
    setDoldurulan(null);
  }
  const hassas = HASSAS_KATEGORILER.includes(kategori);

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
        setMesaj('Kamera izni verilmedi. Fotoğrafı galeriden seçebilirsin.');
        return galeridenSec();
      }
      const sonuc = await ImagePicker.launchCameraAsync({ quality: 0.6, allowsEditing: true, aspect: [4, 3] });
      const uri = sonuc?.assets?.[0]?.uri;
      if (!sonuc?.canceled && uri) temizle('fotoUri', setFotoUri)(uri);
    } catch {
      // Web'de ve kamerası olmayan cihazlarda kamera açılamayabilir.
      galeridenSec();
    }
  }

  async function galeridenSec() {
    try {
      const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!izin.granted) {
        setMesaj('Galeri izni verilmedi. Ayarlardan izin verip tekrar deneyebilirsin.');
        return;
      }
      const sonuc = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
      const uri = sonuc?.assets?.[0]?.uri;
      if (!sonuc?.canceled && uri) temizle('fotoUri', setFotoUri)(uri);
    } catch {
      setMesaj('Galeri açılamadı. Tekrar dene.');
    }
  }

  async function gonder() {
    if (kaydediliyor) return; // çift tıklamada iki ilan oluşmasın
    setKaydediliyor(true);
    setHatalar({});
    let ilan;
    try {
      ilan = await ilanEkle({ tur, aciklama, kategori, binaId, fotoUri, fotoEtiket: fotoUri ? tani?.etiket : null });
    } catch (e) {
      setKaydediliyor(false);
      if (e.hatalar) {
        setHatalar(e.hatalar);
        setMesaj('Eksik alanları tamamla.');
      } else setMesaj('İlan telefona kaydedilemedi (depolama dolu olabilir). Fotoğrafı kaldırıp tekrar dene.');
      return;
    }
    // İlan artık telefonda. Gönderim başarısız olsa bile kullanıcıya "kaydedilemedi" denmemeli,
    // yoksa tekrar basar ve aynı ilan iki kez oluşur.
    const zamanAsimi = new Promise((coz) => setTimeout(() => coz(null), GONDERIM_BEKLEME_MS));
    let sonuc = null;
    try { sonuc = await Promise.race([hemenEsitle(), zamanAsimi]); } catch { /* kuyruk sonra tekrar dener */ }
    setKaydediliyor(false);
    if (!sonuc) return onKaydedildi?.('İlan kaydedildi, arka planda gönderiliyor.');
    // Başka bir ilan gitmiş olabilir; mesaj bu ilanın kendi durumuna bakar.
    const buIlan = (await ilanlariGetir()).find((i) => i.id === ilan.id);
    if (buIlan?.senkron === 'gonderildi') return onKaydedildi?.('İlan yayında, eşleşmeler aranıyor.');
    const hata = buIlan?.sonHata ?? sonuc.ilan?.hata ?? sonuc.hata;
    onKaydedildi?.(`İlan telefona kaydedildi. ${hata ? hataMesaji(hata, sonuc.ilan?.durum ?? sonuc.durum) : 'Sırası gelince gönderilecek.'}`);
  }

  return (
    <View style={styles.container}>
      <Baslik baslik="Yeni ilan" alt={bulundu ? 'Bulduğun eşyayı sahibine ulaştır' : 'Kaybettiğin eşyayı anlat, biz arayalım'} onGeri={onGeri} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.segment}>
            {['kayip', 'bulundu'].map((id) => {
              const aktif = tur === id;
              const t = TUR[id];
              return (
                <Pressable key={id} onPress={() => setTur(id)} style={[styles.segmentBtn, aktif && { backgroundColor: id === 'kayip' ? colors.amber : colors.green }]} accessibilityRole="tab" accessibilityState={{ selected: aktif }}>
                  <Ionicons name={t.ikon} size={16} color={aktif ? colors.white : colors.gray} />
                  <Text style={[styles.segmentYazi, aktif && { color: colors.white }]}>{t.fiil}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.kart}>
            <Text style={styles.etiket}>Fotoğraf <Text style={styles.etiketNot}>{bulundu ? '· zorunlu' : '· isteğe bağlı'}</Text></Text>
            {hassas ? (
              <View style={styles.uyari}>
                <Ionicons name="shield-checkmark-outline" size={18} color={colors.amberDark} />
                <Text style={styles.uyariYazi}>Fotoğraf uygulamayı kullanan herkese açık. Üzerinde ad, numara veya vesikalık görünüyorsa bir kâğıtla kapatıp çek.</Text>
              </View>
            ) : null}
            {fotoUri ? (
              <View>
                <Image source={{ uri: fotoUri }} style={styles.fotoResim} />
                <Pressable style={styles.fotoKaldir} onPress={() => setFotoUri(null)} accessibilityRole="button" accessibilityLabel="Fotoğrafı kaldır">
                  <Ionicons name="close" size={18} color={colors.white} />
                </Pressable>
              </View>
            ) : (
              <View style={styles.fotoButonlar}>
                <Pressable style={[styles.fotoBtn, hatalar.fotoUri && { borderColor: colors.red }]} onPress={fotografCek} accessibilityRole="button" accessibilityLabel="Fotoğraf çek">
                  <Ionicons name="camera-outline" size={26} color={colors.navy} />
                  <Text style={styles.fotoBtnYazi}>Fotoğraf çek</Text>
                </Pressable>
                <Pressable style={[styles.fotoBtn, hatalar.fotoUri && { borderColor: colors.red }]} onPress={galeridenSec} accessibilityRole="button" accessibilityLabel="Galeriden seç">
                  <Ionicons name="images-outline" size={26} color={colors.navy} />
                  <Text style={styles.fotoBtnYazi}>Galeriden seç</Text>
                </Pressable>
              </View>
            )}
            {tani ? (
              <View style={styles.tani}>
                <Ionicons name="sparkles-outline" size={18} color={colors.navy} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.taniBaslik}>Fotoğraftan tanındı (telefonda, internetsiz)</Text>
                  <Text style={styles.taniMetin}>{tani.aciklama} · %{Math.round(tani.guven * 100)} · eşleştirmede de kullanılır</Text>
                </View>
                {doldurulan && (doldurulan.aciklama !== aciklama || doldurulan.kategori !== kategori) ? (
                  <Pressable style={styles.taniBtn} onPress={geriAl} accessibilityRole="button">
                    <Text style={styles.taniBtnYazi}>Geri al</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : taninmadi ? (
              <View style={styles.tani}>
                <Ionicons name="help-circle-outline" size={18} color={colors.gray} />
                <Text style={[styles.taniBaslik, { flex: 1 }]}>Telefon bu eşyayı fotoğraftan tanıyamadı. Açıklamayı yaz ve kategoriyi sen seç.</Text>
              </View>
            ) : null}
            {hatalar.fotoUri ? <Text style={styles.hata}>{hatalar.fotoUri}</Text> : null}
          </View>

          <View style={styles.kart}>
            <Text style={styles.etiket}>{bulundu ? 'Ne buldun?' : 'Ne kaybettin?'}</Text>
            <TextInput
              style={[styles.input, hatalar.aciklama && { borderColor: colors.red }]}
              value={aciklama}
              onChangeText={temizle('aciklama', setAciklama)}
              placeholder="ör. Siyah kablosuz kulaklık, kılıfı mavi"
              placeholderTextColor={colors.grayLight}
              maxLength={300}
              multiline
            />
            <View style={styles.inputAlt}>
              {hatalar.aciklama ? <Text style={[styles.hata, { flex: 1 }]}>{hatalar.aciklama}</Text> : <Text style={styles.ipucu}>Renk, marka ve ayırt edici özellik eşleşmeyi kolaylaştırır.</Text>}
              <Text style={styles.sayac}>{aciklama.length}/300</Text>
            </View>
          </View>

          <View style={[styles.kart, { gap: 16 }]}>
            <Secici etiket="Kategori" ikon="pricetag-outline" secenekler={KATEGORILER.map((k) => ({ id: k, ad: k }))} secili={kategori} onSec={temizle('kategori', setKategori)} hata={hatalar.kategori} />
            <Secici etiket={bulundu ? 'Nerede buldun?' : 'Yaklaşık nerede?'} ikon="location-outline" secenekler={BINALAR} secili={binaId} onSec={temizle('binaId', setBinaId)} hata={hatalar.binaId} />
            {binaId ? <KampusHaritasi isaretler={[{ binaId, tur }]} yukseklik={150} /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="time-outline" size={16} color={colors.gray} />
              <Text style={styles.ipucu}>{bulundu ? 'Bulunma' : 'İlan'} tarihi ve saati otomatik kaydedilir: {tarihSaat(Date.now())}</Text>
            </View>
          </View>

          {mesaj ? (
            <View style={styles.bilgi}>
              <Ionicons name="information-circle" size={18} color={colors.amberDark} />
              <Text style={styles.bilgiYazi}>{mesaj}</Text>
            </View>
          ) : null}

          <Pressable style={[styles.buton, kaydediliyor && { opacity: 0.7 }]} onPress={gonder} disabled={kaydediliyor} accessibilityRole="button">
            {kaydediliyor ? <ActivityIndicator color={colors.white} /> : (
              <>
                <Ionicons name="paper-plane" size={18} color={colors.white} />
                <Text style={styles.butonYazi}>İlanı yayınla</Text>
              </>
            )}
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
  segment: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: 16, padding: 5, gap: 5, ...golge },
  segmentBtn: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 11, borderRadius: 12 },
  segmentYazi: { fontSize: 14, fontWeight: '700', color: colors.gray },
  kart: { ...kart, gap: 10 },
  etiket: { fontSize: 13, fontWeight: '700', color: colors.text },
  etiketNot: { fontWeight: '500', color: colors.gray },
  fotoButonlar: { flexDirection: 'row', gap: 10 },
  fotoBtn: { flex: 1, height: 96, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.subtitle, backgroundColor: colors.navySoft, alignItems: 'center', justifyContent: 'center', gap: 6 },
  fotoBtnYazi: { fontSize: 13, fontWeight: '700', color: colors.navy },
  fotoResim: { width: '100%', height: 190, borderRadius: 14, backgroundColor: colors.light },
  fotoKaldir: { position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(15,23,42,0.6)', alignItems: 'center', justifyContent: 'center' },
  input: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12, fontSize: 15, minHeight: 84, textAlignVertical: 'top', color: colors.text },
  inputAlt: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  ipucu: { flex: 1, fontSize: 12, color: colors.gray, lineHeight: 16 },
  sayac: { fontSize: 11, color: colors.grayLight },
  hata: { fontSize: 12, color: colors.red },
  tani: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.navySoft, padding: 10, borderRadius: 12 },
  taniBaslik: { fontSize: 11.5, color: colors.gray },
  taniMetin: { fontSize: 14, fontWeight: '700', color: colors.navy, marginTop: 2 },
  taniBtn: { backgroundColor: colors.navy, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 },
  taniBtnYazi: { color: colors.white, fontSize: 12, fontWeight: '700' },
  uyari: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: colors.amberLight, padding: 10, borderRadius: 12 },
  uyariYazi: { flex: 1, fontSize: 12.5, lineHeight: 17, color: colors.amberDark, fontWeight: '500' },
  bilgi: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.amberLight, padding: 12, borderRadius: 14 },
  bilgiYazi: { flex: 1, fontSize: 13, color: colors.amberDark, fontWeight: '500' },
  buton: { flexDirection: 'row', gap: 8, backgroundColor: colors.navy, borderRadius: 16, paddingVertical: 16, alignItems: 'center', justifyContent: 'center', ...golge },
  butonYazi: { color: colors.white, fontSize: 16, fontWeight: '700' },
  not: { fontSize: 12, color: colors.gray, textAlign: 'center' },
});
