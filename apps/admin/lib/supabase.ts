import { cookies } from 'next/headers';

import {
  createServerSupabaseClient,
  createServiceRoleClient,
  type SupabaseServerClient,
} from '@gaweanid/db';

/**
 * Request-scoped Supabase client wired to the admin app's cookies.
 * Used to verify the signed-in user's session/role.
 */
export async function getServerSupabase(): Promise<SupabaseServerClient> {
  const cookieStore = await cookies();
  return createServerSupabaseClient({
    getAll: () => cookieStore.getAll().map(({ name, value }) => ({ name, value })),
    setAll: (toSet) => {
      for (const { name, value, options } of toSet) {
        cookieStore.set(name, value, options);
      }
    },
  });
}

/**
 * Service-role client (bypasses RLS). SERVER-ONLY. Use only after the caller
 * has been verified as ADMIN via requireAdmin().
 */
export function getAdminSupabase() {
  return createServiceRoleClient();
}
