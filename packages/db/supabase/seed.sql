-- ============================================================================
-- GaweanID — Seed data
-- 8 initial service categories with Indonesian names + Lucide icon names.
-- Applied automatically by `supabase db reset`.
-- ============================================================================

INSERT INTO categories (name, slug, icon, description) VALUES
  ('Servis AC',        'servis-ac',        'snowflake',  'Perbaikan & perawatan AC dan pendingin ruangan'),
  ('Pipa & Ledeng',    'pipa-ledeng',      'wrench',      'Instalasi & perbaikan pipa, keran, dan saluran air'),
  ('Listrik',          'listrik',          'zap',         'Instalasi & perbaikan kelistrikan rumah dan gedung'),
  ('Kebersihan',       'kebersihan',       'sparkles',    'Jasa pembersihan rumah, kantor, dan area komersial'),
  ('Tukang Bangunan',  'tukang-bangunan',  'hammer',      'Pembangunan & renovasi konstruksi'),
  ('Cat & Finishing',  'cat-finishing',    'paintbrush',  'Pengecatan dinding dan finishing interior/eksterior'),
  ('Taman & Landscape','taman-landscape',  'leaf',        'Perawatan taman dan penataan lanskap'),
  ('Pindahan',         'pindahan',         'truck',       'Jasa angkut dan pindahan barang')
ON CONFLICT (slug) DO NOTHING;
