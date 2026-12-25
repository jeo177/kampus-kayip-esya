-- EşleBul – kampüs kodu (giriş kapısı), 1. ADIM: hazırlık.
-- sema.sql ve guvenlik.sql'den SONRA çalıştırılır, tekrar çalıştırılabilir.
-- Bu adım hiçbir şeyi kapatmaz: uygulamanın eski sürümleri çalışmaya devam eder.
-- Kapıyı zorunlu yapmak için testçiler uygulamayı güncelledikten sonra giris-zorunlu.sql çalıştırılır.
--
-- Nasıl çalışır: her telefon yine anonim bir kullanıcıdır. İlk açılışta kampüs kodu sorulur; doğruysa
-- kullanıcı "kampus_uyeleri" tablosuna yazılır. Zorunlu adımdan sonra üye olmayan kimse ilan göremez,
-- veremez, yazışamaz. E-posta, ad, telefon numarası toplanmaz.
--
-- KODU AYARLAMAK İÇİN (bu dosyayı çalıştırdıktan sonra, kendi kodunu yazarak):
--   select public.kampus_kodunu_ayarla('KODUNU-BURAYA-YAZ');
-- Kod sunucuda yalnızca özet (SHA-256) olarak tutulur. Sızarsa aynı komutla değiştirilir; eski üyeler kalır.
-- Birini çıkarmak için:  delete from public.kampus_uyeleri where kullanici = '<kullanici-id>';

-- ─────────────────────────────── TABLOLAR ──────────────────────────────
create table if not exists public.kampus_ayar (
  tek        boolean primary key default true check (tek),   -- tek satır
  kod_ozeti  text not null,
  guncelleme timestamptz not null default now()
);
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

-- Yanlış kod denemeleri (kaba kuvveti yavaşlatmak için). Kişisel veri içermez.
create table if not exists public.kod_denemeleri (
  id        bigint generated always as identity primary key,
  kullanici uuid,
  zaman     timestamptz not null default now()
);
create index if not exists kod_denemeleri_zaman_idx on public.kod_denemeleri (zaman);
alter table public.kod_denemeleri enable row level security;
revoke all on public.kod_denemeleri from anon, authenticated;

-- ─────────────────────────────── FONKSİYONLAR ──────────────────────────
create or replace function public.kod_ozeti(p_kod text) returns text
language sql immutable as $$
  select encode(sha256(convert_to(upper(btrim(coalesce(p_kod, ''))), 'UTF8')), 'hex');
$$;

-- Kodu ayarlar. Yalnızca SQL Editor'den çalışır; uygulama çağıramaz.
create or replace function public.kampus_kodunu_ayarla(p_kod text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(btrim(coalesce(p_kod, ''))) < 6 then
    raise exception 'Kod en az 6 karakter olmalı';
  end if;
  insert into public.kampus_ayar (tek, kod_ozeti) values (true, public.kod_ozeti(p_kod))
  on conflict (tek) do update set kod_ozeti = excluded.kod_ozeti, guncelleme = now();
end $$;
revoke all on function public.kampus_kodunu_ayarla(text) from public, anon, authenticated;

-- Çağıran kullanıcı kampüs üyesi mi? (giris-zorunlu.sql'deki kurallar bunu kullanır)
create or replace function public.uye_mi() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.kampus_uyeleri where kullanici = auth.uid());
$$;
revoke all on function public.uye_mi() from public, anon;
grant execute on function public.uye_mi() to authenticated;

-- Kodu dener. Sonuç: 'ok' | 'yanlis' | 'cok-deneme' | 'yetkisiz'.
-- Kullanıcı başına saatte en çok 8, herkes için 10 dakikada en çok 100 yanlış deneme.
-- Kod hiç ayarlanmadıysa kapı açıktır (herkes üye olur).
create or replace function public.kampusa_katil(p_kod text) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid  uuid := auth.uid();
  ozet text;
begin
  if uid is null then return 'yetkisiz'; end if;
  if exists (select 1 from public.kampus_uyeleri where kullanici = uid) then return 'ok'; end if;

  select kod_ozeti into ozet from public.kampus_ayar;
  if ozet is null then
    insert into public.kampus_uyeleri (kullanici) values (uid) on conflict do nothing;
    return 'ok';
  end if;

  delete from public.kod_denemeleri where zaman < now() - interval '1 day';
  if (select count(*) from public.kod_denemeleri where kullanici = uid and zaman > now() - interval '1 hour') >= 8
     or (select count(*) from public.kod_denemeleri where zaman > now() - interval '10 minutes') >= 100 then
    return 'cok-deneme';
  end if;

  if public.kod_ozeti(p_kod) = ozet then
    insert into public.kampus_uyeleri (kullanici) values (uid) on conflict do nothing;
    return 'ok';
  end if;

  insert into public.kod_denemeleri (kullanici) values (uid);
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

-- ─────────────────────────────── İLAN SINIRI ───────────────────────────
-- Bir kullanıcının en çok 10 aktif ilanı olabilir: sahte ilanla listeyi doldurmak engellenir.
-- Hem eklemede hem de teslim edilmiş ilanı tekrar aktif yapma girişiminde (UPDATE) çalışır.
create or replace function public.ilan_siniri() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.durum = 'aktif'
     and (select count(*) from public.ilanlar
          where sahip = new.sahip and durum = 'aktif'
            and (tg_op = 'INSERT' or id <> new.id)) >= 10 then
    raise exception 'ilan-siniri';
  end if;
  return new;
end $$;
revoke all on function public.ilan_siniri() from public, anon, authenticated;

drop trigger if exists ilan_siniri_tetik on public.ilanlar;
create trigger ilan_siniri_tetik before insert or update of durum on public.ilanlar
  for each row execute function public.ilan_siniri();
