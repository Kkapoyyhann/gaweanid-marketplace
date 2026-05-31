import { z } from 'zod';

export const TransactionStatusSchema = z.enum([
  'pending_payment',
  'paid',
  'held_in_escrow',
  'released',
  'refunded',
  'disputed',
]);
export type TransactionStatus = z.infer<typeof TransactionStatusSchema>;

export const PaymentMethodSchema = z.enum(['bank_transfer', 'ewallet', 'qris']);
export type PaymentMethodType = z.infer<typeof PaymentMethodSchema>;

/** POST /api/payments/create — client initiates payment for an assigned job. */
export const CreatePaymentSchema = z.object({
  job_id: z.string().uuid(),
  /** Optional explicit amount (IDR). Defaults to the job's budget_max. */
  amount: z.number().int().min(1).optional(),
  payment_method: PaymentMethodSchema.optional(),
});
export type CreatePaymentInput = z.infer<typeof CreatePaymentSchema>;

/** POST /api/payments/release — release escrow to the worker. */
export const ReleasePaymentSchema = z.object({
  transaction_id: z.string().uuid(),
});
export type ReleasePaymentInput = z.infer<typeof ReleasePaymentSchema>;

/**
 * Xendit invoice webhook payload (subset we consume). The full payload has
 * more fields; we validate only what we use. Signature is checked separately
 * via the x-callback-token header (NOT part of this schema).
 */
export const WebhookPayloadSchema = z.object({
  id: z.string(),
  status: z.string(),
  amount: z.number().optional(),
  payment_method: z.string().optional(),
  payment_id: z.string().optional(),
  external_id: z.string().optional(),
});
export type WebhookPayload = z.infer<typeof WebhookPayloadSchema>;

/** GET /api/payments/history query. */
export const PaymentHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: TransactionStatusSchema.optional(),
});
export type PaymentHistoryQuery = z.infer<typeof PaymentHistoryQuerySchema>;

export interface TransactionResponse {
  id: string;
  job_id: string;
  client_id: string;
  worker_id: string;
  amount: number;
  platform_fee: number;
  worker_payout: number;
  status: TransactionStatus;
  payment_method: PaymentMethodType | null;
  payment_url?: string | null;
  paid_at: string | null;
  released_at: string | null;
  created_at: string;
}

/** Platform fee: floor(amount * percent / 100). Integer math (no floats). */
export function calculatePlatformFee(amount: number, percent = 10): number {
  return Math.floor((amount * percent) / 100);
}
