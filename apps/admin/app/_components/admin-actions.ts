'use server';

import { revalidatePath } from 'next/cache';

import { ProfileUpdateSchema } from '@gaweanid/types';

import { requireAdmin } from '@/lib/auth';
import { getServerSupabase } from '@/lib/supabase';

interface ActionResult {
  ok: boolean;
  error?: string;
}

/**
 * Update the currently signed-in admin's own profile (T23/T24 settings).
 * Runs server-side; respects RLS via the cookie-bound Supabase client.
 */
export async function updateAdminProfile(input: {
  full_name?: string;
  phone?: string | null;
}): Promise<ActionResult> {
  const { profile } = await requireAdmin();
  const parsed = ProfileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Validasi gagal' };
  }

  const supabase = await getServerSupabase();
  const { error } = await supabase
    .from('profiles')
    .update(parsed.data)
    .eq('id', profile.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath('/pengaturan');
  return { ok: true };
}
