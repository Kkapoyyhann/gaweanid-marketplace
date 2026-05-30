import { UpdateJobInputSchema, type JobListItem } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/jobs/[id] — Single job with category + creator info.
 * Visibility is governed by RLS (open jobs are public; participants see own).
 */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const supabase = await getServerSupabase();

    const { data: job, error } = await supabase
      .from('jobs_with_coords')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) return fail(400, 'Gagal memuat pekerjaan', error.message);
    if (!job) return fail(404, 'Pekerjaan tidak ditemukan');

    return ok(job as JobListItem);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PATCH /api/jobs/[id] — Update a job. Creator only, only while status = 'open'.
 */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const body = await readJson(req);
    const input = UpdateJobInputSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data: existing, error: fetchError } = await supabase
      .from('jobs')
      .select('id, client_id, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) return fail(400, 'Gagal memuat pekerjaan', fetchError.message);
    if (!existing) return fail(404, 'Pekerjaan tidak ditemukan');
    if (existing.client_id !== user.id) {
      return fail(403, 'Hanya pembuat pekerjaan yang dapat mengubahnya');
    }
    if (existing.status !== 'open') {
      return fail(409, 'Pekerjaan hanya dapat diubah saat berstatus "open"');
    }

    // Column updates (everything except the geo point).
    const updates: Record<string, unknown> = {};
    if (input.title !== undefined) updates.title = input.title;
    if (input.description !== undefined) updates.description = input.description;
    if (input.category_id !== undefined) updates.category_id = input.category_id;
    if (input.address_text !== undefined) updates.address_text = input.address_text;
    if (input.budget_min !== undefined) updates.budget_min = input.budget_min;
    if (input.budget_max !== undefined) updates.budget_max = input.budget_max;
    if (input.urgency !== undefined) updates.urgency = input.urgency;
    if (input.scheduled_date !== undefined) updates.scheduled_date = input.scheduled_date;

    if (Object.keys(updates).length > 0) {
      const { error: updateError } = await supabase.from('jobs').update(updates).eq('id', id);
      if (updateError) return fail(400, 'Gagal memperbarui pekerjaan', updateError.message);
    }

    // Location update goes through the PostGIS helper.
    if (input.location) {
      const { error: locError } = await supabase.rpc('update_job_location', {
        p_id: id,
        p_lng: input.location.lng,
        p_lat: input.location.lat,
      });
      if (locError) return fail(400, 'Gagal memperbarui lokasi', locError.message);
    }

    const { data: job, error: readError } = await supabase
      .from('jobs_with_coords')
      .select('*')
      .eq('id', id)
      .single();

    if (readError || !job) return fail(500, 'Gagal membaca pekerjaan', readError?.message);

    return ok(job as JobListItem);
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/jobs/[id] — Soft delete (status = 'cancelled'). Creator only.
 */
export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const supabase = await getServerSupabase();

    const { data: existing, error: fetchError } = await supabase
      .from('jobs')
      .select('id, client_id, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) return fail(400, 'Gagal memuat pekerjaan', fetchError.message);
    if (!existing) return fail(404, 'Pekerjaan tidak ditemukan');
    if (existing.client_id !== user.id) {
      return fail(403, 'Hanya pembuat pekerjaan yang dapat membatalkannya');
    }
    if (existing.status === 'cancelled') {
      return ok({ id, status: 'cancelled' });
    }

    const { error: updateError } = await supabase
      .from('jobs')
      .update({ status: 'cancelled' })
      .eq('id', id);

    if (updateError) return fail(400, 'Gagal membatalkan pekerjaan', updateError.message);

    return ok({ id, status: 'cancelled' });
  } catch (err) {
    return toErrorResponse(err);
  }
}
