/**
 * Idempotent category seed script (T16 foundation).
 * Run with: pnpm --filter @gaweanid/db db:seed
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in env.
 * Uses the service-role client to bypass RLS for seeding.
 */
import { createServiceRoleClient } from '../src/server';

const CATEGORIES = [
  { name: 'Servis AC', slug: 'servis-ac', icon: 'snowflake', description: 'Perbaikan & perawatan AC dan pendingin ruangan' },
  { name: 'Pipa & Ledeng', slug: 'pipa-ledeng', icon: 'wrench', description: 'Instalasi & perbaikan pipa, keran, dan saluran air' },
  { name: 'Listrik', slug: 'listrik', icon: 'zap', description: 'Instalasi & perbaikan kelistrikan rumah dan gedung' },
  { name: 'Kebersihan', slug: 'kebersihan', icon: 'sparkles', description: 'Jasa pembersihan rumah, kantor, dan area komersial' },
  { name: 'Tukang Bangunan', slug: 'tukang-bangunan', icon: 'hammer', description: 'Pembangunan & renovasi konstruksi' },
  { name: 'Cat & Finishing', slug: 'cat-finishing', icon: 'paintbrush', description: 'Pengecatan dinding dan finishing interior/eksterior' },
  { name: 'Taman & Landscape', slug: 'taman-landscape', icon: 'leaf', description: 'Perawatan taman dan penataan lanskap' },
  { name: 'Pindahan', slug: 'pindahan', icon: 'truck', description: 'Jasa angkut dan pindahan barang' },
];

async function main() {
  const supabase = createServiceRoleClient();

  const { error } = await supabase
    .from('categories')
    .upsert(CATEGORIES, { onConflict: 'slug' });

  if (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }

  console.warn(`Seeded ${CATEGORIES.length} categories.`);
}

main();
