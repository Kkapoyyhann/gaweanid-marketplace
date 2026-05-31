import type { VerificationDetailResponse } from '@gaweanid/types';

import { requireAdminApi } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

interface RouteContext {
  params: Promise<{ id: string }>;
}

const SIGNED_URL_TTL = 3600; // 1 hour

/**
 * GET /api/verification/[id] — Admin views full verification detail (T28).
 * Admin only. Returns masked KTP + short-lived signed URLs for the KTP and
 * selfie images. Clients/workers cannot reach this (requireAdminApi → 403).
 */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAdminApi(await getServerSupabase());
    const admin = getAdminSupabase();

    const { data: v, error } = await admin
      .from('worker_verifications')
      .select(
        'id, worker_id, ktp_number_masked, full_name_ktp, status, rejection_reason, submitted_at, reviewed_at, ktp_image_path, selfie_image_path',
      )
      .eq('id', id)
      .maybeSingle();

    if (error) return fail(400, 'Gagal memuat verifikasi', error.message);
    if (!v) return fail(404, 'Verifikasi tidak ditemukan');

    // Worker display name (separate lookup; avoids embedded-join typing issues).
    const { data: workerProfile } = await admin
      .from('profiles')
      .select('full_name')
      .eq('id', v.worker_id)
      .maybeSingle();

    // Generate short-lived signed URLs (admins only ever reach here).
    const [ktpSigned, selfieSigned] = await Promise.all([
      admin.storage.from('verifications').createSignedUrl(v.ktp_image_path, SIGNED_URL_TTL),
      admin.storage.from('verifications').createSignedUrl(v.selfie_image_path, SIGNED_URL_TTL),
    ]);

    const detail: VerificationDetailResponse = {
      id: v.id,
      worker_id: v.worker_id,
      worker_name: workerProfile?.full_name ?? '',
      ktp_number_masked: v.ktp_number_masked,
      full_name_ktp: v.full_name_ktp,
      status: v.status,
      rejection_reason: v.rejection_reason,
      submitted_at: v.submitted_at,
      reviewed_at: v.reviewed_at,
      signed_ktp_url: ktpSigned.data?.signedUrl ?? null,
      signed_selfie_url: selfieSigned.data?.signedUrl ?? null,
    };

    return ok(detail);
  } catch (err) {
    return toErrorResponse(err);
  }
}
