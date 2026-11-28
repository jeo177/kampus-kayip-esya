import { Component } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

// Bir ekranda beklenmedik hata olursa uygulama beyaz ekranla çökmesin:
// kullanıcıya anlamlı mesaj ve "Ana sayfaya dön" butonu gösterilir. Veriler telefonda kalır.
export default class HataSiniri extends Component {
  state = { hata: null };

  static getDerivedStateFromError(hata) {
    return { hata };
  }

  componentDidCatch(hata, bilgi) {
    console.warn('Ekran hatası:', hata?.message, bilgi?.componentStack);
  }

  render() {
    if (!this.state.hata) return this.props.children;
    return (
      <View style={styles.kutu}>
        <Text style={styles.baslik}>Bir şeyler ters gitti</Text>
        <Text style={styles.metin}>Bu ekran açılırken hata oluştu. İlanların telefonda güvende, kaybolmadı.</Text>
        <Pressable
          style={styles.buton}
          onPress={() => {
            this.setState({ hata: null });
            this.props.onSifirla?.();
          }}
        >
          <Text style={styles.butonYazi}>Ana sayfaya dön</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  kutu: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12, backgroundColor: colors.bg },
  baslik: { fontSize: 18, fontWeight: '700', color: colors.text },
  metin: { fontSize: 14, color: colors.gray, textAlign: 'center', lineHeight: 20 },
  buton: { backgroundColor: colors.navy, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24, marginTop: 8 },
  butonYazi: { color: colors.white, fontWeight: '600' },
});
