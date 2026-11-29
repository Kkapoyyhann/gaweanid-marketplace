/**
 * Category seed data + idempotent seeder (T16).
 *
 * The 8 initial GaweanID service categories with Indonesian names and Lucide
 * icon names. `seedCategories()` upserts on `slug`, so running it multiple
 * times is safe and never duplicates rows.
 *
 * Run standalone with: pnpm --filter @gaweanid/db db:seed
 * (env: NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { createServiceRoleClient } from '../src/server';
import type { Database } from '../src/database.types';

export interface CategorySeed {
  name: string;
  slug: string;
  icon: string;
  description: string;
}

/** The canonical 8 Phase 1 categories (order matches the task brief). */
export const CATEGORY_SEED: readonly CategorySeed[] = [
  { name: 'Servis AC', slug: 'servis-ac', icon: 'snowflake', description: 'Perbaikan & perawatan AC dan pendingin ruangan' },
  { name: 'Pipa & Ledeng', slug: 'pipa-ledeng', icon: 'wrench', description: 'Instalasi & perbaikan pipa, keran, dan saluran air' },
  { name: 'Listrik', slug: 'listrik', icon: 'zap', description: 'Instalasi & perbaikan kelistrikan rumah dan gedung' },
  { name: 'Kebersihan', slug: 'kebersihan', icon: 'sparkles', description: 'Jasa pembersihan rumah, kantor, dan area komersial' },
  { name: 'Tukang Bangunan', slug: 'tukang-bangunan', icon: 'hammer', description: 'Pembangunan & renovasi konstruksi' },
  { name: 'Cat & Finishing', slug: 'cat-finishing', icon: 'paintbrush', description: 'Pengecatan dinding dan finishing interior/eksterior' },
  { name: 'Taman & Landscape', slug: 'taman-landscape', icon: 'leaf', description: 'Perawatan taman dan penataan lanskap' },
  { name: 'Pindahan', slug: 'pindahan', icon: 'truck', description: 'Jasa angkut dan pindahan barang' },
] as const;

/**
 * Idempotent upsert of the category seed data. Accepts an optional client so
 * callers (e.g. integration tests) can inject their own; defaults to the
 * service-role client which bypasses RLS for seeding.
 */
export async function seedCategories(
  client?: SupabaseClient<Database>,
): Promise<{ seeded: number }> {
  const supabase = client ?? createServiceRoleClient();

  const { error } = await supabase
    .from('categories')
    .upsert(CATEGORY_SEED as unknown as never, { onConflict: 'slug' });

  if (error) {
    throw new Error(`Category seed failed: ${error.message}`);
  }

  return { seeded: CATEGORY_SEED.length };
}
