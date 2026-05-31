import { ReviewVerificationSchema } from '@gaweanid/types';

import { requireAdminApi } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/verification/[id]/review — Admin approves/rejects (T28). Admin only.
 * On approve: worker_profiles.is_verified = true (via set_worker_verified()).
 * On reject: store reason; worker may re-submit.
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const supabase = await getServerSupabase();
    const admin_user = await requireAdminApi(supabase);

    const body = await readJson(req);
    const input = ReviewVerificationSchema.parse(body);

    const admin = getAdminSupabase();

    const { data: verification, error: fetchError } = await admin
      .from('worker_verifications')
      .select('id, worker_id, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) return fail(400, 'Gagal memuat verifikasi', fetchError.message);
    if (!verification) return fail(404, 'Verifikasi tidak ditemukan');

    const { data: updated, error: updateError } = await admin
      .from('worker_verifications')
      .update({
        status: input.status,
        rejection_reason: input.status === 'rejected' ? (input.rejection_reason ?? null) : null,
        reviewed_by: admin_user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('id, worker_id, status, rejection_reason, reviewed_at')
      .single();

    if (updateError) return fail(400, 'Gagal memperbarui verifikasi', updateError.message);

    // Flip the public is_verified flag (true on approve, false otherwise).
    const { error: flagError } = await admin.rpc('set_worker_verified', {
      p_worker_id: verification.worker_id,
      p_verified: input.status === 'approved',
    });
    if (flagError) return fail(400, 'Gagal memperbarui status verifikasi pekerja', flagError.message);

    return ok(updated);
  } catch (err) {
    return toErrorResponse(err);
  }
}
