import { JobStatusChangeSchema } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { failFromPgError } from '@/lib/api/pg-error';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/jobs/[id]/status — Apply a job status transition (T19).
 *
 * Body: { status: JobStatus, note?: string }
 * The change_job_status() RPC validates participant + transition + role
 * server-side and logs the change atomically in job_status_log.
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAuth();

    const body = await readJson(req);
    const { status, note } = JobStatusChangeSchema.parse(body);

    const supabase = await getServerSupabase();

    // Friendly special case: a participant trying to cancel a job that is
    // already in progress (only ADMIN may cancel in_progress).
    if (status === 'cancelled') {
      const { data: job } = await supabase
        .from('jobs')
        .select('status')
        .eq('id', id)
        .maybeSingle<{ status: string }>();
      if (job?.status === 'in_progress') {
        return fail(400, 'Tidak dapat membatalkan pekerjaan yang sedang berlangsung');
      }
    }

    const { data, error } = await supabase.rpc('change_job_status', {
      p_job_id: id,
      p_to: status,
      p_note: note ?? null,
    });

    if (error) {
      // Log full Postgres error to server console for diagnosis
      console.error('[change_job_status] Postgres error:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return failFromPgError(error, 'Gagal mengubah status pekerjaan');
    }

    return ok({ id, status: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}
