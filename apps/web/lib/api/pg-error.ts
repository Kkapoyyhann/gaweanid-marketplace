import type { PostgrestError } from '@supabase/supabase-js';

import { fail } from './response';

/**
 * Map a Postgres/PostgREST error raised by an RPC (e.g. change_job_status,
 * accept_application) to an HTTP response. The SQL functions set ERRCODE so
 * the message can be surfaced with the right status.
 *
 *   23514 check_violation        -> 400 (invalid transition / bad state)
 *   42501 insufficient_privilege -> 403 (not allowed for this user/role)
 *   P0002 no_data_found          -> 404 (job/application missing)
 */
export function failFromPgError(error: PostgrestError, fallback = 'Operasi gagal') {
  const code = error.code;
  const message = error.message || fallback;

  if (code === '42501') return fail(403, message);
  if (code === '23514') return fail(400, message);
  if (code === 'P0002') return fail(404, message);

  return fail(400, message);
}
