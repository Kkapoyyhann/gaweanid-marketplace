import type { NextRequest } from 'next/server';

import { getSupabaseServerClient } from '@/lib/auth/server';
import { jsonError, jsonOk } from '@/lib/api/response';

interface PublicProfile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: string;
}

/** GET /api/profiles/[id] — public profile (limited fields, no email/phone). */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, role')
    .eq('id', id)
    .maybeSingle<PublicProfile>();

  if (error) return jsonError(error.message, 400);
  if (!data) return jsonError('Profil tidak ditemukan', 404);

  return jsonOk({ profile: data });
}
