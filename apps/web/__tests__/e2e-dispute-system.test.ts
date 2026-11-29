import { describe, it, expect } from 'vitest';
import {
  CreateDisputeSchema,
  ReviewDisputeSchema,
  ResolveDisputeSchema,
  DisputeListQuerySchema,
  DisputeStatusSchema,
  DisputeReasonSchema,
} from '@gaweanid/types';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('E2E Feature 4: Dispute System', () => {
  describe('CreateDisputeSchema', () => {
    it('accepts valid dispute creation', () => {
      const r = CreateDisputeSchema.safeParse({
        job_id: VALID_ID,
        reason: 'service_not_matching',
        description: 'Layanan yang diberikan tidak sesuai dengan yang dijanjikan oleh pekerja.',
      });
      expect(r.success).toBe(true);
    });

    it('accepts all dispute reasons', () => {
      ['service_not_matching', 'worker_no_show', 'property_damage', 'payment_issue', 'other'].forEach((reason) => {
        const r = CreateDisputeSchema.safeParse({
          job_id: VALID_ID,
          reason,
          description: 'Ini adalah deskripsi yang cukup panjang untuk lolos validasi minimal 20 karakter.',
        });
        expect(r.success).toBe(true);
      });
    });

    it('rejects description shorter than 20 characters', () => {
      const r = CreateDisputeSchema.safeParse({
        job_id: VALID_ID,
        reason: 'other',
        description: 'Pendek',
      });
      expect(r.success).toBe(false);
    });

    it('rejects description longer than 2000 characters', () => {
      const r = CreateDisputeSchema.safeParse({
        job_id: VALID_ID,
        reason: 'other',
        description: 'x'.repeat(2001),
      });
      expect(r.success).toBe(false);
    });

    it('rejects invalid reason', () => {
      const r = CreateDisputeSchema.safeParse({
        job_id: VALID_ID,
        reason: 'fraud',
        description: 'Ini adalah deskripsi yang cukup panjang untuk lolos validasi.',
      });
      expect(r.success).toBe(false);
    });
  });

  describe('ReviewDisputeSchema', () => {
    it('accepts valid admin notes', () => {
      const r = ReviewDisputeSchema.safeParse({ admin_notes: 'Sedang dalam peninjauan' });
      expect(r.success).toBe(true);
    });

    it('accepts empty body', () => {
      const r = ReviewDisputeSchema.safeParse({});
      expect(r.success).toBe(true);
    });
  });

  describe('ResolveDisputeSchema', () => {
    it('accepts refund resolution', () => {
      const r = ResolveDisputeSchema.safeParse({
        resolution_type: 'refund',
        resolution: 'Pembayaran dikembalikan penuh karena pekerja tidak hadir.',
      });
      expect(r.success).toBe(true);
    });

    it('accepts partial resolution with refund_amount', () => {
      const r = ResolveDisputeSchema.safeParse({
        resolution_type: 'partial',
        resolution: 'Refund sebagian untuk kompensasi kerusakan.',
        refund_amount: 150000,
      });
      expect(r.success).toBe(true);
    });

    it('rejects partial resolution without refund_amount', () => {
      const r = ResolveDisputeSchema.safeParse({
        resolution_type: 'partial',
        resolution: 'Refund sebagian.',
      });
      expect(r.success).toBe(false);
    });

    it('accepts rejected resolution', () => {
      const r = ResolveDisputeSchema.safeParse({
        resolution_type: 'rejected',
        resolution: 'Dispute ditolak karena tidak ada bukti yang cukup.',
      });
      expect(r.success).toBe(true);
    });
  });

  describe('DisputeListQuerySchema', () => {
    it('uses defaults', () => {
      const r = DisputeListQuerySchema.safeParse({});
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.limit).toBe(20);
        expect(r.data.offset).toBe(0);
      }
    });

    it('accepts status filter', () => {
      const r = DisputeListQuerySchema.safeParse({ status: 'open' });
      expect(r.success).toBe(true);
    });
  });

  describe('DisputeStatusSchema', () => {
    it('validates all statuses', () => {
      ['open', 'under_review', 'resolved_refund', 'resolved_partial', 'resolved_rejected', 'closed'].forEach((s) => {
        expect(DisputeStatusSchema.safeParse(s).success).toBe(true);
      });
    });
  });

  describe('DisputeReasonSchema', () => {
    it('validates all reasons', () => {
      ['service_not_matching', 'worker_no_show', 'property_damage', 'payment_issue', 'other'].forEach((r) => {
        expect(DisputeReasonSchema.safeParse(r).success).toBe(true);
      });
    });
  });
});
