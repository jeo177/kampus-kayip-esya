-- EşleBul – anlık bildirim (sunucu tarafı). sema.sql ve guvenlik.sql'den SONRA çalıştırılır, tekrar çalıştırılabilir.
--
-- Nasıl çalışır: telefon, Expo'dan aldığı bildirim jetonunu "jeton_kaydet" ile sunucuya bırakır.
-- Yeni bir mesaj ya da ilan eklenince aşağıdaki tetikleyiciler Expo'nun push servisine (ücretsiz) istek atar:
--   • mesaj:  alıcıya, içeriği taşımayan görünür bir bildirim ("Yeni mesaj") gider.
--   • ilan:   karşı türde aktif ilanı olan kişilere GÖRÜNMEZ bir uyandırma gider; telefon eşleştirmeyi kendi
--             hesaplar ve gerçekten eşleşme varsa bildirimi kendisi gösterir (eşleştirme telefonda olduğu için).
-- Bildirim gönderilemese bile ilan ya da mesaj kaydı ASLA engellenmez (her tetikleyici hatayı yutar).

create extension if not exists pg_net with schema extensions;

-- ─────────────────────────────── JETONLAR ──────────────────────────────
create table if not exists public.cihaz_jetonlari (
  jeton      text primary key check (char_length(jeton) between 20 and 200),
  kullanici  uuid not null references auth.users(id) on delete cascade,
  guncelleme timestamptz not null default now()
);
create index if not exists cihaz_jetonlari_kullanici_idx on public.cihaz_jetonlari (kullanici);
alter table public.cihaz_jetonlari enable row level security;      -- politika yok: yalnızca aşağıdaki fonksiyonlar
revoke all on public.cihaz_jetonlari from anon, authenticated;

-- Aynı jeton başka bir (yeni anonim) kullanıcıya geçebilir: telefon hesabını sıfırladıysa jeton yeni sahibine bağlanır.
create or replace function public.jeton_kaydet(p_jeton text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'yetkisiz'; end if;
  insert into public.cihaz_jetonlari (jeton, kullanici) values (p_jeton, auth.uid())
  on conflict (jeton) do update set kullanici = auth.uid(), guncelleme = now();
end $$;

create or replace function public.jeton_sil(p_jeton text) returns void
language sql security definer set search_path = public as $$
  delete from public.cihaz_jetonlari where jeton = p_jeton and kullanici = auth.uid();
$$;

revoke all on function public.jeton_kaydet(text), public.jeton_sil(text) from public, anon;
grant execute on function public.jeton_kaydet(text), public.jeton_sil(text) to authenticated;

-- ─────────────────────────────── GÖNDERİM ──────────────────────────────
-- Verilen kullanıcıların bütün cihazlarına, 100'lük kümeler hâlinde Expo push servisine gönderir.
-- Uygulamadan ÇAĞRILAMAZ (yoksa herkes herkese istediği bildirimi atardı).
create or replace function public.bildirim_gonder(p_kullanicilar uuid[], p_govde jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare kume jsonb;
begin
  for kume in
    select jsonb_agg(p_govde || jsonb_build_object('to', jeton))
    from (
      select jeton, (row_number() over (order by jeton) - 1) / 100 as grup
      from public.cihaz_jetonlari where kullanici = any(p_kullanicilar)
    ) t
    group by grup
  loop
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := kume,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json'));
  end loop;
exception when others then
  raise warning 'bildirim gonderilemedi: %', sqlerrm;
end $$;
revoke all on function public.bildirim_gonder(uuid[], jsonb) from public, anon, authenticated;

-- ─────────────────────────────── MESAJ ─────────────────────────────────
create or replace function public.mesaj_bildirimi() returns trigger
language plpgsql security definer set search_path = public as $$
declare alicilar uuid[]; tamam boolean;
begin
  -- Teslim karşılıklı onaylıdır: alıcı daha önce onayladıysa bu ikinci onaydır, teslim tamamlanmıştır.
  select exists (select 1 from public.mesajlar m
                 where m.eslesme = new.eslesme and m.metin = '§teslim-edildi§' and m.gonderen <> new.gonderen) into tamam;
  select array_agg(distinct i.sahip) into alicilar
  from public.ilanlar i
  where i.yerel_id in (new.kayip_id, new.bulunan_id)
    and i.sahip <> new.gonderen
    and not exists (
      select 1 from public.engeller e
      where (e.engelleyen = i.sahip and e.engellenen = new.gonderen)
         or (e.engelleyen = new.gonderen and e.engellenen = i.sahip));

  if alicilar is not null then
    perform public.bildirim_gonder(alicilar, jsonb_build_object(
      'title', case when new.metin <> '§teslim-edildi§' then 'Yeni mesaj'
                    when tamam then 'Teslim tamamlandı' else 'Teslim onayı' end,
      'body',  case when new.metin <> '§teslim-edildi§' then 'Eşleşme sohbetinde yeni bir mesajın var.'
                    when tamam then 'İki taraf da onayladı, ilanlar kapatıldı.'
                    else 'Karşı taraf eşyanın teslim edildiğini onayladı. Sen de onaylayınca ilan kapanır.' end,
      'data',  jsonb_build_object('tur', 'mesaj', 'anahtar', new.eslesme),
      'channelId', 'eslesmeler', 'sound', 'default', 'priority', 'high', 'ttl', 86400));
  end if;
  return new;
exception when others then
  raise warning 'mesaj bildirimi atlandi: %', sqlerrm;
  return new;
end $$;
revoke all on function public.mesaj_bildirimi() from public, anon, authenticated;

drop trigger if exists mesaj_bildirimi_tetik on public.mesajlar;
create trigger mesaj_bildirimi_tetik after insert on public.mesajlar
  for each row execute function public.mesaj_bildirimi();

-- ─────────────────────────────── İLAN ──────────────────────────────────
-- Yeni ilan eklenince karşı türde aktif ilanı olan kişilerin telefonu uyandırılır; eşleşme olup olmadığına telefon karar verir.
create or replace function public.ilan_bildirimi() returns trigger
language plpgsql security definer set search_path = public as $$
declare alicilar uuid[];
begin
  select array_agg(distinct i.sahip) into alicilar
  from public.ilanlar i
  where i.durum = 'aktif' and i.tur <> new.tur and i.sahip <> new.sahip
    and not exists (
      select 1 from public.engeller e
      where (e.engelleyen = i.sahip and e.engellenen = new.sahip)
         or (e.engelleyen = new.sahip and e.engellenen = i.sahip));

  if alicilar is not null then
    perform public.bildirim_gonder(alicilar, jsonb_build_object(
      'data', jsonb_build_object('tur', 'esitle'), 'priority', 'high', 'ttl', 600, '_contentAvailable', true));
  end if;
  return new;
exception when others then
  raise warning 'ilan bildirimi atlandi: %', sqlerrm;
  return new;
end $$;
revoke all on function public.ilan_bildirimi() from public, anon, authenticated;

drop trigger if exists ilan_bildirimi_tetik on public.ilanlar;
create trigger ilan_bildirimi_tetik after insert on public.ilanlar
  for each row execute function public.ilan_bildirimi();
