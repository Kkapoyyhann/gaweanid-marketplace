import { CategoryUpdateSchema } from '@gaweanid/types';

import { requireAdminApi } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/admin/categories/[id] — Update a category (T23). Admin only.
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAdminApi(await getServerSupabase());
    const body = await readJson(req);
    const input = CategoryUpdateSchema.parse(body);

    const admin = getAdminSupabase();
    const { data: updated, error } = await admin
      .from('categories')
      .update(input)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      if (error.code === '23505') return fail(409, 'Nama atau slug kategori sudah digunakan');
      return fail(400, 'Gagal memperbarui kategori', error.message);
    }
    if (!updated) return fail(404, 'Kategori tidak ditemukan');

    return ok(updated);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/admin/categories/[id] — Soft-delete (is_active = false). Admin
 * only. Refuses if jobs reference the category (keep it for history).
 */
export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAdminApi(await getServerSupabase());
    const admin = getAdminSupabase();

    const { count } = await admin
      .from('jobs')
      .select('*', { count: 'exact', head: true })
      .eq('category_id', id);

    if ((count ?? 0) > 0) {
      // Don't hard-delete categories in use; soft-delete only.
      const { data: deactivated, error: deErr } = await admin
        .from('categories')
        .update({ is_active: false })
        .eq('id', id)
        .select('id, is_active')
        .maybeSingle();
      if (deErr) return fail(400, 'Gagal menonaktifkan kategori', deErr.message);
      if (!deactivated) return fail(404, 'Kategori tidak ditemukan');
      return ok({ ...deactivated, note: 'Kategori dipakai oleh pekerjaan; dinonaktifkan saja.' });
    }

    const { data: updated, error } = await admin
      .from('categories')
      .update({ is_active: false })
      .eq('id', id)
      .select('id, is_active')
      .maybeSingle();

    if (error) return fail(400, 'Gagal menonaktifkan kategori', error.message);
    if (!updated) return fail(404, 'Kategori tidak ditemukan');

    return ok(updated);
  } catch (err) {
    return toErrorResponse(err);
  }
}
