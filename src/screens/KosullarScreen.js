import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, kart } from '../theme';
import Baslik from '../components/Baslik';
import { KOSULLAR_URL, GIZLILIK_URL } from '../data/sabitler';
import { kosullariOnayla } from '../data/guvenlik';

const KURALLAR = [
  { ikon: 'checkmark-circle-outline', metin: 'Yalnızca gerçekten kaybettiğin ya da bulduğun eşyalar için ilan ver.' },
  { ikon: 'image-outline', metin: 'Fotoğraf ve yazılarda uygunsuz içerik ya da başkasının kişisel bilgisi (ör. kimlik numarası) olmasın.' },
  { ikon: 'chatbubble-outline', metin: 'Saygılı yaz. Hakaret, taciz, tehdit ve eşya karşılığı para istemek yasak.' },
  { ikon: 'flag-outline', metin: 'Kuralları bozanları şikâyet edebilir ve engelleyebilirsin. Kurallara uymayan içerik kaldırılır.' },
];

// İlk açılışta bir kez gösterilir; kullanıcı kabul etmeden ilan veremez, yazışamaz.
export default function KosullarScreen({ onKabul }) {
  const { bottom } = useSafeAreaInsets();
  const [hata, setHata] = useState(null);

  async function kabul() {
    try {
      await kosullariOnayla();
      onKabul();
    } catch {
      setHata('Onayın telefona kaydedilemedi. Tekrar dene.');
    }
  }

  return (
    <View style={styles.container}>
      <Baslik baslik="Başlamadan önce" alt="EşleBul'u kullanmanın birkaç kuralı var" />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.kart}>
          {KURALLAR.map((k) => (
            <View key={k.ikon} style={styles.satir}>
              <Ionicons name={k.ikon} size={20} color={colors.navy} />
              <Text style={styles.metin}>{k.metin}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.not}>İlanların kampüsteki diğer kullanıcılara görünür. Ad, telefon ve e-posta istenmez.</Text>
        <View style={styles.linkler}>
          <Pressable onPress={() => Linking.openURL(KOSULLAR_URL)} accessibilityRole="link" hitSlop={8}><Text style={styles.link}>Kullanım koşulları</Text></Pressable>
          <Pressable onPress={() => Linking.openURL(GIZLILIK_URL)} accessibilityRole="link" hitSlop={8}><Text style={styles.link}>Gizlilik politikası</Text></Pressable>
        </View>
      </ScrollView>
      <View style={[styles.alt, { paddingBottom: bottom + 16 }]}>
        {hata ? <Text style={styles.hata}>{hata}</Text> : null}
        <Pressable style={({ pressed }) => [styles.buton, pressed && { opacity: 0.85 }]} onPress={kabul} accessibilityRole="button">
          <Text style={styles.butonYazi}>Okudum, kabul ediyorum</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 14 },
  kart: { ...kart, gap: 16, padding: 18 },
  satir: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  metin: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.text },
  not: { fontSize: 13, lineHeight: 19, color: colors.gray, textAlign: 'center' },
  linkler: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  link: { fontSize: 14, fontWeight: '700', color: colors.navy, textDecorationLine: 'underline' },
  alt: { paddingHorizontal: 20, paddingTop: 12, gap: 8 },
  buton: { backgroundColor: colors.navy, borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  butonYazi: { color: colors.white, fontSize: 16, fontWeight: '700' },
  hata: { color: colors.red, fontSize: 13, textAlign: 'center' },
});
