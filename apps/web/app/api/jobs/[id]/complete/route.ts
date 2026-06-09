import { requireAuth } from '@/lib/auth/server';
import { ok, toErrorResponse } from '@/lib/api/response';
import { failFromPgError } from '@/lib/api/pg-error';
import { getServerSupabase } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/jobs/[id]/complete — Worker marks the job done (T19).
 * Transition: in_progress → completed (WORKER only, enforced by the RPC).
 */
export async function POST(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    await requireAuth();

    const supabase = await getServerSupabase();
    const { data, error } = await supabase.rpc('change_job_status', {
      p_job_id: id,
      p_to: 'completed',
      p_note: 'Pekerja menandai pekerjaan selesai',
    });

    if (error) {
      console.error('[complete_job] Postgres error:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return failFromPgError(error, 'Gagal menyelesaikan pekerjaan');
    }

    return ok({ id, status: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}
