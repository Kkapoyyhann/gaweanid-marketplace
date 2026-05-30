-- =============================================================================
-- GaweanID — seed data (Phase 0/1)
-- File: supabase/seed.sql
-- Source: planning/tasks/T5 + T16
-- 8 Indonesian service categories — names align with planning/00-overview.md.
-- =============================================================================

insert into public.categories (name, slug, icon, description, is_active) values
  ('AC & Pendingin', 'ac-pendingin', 'snowflake', 'Servis dan perbaikan AC, kulkas, pendingin udara.', true),
  ('Pipa & Ledeng', 'pipa-ledeng', 'wrench', 'Saluran air, kebocoran, pemasangan pipa.', true),
  ('Listrik', 'listrik', 'zap', 'Instalasi dan perbaikan kelistrikan rumah.', true),
  ('Kebersihan', 'kebersihan', 'sparkles', 'Bersih-bersih rumah, kantor, pasca renovasi.', true),
  ('Tukang Bangunan', 'tukang-bangunan', 'hammer', 'Pertukangan, renovasi, dan perbaikan struktur.', true),
  ('Cat & Finishing', 'cat-finishing', 'paintbrush', 'Cat dinding, plafon, dan finishing interior.', true),
  ('Taman & Landscape', 'taman-landscape', 'leaf', 'Perawatan taman, potong rumput, landscaping.', true),
  ('Pindahan', 'pindahan', 'truck', 'Jasa pindahan rumah, kantor, dan packing.', true)
on conflict (slug) do nothing;
