import { createHash } from 'node:crypto';

import type { NextRequest } from 'next/server';

import { SubmitVerificationSchema, maskKtp } from '@gaweanid/types';

import { getAuthedContext } from '@/lib/api/auth';
import { jsonError, jsonOk } from '@/lib/api/response';

const MAX_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED = new Set(['image/jpeg', 'image/png']);
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png' };

/**
 * POST /api/verification/submit — Worker submits KTP + selfie (T28).
 * Multipart form: ktp_image, selfie_image (files), ktp_number, full_name_ktp.
 *
 * - WORKER only.
 * - KTP number is HASHED (SHA-256), never stored in plaintext. A masked form
 *   is stored for admin display.
 * - Images go to the private 'verifications' bucket at {workerId}/...
 * - One verification per worker (UNIQUE). Re-submit allowed unless approved.
 */
export async function POST(request: NextRequest) {
  const ctx = await getAuthedContext();
  if (!ctx) return jsonError('Unauthorized', 401);
  if (ctx.profile.role !== 'WORKER') {
    return jsonError('Hanya pekerja yang dapat mengirim verifikasi', 403);
  }

  const form = await request.formData().catch(() => null);
  if (!form) return jsonError('Form tidak valid', 400);

  const parsed = SubmitVerificationSchema.safeParse({
    ktp_number: form.get('ktp_number'),
    full_name_ktp: form.get('full_name_ktp'),
  });
  if (!parsed.success) {
    return jsonError(parsed.error.errors[0]?.message ?? 'Validasi gagal', 400);
  }

  const ktpImage = form.get('ktp_image');
  const selfieImage = form.get('selfie_image');
  for (const [label, file] of [
    ['Foto KTP', ktpImage],
    ['Foto selfie', selfieImage],
  ] as const) {
    if (!(file instanceof File)) return jsonError(`${label} wajib diunggah`, 400);
    if (!ALLOWED.has(file.type)) return jsonError(`${label} harus JPG atau PNG`, 400);
    if (file.size > MAX_BYTES) return jsonError(`${label} maksimal 5MB`, 400);
  }
  const ktpFile = ktpImage as File;
  const selfieFile = selfieImage as File;

  // Block re-submission if already approved.
  const { data: existing } = await ctx.supabase
    .from('worker_verifications')
    .select('id, status')
    .eq('worker_id', ctx.userId)
    .maybeSingle();
  if (existing?.status === 'approved') {
    return jsonError('Verifikasi Anda sudah disetujui', 409);
  }

  // Upload images (upsert so re-submission overwrites old files).
  const ktpPath = `${ctx.userId}/ktp.${EXT[ktpFile.type]}`;
  const selfiePath = `${ctx.userId}/selfie.${EXT[selfieFile.type]}`;

  const up1 = await ctx.supabase.storage
    .from('verifications')
    .upload(ktpPath, ktpFile, { upsert: true, contentType: ktpFile.type });
  if (up1.error) return jsonError(up1.error.message, 400);

  const up2 = await ctx.supabase.storage
    .from('verifications')
    .upload(selfiePath, selfieFile, { upsert: true, contentType: selfieFile.type });
  if (up2.error) return jsonError(up2.error.message, 400);

  const ktpHash = createHash('sha256').update(parsed.data.ktp_number).digest('hex');
  const masked = maskKtp(parsed.data.ktp_number);

  const payload = {
    worker_id: ctx.userId,
    ktp_number_hash: ktpHash,
    ktp_number_masked: masked,
    full_name_ktp: parsed.data.full_name_ktp,
    ktp_image_path: ktpPath,
    selfie_image_path: selfiePath,
    status: 'pending' as const,
    rejection_reason: null,
    reviewed_by: null,
    reviewed_at: null,
    submitted_at: new Date().toISOString(),
  };

  // Upsert: new submission or re-submission after rejection.
  const { data: verification, error } = await ctx.supabase
    .from('worker_verifications')
    .upsert(payload, { onConflict: 'worker_id' })
    .select('id, status, submitted_at')
    .single();

  if (error) return jsonError(error.message, 400);

  return jsonOk(verification, 201);
}
