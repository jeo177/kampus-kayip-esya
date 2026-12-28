-- EşleBul – kampüs kodu (giriş kapısı), kademeli kilit ve sunucu taraflı ilan sınırı.
-- sema.sql ve guvenlik.sql'den SONRA çalıştırılır, tekrar çalıştırılabilir.
-- Mevcut kampüs kodunu DEĞİŞTİRMEZ: kayıtlı kod_ozeti aynen çalışmaya devam eder.
--
-- YENİ KOD AYARLAMAK İÇİN (en az 10 karakter, hem harf hem rakam zorunlu, tuzlu özet):
--   select public.kampus_kodunu_ayarla('MAUN-2026-K9X4');
-- Birini çıkarmak için:
--   delete from public.kampus_uyeleri where kullanici = '<kullanici-id>';

create extension if not exists pgcrypto;

-- ─────────────────────────────── TABLOLAR ──────────────────────────────
create table if not exists public.kampus_ayar (
  tek        boolean primary key default true check (tek),   -- tek satır
  kod_ozeti  text not null,
  kod_tuzu   text,                                           -- null ise eski tuzsuz özet (geriye dönük uyumlu)
  guncelleme timestamptz not null default now()
);
alter table public.kampus_ayar add column if not exists kod_tuzu text;
alter table public.kampus_ayar enable row level security;     -- politika yok: uygulamadan okunamaz
revoke all on public.kampus_ayar from anon, authenticated;

create table if not exists public.kampus_uyeleri (
  kullanici uuid primary key references auth.users(id) on delete cascade,
  katilma   timestamptz not null default now()
);
alter table public.kampus_uyeleri enable row level security;
drop policy if exists "kendi uyeligini gorur" on public.kampus_uyeleri;
create policy "kendi uyeligini gorur" on public.kampus_uyeleri
  for select to authenticated using (kullanici = auth.uid());
revoke insert, update, delete on public.kampus_uyeleri from anon, authenticated;   -- yazma yalnızca kampusa_katil ile

-- Yanlış kod denemeleri (kullanıcı + IP özeti bazlı kaba kuvvet koruması). Ham IP tutulmaz.
create table if not exists public.kod_denemeleri (
  id        bigint generated always as identity primary key,
  kullanici uuid,
  ip_ozeti  text,
  zaman     timestamptz not null default now()
);
alter table public.kod_denemeleri add column if not exists ip_ozeti text;
create index if not exists kod_denemeleri_zaman_idx on public.kod_denemeleri (zaman);
create index if not exists kod_denemeleri_ip_idx on public.kod_denemeleri (ip_ozeti, zaman);
alter table public.kod_denemeleri enable row level security;
revoke all on public.kod_denemeleri from anon, authenticated;

-- İlan oluşturma hız kaydı (sil-yükle ile yeni anonim hesap açarak spam yapmayı önler). Ham IP tutulmaz.
create table if not exists public.ilan_olusturma_kaydi (
  id        bigint generated always as identity primary key,
  kullanici uuid not null,
  ip_ozeti  text,
  zaman     timestamptz not null default now()
);
create index if not exists ilan_olusturma_zaman_idx on public.ilan_olusturma_kaydi (zaman);
create index if not exists ilan_olusturma_ip_idx on public.ilan_olusturma_kaydi (ip_ozeti, zaman);
alter table public.ilan_olusturma_kaydi enable row level security;
revoke all on public.ilan_olusturma_kaydi from anon, authenticated;

-- ─────────────────────────────── YARDIMCI FONKSİYONLAR ─────────────────
create or replace function public.kod_ozeti(p_kod text) returns text
language sql immutable as $$
  select encode(sha256(convert_to(upper(btrim(coalesce(p_kod, ''))), 'UTF8')), 'hex');
$$;

create or replace function public.kod_ozeti_tuzlu(p_kod text, p_tuz text) returns text
language sql immutable as $$
  select encode(sha256(convert_to(coalesce(p_tuz, '') || ':' || upper(btrim(coalesce(p_kod, ''))), 'UTF8')), 'hex');
$$;

-- İstek başlığındaki IP adresinin yalnızca tek yönlü SHA-256 özetini döndürür (ham IP asla saklanmaz).
create or replace function public.istek_ip_ozeti() returns text
language plpgsql stable security definer set search_path = public as $$
declare
  basliklar json;
  ham_ip    text;
begin
  basliklar := nullif(current_setting('request.headers', true), '')::json;
  if basliklar is null then return null; end if;
  ham_ip := btrim(split_part(coalesce(basliklar->>'x-forwarded-for', basliklar->>'x-real-ip', ''), ',', 1));
  if ham_ip = '' then return null; end if;
  return encode(sha256(convert_to('eslebul-ip:' || ham_ip, 'UTF8')), 'hex');
exception when others then
  return null;
end $$;
revoke all on function public.istek_ip_ozeti() from public, anon, authenticated;

-- Kodu ayarlar (yalnızca SQL Editor'den çalışır; uygulama çağıramaz).
-- Tahmin edilmesini zorlaştırmak için en az 10 karakter + harf ve rakam zorunludur; rastgele tuzla özetlenir.
create or replace function public.kampus_kodunu_ayarla(p_kod text) returns void
language plpgsql security definer set search_path = public as $$
declare
  temiz text := btrim(coalesce(p_kod, ''));
  tuz   text;
begin
  if char_length(temiz) < 10 or temiz !~ '[A-Za-z]' or temiz !~ '[0-9]' then
    raise exception 'Kampüs kodu en az 10 karakter olmalı ve hem harf hem rakam içermelidir';
  end if;
  tuz := encode(gen_random_bytes(16), 'hex');
  insert into public.kampus_ayar (tek, kod_ozeti, kod_tuzu)
  values (true, public.kod_ozeti_tuzlu(temiz, tuz), tuz)
  on conflict (tek) do update
    set kod_ozeti = excluded.kod_ozeti,
        kod_tuzu = excluded.kod_tuzu,
        guncelleme = now();
end $$;
revoke all on function public.kampus_kodunu_ayarla(text) from public, anon, authenticated;

-- Çağıran kullanıcı kampüs üyesi mi? (giris-zorunlu.sql ve fotograf-guvenlik.sql bunu kullanır)
create or replace function public.uye_mi() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.kampus_uyeleri where kullanici = auth.uid());
$$;
revoke all on function public.uye_mi() from public, anon;
grant execute on function public.uye_mi() to authenticated;

-- Kodu dener. Sonuç: 'ok' | 'yanlis' | 'cok-deneme' | 'yetkisiz'.
-- Sunucu tarafı koruma (kullanıcı + IP özeti):
--   • 3 yanlış (son 1 saat) → 1 dk bekleme
--   • 5 yanlış (son 1 saat) → 15 dk bekleme
--   • 8 yanlış (son 24 saat) → 24 saat kilit
--   • Küresel sel koruması: son 10 dakikada 100 yanlış deneme
create or replace function public.kampusa_katil(p_kod text) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid           uuid := auth.uid();
  v_ip          text := public.istek_ip_ozeti();
  ozet          text;
  tuz           text;
  deneme_24s    int;
  deneme_1s     int;
  son_deneme    timestamptz;
  dogru_mu      boolean;
begin
  if uid is null then return 'yetkisiz'; end if;
  if exists (select 1 from public.kampus_uyeleri where kullanici = uid) then return 'ok'; end if;

  select kod_ozeti, kod_tuzu into ozet, tuz from public.kampus_ayar;
  if ozet is null then
    insert into public.kampus_uyeleri (kullanici) values (uid) on conflict do nothing;
    return 'ok';
  end if;

  delete from public.kod_denemeleri where zaman < now() - interval '2 days';

  -- Kullanıcı veya aynı IP özetinden gelen son 24 saatlik ve 1 saatlik yanlış denemeler
  select count(*), max(zaman)
    into deneme_24s, son_deneme
  from public.kod_denemeleri
  where zaman > now() - interval '24 hours'
    and (kullanici = uid or (v_ip is not null and ip_ozeti = v_ip));

  select count(*)
    into deneme_1s
  from public.kod_denemeleri
  where zaman > now() - interval '1 hour'
    and (kullanici = uid or (v_ip is not null and ip_ozeti = v_ip));

  if deneme_24s >= 8
     or (deneme_1s >= 5 and son_deneme > now() - interval '15 minutes')
     or (deneme_1s >= 3 and son_deneme > now() - interval '1 minute')
     or (select count(*) from public.kod_denemeleri where zaman > now() - interval '10 minutes') >= 100 then
    return 'cok-deneme';
  end if;

  -- Mevcut (tuzsuz) kodla da, yeni (tuzlu) kodla da geriye dönük uyumlu doğrulama
  if tuz is not null then
    dogru_mu := (public.kod_ozeti_tuzlu(p_kod, tuz) = ozet);
  else
    dogru_mu := (public.kod_ozeti(p_kod) = ozet);
  end if;

  if dogru_mu then
    insert into public.kampus_uyeleri (kullanici) values (uid) on conflict do nothing;
    return 'ok';
  end if;

  insert into public.kod_denemeleri (kullanici, ip_ozeti) values (uid, v_ip);
  return 'yanlis';
end $$;
revoke all on function public.kampusa_katil(text) from public, anon;
grant execute on function public.kampusa_katil(text) to authenticated;

-- ─────────────────────────────── MEVCUT KULLANICILAR ───────────────────
-- Kod istenmeden önce uygulamayı kullanmış testçiler üye sayılır.
insert into public.kampus_uyeleri (kullanici)
select distinct u from (
  select sahip as u from public.ilanlar
  union select gonderen from public.mesajlar
  union select engelleyen from public.engeller
) t where u is not null
on conflict do nothing;

-- ─────────────────────────────── İLAN SINIRI & SPAM KORUMASI ───────────
-- 1) Kullanıcı başına en çok 10 aktif ilan (hem INSERT hem de teslim->aktif UPDATE için).
-- 2) Uygulamayı silip yeni anonim kimlik alarak sınırı aşmaya karşı sunucu hız koruması:
--    • Kullanıcı veya aynı IP özetinden son 1 saatte en çok 5, son 24 saatte en çok 10 yeni ilan
--    • Kampüs geneli ani spam tavanı: son 10 dakikada en çok 50 yeni ilan
create or replace function public.ilan_siniri() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_ip text := public.istek_ip_ozeti();
begin
  if new.durum = 'aktif'
     and (select count(*) from public.ilanlar
          where sahip = new.sahip and durum = 'aktif'
            and (tg_op = 'INSERT' or id <> new.id)) >= 10 then
    raise exception 'ilan-siniri';
  end if;

  if tg_op = 'INSERT' then
    delete from public.ilan_olusturma_kaydi where zaman < now() - interval '2 days';

    if (select count(*) from public.ilan_olusturma_kaydi
        where zaman > now() - interval '1 hour'
          and (kullanici = new.sahip or (v_ip is not null and ip_ozeti = v_ip))) >= 5
       or (select count(*) from public.ilan_olusturma_kaydi
           where zaman > now() - interval '24 hours'
             and (kullanici = new.sahip or (v_ip is not null and ip_ozeti = v_ip))) >= 10
       or (select count(*) from public.ilan_olusturma_kaydi
           where zaman > now() - interval '10 minutes') >= 50 then
      raise exception 'ilan-siniri';
    end if;

    insert into public.ilan_olusturma_kaydi (kullanici, ip_ozeti) values (new.sahip, v_ip);
  end if;

  return new;
end $$;
revoke all on function public.ilan_siniri() from public, anon, authenticated;

drop trigger if exists ilan_siniri_tetik on public.ilanlar;
create trigger ilan_siniri_tetik before insert or update of durum on public.ilanlar
  for each row execute function public.ilan_siniri();
