import { z } from 'zod';

export const VerificationStatusSchema = z.enum(['pending', 'approved', 'rejected']);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

/** Indonesian KTP (NIK) is exactly 16 digits. */
export const KtpNumberSchema = z
  .string()
  .regex(/^\d{16}$/, 'Nomor KTP harus 16 digit angka');

/**
 * Worker submits verification (T28). Images are sent as multipart files in the
 * request, so only the text fields are validated here.
 */
export const SubmitVerificationSchema = z.object({
  ktp_number: KtpNumberSchema,
  full_name_ktp: z.string().min(2, 'Nama sesuai KTP wajib diisi').max(100),
});
export type SubmitVerificationInput = z.infer<typeof SubmitVerificationSchema>;

/** Admin reviews a verification (T28). Reason required when rejecting. */
export const ReviewVerificationSchema = z
  .object({
    status: z.enum(['approved', 'rejected']),
    rejection_reason: z.string().min(5, 'Alasan penolakan minimal 5 karakter').max(500).optional(),
  })
  .refine((v) => v.status !== 'rejected' || !!v.rejection_reason, {
    message: 'Alasan penolakan wajib diisi saat menolak',
    path: ['rejection_reason'],
  });
export type ReviewVerificationInput = z.infer<typeof ReviewVerificationSchema>;

/** Admin verification queue query (FIFO by submitted_at). */
export const VerificationQueueQuerySchema = z.object({
  status: VerificationStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type VerificationQueueQuery = z.infer<typeof VerificationQueueQuerySchema>;

/** Worker-facing status DTO (no KTP details). */
export interface VerificationStatusResponse {
  status: VerificationStatus;
  rejection_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

/** Admin detail DTO — includes masked KTP + signed image URLs. */
export interface VerificationDetailResponse {
  id: string;
  worker_id: string;
  worker_name: string;
  ktp_number_masked: string;
  full_name_ktp: string;
  status: VerificationStatus;
  rejection_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  signed_ktp_url: string | null;
  signed_selfie_url: string | null;
}

/** Mask a 16-digit KTP number for display: 3578********8901. */
export function maskKtp(ktp: string): string {
  if (ktp.length !== 16) return '****';
  return `${ktp.slice(0, 4)}${'*'.repeat(8)}${ktp.slice(12)}`;
}
