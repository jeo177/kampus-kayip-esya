-- EşleBul – fotoğraftan tanınan eşya. sema.sql'den SONRA çalıştırılır, tekrar çalıştırılabilir.
--
-- Telefon, ilan fotoğrafındaki eşyayı ve rengi kendi içinde tanır (Google ML Kit, internetsiz) ve ilanla birlikte
-- kısa bir etiket olarak gönderir (ör. "siyah telefon"). Fotoğrafın kendisi işlenmez; yalnızca bu kısa yazı saklanır.
-- Eşleştirme telefonda yapılır: etiket açıklamaya eklenerek karşılaştırılır.
-- Bu dosya çalıştırılmadan önce uygulama ilanı etiketsiz gönderir; hiçbir ilan kaybolmaz.

alter table public.ilanlar add column if not exists foto_etiket text
  check (foto_etiket is null or char_length(foto_etiket) <= 60);
