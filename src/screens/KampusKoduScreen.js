import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, kart } from '../theme';
import Baslik from '../components/Baslik';
import { kodGonder } from '../data/giris';

const MESAJLAR = {
  yanlis: 'Kod yanlış. Harf boyutu ve boşluk fark etmez, tekrar dene.',
  'cok-deneme': 'Çok fazla yanlış deneme yaptın. Bir saat sonra tekrar dene.',
  ag: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.',
};

// Kullanım koşullarından sonra, kampüs kodu istenen sunucularda gösterilir. Yalnızca kampüs topluluğu içindir;
// uygulama yine ad, e-posta ya da telefon numarası istemez.
export default function KampusKoduScreen({ onKatildi }) {
  const { bottom } = useSafeAreaInsets();
  const [kod, setKod] = useState('');
  const [hata, setHata] = useState(null);
  const [bekliyor, setBekliyor] = useState(false);

  async function gonder() {
    if (bekliyor || !kod.trim()) return;
    setBekliyor(true);
    setHata(null);
    const sonuc = await kodGonder(kod);
    setBekliyor(false);
    if (sonuc === 'ok') onKatildi();
    else setHata(MESAJLAR[sonuc] ?? MESAJLAR.yanlis);
  }

  return (
    <View style={styles.container}>
      <Baslik baslik="Kampüs kodu" alt="EşleBul yalnızca kampüs topluluğu içindir" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.kart}>
            <View style={styles.ikon}><Ionicons name="key-outline" size={26} color={colors.navy} /></View>
            <Text style={styles.metin}>Uygulamayı kullanmak için kampüs kodunu gir. Kodu uygulamayı sana öneren kişiden ya da kampüsteki duyurulardan öğrenebilirsin.</Text>
            <TextInput
              style={[styles.input, hata && { borderColor: colors.red }]}
              value={kod}
              onChangeText={(t) => { setKod(t); setHata(null); }}
              placeholder="Kampüs kodu"
              placeholderTextColor={colors.grayLight}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              maxLength={40}
              onSubmitEditing={gonder}
              returnKeyType="done"
              accessibilityLabel="Kampüs kodu"
            />
            {hata ? <Text style={styles.hata}>{hata}</Text> : null}
          </View>
          <Text style={styles.not}>Ad, e-posta adresi veya telefon numarası istenmez.</Text>
        </ScrollView>
        <View style={[styles.alt, { paddingBottom: bottom + 16 }]}>
          <Pressable
            style={({ pressed }) => [styles.buton, (pressed || bekliyor || !kod.trim()) && { opacity: 0.7 }]}
            onPress={gonder}
            disabled={bekliyor || !kod.trim()}
            accessibilityRole="button"
          >
            {bekliyor ? <ActivityIndicator color={colors.white} /> : <Text style={styles.butonYazi}>Devam et</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 14 },
  kart: { ...kart, gap: 14, padding: 18 },
  ikon: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.navySoft, alignItems: 'center', justifyContent: 'center' },
  metin: { fontSize: 14, lineHeight: 20, color: colors.text },
  input: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 14, fontSize: 18, fontWeight: '700', letterSpacing: 1, color: colors.text, textAlign: 'center' },
  hata: { fontSize: 13, color: colors.red, textAlign: 'center' },
  not: { fontSize: 13, lineHeight: 19, color: colors.gray, textAlign: 'center' },
  alt: { paddingHorizontal: 20, paddingTop: 12 },
  buton: { backgroundColor: colors.navy, borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  butonYazi: { color: colors.white, fontSize: 16, fontWeight: '700' },
});
