import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Polyline, Text as SvgText } from 'react-native-svg';
import { colors, TUR } from '../theme';
import { binaBul } from '../data/sabitler';
import { HARITA_BINALARI, HARITA_KUTUSU, HARITA_YOLLARI, KAMPUS_SINIRI } from './kampusVerisi';

// Haritada işaretlenebilen bina: OSM'de karşılığı olan.
export const haritadaMi = (binaId) => !!binaBul(binaId)?.osm;

const EN_AZ_ALAN = 560; // metre: tek bina seçiliyken çevresi de görünsün
const PAY = 90;

// Görünen alan: işaretli binaları kapsayan kutu (yoksa bütün yerleşke).
export function gorunenAlan(noktalar) {
  if (!noktalar.length) {
    const { minX, maxX, minY, maxY } = HARITA_KUTUSU;
    return { x: minX, y: -maxY, g: maxX - minX, y2: maxY - minY };
  }
  const xs = noktalar.map((p) => p[0]);
  const ys = noktalar.map((p) => p[1]);
  const ortX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const ortY = (Math.min(...ys) + Math.max(...ys)) / 2;
  const g = Math.max(Math.max(...xs) - Math.min(...xs) + 2 * PAY, EN_AZ_ALAN);
  const y2 = Math.max(Math.max(...ys) - Math.min(...ys) + 2 * PAY, EN_AZ_ALAN * 0.6);
  return { x: ortX - g / 2, y: -ortY - y2 / 2, g, y2 };
}

const nokta = (l) => l.map(([x, y]) => `${x},${-y}`).join(' ');

// İnternetsiz çalışan kampüs haritası: OSM verisi uygulamanın içinde, harita servisi ya da anahtar gerekmez.
// isaretler: [{ binaId, tur: 'kayip' | 'bulundu' }]
export default function KampusHaritasi({ isaretler = [], mesafe = null, yukseklik = 200 }) {
  const gorunen = isaretler.filter((i) => haritadaMi(i.binaId));
  const eksik = isaretler.filter((i) => i.binaId && !haritadaMi(i.binaId));

  const noktalar = gorunen.map((i) => {
    const b = binaBul(i.binaId);
    return [b.x, b.y];
  });
  const alan = gorunenAlan(noktalar);
  const olcek = alan.g / 340; // işaret ve yazı boyutu yakınlaştırmadan bağımsız görünsün
  const vurgulu = new Map(gorunen.map((i) => [binaBul(i.binaId).osm, TUR[i.tur] ?? TUR.kayip]));
  const ayniYer = gorunen.length === 2 && gorunen[0].binaId === gorunen[1].binaId;

  return (
    <View style={styles.kutu}>
      <Svg width="100%" height={yukseklik} viewBox={`${alan.x} ${alan.y} ${alan.g} ${alan.y2}`} preserveAspectRatio="xMidYMid slice">
        <Polygon points={nokta(KAMPUS_SINIRI)} fill="#E7F2E9" stroke="#B6C7BA" strokeWidth={2 * olcek} />
        {HARITA_YOLLARI.map((y, i) => (
          <Polyline key={i} points={nokta(y.nokta)} fill="none" stroke={y.ana ? '#FFFFFF' : '#F4F7FB'} strokeWidth={(y.ana ? 6 : 3) * olcek} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {HARITA_BINALARI.map((b) => {
          const t = vurgulu.get(b.osm);
          return <Polygon key={b.osm} points={nokta(b.nokta)} fill={t ? t.zemin : '#D5DCE6'} stroke={t ? t.renk : '#AEB8C6'} strokeWidth={(t ? 2 : 0.8) * olcek} />;
        })}
        {noktalar.length === 2 && !ayniYer ? (
          <Line x1={noktalar[0][0]} y1={-noktalar[0][1]} x2={noktalar[1][0]} y2={-noktalar[1][1]} stroke={colors.navy} strokeWidth={2 * olcek} strokeDasharray={`${6 * olcek} ${5 * olcek}`} />
        ) : null}
        {gorunen.map((i, n) => {
          const [x, y] = noktalar[n];
          const t = TUR[i.tur] ?? TUR.kayip;
          const kaydir = ayniYer ? (n === 0 ? -9 : 9) * olcek : 0; // aynı binadaki iki işaret üst üste binmesin
          return (
            <G key={`${i.binaId}-${n}`}>
              <Circle cx={x + kaydir} cy={-y} r={11 * olcek} fill={t.renk} stroke={colors.white} strokeWidth={2.5 * olcek} />
              <SvgText x={x + kaydir} y={-y + 4 * olcek} fontSize={11 * olcek} fontWeight="bold" fontFamily="sans-serif" fill={colors.white} textAnchor="middle">{i.tur === 'bulundu' ? 'B' : 'K'}</SvgText>
            </G>
          );
        })}
        {mesafe && noktalar.length === 2 && !ayniYer ? (
          <SvgText x={(noktalar[0][0] + noktalar[1][0]) / 2} y={-(noktalar[0][1] + noktalar[1][1]) / 2 - 8 * olcek} fontSize={12 * olcek} fontWeight="bold" fontFamily="sans-serif" fill={colors.navy} textAnchor="middle" stroke={colors.white} strokeWidth={3 * olcek} paintOrder="stroke">{`~${mesafe} m`}</SvgText>
        ) : null}
      </Svg>
      {eksik.length ? (
        <Text style={styles.not}>{eksik.map((i) => binaBul(i.binaId)?.ad).join(', ')} haritada henüz işaretli değil.</Text>
      ) : null}
      <Text style={styles.kaynak}>© OpenStreetMap katkıda bulunanlar</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kutu: { borderRadius: 14, overflow: 'hidden', backgroundColor: '#EEF2F6', borderWidth: 1, borderColor: colors.line },
  not: { fontSize: 11, color: colors.gray, paddingHorizontal: 10, paddingTop: 6 },
  kaynak: { fontSize: 9, color: colors.grayLight, textAlign: 'right', paddingHorizontal: 8, paddingVertical: 4 },
});
