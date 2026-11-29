import type { NextRequest } from 'next/server';

import { AvailabilityToggleSchema } from '@gaweanid/types';
import type { WorkerProfile } from '@gaweanid/db';

import { getAuthedContext } from '@/lib/api/auth';
import { jsonError, jsonOk, jsonZodError } from '@/lib/api/response';

/** PATCH /api/workers/me/availability — toggle online/offline. */
export async function PATCH(request: NextRequest) {
  const ctx = await getAuthedContext();
  if (!ctx) return jsonError('Unauthorized', 401);
  if (ctx.profile.role !== 'WORKER') {
    return jsonError('Hanya pekerja yang memiliki status ketersediaan', 403);
  }

  const body = await request.json().catch(() => null);
  const parsed = AvailabilityToggleSchema.safeParse(body);
  if (!parsed.success) return jsonZodError(parsed.error);

  const { data, error } = await ctx.supabase
    .from('worker_profiles')
    .update({ is_available: parsed.data.is_available })
    .eq('user_id', ctx.userId)
    .select('id, is_available')
    .single<Pick<WorkerProfile, 'id' | 'is_available'>>();

  if (error) {
    if (error.code === 'PGRST116') {
      return jsonError('Lengkapi profil pekerja Anda terlebih dahulu', 400);
    }
    return jsonError(error.message, 400);
  }
  return jsonOk({ worker_profile: data });
}
