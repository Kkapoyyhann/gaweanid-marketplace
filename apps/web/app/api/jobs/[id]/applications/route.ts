import { ApplyInputSchema } from '@gaweanid/types';

import { requireAuth, requireRole } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/jobs/[id]/applications — Worker applies to a job.
 * WORKER role only. One application per worker per job (DB unique constraint).
 * Only allowed while the job is 'open'.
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

    const { data: application, error: insertError } = await supabase
      .from('job_applications')
      .insert({
        job_id: jobId,
        worker_id: user.id,
        message: input.message ?? null,
        proposed_rate: input.proposed_rate ?? null,
        status: 'pending',
      })
      .select('*')
      .single();

    if (insertError) {
      // 23505 = unique_violation (already applied).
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

/**
 * GET /api/jobs/[id]/applications — List applicants. Job creator only.
 * Includes the applicant's name, avatar, and rating.
 */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id: jobId } = await params;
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
      return fail(403, 'Hanya pembuat pekerjaan yang dapat melihat pelamar');
    }

    const { data: applications, error } = await supabase
      .from('job_applications')
      .select('*, worker:profiles!job_applications_worker_id_fkey(id, full_name, avatar_url)')
      .eq('job_id', jobId)
      .order('created_at', { ascending: true });

    if (error) return fail(400, 'Gagal memuat pelamar', error.message);

    const apps = applications ?? [];
    
    // Fetch rating_avg and rating_count from worker_profiles
    if (apps.length > 0) {
      const workerIds = apps.map((a) => a.worker_id);
      const { data: workerProfiles } = await supabase
        .from('worker_profiles')
        .select('user_id, rating_avg, rating_count')
        .in('user_id', workerIds);

      if (workerProfiles) {
        const profileMap = new Map(workerProfiles.map((p) => [p.user_id, p]));
        apps.forEach((app: any) => {
          app.worker_profile = profileMap.get(app.worker_id) ?? { rating_avg: 0, rating_count: 0 };
        });
      }
    }

    return ok({ data: apps });
  } catch (err) {
    return toErrorResponse(err);
  }
}
