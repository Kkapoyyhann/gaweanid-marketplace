import type { NextRequest } from 'next/server';

import { WorkerUpdateSchema } from '@gaweanid/types';
import type { WorkerProfile } from '@gaweanid/db';

import { getAuthedContext } from '@/lib/api/auth';
import { jsonError, jsonOk, jsonZodError } from '@/lib/api/response';

/** PUT /api/workers/me — update the caller's worker-specific fields. */
export async function PUT(request: NextRequest) {
  const ctx = await getAuthedContext();
  if (!ctx) return jsonError('Unauthorized', 401);
  if (ctx.profile.role !== 'WORKER') {
    return jsonError('Hanya pekerja yang dapat memperbarui profil pekerja', 403);
  }

  const body = await request.json().catch(() => null);
  const parsed = WorkerUpdateSchema.safeParse(body);
  if (!parsed.success) return jsonZodError(parsed.error);

  const { location, category_ids, address_text, ...fields } = parsed.data;

  // Update scalar fields directly (RLS: owner only).
  if (Object.keys(fields).length > 0) {
    const { error } = await ctx.supabase
      .from('worker_profiles')
      .update(fields)
      .eq('user_id', ctx.userId);
    if (error) return jsonError(error.message, 400);
  }

  // Location goes through the PostGIS RPC.
  if (location) {
    const { error } = await ctx.supabase.rpc('update_worker_location', {
      p_lat: location.lat,
      p_lng: location.lng,
    });
    if (error) return jsonError(error.message, 400);
  }

  // Address goes to the profiles table
  if (address_text !== undefined) {
    const { error } = await ctx.supabase
      .from('profiles')
      .update({ address: address_text })
      .eq('id', ctx.userId);
    if (error) return jsonError(error.message, 400);
  }

  // Replace category links if provided.
  if (category_ids) {
    const { data: worker } = await ctx.supabase
      .from('worker_profiles')
      .select('id')
      .eq('user_id', ctx.userId)
      .single<Pick<WorkerProfile, 'id'>>();

    if (worker) {
      await ctx.supabase.from('worker_categories').delete().eq('worker_id', worker.id);
      await ctx.supabase
        .from('worker_categories')
        .insert(category_ids.map((category_id) => ({ worker_id: worker.id, category_id })));
    }
  }

  const { data } = await ctx.supabase
    .from('worker_profiles')
    .select('*')
    .eq('user_id', ctx.userId)
    .maybeSingle<WorkerProfile>();

  return jsonOk({ worker_profile: data });
}
