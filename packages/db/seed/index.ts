/**
 * Seed entrypoint (T16).
 * Run with: pnpm --filter @gaweanid/db db:seed
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in env.
 * Delegates to the per-domain seeders in this folder.
 */
import { seedCategories } from './categories';

async function main() {
  try {
    const { seeded } = await seedCategories();
    console.warn(`Seeded ${seeded} categories.`);
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

main();
