import { MatchInputSchema, type MatchJobResult } from '@gaweanid/types';

import { requireAuth } from '@/lib/auth/server';
import { fail, ok, readJson, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * POST /api/matches/find — Trigger geo-matching for a job (T15).
 *
 * Resolves the job's location + category, finds up to N nearest AVAILABLE
 * workers within the radius (PostGIS ST_DWithin, distance computed in SQL),
 * creates pending job_applications for them, and moves the job to 'matching'.
 *
 * Client (job owner) only — enforced inside the match_job() SQL function.
 * Radius is configurable per request (default 5km).
 */
export async function POST(req: Request) {
  try {
    await requireAuth();
    const body = await readJson(req);
    const input = MatchInputSchema.parse(body);

    const supabase = await getServerSupabase();

    const { data, error } = await supabase.rpc('match_job', {
      p_job_id: input.job_id,
      p_radius_m: input.radius_m ?? 5000,
      p_limit: input.limit ?? 5,
    });

    if (error) {
      // Map the function's RAISE EXCEPTION error codes to HTTP statuses.
      if (error.code === 'P0002' || error.message.includes('tidak ditemukan')) {
        return fail(404, 'Pekerjaan tidak ditemukan');
      }
      if (error.code === '42501' || error.message.includes('pembuat pekerjaan')) {
        return fail(403, 'Hanya pembuat pekerjaan yang dapat menjalankan pencocokan');
      }
      if (error.code === '23514' || error.message.includes('tidak dapat dicocokkan') || error.message.includes('kategori')) {
        return fail(400, error.message);
      }
      return fail(400, 'Gagal menjalankan pencocokan', error.message);
    }

    const matches = (data ?? []) as MatchJobResult[];
    return ok({ data: matches, count: matches.length });
  } catch (err) {
    return toErrorResponse(err);
  }
}
