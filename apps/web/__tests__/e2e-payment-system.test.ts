import { describe, it, expect } from 'vitest';
import {
  CreatePaymentSchema,
  ReleasePaymentSchema,
  PaymentHistoryQuerySchema,
  PaymentMethodSchema,
  TransactionStatusSchema,
  calculatePlatformFee,
} from '@gaweanid/types';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('E2E Feature 3: Payment System', () => {
  describe('CreatePaymentSchema', () => {
    it('accepts valid payment with job_id only', () => {
      const r = CreatePaymentSchema.safeParse({ job_id: VALID_ID });
      expect(r.success).toBe(true);
    });

    it('accepts payment with amount and method', () => {
      const r = CreatePaymentSchema.safeParse({
        job_id: VALID_ID,
        amount: 500000,
        payment_method: 'bank_transfer',
      });
      expect(r.success).toBe(true);
    });

    it('accepts all payment methods', () => {
      ['bank_transfer', 'ewallet', 'qris'].forEach((m) => {
        const r = CreatePaymentSchema.safeParse({ job_id: VALID_ID, payment_method: m });
        expect(r.success).toBe(true);
      });
    });

    it('rejects zero amount', () => {
      expect(CreatePaymentSchema.safeParse({ job_id: VALID_ID, amount: 0 }).success).toBe(false);
    });

    it('rejects negative amount', () => {
      expect(CreatePaymentSchema.safeParse({ job_id: VALID_ID, amount: -100000 }).success).toBe(false);
    });

    it('rejects invalid payment method', () => {
      const r = CreatePaymentSchema.safeParse({ job_id: VALID_ID, payment_method: 'crypto' });
      expect(r.success).toBe(false);
    });
  });

  describe('ReleasePaymentSchema', () => {
    it('accepts valid transaction_id', () => {
      const r = ReleasePaymentSchema.safeParse({ transaction_id: VALID_ID });
      expect(r.success).toBe(true);
    });

    it('rejects invalid uuid', () => {
      expect(ReleasePaymentSchema.safeParse({ transaction_id: 'invalid' }).success).toBe(false);
    });
  });

  describe('PaymentHistoryQuerySchema', () => {
    it('uses defaults', () => {
      const r = PaymentHistoryQuerySchema.safeParse({});
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.page).toBe(1);
        expect(r.data.limit).toBe(20);
      }
    });

    it('accepts status filter', () => {
      const r = PaymentHistoryQuerySchema.safeParse({ status: 'released' });
      expect(r.success).toBe(true);
    });
  });

  describe('calculatePlatformFee', () => {
    it('calculates 10% fee correctly', () => {
      expect(calculatePlatformFee(100000)).toBe(10000);
      expect(calculatePlatformFee(500000)).toBe(50000);
    });

    it('uses integer math (floors)', () => {
      expect(calculatePlatformFee(155555)).toBe(15555);
    });

    it('handles zero amount', () => {
      expect(calculatePlatformFee(0)).toBe(0);
    });

    it('accepts custom fee percent', () => {
      expect(calculatePlatformFee(100000, 5)).toBe(5000);
      expect(calculatePlatformFee(100000, 15)).toBe(15000);
    });
  });

  describe('TransactionStatusSchema', () => {
    it('validates all statuses', () => {
      ['pending_payment', 'paid', 'held_in_escrow', 'released', 'refunded', 'disputed'].forEach((s) => {
        expect(TransactionStatusSchema.safeParse(s).success).toBe(true);
      });
    });
  });
});
