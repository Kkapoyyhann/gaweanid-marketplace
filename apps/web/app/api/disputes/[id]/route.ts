import { z } from 'zod';

import type { DisputeResponse } from '@gaweanid/types';
import type { Dispute } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const IdParamSchema = z.object({ id: z.string().uuid() });

interface RouteContext {
  params: Promise<{ id: string }>;
}

const SIGNED_URL_TTL = 60 * 60; // 1 hour

/**
 * GET /api/disputes/[id] — dispute detail.
 *
 * Visibility: participants (filer/accused) + admin (RLS). Non-participants get
 * 403. Evidence images are returned as signed URLs (1h expiry) — the bucket is
 * private, so raw paths are never publicly accessible. `admin_notes` is only
 * included for admin viewers.
 */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const user = await requireAuth();
    const { id } = IdParamSchema.parse(await params);

    const supabase = await getServerSupabase();

    const { data: dispute, error } = await supabase
      .from('disputes')
      .select('*')
      .eq('id', id)
      .maybeSingle<Dispute>();

    if (error) return fail(400, 'Gagal memuat sengketa', error.message);
    // RLS hides disputes the caller isn't party to → treat as 403.
    if (!dispute) return fail(403, 'Anda tidak memiliki akses ke sengketa ini');

    const isAdmin = user.role === 'ADMIN';

    let filedByName: string | null = null;
    let filedAgainstName: string | null = null;
    if (isAdmin) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', [dispute.filed_by, dispute.filed_against])
        .returns<{ id: string; full_name: string }[]>();
      const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));
      filedByName = nameMap.get(dispute.filed_by) ?? null;
      filedAgainstName = nameMap.get(dispute.filed_against) ?? null;
    }

    // Mint signed URLs for the evidence images.
    let evidenceSignedUrls: string[] = [];
    if (dispute.evidence_urls.length > 0) {
      const { data: signed } = await supabase.storage
        .from('dispute-evidence')
        .createSignedUrls(dispute.evidence_urls, SIGNED_URL_TTL);
      evidenceSignedUrls = (signed ?? [])
        .map((s) => s.signedUrl)
        .filter((u): u is string => typeof u === 'string');
    }

    const payload: DisputeResponse & { evidence_signed_urls: string[] } = {
      id: dispute.id,
      job_id: dispute.job_id,
      transaction_id: dispute.transaction_id,
      filed_by: dispute.filed_by,
      filed_against: dispute.filed_against,
      reason: dispute.reason,
      description: dispute.description,
      evidence_urls: dispute.evidence_urls,
      status: dispute.status,
      resolution: dispute.resolution,
      resolved_by: dispute.resolved_by,
      resolved_at: dispute.resolved_at,
      created_at: dispute.created_at,
      updated_at: dispute.updated_at,
      evidence_signed_urls: evidenceSignedUrls,
      ...(isAdmin
        ? {
            admin_notes: dispute.admin_notes,
            filed_by_name: filedByName,
            filed_against_name: filedAgainstName,
          }
        : {}),
    };

    return ok(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}
