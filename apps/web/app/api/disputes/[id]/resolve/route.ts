import { z } from 'zod';

import { ResolveDisputeSchema, type DisputeResponse } from '@gaweanid/types';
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
 * PATCH /api/disputes/[id]/resolve — admin resolves a dispute. ADMIN only.
 *
 * Body: { resolution_type: 'refund' | 'partial' | 'rejected', resolution,
 *         refund_amount?, admin_notes? }.
 *
 * The resolve_dispute() RPC drives the escrow outcome atomically:
 *   refund   → transaction.status = 'refunded'        (refundToClient semantics)
 *   partial  → transaction settled; split recorded     (partialRefund semantics)
 *   rejected → no financial action
 * and stamps resolved_by / resolved_at / resolution + status. Users can't
 * resolve their own disputes — admin-only is enforced in both layers.
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    await requireAdminApi();
    const { id } = IdParamSchema.parse(await params);
    const body = await readJson(req);
    const input = ResolveDisputeSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data, error } = await supabase.rpc('resolve_dispute', {
      p_dispute_id: id,
      p_resolution_type: input.resolution_type,
      p_resolution: input.resolution,
      p_refund_amount: input.refund_amount ?? null,
      p_admin_notes: input.admin_notes ?? null,
    });

    if (error) return failFromPgError(error, 'Gagal menyelesaikan sengketa');
    if (!data) return fail(500, 'Sengketa tidak terbaca setelah diselesaikan');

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
