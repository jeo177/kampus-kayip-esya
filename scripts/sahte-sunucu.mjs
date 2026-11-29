// Geliştirme için sahte Supabase REST sunucusu (yalnızca bilgisayarda, gerçek veri yok).
// Gerçek sunucu bağlanmadan offline kuyruğun ve hata mesajlarının uçtan uca denenmesini sağlar.
//   node scripts/sahte-sunucu.mjs [ok|hata500|ret400|yavas] [port]
// .env:  EXPO_PUBLIC_SUPABASE_URL=http://localhost:54321   EXPO_PUBLIC_SUPABASE_ANON_KEY=gelistirme
import http from 'node:http';

export function sahteSunucu(mod = 'ok') {
  const gelenler = [];
  const sunucu = http.createServer((istek, yanit) => {
    yanit.setHeader('Access-Control-Allow-Origin', '*');
    yanit.setHeader('Access-Control-Allow-Headers', 'apikey, authorization, content-type, prefer');
    yanit.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    if (istek.method === 'OPTIONS') return yanit.writeHead(204).end();
    if (istek.method !== 'POST' || istek.url !== '/rest/v1/ilanlar') return yanit.writeHead(404).end();
    let govde = '';
    istek.on('data', (p) => (govde += p));
    istek.on('end', () => {
      const ilan = JSON.parse(govde || '{}');
      if (mod === 'hata500') return yanit.writeHead(500).end();
      if (mod === 'ret400') return yanit.writeHead(400).end();
      if (mod === 'yavas') return; // hiç yanıt verme -> istemci zaman aşımına düşer
      if (gelenler.some((g) => g.yerel_id === ilan.yerel_id)) return yanit.writeHead(409).end();
      gelenler.push(ilan);
      console.log(`[sahte-sunucu] ilan alındı: ${ilan.tur} · ${ilan.aciklama}`);
      yanit.writeHead(201).end();
    });
  });
  return { sunucu, gelenler };
}

if (process.argv[1]?.endsWith('sahte-sunucu.mjs')) {
  const mod = process.argv[2] ?? 'ok';
  const port = Number(process.argv[3] ?? 54321);
  sahteSunucu(mod).sunucu.listen(port, () => console.log(`[sahte-sunucu] ${mod} modunda http://localhost:${port}`));
}
