-- EşleBul – kampüs kodu, 2. ADIM: kapıyı ZORUNLU yap.
-- Önce giris.sql çalıştırılmış ve kod ayarlanmış olmalı. Bu dosyayı ancak testçiler uygulamayı güncelledikten
-- (kod ekranı olan sürüm) sonra çalıştır: eski sürüm kodu bilmediği için çalışmayı bırakır.
-- Tekrar çalıştırılabilir.
--
-- "restrictive" kurallar mevcut kurallarla VE'lenir: üye olmayan, diğer kurallar izin verse bile hiçbir şey yapamaz.
-- Geri almak için (kapıyı tekrar açar):
--   drop policy "sadece kampus uyeleri" on public.ilanlar;   (mesajlar, engeller, sikayetler için de)
--   drop policy "sadece kampus uyeleri foto" on storage.objects;

do $$
declare t text;
begin
  foreach t in array array['ilanlar', 'mesajlar', 'engeller', 'sikayetler'] loop
    execute format('drop policy if exists "sadece kampus uyeleri" on public.%I', t);
    execute format(
      'create policy "sadece kampus uyeleri" on public.%I as restrictive for all to authenticated using (public.uye_mi()) with check (public.uye_mi())',
      t);
  end loop;
end $$;

drop policy if exists "sadece kampus uyeleri foto" on storage.objects;
create policy "sadece kampus uyeleri foto" on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'fotograflar' or public.uye_mi())
  with check (bucket_id <> 'fotograflar' or public.uye_mi());
