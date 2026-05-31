import { CategoryInputSchema, type CategoryResponse } from '@gaweanid/types';

import { requireAdminApi } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

/**
 * GET /api/admin/categories — All categories with job counts (T23). Admin only.
 */
export async function GET() {
  try {
    await requireAdminApi(await getServerSupabase());
    const admin = getAdminSupabase();

    const { data: categories, error } = await admin
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) return fail(400, 'Gagal memuat kategori', error.message);

    // Attach job counts per category.
    const withCounts: CategoryResponse[] = await Promise.all(
      (categories ?? []).map(async (c) => {
        const { count } = await admin
          .from('jobs')
          .select('*', { count: 'exact', head: true })
          .eq('category_id', c.id);
        return { ...c, job_count: count ?? 0 };
      }),
    );

    return ok({ data: withCounts });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/admin/categories — Create a category (T23). Admin only.
 */
export async function POST(req: Request) {
  try {
    await requireAdminApi(await getServerSupabase());
    const body = await readJson(req);
    const input = CategoryInputSchema.parse(body);

    const admin = getAdminSupabase();
    const { data: created, error } = await admin
      .from('categories')
      .insert({
        name: input.name,
        slug: input.slug,
        icon: input.icon ?? null,
        description: input.description ?? null,
        is_active: input.is_active,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return fail(409, 'Nama atau slug kategori sudah digunakan');
      }
      return fail(400, 'Gagal membuat kategori', error.message);
    }

    return ok(created, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
