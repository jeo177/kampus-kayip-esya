import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

const SEKMELER = [
  { id: 'anasayfa', ad: 'Ana Sayfa', ikon: 'home' },
  { id: 'ilanlarim', ad: 'İlanlarım', ikon: 'albums' },
  { id: 'mesajlar', ad: 'Mesajlar', ikon: 'chatbubbles' },
  { id: 'profil', ad: 'Profil', ikon: 'person-circle' },
];

// Alt sekme çubuğu Android gezinme çubuğunun / iPhone ana ekran çizgisinin üstünde durur.
// rozetler: { mesajlar: 2, ilanlarim: 1 } gibi okunmamış/bekleyen sayıları.
export default function TabBar({ aktif, onSec, rozetler = {} }) {
  const { bottom, left, right } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottom, 8), paddingLeft: left, paddingRight: right }]}>
      {SEKMELER.map((s) => {
        const secili = s.id === aktif;
        const rozet = rozetler[s.id] ?? 0;
        return (
          <Pressable
            key={s.id}
            style={styles.sekme}
            onPress={() => onSec(s.id)}
            accessibilityRole="tab"
            accessibilityLabel={rozet ? `${s.ad}, ${rozet} yeni` : s.ad}
            accessibilityState={{ selected: secili }}
          >
            <View style={[styles.ikonKutu, secili && styles.ikonKutuSecili]}>
              <Ionicons name={secili ? s.ikon : `${s.ikon}-outline`} size={22} color={secili ? colors.navy : colors.grayLight} />
              {rozet > 0 ? (
                <View style={styles.rozet}>
                  <Text style={styles.rozetYazi}>{rozet > 9 ? '9+' : rozet}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.yazi, secili && styles.yaziSecili]}>{s.ad}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.white, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: 6 },
  sekme: { flex: 1, alignItems: 'center', gap: 2 },
  ikonKutu: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  ikonKutuSecili: { backgroundColor: colors.navySoft },
  yazi: { fontSize: 11, color: colors.grayLight, fontWeight: '500' },
  yaziSecili: { color: colors.navy, fontWeight: '700' },
  rozet: { position: 'absolute', top: -2, right: 8, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: colors.white },
  rozetYazi: { color: colors.white, fontSize: 10, fontWeight: '700' },
});
