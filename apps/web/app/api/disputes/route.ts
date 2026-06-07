import {
  CreateDisputeSchema,
  DisputeListQuerySchema,
  type DisputeListItem,
  type DisputeResponse,
} from '@gaweanid/types';
import type { Dispute } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { failFromPgError } from '@/lib/api/pg-error';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_BYTES = 5 * 1024 * 1024; // 5MB per image
const ALLOWED = new Set(['image/jpeg', 'image/png']);
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png' };
const MAX_FILES = 5;

function toDisputeResponse(d: Dispute, includeAdminNotes: boolean): DisputeResponse {
  const base: DisputeResponse = {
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
  };
  if (includeAdminNotes) base.admin_notes = d.admin_notes;
  return base;
}

/**
 * POST /api/disputes — file a dispute (multipart form).
 *
 * Form fields: job_id, reason, description, evidence (0..5 image files).
 * Flow: upload evidence to the private `dispute-evidence` bucket under the
 * caller's folder, then call file_dispute() which validates participant +
 * job status + no-duplicate and inserts with status 'open'.
 */
export async function POST(req: Request) {
  try {
    const user = await requireAuth();

    // Accept BOTH multipart/form-data (with evidence files) and application/json
    // (text-only dispute, no evidence). The QA flows use both shapes.
    const contentType = req.headers.get('content-type') ?? '';
    let rawFields: { job_id: unknown; reason: unknown; description: unknown };
    let files: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData().catch(() => null);
      if (!form) return fail(400, 'Form tidak valid');
      rawFields = {
        job_id: form.get('job_id'),
        reason: form.get('reason'),
        description: form.get('description'),
      };
      files = form.getAll('evidence').filter((f): f is File => f instanceof File);
    } else {
      const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return fail(400, 'Body harus berupa JSON atau multipart/form-data');
      rawFields = {
        job_id: body.job_id,
        reason: body.reason,
        description: body.description,
      };
    }

    const parsed = CreateDisputeSchema.safeParse(rawFields);
    if (!parsed.success) {
      return fail(400, parsed.error.errors[0]?.message ?? 'Data tidak valid', {
        issues: parsed.error.flatten().fieldErrors,
      });
    }
    const { job_id, reason, description } = parsed.data;

    if (files.length > MAX_FILES) {
      return fail(400, `Maksimal ${MAX_FILES} berkas bukti`);
    }
    for (const f of files) {
      if (!ALLOWED.has(f.type)) return fail(400, 'Bukti harus berupa gambar JPG atau PNG');
      if (f.size > MAX_BYTES) return fail(400, 'Ukuran setiap bukti maksimal 5MB');
    }

    const supabase = await getServerSupabase();

    // Upload evidence first; we namespace by the caller's uid (storage RLS)
    // and a per-submission id so paths don't collide.
    const submissionId = crypto.randomUUID();
    const evidencePaths: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i]!;
      const path = `${user.id}/${submissionId}/evidence-${i}.${EXT[f.type]}`;
      const { error: upErr } = await supabase.storage
        .from('dispute-evidence')
        .upload(path, f, { contentType: f.type, upsert: false });
      if (upErr) return fail(400, 'Gagal mengunggah bukti', upErr.message);
      evidencePaths.push(path);
    }

    const { data, error } = await supabase.rpc('file_dispute', {
      p_job_id: job_id,
      p_reason: reason,
      p_description: description,
      p_evidence_urls: evidencePaths,
    });

    if (error) {
      // Clean up uploaded evidence if the dispute couldn't be created.
      if (evidencePaths.length > 0) {
        await supabase.storage.from('dispute-evidence').remove(evidencePaths);
      }
      if (error.code === '23505') {
        return fail(409, 'Anda sudah memiliki sengketa aktif untuk pekerjaan ini', {
          code: 'DUPLICATE_DISPUTE',
        });
      }
      return failFromPgError(error, 'Gagal mengajukan sengketa');
    }
    if (!data) return fail(500, 'Sengketa tidak terbaca setelah dibuat');

    return ok(toDisputeResponse(data as Dispute, false), 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * GET /api/disputes — list disputes the caller is involved in (filed_by or
 * filed_against). RLS restricts rows; we enrich with job title + counterparty
 * name. Offset pagination + optional status filter.
 */
export async function GET(req: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const { status, limit, offset } = DisputeListQuerySchema.parse(
      Object.fromEntries(url.searchParams),
    );

    const supabase = await getServerSupabase();

    let query = supabase
      .from('disputes')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) query = query.eq('status', status);

    const { data: rows, error } = await query.returns<Dispute[]>();
    if (error) return fail(400, 'Gagal memuat sengketa', error.message);

    const disputes = rows ?? [];
    if (disputes.length === 0) {
      return ok({ data: [] as DisputeListItem[], limit, offset });
    }

    const jobIds = Array.from(new Set(disputes.map((d) => d.job_id)));
    const isAdmin = user.role === 'ADMIN';
    const partyIds = Array.from(
      new Set(disputes.flatMap((d) => [d.filed_by, d.filed_against])),
    );

    const [jobsResult, profilesResult] = await Promise.all([
      supabase
        .from('jobs')
        .select('id, title')
        .in('id', jobIds)
        .returns<{ id: string; title: string }[]>(),
      supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', partyIds)
        .returns<{ id: string; full_name: string }[]>(),
    ]);

    if (jobsResult.error) return fail(400, 'Gagal memuat pekerjaan', jobsResult.error.message);
    if (profilesResult.error)
      return fail(400, 'Gagal memuat profil', profilesResult.error.message);

    const jobMap = new Map((jobsResult.data ?? []).map((j) => [j.id, j.title]));
    const profileMap = new Map((profilesResult.data ?? []).map((p) => [p.id, p.full_name]));

    const data: DisputeListItem[] = disputes.map((d) => {
      const counterpartId = d.filed_by === user.id ? d.filed_against : d.filed_by;
      return {
        ...toDisputeResponse(d, isAdmin),
        job_title: jobMap.get(d.job_id) ?? null,
        counterpart_id: counterpartId,
        counterpart_name: profileMap.get(counterpartId) ?? null,
        ...(isAdmin
          ? {
              filed_by_name: profileMap.get(d.filed_by) ?? null,
              filed_against_name: profileMap.get(d.filed_against) ?? null,
            }
          : {}),
      };
    });

    return ok({ data, limit, offset });
  } catch (err) {
    return toErrorResponse(err);
  }
}
