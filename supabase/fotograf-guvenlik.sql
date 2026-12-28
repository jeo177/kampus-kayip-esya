-- EşleBul – Fotoğraf Depolama Güvenliği (Private Bucket + Signed URL + Storage RLS).
--
-- ÖNEMLİ GEÇİŞ NOTU:
--   Bu dosya fotograflar kovasını herkese açık (public=true) durumdan ÖZEL (public=false)
--   duruma geçirir. Eski uygulama sürümleri (Signed URL desteği olmayan 0.9.1 / 0.10.0)
--   public URL beklediği için, bu dosyayı Google Play'de Signed URL destekli yeni sürüm
--   yayına alındıktan SONRA çalıştır.
--
-- Tekrar çalıştırılabilir.
-- Geri almak için:
--   update storage.buckets set public = true where id = 'fotograflar';

-- 1) Kovayı özel (private) yap: doğrudan herkese açık URL erişimi kapanır.
update storage.buckets
set public = false
where id = 'fotograflar';

-- 2) Storage SELECT kuralı: yalnızca kampüs üyesi olan ve fotoğraf sahibini engellememiş
--    (veya sahibi tarafından engellenmemiş) kimlikli kullanıcılar süreli (Signed) URL alabilir.
drop policy if exists "kendi fotosunu gorur" on storage.objects;
drop policy if exists "kampus uyeleri fotolari imzalayabilir" on storage.objects;
create policy "kampus uyeleri fotolari imzalayabilir" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'fotograflar'
    and (
      -- Kendi klasörüne her zaman erişebilir (x-upsert ve kendi ilanları için)
      (storage.foldername(name))[1] = auth.uid()::text
      or (
        -- Başkasının fotoğrafı: kampüs üyesi olmalı ve aralarında engel olmamalı
        public.uye_mi()
        and (
          (storage.foldername(name))[1] !~* '^[0-9a-f-]{36}$'
          or not public.engel_var(auth.uid(), ((storage.foldername(name))[1])::uuid)
        )
      )
    )
  );
