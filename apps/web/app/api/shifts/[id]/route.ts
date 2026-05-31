import { z } from 'zod';

import { UpdateShiftSchema, type ShiftResponse } from '@gaweanid/types';
import type { Shift } from '@gaweanid/db';
import { detectShiftConflict } from '@gaweanid/db';
import { requireOrgRole } from '@gaweanid/db/org-auth';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const IdParamSchema = z.object({ id: z.string().uuid() });

interface RouteContext {
  params: Promise<{ id: string }>;
}

function toShiftResponse(s: Shift, workerName: string | null): ShiftResponse {
  return {
    id: s.id,
    org_id: s.org_id,
    worker_id: s.worker_id,
    worker_name: workerName,
    title: s.title,
    start_time: s.start_time,
    end_time: s.end_time,
    location_name: s.location_name,
    is_recurring: s.is_recurring,
    recurrence_rule: s.recurrence_rule,
    status: s.status as ShiftResponse['status'],
    created_by: s.created_by,
    created_at: s.created_at,
    updated_at: s.updated_at,
  };
}

async function loadShift(
  supabase: Awaited<ReturnType<typeof getServerSupabase>>,
  id: string,
): Promise<Shift | null> {
  const { data } = await supabase.from('shifts').select('*').eq('id', id).maybeSingle<Shift>();
  return data ?? null;
}

/** GET /api/shifts/[id] — shift detail. Org members + assigned worker (RLS). */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    await requireAuth();
    const { id } = IdParamSchema.parse(await params);

    const supabase = await getServerSupabase();
    const shift = await loadShift(supabase, id);
    if (!shift) return fail(404, 'Shift tidak ditemukan');

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', shift.worker_id)
      .maybeSingle<{ full_name: string }>();

    return ok(toShiftResponse(shift, profile?.full_name ?? null));
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PUT /api/shifts/[id] — update a shift. Org admin/manager only.
 * Re-validates worker overlap when the time window changes.
 */
export async function PUT(req: Request, { params }: RouteContext) {
  try {
    const user = await requireAuth();
    const { id } = IdParamSchema.parse(await params);
    const input = UpdateShiftSchema.parse(await readJson(req));

    const supabase = await getServerSupabase();

    const existing = await loadShift(supabase, id);
    if (!existing) return fail(404, 'Shift tidak ditemukan');

    await requireOrgRole(supabase, existing.org_id, user.id, 'manager');

    // Re-check conflicts when start/end change (use the effective new window).
    const newStart = input.start_time ?? existing.start_time;
    const newEnd = input.end_time ?? existing.end_time;
    if (input.start_time || input.end_time) {
      const conflict = await detectShiftConflict(
        supabase,
        existing.worker_id,
        newStart,
        newEnd,
        id,
      );
      if (conflict.hasConflict) {
        return fail(409, 'Perubahan waktu tumpang tindih dengan shift lain', {
          code: 'SHIFT_CONFLICT',
          conflicting_shift_id: conflict.conflictingShift?.id,
        });
      }
    }

    const updates: Record<string, unknown> = {};
    if (input.title !== undefined) updates.title = input.title;
    if (input.start_time !== undefined) updates.start_time = input.start_time;
    if (input.end_time !== undefined) updates.end_time = input.end_time;
    if (input.location_name !== undefined) updates.location_name = input.location_name;
    if (input.is_recurring !== undefined) updates.is_recurring = input.is_recurring;
    if (input.recurrence_rule !== undefined) updates.recurrence_rule = input.recurrence_rule;
    if (input.status !== undefined) updates.status = input.status;

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase.from('shifts').update(updates as never).eq('id', id);
      if (error) return fail(400, 'Gagal memperbarui shift', error.message);
    }

    if (input.location) {
      const { error: locErr } = await supabase.rpc('update_shift_location', {
        p_shift_id: id,
        p_lng: input.location.lng,
        p_lat: input.location.lat,
      });
      if (locErr) return fail(400, 'Gagal memperbarui lokasi shift', locErr.message);
    }

    const updated = await loadShift(supabase, id);
    if (!updated) return fail(500, 'Shift tidak terbaca setelah pembaruan');

    return ok(toShiftResponse(updated, null));
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/shifts/[id] — cancel a shift (status = 'cancelled').
 * Org admin/manager only. Soft cancel (the row is kept).
 */
export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const user = await requireAuth();
    const { id } = IdParamSchema.parse(await params);

    const supabase = await getServerSupabase();
    const existing = await loadShift(supabase, id);
    if (!existing) return fail(404, 'Shift tidak ditemukan');

    await requireOrgRole(supabase, existing.org_id, user.id, 'manager');

    const { error } = await supabase
      .from('shifts')
      .update({ status: 'cancelled' } as never)
      .eq('id', id);

    if (error) return fail(400, 'Gagal membatalkan shift', error.message);

    return ok({ id, status: 'cancelled' });
  } catch (err) {
    return toErrorResponse(err);
  }
}
