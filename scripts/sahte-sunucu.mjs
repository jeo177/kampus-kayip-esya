// Geliştirme için sahte Supabase sunucusu (yalnızca bilgisayarda, bellek içi, gerçek veri yok).
// Uygulamanın kullandığı küçük alt kümeyi taklit eder: anonim giriş, ilanlar, mesajlar, fotoğraf yükleme
// ve RLS kurallarının özü (kendi ilanını siler, mesajı yalnızca eşleşmenin tarafları görür).
//   node scripts/sahte-sunucu.mjs [ok|hata500|ret400|yavas] [port]
// .env:  EXPO_PUBLIC_SUPABASE_URL=http://localhost:54321   EXPO_PUBLIC_SUPABASE_ANON_KEY=gelistirme
import http from 'node:http';
import { randomUUID } from 'node:crypto';

export function sahteSunucu(mod = 'ok') {
  const gelenler = []; // ilan satırları
  const mesajlar = [];
  const engeller = []; // { engelleyen, engellenen }
  const sikayetler = [];
  const fotolar = new Map();
  const tokenlar = new Map(); // erişim token -> kullanıcı id
  const yenilemeler = new Map(); // yenileme anahtarı -> kullanıcı id (tek kullanımlık, Supabase gibi)
  let saat = 0;
  const simdi = () => new Date(Date.now() + saat++).toISOString(); // sıralı, benzersiz zaman

  const kullanici = (istek) => tokenlar.get((istek.headers.authorization ?? '').replace('Bearer ', ''));
  const taraf = (uid, kayipId, bulunanId) =>
    gelenler.some((i) => i.sahip === uid && ((i.yerel_id === kayipId && i.tur === 'kayip') || (i.yerel_id === bulunanId && i.tur === 'bulundu')));
  const engelVar = (a, b) => engeller.some((e) => (e.engelleyen === a && e.engellenen === b) || (e.engelleyen === b && e.engellenen === a));
  const eslesmedeEngel = (uid, ...idler) => gelenler.some((i) => idler.includes(i.yerel_id) && i.sahip !== uid && engelVar(uid, i.sahip));
  const oturumVer = (uid) => {
    const token = randomUUID();
    tokenlar.set(token, uid);
    yenilemeler.set(`r-${token}`, uid);
    return { access_token: token, refresh_token: `r-${token}`, expires_in: 3600, user: { id: uid } };
  };

  const sunucu = http.createServer((istek, yanit) => {
    yanit.setHeader('Access-Control-Allow-Origin', '*');
    yanit.setHeader('Access-Control-Allow-Headers', 'apikey, authorization, content-type, prefer, x-upsert');
    yanit.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    if (istek.method === 'OPTIONS') return yanit.writeHead(204).end();
    const url = new URL(istek.url, 'http://x');
    const parcalar = [];
    istek.on('data', (p) => parcalar.push(p));
    istek.on('end', () => {
      const govde = Buffer.concat(parcalar);
      const json = (kod, veri) => yanit.writeHead(kod, { 'Content-Type': 'application/json' }).end(veri === undefined ? '' : JSON.stringify(veri));
      const jsonGovde = () => JSON.parse(govde.toString() || '{}');

      // ── Oturum ──
      if (url.pathname === '/auth/v1/signup' && istek.method === 'POST') return json(200, oturumVer(randomUUID()));
      if (url.pathname === '/auth/v1/token' && istek.method === 'POST') {
        const r = jsonGovde().refresh_token;
        const uid = yenilemeler.get(r);
        yenilemeler.delete(r); // kullanılmış anahtar bir daha geçmez
        return uid ? json(200, oturumVer(uid)) : json(400, { error: 'invalid_grant' });
      }

      // Herkese açık fotoğraf adresi giriş istemez (Image bileşeni başlık gönderemez).
      if (url.pathname.startsWith('/storage/v1/object/public/fotograflar/') && istek.method === 'GET') {
        const f = fotolar.get(url.pathname.slice('/storage/v1/object/public/fotograflar/'.length));
        return f ? yanit.writeHead(200, { 'Content-Type': f.tur }).end(f.govde) : json(404);
      }

      const uid = kullanici(istek);
      if (!uid) return json(401, { message: 'JWT gerekli' });
      if (mod === 'hata500') return json(500);
      if (mod === 'ret400') return json(400);
      if (mod === 'yavas') return; // hiç yanıt verme -> istemci zaman aşımına düşer

      // ── Fotoğraf ──
      if (url.pathname.startsWith('/storage/v1/object/fotograflar/') && istek.method === 'POST') {
        const yol = url.pathname.slice('/storage/v1/object/fotograflar/'.length);
        if (decodeURIComponent(yol.split('/')[0]) !== uid) return json(403, { message: 'RLS' });
        fotolar.set(yol, { govde, tur: istek.headers['content-type'] });
        return json(200, { Key: yol });
      }

      // ── İlanlar ──
      if (url.pathname === '/rest/v1/ilanlar') {
        if (istek.method === 'POST') {
          const ilan = jsonGovde();
          if (gelenler.some((g) => g.yerel_id === ilan.yerel_id)) return json(409);
          if (ilan.tur === 'bulundu' && !ilan.foto_url) return json(400, { message: 'bulunan_fotolu' });
          gelenler.push({ ...ilan, sahip: uid, durum: 'aktif', olusturma: simdi() });
          console.log(`[sahte-sunucu] ilan alındı: ${ilan.tur} · ${ilan.aciklama}`);
          return json(201);
        }
        if (istek.method === 'GET') {
          const sahip = url.searchParams.get('sahip') ?? '';
          if (sahip.startsWith('eq.')) return json(200, gelenler.filter((g) => g.sahip === sahip.slice(3)));
          const haric = sahip.replace('neq.', '');
          return json(200, gelenler.filter((g) => g.durum === 'aktif' && g.sahip !== haric && !engelVar(uid, g.sahip)).sort((a, b) => b.olusturma.localeCompare(a.olusturma)));
        }
        if (istek.method === 'PATCH') {
          const id = url.searchParams.get('yerel_id')?.replace('eq.', '');
          const ilan = gelenler.find((g) => g.yerel_id === id && g.sahip === uid); // RLS: yalnızca kendi ilanı
          if (ilan) Object.assign(ilan, { durum: jsonGovde().durum });
          return json(204);
        }
        if (istek.method === 'DELETE') {
          const id = url.searchParams.get('yerel_id')?.replace('eq.', '');
          const i = gelenler.findIndex((g) => g.yerel_id === id && g.sahip === uid); // RLS: yalnızca kendi ilanı
          if (i >= 0) gelenler.splice(i, 1);
          return json(204);
        }
      }

      // ── Mesajlar ──
      if (url.pathname === '/rest/v1/mesajlar') {
        if (istek.method === 'POST') {
          const m = jsonGovde();
          if (mesajlar.some((x) => x.yerel_id === m.yerel_id)) return json(409);
          if (!taraf(uid, m.kayip_id, m.bulunan_id) || eslesmedeEngel(uid, m.kayip_id, m.bulunan_id)) return json(403, { message: 'RLS' });
          mesajlar.push({ ...m, gonderen: uid, olusturma: simdi() });
          return json(201);
        }
        if (istek.method === 'GET') {
          const sonra = url.searchParams.get('olusturma')?.replace('gt.', '');
          return json(200, mesajlar.filter((m) => taraf(uid, m.kayip_id, m.bulunan_id) && !engelVar(uid, m.gonderen) && (!sonra || m.olusturma > sonra)));
        }
      }

      // ── Şikâyet, engel, hesap silme ──
      if (url.pathname === '/rest/v1/sikayetler' && istek.method === 'POST') {
        const s = jsonGovde();
        if (sikayetler.some((x) => x.yerel_id === s.yerel_id)) return json(409);
        sikayetler.push({ ...s, sikayet_eden: uid });
        console.log(`[sahte-sunucu] şikâyet alındı: ${s.neden}`);
        return json(201);
      }
      if (url.pathname === '/rest/v1/engeller') {
        if (istek.method === 'POST') {
          const { engellenen } = jsonGovde();
          if (engeller.some((e) => e.engelleyen === uid && e.engellenen === engellenen)) return json(409);
          engeller.push({ engelleyen: uid, engellenen });
          console.log('[sahte-sunucu] engel eklendi');
          return json(201);
        }
        if (istek.method === 'DELETE') {
          const i = engeller.findIndex((e) => e.engelleyen === uid && e.engellenen === url.searchParams.get('engellenen')?.replace('eq.', ''));
          if (i >= 0) engeller.splice(i, 1);
          return json(204);
        }
      }
      if (url.pathname === '/rest/v1/rpc/hesabimi_sil' && istek.method === 'POST') {
        const sil = (dizi, kosul) => { for (let i = dizi.length - 1; i >= 0; i--) if (kosul(dizi[i])) dizi.splice(i, 1); };
        sil(gelenler, (g) => g.sahip === uid);
        sil(mesajlar, (m) => m.gonderen === uid);
        sil(engeller, (e) => e.engelleyen === uid || e.engellenen === uid);
        for (const [t, u] of tokenlar) if (u === uid) tokenlar.delete(t);
        for (const [t, u] of yenilemeler) if (u === uid) yenilemeler.delete(t);
        return json(204);
      }
      return json(404);
    });
  });
  return { sunucu, gelenler, mesajlar, fotolar, engeller, sikayetler, tokenlariGecersizYap: () => tokenlar.clear() };
}

if (process.argv[1]?.endsWith('sahte-sunucu.mjs')) {
  const mod = process.argv[2] ?? 'ok';
  const port = Number(process.argv[3] ?? 54321);
  sahteSunucu(mod).sunucu.listen(port, () => console.log(`[sahte-sunucu] ${mod} modunda http://localhost:${port}`));
}
