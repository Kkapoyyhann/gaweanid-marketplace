import { AdminUserUpdateSchema, type AdminUserDetail } from '@gaweanid/types';

import { requireAdminApi } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/users/[id] — Full profile + computed stats (T23). Admin only.
 */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAdminApi(await getServerSupabase());
    const admin = getAdminSupabase();

    const { data: profile, error } = await admin
      .from('profiles')
      .select('id, full_name, role, phone, avatar_url, is_active, created_at')
      .eq('id', id)
      .maybeSingle();

    if (error) return fail(400, 'Gagal memuat pengguna', error.message);
    if (!profile) return fail(404, 'Pengguna tidak ditemukan');

    // Computed stats.
    const [{ count: jobCount }, { count: reviewCount }, worker] = await Promise.all([
      admin.from('jobs').select('*', { count: 'exact', head: true }).eq('client_id', id),
      admin.from('reviews').select('*', { count: 'exact', head: true }).eq('reviewee_id', id),
      admin.from('worker_profiles').select('rating_avg').eq('user_id', id).maybeSingle(),
    ]);

    const detail: AdminUserDetail = {
      ...profile,
      job_count: jobCount ?? 0,
      review_count: reviewCount ?? 0,
      rating_avg: worker.data?.rating_avg ?? null,
    };
    return ok(detail);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PATCH /api/admin/users/[id] — Update status (active/suspended) and/or role.
 * Admin only.
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAdminApi(await getServerSupabase());
    const body = await readJson(req);
    const input = AdminUserUpdateSchema.parse(body);

    const admin = getAdminSupabase();
    const { data: existing, error: fetchError } = await admin
      .from('profiles')
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) return fail(400, 'Gagal memuat pengguna', fetchError.message);
    if (!existing) return fail(404, 'Pengguna tidak ditemukan');

    const updates: { is_active?: boolean; role?: 'CLIENT' | 'WORKER' | 'ADMIN' } = {};
    if (input.is_active !== undefined) updates.is_active = input.is_active;
    if (input.role !== undefined) updates.role = input.role;

    const { data: updated, error: updateError } = await admin
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select('id, full_name, role, is_active')
      .single();

    if (updateError) return fail(400, 'Gagal memperbarui pengguna', updateError.message);

    return ok(updated);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/admin/users/[id] — Soft-delete (is_active = false). Admin only.
 * Never a real delete (Phase 1 rule).
 */
export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAdminApi(await getServerSupabase());
    const admin = getAdminSupabase();

    const { data: updated, error } = await admin
      .from('profiles')
      .update({ is_active: false })
      .eq('id', id)
      .select('id, is_active')
      .maybeSingle();

    if (error) return fail(400, 'Gagal menonaktifkan pengguna', error.message);
    if (!updated) return fail(404, 'Pengguna tidak ditemukan');

    return ok(updated);
  } catch (err) {
    return toErrorResponse(err);
  }
}
