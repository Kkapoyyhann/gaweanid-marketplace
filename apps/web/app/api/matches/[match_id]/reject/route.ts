import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ match_id: string }>;
}

/**
 * POST /api/matches/[match_id]/reject — Client rejects a matched worker (T15).
 * `match_id` is the job_applications id. Marks the application 'rejected'.
 * Job creator only. Does not change the job status.
 */
export async function POST(_req: Request, { params }: RouteContext) {
  try {
    const { match_id: matchId } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    const { data: application, error: appError } = await supabase
      .from('job_applications')
      .select('id, job_id, status')
      .eq('id', matchId)
      .maybeSingle();

    if (appError) return fail(400, 'Gagal memuat pencocokan', appError.message);
    if (!application) return fail(404, 'Pencocokan tidak ditemukan');

    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('id, client_id')
      .eq('id', application.job_id)
      .maybeSingle();

    if (jobError) return fail(400, 'Gagal memuat pekerjaan', jobError.message);
    if (!job) return fail(404, 'Pekerjaan tidak ditemukan');
    if (job.client_id !== user.id) {
      return fail(403, 'Hanya pembuat pekerjaan yang dapat menolak pekerja');
    }

    const { data: updated, error: updateError } = await supabase
      .from('job_applications')
      .update({ status: 'rejected' })
      .eq('id', matchId)
      .select('id, job_id, worker_id, status')
      .single();

    if (updateError || !updated) {
      return fail(400, 'Gagal menolak pekerja', updateError?.message);
    }

    return ok({ match: updated });
  } catch (err) {
    return toErrorResponse(err);
  }
}
