import { requireRole } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

/**
 * GET /api/users/me/earnings — earnings aggregate for the current worker (T21).
 * Phase 1: earnings = sum of completed/reviewed job budgets (no real payments).
 * Returns { total_jobs, total_earnings, this_month, avg_rating, monthly_breakdown }.
 */
export async function GET() {
  try {
    await requireRole('WORKER');
    const supabase = await getServerSupabase();

    const { data, error } = await supabase.rpc('worker_earnings');
    if (error) return fail(400, 'Gagal memuat penghasilan', error.message);

    return ok(data);
  } catch (err) {
    return toErrorResponse(err);
  }
}
