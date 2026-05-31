'use server';

import { redirect } from 'next/navigation';

import { getServerSupabase } from '@/lib/supabase';

/** Sign the admin out and return to the login notice. */
export async function signOut(): Promise<void> {
  const supabase = await getServerSupabase();
  await supabase.auth.signOut();
  redirect('/masuk');
}
