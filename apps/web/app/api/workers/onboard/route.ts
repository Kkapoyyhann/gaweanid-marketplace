import type { NextRequest } from 'next/server';

import { WorkerOnboardingSchema } from '@gaweanid/types';

import { getAuthedContext } from '@/lib/api/auth';
import { jsonError, jsonOk, jsonZodError } from '@/lib/api/response';

/**
 * POST /api/workers/onboard — complete worker profile setup.
 * Creates/updates worker_profiles, sets location (GEOGRAPHY), links categories.
 * Indonesia lat/lng bounds enforced by WorkerOnboardingSchema.
 */
export async function POST(request: NextRequest) {
  const ctx = await getAuthedContext();
  if (!ctx) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = WorkerOnboardingSchema.safeParse(body);
  if (!parsed.success) return jsonZodError(parsed.error);

  const input = parsed.data;

  const { data, error } = await ctx.supabase.rpc('onboard_worker', {
    p_bio: input.bio ?? null,
    p_skills: input.skills ?? null,
    p_service_radius_km: input.service_radius_km,
    p_hourly_rate: input.hourly_rate ?? null,
    p_lat: input.location.lat,
    p_lng: input.location.lng,
    p_category_ids: input.category_ids,
  });

  if (error) return jsonError(error.message, 400);

  // Promote the profile to WORKER if not already.
  if (ctx.profile.role !== 'WORKER') {
    await ctx.supabase.from('profiles').update({ role: 'WORKER' }).eq('id', ctx.userId);
  }

  return jsonOk({ worker_profile: data }, 201);
}
