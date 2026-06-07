import { describe, it, expect } from 'vitest';
import { CreatePaymentSchema, ReleasePaymentSchema, PaymentMethodSchema, TransactionStatusSchema, calculatePlatformFee } from '@gaweanid/types';

describe('T34 — Phase 2 Integration Tests: Payments', () => {
  const validJobId = '550e8400-e29b-41d4-a716-446655440000';
  const validTransactionId = '550e8400-e29b-41d4-a716-446655440001';

  describe('CreatePaymentSchema', () => {
    it('accepts valid payment creation without explicit amount', () => {
      const r = CreatePaymentSchema.safeParse({ job_id: validJobId });
      expect(r.success).toBe(true);
    });

    it('accepts valid payment creation with amount and payment method', () => {
      const r = CreatePaymentSchema.safeParse({
        job_id: validJobId,
        amount: 150000,
        payment_method: 'bank_transfer',
      });
      expect(r.success).toBe(true);
    });

    it('rejects zero or negative amount', () => {
      expect(CreatePaymentSchema.safeParse({ job_id: validJobId, amount: 0 }).success).toBe(false);
      expect(CreatePaymentSchema.safeParse({ job_id: validJobId, amount: -50000 }).success).toBe(false);
    });
  });

  describe('ReleasePaymentSchema', () => {
    it('accepts valid transaction id', () => {
      const r = ReleasePaymentSchema.safeParse({ transaction_id: validTransactionId });
      expect(r.success).toBe(true);
    });

    it('rejects invalid uuid', () => {
      const r = ReleasePaymentSchema.safeParse({ transaction_id: 'invalid-id' });
      expect(r.success).toBe(false);
    });
  });

  describe('PaymentMethodSchema & TransactionStatusSchema', () => {
    it('validates supported payment methods', () => {
      ['bank_transfer', 'ewallet', 'qris'].forEach(m => {
        expect(PaymentMethodSchema.safeParse(m).success).toBe(true);
      });
    });

    it('validates supported transaction statuses', () => {
      ['pending_payment', 'paid', 'held_in_escrow', 'released', 'refunded', 'disputed'].forEach(s => {
        expect(TransactionStatusSchema.safeParse(s).success).toBe(true);
      });
    });
  });

  describe('calculatePlatformFee helper', () => {
    it('calculates 10% fee correctly (default)', () => {
      expect(calculatePlatformFee(100000)).toBe(10000);
      expect(calculatePlatformFee(155000)).toBe(15500);
    });

    it('uses integer math (floors the result)', () => {
      // 10% of 155555 is 15555.5
      expect(calculatePlatformFee(155555)).toBe(15555);
    });
  });
});
