-- EşleBul – teslim sayacı. sema.sql'den SONRA çalıştırılır, tekrar çalıştırılabilir.
--
-- Teslim karşılıklı onayla tamamlanır: iki taraf da sohbette "teslim edildi" onayını gönderir
-- (mesajlar tablosunda '§teslim-edildi§' satırı). Biri onaylayınca ilanlar kapanmaz; ikisi de onaylayınca kapanır.
-- Bu fonksiyon, bu dönem iki tarafın da onayladığı teslimleri sayar. Mesaj içeriği ya da kimlik döndürmez, yalnızca sayı.

create or replace function public.teslim_sayisi()
returns integer language sql stable security definer set search_path = public as $$
  with donem as (
    -- Güz dönemi 1 Eylül'de, bahar dönemi 1 Şubat'ta başlar.
    select case
      when extract(month from now()) >= 9 then make_date(extract(year from now())::int, 9, 1)
      when extract(month from now()) >= 2 then make_date(extract(year from now())::int, 2, 1)
      else make_date(extract(year from now())::int - 1, 9, 1)
    end::timestamptz as baslangic
  )
  select count(*)::int from (
    select m.eslesme
    from public.mesajlar m, donem d
    where m.metin = '§teslim-edildi§'
    group by m.eslesme
    having count(distinct m.gonderen) >= 2 and max(m.olusturma) >= min(d.baslangic)
  ) t;
$$;
revoke all on function public.teslim_sayisi() from public, anon;
grant execute on function public.teslim_sayisi() to authenticated;
