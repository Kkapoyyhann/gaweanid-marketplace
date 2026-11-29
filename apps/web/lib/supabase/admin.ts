import { createServiceRoleClient } from '@gaweanid/db';

/**
 * Service-role Supabase client (bypasses RLS). SERVER-ONLY.
 *
 * Use ONLY in admin API routes that have already verified the caller is an
 * ADMIN via requireAdminApi(). Never import this into client components or
 * unauthenticated routes — it ignores row-level security entirely.
 */
export function getAdminSupabase() {
  return createServiceRoleClient();
}
