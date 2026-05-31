import type { VerificationStatusResponse } from '@gaweanid/types';

import { getAuthedContext } from '@/lib/api/auth';
import { jsonError, jsonOk } from '@/lib/api/response';

/**
 * GET /api/verification/status — Worker checks their own verification (T28).
 * Returns status + rejection reason only (never KTP details/images).
 */
export async function GET() {
  const ctx = await getAuthedContext();
  if (!ctx) return jsonError('Unauthorized', 401);

  const { data, error } = await ctx.supabase
    .from('worker_verifications')
    .select('status, rejection_reason, submitted_at, reviewed_at')
    .eq('worker_id', ctx.userId)
    .maybeSingle();

  if (error) return jsonError(error.message, 400);
  if (!data) return jsonOk({ status: null });

  return jsonOk(data as VerificationStatusResponse);
}
