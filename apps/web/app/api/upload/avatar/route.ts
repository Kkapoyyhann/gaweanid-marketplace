import type { NextRequest } from 'next/server';

import { getAuthedContext } from '@/lib/api/auth';
import { jsonError, jsonOk } from '@/lib/api/response';

const MAX_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * POST /api/upload/avatar — multipart form with field `file`.
 * Stores at avatars/{userId}/avatar.<ext> and returns the public URL.
 */
export async function POST(request: NextRequest) {
  const ctx = await getAuthedContext();
  if (!ctx) return jsonError('Unauthorized', 401);

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');

  if (!(file instanceof File)) {
    return jsonError('File tidak ditemukan', 400);
  }
  if (!ALLOWED.has(file.type)) {
    return jsonError('Format harus JPG, PNG, atau WEBP', 400);
  }
  if (file.size > MAX_BYTES) {
    return jsonError('Ukuran maksimal 2MB', 400);
  }

  const path = `${ctx.userId}/avatar.${EXT[file.type]}`;
  const { error: uploadError } = await ctx.supabase.storage
    .from('avatars')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (uploadError) return jsonError(uploadError.message, 400);

  const {
    data: { publicUrl },
  } = ctx.supabase.storage.from('avatars').getPublicUrl(path);

  // Persist on the profile for convenience.
  await ctx.supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', ctx.userId);

  return jsonOk({ avatar_url: publicUrl }, 201);
}
