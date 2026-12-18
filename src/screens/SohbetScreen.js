import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, golge } from '../theme';
import Baslik from '../components/Baslik';
import SikayetMenusu from '../components/SikayetMenusu';
import { IlanFoto } from '../components/EslesmeKarti';
import { binaAdi } from '../data/sabitler';
import { mesajGonder, sohbetOkundu, TESLIM_ISARETI } from '../eslestirme/eslestirmeDeposu';
import { ilanTeslimEt } from '../data/ilanRepository';
import { sunucuyuYenile } from '../data/senkron';
import { karsiRol } from './MesajlarScreen';
import { teslimDurumu } from '../bildirim/olaylar';

const saat = (ms) => new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

// Boş sohbette tek dokunuşla gönderilebilen hazır cümleler (kullanıcının rolüne göre).
const HAZIR = {
  kayip: ['Merhaba, bu eşya benim olabilir.', 'Ne zaman teslim alabilirim?', 'Güvenlik masasında buluşalım mı?'],
  bulundu: ['Merhaba, eşyan bende olabilir.', 'Ne zaman uygun olursun?', 'Güvenlik masasına bırakabilirim.'],
};

// Onaylanan eşleşme için mesajlaşma + teslim noktası. Teslim karşılıklı onaylıdır: iki taraf da onaylayınca ilanlar kapanır.
// Mesaj önce telefona yazılır ("gönderilmeyi bekliyor"), sunucuya gidince karşı telefona ulaşır.
export default function SohbetScreen({ oneri, mesajlar, onGeri, onEngellendi }) {
  const [metin, setMetin] = useState('');
  const [teslimOnay, setTeslimOnay] = useState(false);
  const liste = useRef(null);
  const { karsi, bulunan, anahtar, benim } = oneri;
  const mesajListesi = mesajlar?.[anahtar] ?? [];
  const teslim = teslimDurumu(mesajListesi);
  const teslimEdildi = teslim.tamam || (benim.durum === 'teslim-edildi' && !teslim.karsi);
  const sonZaman = mesajListesi.at(-1)?.zaman ?? 0;

  // Sohbet açıkken gelen mesajlar okunmuş sayılsın (sekmedeki rozet düşsün).
  useEffect(() => {
    sohbetOkundu(anahtar, Math.max(sonZaman, Date.now()));
  }, [anahtar, sonZaman]);

  async function gonder(yazi = metin) {
    const m = yazi.trim();
    if (!m) return;
    setMetin('');
    await mesajGonder(anahtar, m);
    sunucuyuYenile(); // internet varsa hemen gitsin; yoksa kuyrukta bekler
  }

  async function teslimEt() {
    setTeslimOnay(false);
    await mesajGonder(anahtar, TESLIM_ISARETI); // karşı taraf da onaylamışsa iki ilan da kapanır
    if (teslim.karsi) await ilanTeslimEt(benim.id);
    sunucuyuYenile();
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding">
      <Baslik
        baslik={karsiRol(oneri)}
        alt={karsi.aciklama}
        onGeri={onGeri}
        sag={(
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <IlanFoto ilan={karsi} boyut={42} yaricap={21} />
            <SikayetMenusu
              oneri={oneri}
              onEngellendi={onEngellendi}
              // Karşı tarafın son mesajları incelemeye eklenir; kullanıcının kendi yazdıkları eklenmez.
              icerik={[`İlan: ${karsi.aciklama}`, ...mesajListesi.filter((m) => !m.benden && m.metin !== TESLIM_ISARETI).slice(-5).map((m) => `Mesaj: ${m.metin}`)].join('\n')}
            />
          </View>
        )}
      />

      <View style={styles.bilgi}>
        <View style={styles.bilgiSatir}>
          <View style={styles.bilgiIkon}><Ionicons name="shield-checkmark" size={18} color={colors.amberDark} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bilgiEtiket}>Önerilen teslim noktası</Text>
            <Text style={styles.bilgiYer}>{binaAdi(bulunan.binaId)} · güvenlik masası</Text>
          </View>
        </View>
        {teslimEdildi ? (
          <View style={styles.teslimTamam}>
            <Ionicons name="checkmark-circle" size={18} color={colors.greenDark} />
            <Text style={styles.teslimTamamYazi}>{teslim.tamam ? 'Teslim tamamlandı: iki taraf da onayladı. İlanlar yayından kaldırıldı.' : 'İlanın kapalı.'}</Text>
          </View>
        ) : teslim.ben ? (
          <View style={styles.bekliyor}>
            <Ionicons name="hourglass-outline" size={18} color={colors.amberDark} />
            <Text style={styles.bekliyorYazi}>Onayını gönderdin. {karsiRol(oneri)} da onaylayınca teslim tamamlanır.</Text>
          </View>
        ) : teslimOnay ? (
          <View style={styles.onay}>
            <Text style={styles.onayYazi}>
              {benim.tur === 'kayip' ? 'Eşyanı teslim aldın mı?' : 'Eşyayı sahibine teslim ettin mi?'} Karşı taraf da onaylayınca iki ilan da yayından kalkar.
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable style={styles.vazgec} onPress={() => setTeslimOnay(false)} accessibilityRole="button"><Text style={styles.vazgecYazi}>Vazgeç</Text></Pressable>
              <Pressable style={styles.evet} onPress={teslimEt} accessibilityRole="button"><Text style={styles.evetYazi}>Evet, onaylıyorum</Text></Pressable>
            </View>
          </View>
        ) : (
          <>
            {teslim.karsi ? <Text style={styles.karsiOnay}>{karsiRol(oneri)} teslimi onayladı. Sen de onaylarsan teslim tamamlanır.</Text> : null}
            <Pressable style={styles.teslimBtn} onPress={() => setTeslimOnay(true)} accessibilityRole="button">
              <Ionicons name="checkmark-done" size={18} color={colors.white} />
              <Text style={styles.teslimBtnYazi}>{benim.tur === 'kayip' ? 'Eşyamı teslim aldım' : 'Eşyayı teslim ettim'}</Text>
            </Pressable>
          </>
        )}
      </View>

      <FlatList
        ref={liste}
        data={mesajListesi}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.mesajlar}
        onContentSizeChange={() => liste.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.bos}>
            <Ionicons name="chatbubble-ellipses-outline" size={34} color={colors.grayLight} />
            <Text style={styles.bosYazi}>İlk mesajı sen yaz. Telefon numaran paylaşılmaz.</Text>
            <View style={styles.hazirlar}>
              {(HAZIR[benim.tur] ?? HAZIR.kayip).map((h) => (
                <Pressable key={h} style={styles.hazir} onPress={() => gonder(h)} accessibilityRole="button">
                  <Text style={styles.hazirYazi}>{h}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) =>
          item.metin === TESLIM_ISARETI ? (
            <View style={styles.sistem}>
              <Ionicons name="checkmark-done" size={14} color={colors.greenDark} />
              <Text style={styles.sistemYazi}>
                {item.benden ? 'Teslimi onayladın' : 'Karşı taraf teslimi onayladı'} · {saat(item.zaman)}
              </Text>
            </View>
          ) : (
            <View style={[styles.balon, item.benden ? styles.benden : styles.ondan]}>
              <Text style={[styles.balonYazi, item.benden && { color: colors.white }]}>{item.metin}</Text>
              <View style={styles.balonAlt}>
                <Text style={[styles.saat, item.benden && { color: colors.subtitle }]}>{saat(item.zaman)}</Text>
                {item.benden ? (
                  <Ionicons name={item.senkron === 'bekliyor' ? 'time-outline' : 'checkmark'} size={13} color={colors.subtitle} />
                ) : null}
              </View>
            </View>
          )
        }
      />

      <View style={styles.giris}>
        <TextInput
          style={styles.input}
          value={metin}
          onChangeText={setMetin}
          placeholder="Mesaj yaz…"
          placeholderTextColor={colors.grayLight}
          maxLength={500}
          multiline
        />
        <Pressable style={[styles.gonder, !metin.trim() && { opacity: 0.4 }]} onPress={() => gonder()} disabled={!metin.trim()} accessibilityRole="button" accessibilityLabel="Gönder">
          <Ionicons name="send" size={18} color={colors.white} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  bilgi: { marginHorizontal: 16, marginTop: 12, backgroundColor: colors.white, borderRadius: 18, padding: 12, gap: 10, ...golge },
  bilgiSatir: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bilgiIkon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.amberLight, alignItems: 'center', justifyContent: 'center' },
  bilgiEtiket: { fontSize: 11, color: colors.gray, fontWeight: '600' },
  bilgiYer: { fontSize: 14, color: colors.text, fontWeight: '700', marginTop: 1 },
  teslimBtn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green, borderRadius: 12, paddingVertical: 11 },
  teslimBtnYazi: { color: colors.white, fontWeight: '700', fontSize: 14 },
  teslimTamam: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.greenLight, borderRadius: 12, padding: 10 },
  teslimTamamYazi: { flex: 1, color: colors.greenDark, fontWeight: '600', fontSize: 13 },
  bekliyor: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.amberLight, borderRadius: 12, padding: 10 },
  bekliyorYazi: { flex: 1, color: colors.amberDark, fontWeight: '600', fontSize: 13 },
  karsiOnay: { fontSize: 13, color: colors.greenDark, fontWeight: '600' },
  onay: { backgroundColor: colors.greenLight, borderRadius: 12, padding: 10, gap: 10 },
  onayYazi: { fontSize: 13, color: colors.text, fontWeight: '500' },
  vazgec: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, backgroundColor: colors.white },
  vazgecYazi: { fontWeight: '700', color: colors.gray, fontSize: 13 },
  evet: { flex: 1.4, alignItems: 'center', paddingVertical: 10, borderRadius: 10, backgroundColor: colors.green },
  evetYazi: { fontWeight: '700', color: colors.white, fontSize: 13 },
  mesajlar: { padding: 16, gap: 6, flexGrow: 1 },
  bos: { alignItems: 'center', gap: 10, marginTop: 28, paddingHorizontal: 12 },
  bosYazi: { color: colors.gray, textAlign: 'center', fontSize: 13 },
  hazirlar: { gap: 8, alignSelf: 'stretch', marginTop: 4 },
  hazir: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  hazirYazi: { color: colors.navy, fontWeight: '600', fontSize: 13 },
  sistem: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', backgroundColor: colors.greenLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, marginVertical: 6, maxWidth: '92%' },
  sistemYazi: { fontSize: 12, color: colors.greenDark, fontWeight: '600', flexShrink: 1 },
  balon: { maxWidth: '80%', paddingHorizontal: 13, paddingTop: 8, paddingBottom: 6, borderRadius: 18, gap: 2 },
  benden: { alignSelf: 'flex-end', backgroundColor: colors.navy, borderBottomRightRadius: 6 },
  ondan: { alignSelf: 'flex-start', backgroundColor: colors.white, borderBottomLeftRadius: 6, ...golge },
  balonYazi: { fontSize: 15, color: colors.text, lineHeight: 20 },
  balonAlt: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end' },
  saat: { fontSize: 10, color: colors.grayLight },
  giris: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.white, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, alignItems: 'flex-end' },
  input: { flex: 1, backgroundColor: colors.light, borderRadius: 22, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontSize: 15, maxHeight: 110, color: colors.text },
  gonder: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
});
