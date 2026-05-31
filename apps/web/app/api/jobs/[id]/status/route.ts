import {
  StatusTransitionInputSchema,
  validateTransition,
  type JobListItem,
} from '@gaweanid/types';
import type { UserRole } from '@gaweanid/db';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

type Actor = UserRole | 'SYSTEM';

/**
 * PATCH /api/jobs/[id]/status — Advance a job through its lifecycle (T20).
 *
 * The actor is derived from the caller's relationship to the job (owner →
 * CLIENT, assigned worker → WORKER, admin → ADMIN), then the transition is
 * checked against the T19 state machine. The DB trigger records the change in
 * job_status_log. Assigning a worker stays in the accept-application endpoint.
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const body = await readJson(req);
    const { status: nextStatus } = StatusTransitionInputSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data: job, error: fetchError } = await supabase
      .from('jobs')
      .select('id, client_id, assigned_worker_id, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) return fail(400, 'Gagal memuat pekerjaan', fetchError.message);
    if (!job) return fail(404, 'Pekerjaan tidak ditemukan');

    if (nextStatus === 'assigned') {
      return fail(409, 'Gunakan proses terima pelamar untuk menetapkan pekerja');
    }

    let actor: Actor;
    if (user.role === 'ADMIN') {
      actor = 'ADMIN';
    } else if (user.id === job.client_id) {
      actor = 'CLIENT';
    } else if (user.id === job.assigned_worker_id) {
      actor = 'WORKER';
    } else {
      return fail(403, 'Anda bukan peserta pekerjaan ini');
    }

    const check = validateTransition(job.status, nextStatus, actor);
    if (!check.valid) {
      return fail(409, check.error ?? 'Transisi status tidak valid');
    }

    const { error: updateError } = await supabase
      .from('jobs')
      .update({ status: nextStatus })
      .eq('id', id);

    if (updateError) return fail(400, 'Gagal memperbarui status', updateError.message);

    const { data: updated, error: readError } = await supabase
      .from('jobs_with_coords')
      .select('*')
      .eq('id', id)
      .single();

    if (readError || !updated) return fail(500, 'Gagal membaca pekerjaan', readError?.message);

    return ok(updated as JobListItem);
  } catch (err) {
    return toErrorResponse(err);
  }
}
