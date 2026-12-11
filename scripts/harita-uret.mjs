// Kampüs haritası verisini OpenStreetMap çıktısından üretir.
// Girdi : scripts/veri/kampus-osm.json (Overpass API, "out geom" biçimi)
// Çıktı : src/harita/kampusVerisi.js (metre cinsinden düzlem koordinatlar)
//         --onizleme verilirse binaları numaralı gösteren bir SVG de yazar.
// Veri © OpenStreetMap katkıda bulunanlar, ODbL 1.0 lisansıyla.
import { readFileSync, writeFileSync } from 'node:fs';

const KAMPUS_ID = 476621341; // OSM'deki "Muş Alparslan Üniversitesi" alanı
const d = JSON.parse(readFileSync(new URL('./veri/kampus-osm.json', import.meta.url), 'utf8'));
const kampus = d.elements.find((e) => e.id === KAMPUS_ID);

// Başlangıç noktası: Merkez Kütüphane (sabitler.js'teki x/y'ler de buna göre).
const kutuphane = d.elements.find((e) => e.id === 694297093);
const merkez = ortala(kutuphane.geometry);
const LAT0 = merkez.lat;
const LON0 = merkez.lon;
const MX = 111320 * Math.cos((LAT0 * Math.PI) / 180); // 1 derece boylam kaç metre
const MY = 110540; // 1 derece enlem kaç metre

// Kuzey yukarı: y kuzeye doğru artar (ekranda çizilirken ters çevrilir).
const duzle = (p) => [Math.round((p.lon - LON0) * MX), Math.round((p.lat - LAT0) * MY)];

function ortala(g) {
  const n = g.length;
  return { lat: g.reduce((s, p) => s + p.lat, 0) / n, lon: g.reduce((s, p) => s + p.lon, 0) / n };
}

function icindeMi([x, y], cokgen) {
  let ic = false;
  for (let i = 0, j = cokgen.length - 1; i < cokgen.length; j = i++) {
    const [xi, yi] = cokgen[i];
    const [xj, yj] = cokgen[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
}

// Ardışık aynı noktaları at (yuvarlamadan sonra oluşur).
const tekille = (l) => l.filter((p, i) => i === 0 || p[0] !== l[i - 1][0] || p[1] !== l[i - 1][1]);

const sinir = tekille(kampus.geometry.map(duzle));
const PAY = 60; // sınırın hemen dışındaki yollar da görünsün
const [minX, maxX] = [Math.min(...sinir.map((p) => p[0])) - PAY, Math.max(...sinir.map((p) => p[0])) + PAY];
const [minY, maxY] = [Math.min(...sinir.map((p) => p[1])) - PAY, Math.max(...sinir.map((p) => p[1])) + PAY];
const kutuda = ([x, y]) => x >= minX && x <= maxX && y >= minY && y <= maxY;

const binalar = d.elements
  .filter((e) => e.tags?.building && e.geometry)
  .map((e) => ({ osm: e.id, ad: e.tags.name ?? null, nokta: tekille(e.geometry.map(duzle)) }))
  .filter((b) => icindeMi(merkezNokta(b.nokta), sinir));

function merkezNokta(l) {
  const n = l.length;
  return [Math.round(l.reduce((s, p) => s + p[0], 0) / n), Math.round(l.reduce((s, p) => s + p[1], 0) / n)];
}

const ONEMLI = new Set(['secondary', 'tertiary', 'tertiary_link', 'residential', 'unclassified']);
const yollar = d.elements
  .filter((e) => e.tags?.highway && e.geometry)
  .map((e) => ({ ana: ONEMLI.has(e.tags.highway), nokta: tekille(e.geometry.map(duzle)).filter(kutuda) }))
  .filter((y) => y.nokta.length > 1);

const cikti = `// OTOMATİK ÜRETİLDİ: node scripts/harita-uret.mjs
// Kaynak: OpenStreetMap (© OpenStreetMap katkıda bulunanlar, ODbL 1.0).
// Koordinatlar Merkez Kütüphane'ye göre metre: x doğuya, y kuzeye doğru artar.
export const KAMPUS_SINIRI = ${JSON.stringify(sinir)};
export const HARITA_KUTUSU = ${JSON.stringify({ minX, maxX, minY, maxY })};
export const HARITA_BINALARI = ${JSON.stringify(binalar.map((b) => ({ osm: b.osm, merkez: merkezNokta(b.nokta), nokta: b.nokta })))};
export const HARITA_YOLLARI = ${JSON.stringify(yollar)};
`;
writeFileSync(new URL('../src/harita/kampusVerisi.js', import.meta.url), cikti);
console.log(`bina: ${binalar.length}, yol: ${yollar.length}, boyut: ${(cikti.length / 1024).toFixed(1)} KB`);

// Önizleme: her binanın OSM id'si ve adı, binaları haritada tanımak için.
if (process.argv.includes('--onizleme')) {
  const g = maxX - minX;
  const y = maxY - minY;
  const yol = (l) => l.map(([px, py]) => `${px - minX},${maxY - py}`).join(' ');
  const parcalar = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g} ${y}" width="${g * 1.4}" height="${y * 1.4}" font-family="Segoe UI" >`,
    `<rect width="100%" height="100%" fill="#F1F5F9"/>`,
    `<polygon points="${yol(sinir)}" fill="#E2F0E5" stroke="#94A3B8" stroke-width="2"/>`,
    ...yollar.map((r) => `<polyline points="${yol(r.nokta)}" fill="none" stroke="${r.ana ? '#CBD5E1' : '#E2E8F0'}" stroke-width="${r.ana ? 7 : 3}"/>`),
  ];
  binalar.forEach((b, i) => {
    const [cx, cy] = merkezNokta(b.nokta);
    parcalar.push(`<polygon points="${yol(b.nokta)}" fill="${b.ad ? '#93C5FD' : '#FDE68A'}" stroke="#334155" stroke-width="1"/>`);
    parcalar.push(`<text x="${cx - minX}" y="${maxY - cy}" font-size="11" text-anchor="middle" fill="#0F172A">${i + 1}${b.ad ? ' ' + b.ad.replace('Muş Alparslan Üniversitesi ', '') : ''}</text>`);
  });
  parcalar.push('</svg>');
  const yolu = process.argv[process.argv.indexOf('--onizleme') + 1];
  writeFileSync(yolu, parcalar.join('\n'));
  console.log('önizleme:', yolu);
  binalar.forEach((b, i) => console.log(i + 1, b.osm, b.ad ?? '-', merkezNokta(b.nokta).join(',')));
}
