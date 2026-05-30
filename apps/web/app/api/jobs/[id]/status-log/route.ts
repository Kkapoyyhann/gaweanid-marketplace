import type { JobStatusLogEntry } from '@gaweanid/types';

import { ok, fail, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/jobs/[id]/status-log — Transition history for a job (T19).
 * RLS restricts visibility to participants + admins (status_log_select_participant).
 * Used by the status timeline (T20) and admin job detail (T23/T24).
 */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const supabase = await getServerSupabase();

    const { data, error } = await supabase
      .from('job_status_log')
      .select('id, job_id, from_status, to_status, changed_by, note, created_at')
      .eq('job_id', id)
      .order('created_at', { ascending: true });

    if (error) return fail(400, 'Gagal memuat riwayat status', error.message);

    return ok({ data: (data ?? []) as JobStatusLogEntry[] });
  } catch (err) {
    return toErrorResponse(err);
  }
}
