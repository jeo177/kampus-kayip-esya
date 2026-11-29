-- Kampüs Kayıp Eşya Ağı – Supabase şeması
-- Supabase panelinde: SQL Editor → New query → bu dosyanın tamamını yapıştır → Run.
-- Tekrar çalıştırılabilir (if not exists / or replace / drop policy if exists).

-- ─────────────────────────────── İLANLAR ───────────────────────────────
create table if not exists public.ilanlar (
  id               uuid primary key default gen_random_uuid(),
  yerel_id         text not null unique,               -- telefonda üretilen id; aynı ilan iki kez gelirse 409
  sahip            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tur              text not null check (tur in ('kayip', 'bulundu')),
  aciklama         text not null check (char_length(aciklama) between 5 and 300),
  kategori         text not null check (char_length(kategori) <= 40),
  bina_id          text not null check (char_length(bina_id) <= 40),
  zaman_baslangic  timestamptz not null,
  zaman_bitis      timestamptz not null check (zaman_bitis >= zaman_baslangic),
  foto_url         text check (foto_url is null or char_length(foto_url) <= 500),
  durum            text not null default 'aktif' check (durum in ('aktif', 'teslim-edildi')),
  olusturma        timestamptz not null default now(),
  -- "Buldum" ilanında fotoğraf zorunlu (uygulamadaki kuralın sunucu tarafı)
  constraint bulunan_fotolu check (tur <> 'bulundu' or foto_url is not null)
);
create index if not exists ilanlar_aktif_idx on public.ilanlar (durum, olusturma desc);

alter table public.ilanlar enable row level security;

-- Giriş yapmış (anonim dahil) herkes aktif ilanları görebilir: eşleştirme telefonda yapılıyor.
drop policy if exists "ilanlari herkes gorur" on public.ilanlar;
create policy "ilanlari herkes gorur" on public.ilanlar
  for select to authenticated using (true);

-- Herkes yalnızca kendi adına ilan ekler, yalnızca kendi ilanını değiştirir/siler.
drop policy if exists "kendi ilanini ekler" on public.ilanlar;
create policy "kendi ilanini ekler" on public.ilanlar
  for insert to authenticated with check (sahip = auth.uid());

drop policy if exists "kendi ilanini gunceller" on public.ilanlar;
create policy "kendi ilanini gunceller" on public.ilanlar
  for update to authenticated using (sahip = auth.uid()) with check (sahip = auth.uid());

drop policy if exists "kendi ilanini siler" on public.ilanlar;
create policy "kendi ilanini siler" on public.ilanlar
  for delete to authenticated using (sahip = auth.uid());

-- ─────────────────────────────── MESAJLAR ──────────────────────────────
create table if not exists public.mesajlar (
  id          uuid primary key default gen_random_uuid(),
  yerel_id    text not null unique,
  eslesme     text not null,                      -- `${kayip_yerel_id}|${bulunan_yerel_id}`
  kayip_id    text not null,
  bulunan_id  text not null,
  gonderen    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  metin       text not null check (char_length(metin) between 1 and 500),
  olusturma   timestamptz not null default now(),
  constraint eslesme_tutarli check (eslesme = kayip_id || '|' || bulunan_id)
);
create index if not exists mesajlar_eslesme_idx on public.mesajlar (eslesme, olusturma);

alter table public.mesajlar enable row level security;

-- Kullanıcı eşleşmedeki iki ilandan birinin sahibi mi?
create or replace function public.eslesmenin_tarafi(p_kayip text, p_bulunan text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.ilanlar
    where sahip = auth.uid()
      and ((yerel_id = p_kayip and tur = 'kayip') or (yerel_id = p_bulunan and tur = 'bulundu'))
  );
$$;

-- Mesajları yalnızca eşleşmenin iki tarafı okur ve yazar; başkası göremez.
drop policy if exists "taraflar mesajlari okur" on public.mesajlar;
create policy "taraflar mesajlari okur" on public.mesajlar
  for select to authenticated using (public.eslesmenin_tarafi(kayip_id, bulunan_id));

drop policy if exists "taraflar mesaj yazar" on public.mesajlar;
create policy "taraflar mesaj yazar" on public.mesajlar
  for insert to authenticated
  with check (gonderen = auth.uid() and public.eslesmenin_tarafi(kayip_id, bulunan_id));
-- Mesaj güncelleme/silme politikası yok: gönderilen mesaj değiştirilemez.

-- ─────────────────────────────── FOTOĞRAFLAR ───────────────────────────
-- Herkese açık okunur (ilan fotoğrafı), ama herkes yalnızca kendi klasörüne (kullanıcı id) yazar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotograflar', 'fotograflar', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "kendi klasorune foto yukler" on storage.objects;
create policy "kendi klasorune foto yukler" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotograflar' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "kendi fotosunu gunceller" on storage.objects;
create policy "kendi fotosunu gunceller" on storage.objects
  for update to authenticated
  using (bucket_id = 'fotograflar' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "kendi fotosunu siler" on storage.objects;
create policy "kendi fotosunu siler" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotograflar' and (storage.foldername(name))[1] = auth.uid()::text);

-- x-upsert ile yükleme (aynı ilanın fotoğrafını yeniden göndermek) SELECT izni de ister.
drop policy if exists "kendi fotosunu gorur" on storage.objects;
create policy "kendi fotosunu gorur" on storage.objects
  for select to authenticated
  using (bucket_id = 'fotograflar' and (storage.foldername(name))[1] = auth.uid()::text);
