import { ApplyInputSchema } from '@gaweanid/types';

import { requireRole } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/jobs/[id]/apply — Worker self-applies to a job (T15).
 *
 * Convenience alias documented in T15 alongside the matching engine. Mirrors
 * POST /api/jobs/[id]/applications: WORKER role only, one application per
 * worker per job, only while the job is 'open'. Computes the worker's distance
 * to the job in PostGIS (ST_Distance) so applicant lists can show it.
 */
export async function POST(req: Request, { params }: RouteContext) {
  try {
    const { id: jobId } = await params;
    const user = await requireRole('WORKER');
    const body = await readJson(req);
    const input = ApplyInputSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('id, status, client_id')
      .eq('id', jobId)
      .maybeSingle();

    if (jobError) return fail(400, 'Gagal memuat pekerjaan', jobError.message);
    if (!job) return fail(404, 'Pekerjaan tidak ditemukan');
    if (job.status !== 'open') {
      return fail(400, 'Pekerjaan tidak menerima lamaran (status bukan "open")');
    }
    if (job.client_id === user.id) {
      return fail(400, 'Anda tidak dapat melamar pekerjaan milik sendiri');
    }

    // Distance from the worker to the job (live PostGIS), best-effort.
    let distanceM: number | null = null;
    const { data: dist } = await supabase.rpc('worker_job_distance', {
      p_job_id: jobId,
      p_worker_id: user.id,
    });
    if (typeof dist === 'number') distanceM = dist;

    const { data: application, error: insertError } = await supabase
      .from('job_applications')
      .insert({
        job_id: jobId,
        worker_id: user.id,
        message: input.message ?? null,
        proposed_rate: input.proposed_rate ?? null,
        distance_m: distanceM,
        status: 'pending',
      })
      .select('*')
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        return fail(409, 'Anda sudah melamar pekerjaan ini');
      }
      return fail(400, 'Gagal mengirim lamaran', insertError.message);
    }

    return ok(application, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
