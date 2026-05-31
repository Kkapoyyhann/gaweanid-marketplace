import { z } from 'zod';

import { ReviewDisputeSchema, type DisputeResponse } from '@gaweanid/types';
import type { Dispute } from '@gaweanid/db';

import { requireAdminApi } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { failFromPgError } from '@/lib/api/pg-error';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const IdParamSchema = z.object({ id: z.string().uuid() });

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/disputes/[id]/review — admin starts reviewing a dispute.
 * open → under_review. ADMIN only (requireAdminApi + RPC double-checks).
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    await requireAdminApi();
    const { id } = IdParamSchema.parse(await params);
    const body = await readJson(req);
    const { admin_notes } = ReviewDisputeSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data, error } = await supabase.rpc('review_dispute', {
      p_dispute_id: id,
      p_admin_notes: admin_notes ?? null,
    });

    if (error) return failFromPgError(error, 'Gagal memulai peninjauan');
    if (!data) return fail(500, 'Sengketa tidak terbaca setelah diperbarui');

    const d = data as Dispute;
    const payload: DisputeResponse = {
      id: d.id,
      job_id: d.job_id,
      transaction_id: d.transaction_id,
      filed_by: d.filed_by,
      filed_against: d.filed_against,
      reason: d.reason,
      description: d.description,
      evidence_urls: d.evidence_urls,
      status: d.status,
      resolution: d.resolution,
      resolved_by: d.resolved_by,
      resolved_at: d.resolved_at,
      created_at: d.created_at,
      updated_at: d.updated_at,
      admin_notes: d.admin_notes,
    };

    return ok(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}
