import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../theme';
import Baslik from '../components/Baslik';
import { binaAdi } from '../data/sabitler';
import { mesajGonder } from '../eslestirme/eslestirmeDeposu';
import { sunucuyuYenile } from '../data/senkron';

// Ekran 7: onaylanan eşleşme için mesajlaşma + güvenli teslim noktası önerisi.
// Mesaj önce telefona yazılır ("gönderilmeyi bekliyor"), sunucuya gidince karşı telefona ulaşır.
export default function SohbetScreen({ oneri, mesajlar, onGeri }) {
  const [metin, setMetin] = useState('');
  const { karsi, bulunan, anahtar } = oneri;
  const liste = mesajlar?.[anahtar] ?? [];

  async function gonder() {
    const m = metin;
    setMetin('');
    await mesajGonder(anahtar, m);
    sunucuyuYenile(); // internet varsa hemen gitsin; yoksa kuyrukta bekler
  }

  return (
    // Android'de uygulama kenardan kenara çizildiği için pencere klavyeyle küçülmez: iki platformda da padding.
    <KeyboardAvoidingView style={styles.container} behavior="padding">
      <Baslik
        baslik={karsi.tur === 'bulundu' ? 'Bulan kişi' : 'Kaybeden kişi'}
        alt={`Eşleşme onaylandı · ${karsi.aciklama}`}
        onGeri={onGeri}
      />
      <View style={styles.teslim}>
        <Text style={styles.teslimEtiket}>Önerilen teslim noktası</Text>
        <Text style={styles.teslimYer}>{binaAdi(bulunan.binaId)} · güvenlik masası</Text>
      </View>
      <FlatList
        data={liste}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.liste}
        ListEmptyComponent={
          <Text style={styles.bos}>
            İlk mesajı sen yaz. Örn: {oneri.benim.tur === 'kayip'
              ? '"Merhaba, bu eşya benim olabilir. Ne zaman teslim alabilirim?"'
              : '"Merhaba, eşyan bende olabilir. Ne zaman uygun olursun?"'}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={[styles.balon, item.benden ? styles.benden : styles.ondan]}>
            <Text style={[styles.balonYazi, item.benden && { color: colors.white }]}>{item.metin}</Text>
            {item.senkron === 'bekliyor' ? <Text style={styles.durum}>gönderilmeyi bekliyor</Text> : null}
          </View>
        )}
      />
      <View style={styles.giris}>
        <TextInput
          style={styles.input}
          value={metin}
          onChangeText={setMetin}
          placeholder="Mesaj yaz…"
          maxLength={500}
          onSubmitEditing={gonder}
          returnKeyType="send"
        />
        <Pressable style={[styles.gonder, !metin.trim() && { opacity: 0.4 }]} onPress={gonder} disabled={!metin.trim()} accessibilityLabel="Gönder">
          <Text style={styles.gonderYazi}>➤</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  teslim: { margin: 16, marginBottom: 0, padding: 12, borderRadius: 10, backgroundColor: colors.amberLight },
  teslimEtiket: { fontSize: 11, color: '#92400E', fontWeight: '500' },
  teslimYer: { fontSize: 14, color: colors.text, fontWeight: '600', marginTop: 2 },
  liste: { padding: 16, gap: 8, flexGrow: 1 },
  bos: { color: colors.gray, textAlign: 'center', marginTop: 24, lineHeight: 20 },
  balon: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14 },
  benden: { alignSelf: 'flex-end', backgroundColor: colors.navy },
  ondan: { alignSelf: 'flex-start', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  balonYazi: { fontSize: 14, color: colors.text },
  durum: { fontSize: 10, color: colors.subtitle, marginTop: 2, textAlign: 'right' },
  giris: { flexDirection: 'row', gap: 10, padding: 12, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line, alignItems: 'center' },
  input: { flex: 1, backgroundColor: colors.light, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },
  gonder: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  gonderYazi: { color: colors.white, fontSize: 16 },
});
