import { CreateJobInputSchema, JobFilterSchema, type JobListItem } from '@gaweanid/types';

import { requireRole } from '@/lib/auth/server';
import { decodeCursor, encodeCursor } from '@/lib/api/cursor';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * POST /api/jobs — Create a job. CLIENT role only.
 * Location is stored as GEOGRAPHY(POINT) via the create_job() SQL function
 * (distance/geo never computed in JS). Initial status = 'open'.
 */
export async function POST(req: Request) {
  try {
    await requireRole('CLIENT');
    const body = await readJson(req);
    const input = CreateJobInputSchema.parse(body);

    const supabase = await getServerSupabase();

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

    if (rpcError || !jobId) {
      return fail(400, 'Gagal membuat pekerjaan', rpcError?.message);
    }

    const { data: job, error: readError } = await supabase
      .from('jobs_with_coords')
      .select('*')
      .eq('id', jobId)
      .single();

    if (readError || !job) {
      return fail(500, 'Pekerjaan dibuat tetapi gagal dibaca', readError?.message);
    }

    return ok(job as JobListItem, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * GET /api/jobs — List jobs with filters, sorting, and keyset pagination.
 * Filters: category, status, urgency, search (title+description).
 * Sort: newest (default) | nearest (needs near_lat/near_lng) | budget.
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const filter = JobFilterSchema.parse(Object.fromEntries(url.searchParams));

    if (filter.sort === 'nearest' && (filter.near_lat == null || filter.near_lng == null)) {
      return fail(400, 'Sortir "nearest" memerlukan near_lat dan near_lng');
    }

    const cursor = decodeCursor(filter.cursor);
    const supabase = await getServerSupabase();

    const { data, error } = await supabase.rpc('list_jobs', {
      p_category: filter.category ?? null,
      p_status: filter.status ?? null,
      p_urgency: filter.urgency ?? null,
      p_search: filter.search ?? null,
      p_sort: filter.sort,
      p_near_lng: filter.near_lng ?? null,
      p_near_lat: filter.near_lat ?? null,
      p_cursor_created_at: cursor?.created_at ?? null,
      p_cursor_id: cursor?.id ?? null,
      p_cursor_budget: cursor?.budget ?? null,
      p_limit: filter.limit,
    });

    if (error) {
      return fail(400, 'Gagal memuat daftar pekerjaan', error.message);
    }

    const rows = (data ?? []) as JobListItem[];

    // Build next cursor from the last row when a full page was returned.
    let nextCursor: string | null = null;
    if (rows.length === filter.limit && filter.sort !== 'nearest') {
      const last = rows[rows.length - 1]!;
      nextCursor = encodeCursor({
        created_at: last.created_at,
        id: last.id,
        budget: last.budget_max ?? 0,
      });
    }

    return ok({ data: rows, nextCursor });
  } catch (err) {
    return toErrorResponse(err);
  }
}
