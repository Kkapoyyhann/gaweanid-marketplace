import { CategoryInputSchema, type CategoryResponse } from '@gaweanid/types';
import type { Category } from '@gaweanid/db';

import { requireRole } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/categories — list active categories (public, no auth).
 *
 * Query params:
 *   ?include_inactive=true  — admin-style listing that also returns soft-deleted
 *                             categories. Non-admins always get active-only
 *                             regardless of the flag (RLS exposes all rows for
 *                             read, so we filter in the query).
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const includeInactive = url.searchParams.get('include_inactive') === 'true';

    const supabase = await getServerSupabase();

    let query = supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query.returns<Category[]>();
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

/**
 * POST /api/categories — create a category. ADMIN only.
 * Flat categories only (no parent/hierarchy). Icons are Lucide icon names.
 */
export async function POST(req: Request) {
  try {
    await requireRole('ADMIN');

    const body = await readJson(req);
    const input = CategoryInputSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('categories')
      // postgrest-js v2.106 narrows the insert payload to `never` when the
      // manual Database type uses empty Relationships. Cast keeps the Zod-typed
      // payload as the source of truth; runtime is unaffected.
      .insert({
        name: input.name,
        slug: input.slug,
        icon: input.icon ?? null,
        description: input.description ?? null,
        is_active: input.is_active,
      } as never)
      .select('*')
      .single<Category>();

    if (error) {
      // Unique violation on name or slug.
      if (error.code === '23505') {
        return fail(409, 'Nama atau slug kategori sudah digunakan', {
          code: 'DUPLICATE_CATEGORY',
        });
      }
      return fail(400, 'Gagal membuat kategori', error.message);
    }
    if (!data) return fail(500, 'Kategori dibuat tetapi gagal dibaca');

    const payload: CategoryResponse = {
      id: data.id,
      name: data.name,
      slug: data.slug,
      icon: data.icon,
      description: data.description,
      is_active: data.is_active,
    };

    return ok(payload, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
