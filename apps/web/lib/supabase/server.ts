import { cookies } from 'next/headers';

import { createServerSupabaseClient, type SupabaseServerClient } from '@gaweanid/db';

/**
 * Request-scoped Supabase server client wired to Next.js cookies.
 *
 * Next 15: `cookies()` is async, so this helper is async too.
 * Use in Route Handlers / Server Components:
 *   const supabase = await getServerSupabase();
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
