import { ApplicationDecisionSchema } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string; appId: string }>;
}

/**
 * PATCH /api/jobs/[id]/applications/[appId] — Accept or reject an application.
 * Job creator only.
 *  - accept: job -> 'assigned', assigned_worker_id set, other applicants rejected
 *            (done atomically in the accept_application() SQL function)
 *  - reject: just mark this application 'rejected'
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id: jobId, appId } = await params;
    const user = await requireAuth();
    const body = await readJson(req);
    const { status } = ApplicationDecisionSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('id, client_id, status')
      .eq('id', jobId)
      .maybeSingle();

    if (jobError) return fail(400, 'Gagal memuat pekerjaan', jobError.message);
    if (!job) return fail(404, 'Pekerjaan tidak ditemukan');
    if (job.client_id !== user.id) {
      return fail(403, 'Hanya pembuat pekerjaan yang dapat memproses lamaran');
    }

    const { data: application, error: appError } = await supabase
      .from('job_applications')
      .select('id, job_id, status')
      .eq('id', appId)
      .eq('job_id', jobId)
      .maybeSingle();

    if (appError) return fail(400, 'Gagal memuat lamaran', appError.message);
    if (!application) return fail(404, 'Lamaran tidak ditemukan');

    if (status === 'accepted') {
      const { error: acceptError } = await supabase.rpc('accept_application', {
        p_job_id: jobId,
        p_application_id: appId,
      });
      if (acceptError) {
        return fail(400, 'Gagal menerima pelamar', acceptError.message);
      }
    } else {
      const { error: rejectError } = await supabase
        .from('job_applications')
        .update({ status: 'rejected' })
        .eq('id', appId);
      if (rejectError) {
        return fail(400, 'Gagal menolak pelamar', rejectError.message);
      }
    }

    const { data: updated, error: readError } = await supabase
      .from('job_applications')
      .select('*')
      .eq('id', appId)
      .single();

    if (readError || !updated) {
      return fail(500, 'Gagal membaca lamaran', readError?.message);
    }

    return ok(updated);
  } catch (err) {
    return toErrorResponse(err);
  }
}
