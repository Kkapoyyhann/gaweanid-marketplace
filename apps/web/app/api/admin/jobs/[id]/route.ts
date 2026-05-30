import { AdminJobActionSchema } from '@gaweanid/types';

import { requireAdminApi } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { getAdminSupabase } from '@/lib/supabase/admin';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/jobs/[id] — Full job detail with applicants, status log,
 * and review (T23). Admin only.
 */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAdminApi(await getServerSupabase());
    const admin = getAdminSupabase();

    const { data: job, error } = await admin
      .from('jobs_with_coords')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) return fail(400, 'Gagal memuat pekerjaan', error.message);
    if (!job) return fail(404, 'Pekerjaan tidak ditemukan');

    const [applicants, statusLog, review] = await Promise.all([
      admin
        .from('job_applications')
        .select('*, worker:profiles!job_applications_worker_id_fkey(id, full_name, avatar_url)')
        .eq('job_id', id)
        .order('created_at', { ascending: true }),
      admin
        .from('job_status_log')
        .select('*')
        .eq('job_id', id)
        .order('created_at', { ascending: true }),
      admin.from('reviews').select('*').eq('job_id', id),
    ]);

    return ok({
      job,
      applicants: applicants.data ?? [],
      status_log: statusLog.data ?? [],
      reviews: review.data ?? [],
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PATCH /api/admin/jobs/[id] — Admin action on a job (T23). Admin only.
 * Currently: force_cancel (overrides normal transition rules, logged with
 * actor_role = 'ADMIN' in job_status_log via admin_force_cancel_job()).
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const supabase = await getServerSupabase();
    await requireAdminApi(supabase);

    const body = await readJson(req);
    const input = AdminJobActionSchema.parse(body);

    // Run the force-cancel through the cookie client so auth.uid() is the admin
    // (the function records changed_by = auth.uid() and re-checks is_admin()).
    const { error } = await supabase.rpc('admin_force_cancel_job', {
      p_job_id: id,
      p_reason: input.reason,
    });

    if (error) {
      if (error.message.includes('tidak ditemukan')) return fail(404, 'Pekerjaan tidak ditemukan');
      if (error.message.includes('Admin access')) return fail(403, 'Admin access required');
      if (error.message.includes('tidak dapat dibatalkan')) return fail(400, error.message);
      return fail(400, 'Gagal membatalkan pekerjaan', error.message);
    }

    const admin = getAdminSupabase();
    const { data: job } = await admin
      .from('jobs')
      .select('id, status')
      .eq('id', id)
      .single();

    return ok({ job, action: 'force_cancel' });
  } catch (err) {
    return toErrorResponse(err);
  }
}
