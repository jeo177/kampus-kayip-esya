import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { engelle, NEDENLER, sikayetEt } from '../data/guvenlik';
import { sunucuyuYenile } from '../data/senkron';

// Başlıktaki bayrak butonu: ilanı/kişiyi şikâyet et veya engelle.
// icerik: şikâyetle birlikte iletilecek metin (ilan açıklaması, son mesajlar).
export default function SikayetMenusu({ oneri, icerik, onEngellendi }) {
  const { bottom } = useSafeAreaInsets();
  const [adim, setAdim] = useState(null); // null | 'menu' | 'neden' | 'tamam' | 'engel'
  const [hata, setHata] = useState(null);
  const { karsi, anahtar } = oneri;
  const kapat = () => { setAdim(null); setHata(null); };

  async function dene(is) {
    setHata(null);
    try { await is(); } catch { setHata('İşlem telefona kaydedilemedi. Tekrar dene.'); }
  }
  const sikayet = (neden) => dene(async () => {
    await sikayetEt({ neden, sikayetEdilen: karsi.sahipId ?? null, ilanId: karsi.id, eslesme: anahtar, icerik: (icerik ?? karsi.aciklama).slice(0, 2000) });
    setAdim('tamam');
    sunucuyuYenile();
  });
  const engelleOnayla = () => dene(async () => {
    await engelle(karsi.sahipId, karsi.aciklama);
    kapat();
    sunucuyuYenile();
    onEngellendi?.();
  });

  const Satir = ({ ikon, yazi, alt, renk = colors.text, onPress }) => (
    <Pressable style={({ pressed }) => [styles.satir, pressed && { opacity: 0.6 }]} onPress={onPress} accessibilityRole="button">
      {ikon ? <Ionicons name={ikon} size={20} color={renk} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={[styles.satirYazi, { color: renk }]}>{yazi}</Text>
        {alt ? <Text style={styles.alt}>{alt}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.grayLight} />
    </Pressable>
  );

  // Örnek ilanların gerçek bir sahibi yok.
  if (karsi.sahip === 'ornek') return null;

  return (
    <>
      <Pressable style={styles.bayrak} onPress={() => setAdim('menu')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Şikâyet et veya engelle">
        <Ionicons name="flag-outline" size={18} color={colors.white} />
      </Pressable>
      <Modal visible={!!adim} transparent animationType="slide" onRequestClose={kapat}>
        <Pressable style={styles.perde} onPress={kapat} accessibilityLabel="Kapat" />
        <View style={[styles.sayfa, { paddingBottom: bottom + 16 }]}>
          {adim === 'menu' ? (
            <>
              <Text style={styles.baslik}>Bir sorun mu var?</Text>
              <Satir ikon="flag-outline" yazi="Şikâyet et" alt="İlan ve yazışma incelemeye gönderilir" onPress={() => setAdim('neden')} />
              {karsi.sahipId ? <Satir ikon="ban-outline" yazi="Bu kişiyi engelle" alt="Birbirinizin ilanlarını göremez, yazışamazsınız" renk={colors.red} onPress={() => setAdim('engel')} /> : null}
            </>
          ) : null}
          {adim === 'neden' ? (
            <>
              <Text style={styles.baslik}>Neden şikâyet ediyorsun?</Text>
              {NEDENLER.map((n) => <Satir key={n.id} yazi={n.ad} onPress={() => sikayet(n.id)} />)}
            </>
          ) : null}
          {adim === 'tamam' ? (
            <>
              <Text style={styles.baslik}>Şikâyetin alındı</Text>
              <Text style={styles.metin}>İncelenecek. Karşı taraf seni kimin şikâyet ettiğini göremez. İnternet yoksa bağlantı gelince iletilir.</Text>
              {karsi.sahipId ? <Satir ikon="ban-outline" yazi="Bu kişiyi engelle" renk={colors.red} onPress={() => setAdim('engel')} /> : null}
            </>
          ) : null}
          {adim === 'engel' ? (
            <>
              <Text style={styles.baslik}>Bu kişi engellensin mi?</Text>
              <Text style={styles.metin}>Birbirinizin ilanlarını görmeyecek ve yazışamayacaksınız. Engeli Profil ekranından kaldırabilirsin.</Text>
              <Pressable style={styles.engelBtn} onPress={engelleOnayla} accessibilityRole="button"><Text style={styles.engelYazi}>Evet, engelle</Text></Pressable>
            </>
          ) : null}
          {hata ? <Text style={styles.hata}>{hata}</Text> : null}
          <Pressable style={styles.kapat} onPress={kapat} accessibilityRole="button"><Text style={styles.kapatYazi}>{adim === 'tamam' ? 'Kapat' : 'Vazgeç'}</Text></Pressable>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bayrak: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  perde: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)' },
  sayfa: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 20, gap: 4 },
  baslik: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 6 },
  metin: { fontSize: 14, color: colors.gray, lineHeight: 20, marginBottom: 8 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  satirYazi: { fontSize: 15, fontWeight: '600' },
  alt: { fontSize: 12, color: colors.gray, marginTop: 2 },
  engelBtn: { backgroundColor: colors.red, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  engelYazi: { color: colors.white, fontWeight: '700', fontSize: 15 },
  hata: { color: colors.red, fontSize: 13, marginTop: 6 },
  kapat: { paddingVertical: 14, alignItems: 'center' },
  kapatYazi: { fontSize: 15, fontWeight: '700', color: colors.gray },
});
