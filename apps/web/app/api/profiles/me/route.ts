import type { NextRequest } from 'next/server';

import { ProfileUpdateSchema } from '@gaweanid/types';
import type { Profile, WorkerProfile } from '@gaweanid/db';

import { getAuthedContext } from '@/lib/api/auth';
import { jsonError, jsonOk, jsonZodError } from '@/lib/api/response';

/** GET /api/profiles/me — current user's profile (+ worker_profile if WORKER). */
export async function GET() {
  const ctx = await getAuthedContext();
  if (!ctx) return jsonError('Unauthorized', 401);

  let workerProfile: WorkerProfile | null = null;
  if (ctx.profile.role === 'WORKER') {
    const { data } = await ctx.supabase
      .from('worker_profiles')
      .select('id, user_id, bio, skills, service_radius_km, hourly_rate, is_available, rating_avg, rating_count, created_at')
      .eq('user_id', ctx.userId)
      .maybeSingle<WorkerProfile>();
    workerProfile = data;
  }

  return jsonOk({ profile: ctx.profile, worker_profile: workerProfile });
}

/** PUT /api/profiles/me — update own profile fields. */
export async function PUT(request: NextRequest) {
  const ctx = await getAuthedContext();
  if (!ctx) return jsonError('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const parsed = ProfileUpdateSchema.safeParse(body);
  if (!parsed.success) return jsonZodError(parsed.error);

  const { data, error } = await ctx.supabase
    .from('profiles')
    .update(parsed.data)
    .eq('id', ctx.userId)
    .select('*')
    .single<Profile>();

  if (error) return jsonError(error.message, 400);
  return jsonOk({ profile: data });
}
