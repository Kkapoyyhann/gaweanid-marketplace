import type { CategoryResponse } from '@gaweanid/types';
import type { Category } from '@gaweanid/db';

import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/categories — public list of active service categories.
 * Used by the job posting form (T17) and worker onboarding (T14).
 * Ordered by name. Only `is_active = true` rows are returned.
 */
export async function GET() {
  try {
    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, icon, description, is_active')
      .eq('is_active', true)
      .order('name', { ascending: true })
      .returns<Category[]>();

    if (error) return fail(400, 'Gagal memuat kategori', error.message);

    const categories: CategoryResponse[] = (data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      icon: c.icon,
      description: c.description,
      is_active: c.is_active,
    }));

    return ok({ data: categories });
  } catch (err) {
    return toErrorResponse(err);
  }
}
