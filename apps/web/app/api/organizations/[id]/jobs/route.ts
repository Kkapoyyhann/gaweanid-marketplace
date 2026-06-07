import { CreateJobInputSchema, JobFilterSchema, type JobListItem } from '@gaweanid/types';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/organizations/[id]/jobs — Create a job under the org (admin/manager).
 * Reuses create_job() then tags the job with org_id.
 */
export async function POST(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const body = await readJson(req);
    const input = CreateJobInputSchema.parse(body);

    const supabase = await getServerSupabase();
    await requireOrgRole(supabase, id, user.id, 'manager');

    const { data: jobId, error: rpcError } = await supabase.rpc('create_job', {
      p_title: input.title,
      p_description: input.description,
      p_category_id: input.category_id,
      p_lng: input.location.lng,
      p_lat: input.location.lat,
      p_address_text: input.address_text ?? null,
      p_budget_min: input.budget_min ?? null,
      p_budget_max: input.budget_max ?? null,
      p_urgency: input.urgency,
      p_scheduled_date: input.scheduled_date ?? null,
    });

    if (rpcError || !jobId) return fail(400, 'Gagal membuat pekerjaan', rpcError?.message);

    // Tag the job with the org (RLS: creator can update own job).
    const { error: tagError } = await supabase.from('jobs').update({ org_id: id }).eq('id', jobId);
    if (tagError) return fail(400, 'Gagal menautkan pekerjaan ke organisasi', tagError.message);

    const { data: job } = await supabase
      .from('jobs_with_coords')
      .select('*')
      .eq('id', jobId)
      .single<JobListItem>();

    return ok(job, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/** GET /api/organizations/[id]/jobs — List the org's jobs (members only). */
export async function GET(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    await requireOrgRole(supabase, id, user.id, 'viewer');

    const url = new URL(req.url);
    const filter = JobFilterSchema.partial().parse(Object.fromEntries(url.searchParams));

    let query = supabase.from('jobs_with_coords').select('*').eq('org_id', id);
    if (filter.status) query = query.eq('status', filter.status);
    if (filter.category) query = query.eq('category_id', filter.category);
    query = query.order('created_at', { ascending: false });

    const { data, error } = await query.returns<JobListItem[]>();
    if (error) return fail(400, 'Gagal memuat pekerjaan organisasi', error.message);

    return ok({ data: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}
