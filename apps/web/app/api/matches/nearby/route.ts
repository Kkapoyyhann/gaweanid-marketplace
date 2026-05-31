import { requireRole } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * GET /api/matches/nearby — open jobs within the current worker's service
 * radius (T21). Optional ?category=<uuid> filter. Sorted by distance asc.
 */
export async function GET(req: Request) {
  try {
    await requireRole('WORKER');
    const url = new URL(req.url);
    const category = url.searchParams.get('category');

    const supabase = await getServerSupabase();
    const { data, error } = await supabase.rpc('nearby_jobs_for_worker', {
      p_category: category ?? null,
      p_limit: 20,
    });

    if (error) return fail(400, 'Gagal memuat pekerjaan terdekat', error.message);

    return ok({ data: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}
