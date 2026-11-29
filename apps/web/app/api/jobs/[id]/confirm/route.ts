import { requireAuth } from '@/lib/auth/server';
import { ok, toErrorResponse } from '@/lib/api/response';
import { failFromPgError } from '@/lib/api/pg-error';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/jobs/[id]/confirm — Client confirms completion (T19).
 * Job stays 'completed'; the completed → reviewed transition is driven by the
 * review trigger (T11) once both parties submit reviews. This logs the
 * client's acknowledgment. CLIENT (job owner) only, job must be 'completed'.
 */
export async function POST(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAuth();

    const supabase = await getServerSupabase();
    const { data, error } = await supabase.rpc('confirm_job_completion', {
      p_job_id: id,
    });

    if (error) return failFromPgError(error, 'Gagal mengonfirmasi penyelesaian');

    return ok({ id, status: data, confirmed: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
