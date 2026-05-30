import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ match_id: string }>;
}

/**
 * POST /api/matches/[match_id]/accept — Client accepts a matched worker (T15).
 * `match_id` is the job_applications id. On accept the job transitions to
 * 'assigned', assigned_worker_id is set, and all other applications are
 * rejected — done atomically in the accept_application() SQL function.
 * Job creator only.
 */
export async function POST(_req: Request, { params }: RouteContext) {
  try {
    const { match_id: matchId } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    const { data: application, error: appError } = await supabase
      .from('job_applications')
      .select('id, job_id, worker_id')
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
      return fail(403, 'Hanya pembuat pekerjaan yang dapat menerima pekerja');
    }

    const { error: acceptError } = await supabase.rpc('accept_application', {
      p_job_id: application.job_id,
      p_application_id: matchId,
    });
    if (acceptError) {
      return fail(400, 'Gagal menerima pekerja', acceptError.message);
    }

    const { data: updated, error: readError } = await supabase
      .from('job_applications')
      .select('id, job_id, worker_id, status')
      .eq('id', matchId)
      .single();

    if (readError || !updated) return fail(500, 'Gagal membaca pencocokan', readError?.message);

    return ok({ match: updated, job_status: 'assigned' });
  } catch (err) {
    return toErrorResponse(err);
  }
}
