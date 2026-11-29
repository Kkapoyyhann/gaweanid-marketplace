import { z } from 'zod';

/** Why a dispute was filed (mirrors the dispute_reason enum). */
export const DisputeReasonSchema = z.enum([
  'service_not_matching',
  'worker_no_show',
  'property_damage',
  'payment_issue',
  'other',
]);
export type DisputeReason = z.infer<typeof DisputeReasonSchema>;

/** Dispute lifecycle (mirrors the dispute_status enum). */
export const DisputeStatusSchema = z.enum([
  'open',
  'under_review',
  'resolved_refund',
  'resolved_partial',
  'resolved_rejected',
  'closed',
]);
export type DisputeStatus = z.infer<typeof DisputeStatusSchema>;

/**
 * Body for POST /api/disputes. Evidence files arrive as multipart form parts,
 * not in this JSON schema — this validates the text fields. `job_id`, `reason`,
 * and `description` are read from the multipart form and parsed with this.
 */
export const CreateDisputeSchema = z.object({
  job_id: z.string().uuid(),
  reason: DisputeReasonSchema,
  description: z
    .string()
    .min(20, 'Deskripsi minimal 20 karakter')
    .max(2000, 'Deskripsi maksimal 2000 karakter'),
});
export type CreateDisputeInput = z.infer<typeof CreateDisputeSchema>;

/** Body for PATCH /api/disputes/[id]/review (admin). */
export const ReviewDisputeSchema = z.object({
  admin_notes: z.string().max(2000).optional(),
});
export type ReviewDisputeInput = z.infer<typeof ReviewDisputeSchema>;

/** Body for PATCH /api/disputes/[id]/resolve (admin). */
export const ResolveDisputeSchema = z
  .object({
    resolution_type: z.enum(['refund', 'partial', 'rejected']),
    resolution: z
      .string()
      .min(10, 'Resolusi minimal 10 karakter')
      .max(2000, 'Resolusi maksimal 2000 karakter'),
    /** Required only when resolution_type = 'partial'. IDR integer. */
    refund_amount: z.number().int().min(0).optional(),
    admin_notes: z.string().max(2000).optional(),
  })
  .refine(
    (v) => v.resolution_type !== 'partial' || typeof v.refund_amount === 'number',
    { message: 'refund_amount wajib untuk resolusi parsial', path: ['refund_amount'] },
  );
export type ResolveDisputeInput = z.infer<typeof ResolveDisputeSchema>;

/** Query for GET /api/disputes (offset pagination + optional status filter). */
export const DisputeListQuerySchema = z.object({
  status: DisputeStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
export type DisputeListQuery = z.infer<typeof DisputeListQuerySchema>;

/** Full dispute object. `admin_notes` is omitted for non-admin viewers. */
export interface DisputeResponse {
  id: string;
  job_id: string;
  transaction_id: string | null;
  filed_by: string;
  filed_against: string;
  reason: DisputeReason;
  description: string;
  evidence_urls: string[];
  status: DisputeStatus;
  resolution: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  /** Admin-only — present only when the viewer is an admin. */
  admin_notes?: string | null;
  /** Filer display name — resolved only for admin viewers (they aren't a party). */
  filed_by_name?: string | null;
  /** Accused party display name — resolved only for admin viewers. */
  filed_against_name?: string | null;
}

/** List row enriched with job title + counterparty name. */
export interface DisputeListItem extends DisputeResponse {
  job_title: string | null;
  counterpart_id: string;
  counterpart_name: string | null;
  /** Signed URLs to evidence images (1h expiry), resolved on detail fetch. */
  evidence_signed_urls?: string[];
}
