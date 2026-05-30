import { requireAuth } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ job_id: string }>;
}

/**
 * GET /api/matches/job/[job_id] — Current matches for a job (T15).
 * Returns the job's applications (the matched/applied workers) with worker
 * name, avatar, and rating. Job creator only.
 */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { job_id: jobId } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('id, client_id')
      .eq('id', jobId)
      .maybeSingle();

    if (jobError) return fail(400, 'Gagal memuat pekerjaan', jobError.message);
    if (!job) return fail(404, 'Pekerjaan tidak ditemukan');
    if (job.client_id !== user.id) {
      return fail(403, 'Hanya pembuat pekerjaan yang dapat melihat pencocokan');
    }

    const { data: matches, error } = await supabase
      .from('job_applications')
      .select(
        'id, job_id, worker_id, status, distance_m, proposed_rate, message, created_at, ' +
          'worker:profiles!job_applications_worker_id_fkey(id, full_name, avatar_url)',
      )
      .eq('job_id', jobId)
      .order('distance_m', { ascending: true, nullsFirst: false });

    if (error) return fail(400, 'Gagal memuat pencocokan', error.message);

    return ok({ data: matches ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}
