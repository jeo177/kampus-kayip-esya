-- EşleBul – şikâyet, engelleme ve hesap silme (sema.sql'den SONRA çalıştırılır, tekrar çalıştırılabilir)

-- ─────────────────────────────── ENGELLER ──────────────────────────────
create table if not exists public.engeller (
  engelleyen  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  engellenen  uuid not null references auth.users(id) on delete cascade,
  olusturma   timestamptz not null default now(),
  primary key (engelleyen, engellenen),
  constraint kendini_engelleyemez check (engelleyen <> engellenen)
);
create index if not exists engeller_engellenen_idx on public.engeller (engellenen);
alter table public.engeller enable row level security;

-- Herkes yalnızca kendi engel listesini görür ve değiştirir; kimin onu engellediğini göremez.
drop policy if exists "kendi engellerini gorur" on public.engeller;
create policy "kendi engellerini gorur" on public.engeller
  for select to authenticated using (engelleyen = auth.uid());
drop policy if exists "kendi adina engeller" on public.engeller;
create policy "kendi adina engeller" on public.engeller
  for insert to authenticated with check (engelleyen = auth.uid());
drop policy if exists "kendi engelini kaldirir" on public.engeller;
create policy "kendi engelini kaldirir" on public.engeller
  for delete to authenticated using (engelleyen = auth.uid());

-- Bu kullanıcıyla aramda (hangi yönde olursa olsun) engel var mı?
create or replace function public.engel_var(p_diger uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.engeller
    where (engelleyen = auth.uid() and engellenen = p_diger)
       or (engelleyen = p_diger and engellenen = auth.uid())
  );
$$;

-- Eşleşmenin karşı tarafıyla aramda engel var mı?
create or replace function public.eslesmede_engel_var(p_kayip text, p_bulunan text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.ilanlar
    where yerel_id in (p_kayip, p_bulunan) and sahip <> auth.uid() and public.engel_var(sahip)
  );
$$;

-- Engelli taraflar birbirinin ilanını görmez.
drop policy if exists "ilanlari herkes gorur" on public.ilanlar;
create policy "ilanlari herkes gorur" on public.ilanlar
  for select to authenticated using (sahip = auth.uid() or not public.engel_var(sahip));

-- Engelli taraflar birbirine yazamaz ve engelden sonra birbirinin mesajını okuyamaz.
drop policy if exists "taraflar mesajlari okur" on public.mesajlar;
create policy "taraflar mesajlari okur" on public.mesajlar
  for select to authenticated
  using (public.eslesmenin_tarafi(kayip_id, bulunan_id) and (gonderen = auth.uid() or not public.engel_var(gonderen)));

drop policy if exists "taraflar mesaj yazar" on public.mesajlar;
create policy "taraflar mesaj yazar" on public.mesajlar
  for insert to authenticated
  with check (gonderen = auth.uid()
    and public.eslesmenin_tarafi(kayip_id, bulunan_id)
    and not public.eslesmede_engel_var(kayip_id, bulunan_id));

-- ─────────────────────────────── ŞİKÂYETLER ────────────────────────────
-- Kullanıcı yalnızca ekler. Okuma politikası yok: şikâyetleri yalnızca geliştirici, Supabase panelinden görür.
create table if not exists public.sikayetler (
  id              uuid primary key default gen_random_uuid(),
  yerel_id        text not null unique,
  sikayet_eden    uuid default auth.uid() references auth.users(id) on delete set null,
  sikayet_edilen  uuid,
  ilan_id         text check (char_length(ilan_id) <= 100),
  eslesme         text check (char_length(eslesme) <= 200),
  neden           text not null check (neden in ('uygunsuz', 'taciz', 'dolandiricilik', 'yaniltici', 'diger')),
  icerik          text check (char_length(icerik) <= 2000),  -- ilan silinse de incelenebilsin diye o anki metin
  durum           text not null default 'yeni' check (durum in ('yeni', 'incelendi')),
  olusturma       timestamptz not null default now()
);
alter table public.sikayetler enable row level security;
drop policy if exists "sikayet eder" on public.sikayetler;
create policy "sikayet eder" on public.sikayetler
  for insert to authenticated with check (sikayet_eden = auth.uid() and durum = 'yeni');

-- ─────────────────────────────── HESAP SİLME ───────────────────────────
-- Kullanıcıyı siler; ilanları, mesajları ve engelleri "on delete cascade" ile birlikte silinir.
create or replace function public.hesabimi_sil()
returns void language sql security definer set search_path = public as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.hesabimi_sil() from public, anon;
grant execute on function public.hesabimi_sil() to authenticated;
