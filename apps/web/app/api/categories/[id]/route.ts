import { z } from 'zod';

import { CategoryUpdateSchema, type CategoryResponse } from '@gaweanid/types';
import type { Category } from '@gaweanid/db';

import { requireRole } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const IdParamSchema = z.object({ id: z.string().uuid() });

/**
 * GET /api/categories/[id] — category detail with worker count (public).
 *
 * worker_count = number of distinct workers serving this category, derived
 * from the worker_categories join table.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = IdParamSchema.parse(await context.params);

    const supabase = await getServerSupabase();

    const { data: category, error } = await supabase
      .from('categories')
      .select('*')
      .eq('id', id)
      .maybeSingle<Category>();

    if (error) return fail(400, 'Gagal memuat kategori', error.message);
    if (!category) return fail(404, 'Kategori tidak ditemukan');

    // Count workers linked to this category. head:true returns only the count.
    const { count, error: countError } = await supabase
      .from('worker_categories')
      .select('*', { count: 'exact', head: true })
      .eq('category_id', id);

    if (countError) return fail(400, 'Gagal menghitung pekerja', countError.message);

    const payload: CategoryResponse = {
      id: category.id,
      name: category.name,
      slug: category.slug,
      icon: category.icon,
      description: category.description,
      is_active: category.is_active,
      job_count: count ?? 0,
    };

    return ok(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PUT /api/categories/[id] — update a category. ADMIN only.
 */
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole('ADMIN');

    const { id } = IdParamSchema.parse(await context.params);
    const body = await readJson(req);
    const input = CategoryUpdateSchema.parse(body);

    if (Object.keys(input).length === 0) {
      return fail(400, 'Tidak ada perubahan yang dikirim');
    }

    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('categories')
      .update(input as never)
      .eq('id', id)
      .select('*')
      .maybeSingle<Category>();

    if (error) {
      if (error.code === '23505') {
        return fail(409, 'Nama atau slug kategori sudah digunakan', {
          code: 'DUPLICATE_CATEGORY',
        });
      }
      return fail(400, 'Gagal memperbarui kategori', error.message);
    }
    if (!data) return fail(404, 'Kategori tidak ditemukan');

    const payload: CategoryResponse = {
      id: data.id,
      name: data.name,
      slug: data.slug,
      icon: data.icon,
      description: data.description,
      is_active: data.is_active,
    };

    return ok(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/categories/[id] — soft delete (set is_active=false). ADMIN only.
 *
 * Never hard-deletes: categories may be referenced by jobs and worker_categories,
 * so we preserve the row and just deactivate it (per T16 constraints).
 */
export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole('ADMIN');

    const { id } = IdParamSchema.parse(await context.params);

    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('categories')
      .update({ is_active: false } as never)
      .eq('id', id)
      .select('*')
      .maybeSingle<Category>();

    if (error) return fail(400, 'Gagal menonaktifkan kategori', error.message);
    if (!data) return fail(404, 'Kategori tidak ditemukan');

    return ok({ id: data.id, is_active: data.is_active });
  } catch (err) {
    return toErrorResponse(err);
  }
}
