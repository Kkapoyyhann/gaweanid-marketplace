import { NearbyJobsQuerySchema, type NearbyJob, type NearbyJobsResponse } from '@gaweanid/types';

import { requireRole } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/matches/nearby — open jobs within the calling worker's service
 * radius, nearest first (T21 dashboard). Distance is computed in PostGIS via
 * the find_nearby_jobs RPC; the worker's location + radius come from their
 * worker_profile. Optional `radius_m` overrides the stored radius.
 */
export async function GET(req: Request) {
  try {
    const user = await requireRole('WORKER');

    const url = new URL(req.url);
    const { radius_m, limit } = NearbyJobsQuerySchema.parse(
      Object.fromEntries(url.searchParams)
    );

    const supabase = await getServerSupabase();

    const { data, error } = await supabase.rpc('find_nearby_jobs', {
      p_radius_m: radius_m ?? null,
      p_limit: limit,
    });

    if (error) return fail(400, 'Gagal memuat pekerjaan terdekat', error.message);

    const jobs = (data ?? []) as NearbyJob[];

    const { data: profile } = await supabase
      .from('worker_profiles')
      .select('service_radius_km')
      .eq('user_id', user.id)
      .maybeSingle();

    const effectiveRadius = radius_m ?? (profile?.service_radius_km ?? 5) * 1000;

    const payload: NearbyJobsResponse = { data: jobs, radius_m: effectiveRadius };
    return ok(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}
