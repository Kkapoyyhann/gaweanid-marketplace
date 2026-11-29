import type { NextRequest } from 'next/server';

import { getSupabaseServerClient } from '@/lib/auth/server';
import { jsonError, jsonOk } from '@/lib/api/response';

/**
 * GET /api/workers/[id] — public worker profile with categories, rating, and
 * location. Never exposes email/phone (handled by the get_worker_public RPC).
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabaseServerClient();

  const { data, error } = await supabase.rpc('get_worker_public', { p_user_id: id });

  if (error) return jsonError(error.message, 400);
  if (!data || data.length === 0) return jsonError('Pekerja tidak ditemukan', 404);

  return jsonOk({ worker: data[0] });
}
