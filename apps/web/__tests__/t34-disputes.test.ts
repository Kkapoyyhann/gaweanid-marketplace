import { describe, it, expect } from 'vitest';
import { CreateDisputeSchema, DisputeStatusSchema, DisputeReasonSchema } from '@gaweanid/types';

describe('T34 — Phase 2 Integration Tests: Disputes', () => {
  const validJobId = '550e8400-e29b-41d4-a716-446655440000';
  const validTransactionId = '550e8400-e29b-41d4-a716-446655440001';

  describe('CreateDisputeSchema', () => {
    it('accepts valid dispute creation', () => {
      const r = CreateDisputeSchema.safeParse({
        job_id: validJobId,
        transaction_id: validTransactionId,
        reason: 'service_not_matching',
        description: 'Layanan yang diberikan tidak sesuai dengan yang dijanjikan.',
      });
      expect(r.success).toBe(true);
    });

    it('rejects description shorter than 20 characters', () => {
      const r = CreateDisputeSchema.safeParse({
        job_id: validJobId,
        transaction_id: validTransactionId,
        reason: 'other',
        description: 'Too short',
      });
      expect(r.success).toBe(false);
    });

    it('rejects description longer than 2000 characters', () => {
      const r = CreateDisputeSchema.safeParse({
        job_id: validJobId,
        transaction_id: validTransactionId,
        reason: 'other',
        description: 'x'.repeat(2001),
      });
      expect(r.success).toBe(false);
    });

    it('rejects invalid reason', () => {
      const r = CreateDisputeSchema.safeParse({
        job_id: validJobId,
        transaction_id: validTransactionId,
        reason: 'fraud',
        description: 'This is a valid long enough description.',
      });
      expect(r.success).toBe(false);
    });
  });

  describe('DisputeStatusSchema', () => {
    const validStatuses = ['open', 'under_review', 'resolved_refund', 'resolved_partial', 'resolved_rejected', 'closed'];

    it('validates all dispute statuses', () => {
      validStatuses.forEach((s) => {
        expect(DisputeStatusSchema.safeParse(s).success).toBe(true);
      });
    });

    it('rejects invalid status', () => {
      expect(DisputeStatusSchema.safeParse('pending').success).toBe(false);
      expect(DisputeStatusSchema.safeParse('approved').success).toBe(false);
    });
  });

  describe('DisputeReasonSchema', () => {
    const validReasons = ['service_not_matching', 'worker_no_show', 'property_damage', 'payment_issue', 'other'];

    it('validates all dispute reasons', () => {
      validReasons.forEach((r) => {
        expect(DisputeReasonSchema.safeParse(r).success).toBe(true);
      });
    });

    it('rejects invalid reason', () => {
      expect(DisputeReasonSchema.safeParse('bad_service').success).toBe(false);
    });
  });
});
