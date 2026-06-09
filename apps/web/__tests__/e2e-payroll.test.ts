import { describe, it, expect } from 'vitest';
import {
  CalculatePayrollSchema,
  PayrollFilterSchema,
  PayrollAdjustSchema,
  PayrollStatusSchema,
} from '@gaweanid/types';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('E2E Feature 8: Payroll System', () => {
  describe('CalculatePayrollSchema', () => {
    it('accepts valid payroll calculation', () => {
      const r = CalculatePayrollSchema.safeParse({
        org_id: VALID_ID,
        pay_period_start: '2026-06-01',
        pay_period_end: '2026-06-30',
        hourly_rate: 50000,
      });
      expect(r.success).toBe(true);
    });

    it('accepts optional worker_id', () => {
      const r = CalculatePayrollSchema.safeParse({
        org_id: VALID_ID,
        worker_id: VALID_ID,
        pay_period_start: '2026-06-01',
        pay_period_end: '2026-06-30',
      });
      expect(r.success).toBe(true);
    });

    it('rejects invalid date format', () => {
      const r = CalculatePayrollSchema.safeParse({
        org_id: VALID_ID,
        pay_period_start: '01-06-2026',
        pay_period_end: '30-06-2026',
      });
      expect(r.success).toBe(false);
    });

    it('rejects negative hourly_rate', () => {
      const r = CalculatePayrollSchema.safeParse({
        org_id: VALID_ID,
        pay_period_start: '2026-06-01',
        pay_period_end: '2026-06-30',
        hourly_rate: -1000,
      });
      expect(r.success).toBe(false);
    });

    it('rejects zero hourly_rate', () => {
      const r = CalculatePayrollSchema.safeParse({
        org_id: VALID_ID,
        pay_period_start: '2026-06-01',
        pay_period_end: '2026-06-30',
        hourly_rate: 0,
      });
      expect(r.success).toBe(false);
    });
  });

  describe('PayrollFilterSchema', () => {
    it('uses defaults', () => {
      const r = PayrollFilterSchema.safeParse({ org_id: VALID_ID });
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.limit).toBe(20);
        expect(r.data.offset).toBe(0);
      }
    });

    it('accepts status filter', () => {
      const r = PayrollFilterSchema.safeParse({ org_id: VALID_ID, status: 'approved' });
      expect(r.success).toBe(true);
    });

    it('rejects invalid status', () => {
      const r = PayrollFilterSchema.safeParse({ org_id: VALID_ID, status: 'pending' });
      expect(r.success).toBe(false);
    });
  });

  describe('PayrollAdjustSchema', () => {
    it('accepts valid adjustments', () => {
      const r = PayrollAdjustSchema.safeParse({
        deductions: 50000,
        notes: 'Potongan untuk terlambat',
      });
      expect(r.success).toBe(true);
    });

    it('accepts empty adjustments', () => {
      const r = PayrollAdjustSchema.safeParse({});
      expect(r.success).toBe(true);
    });

    it('rejects negative deductions', () => {
      const r = PayrollAdjustSchema.safeParse({ deductions: -10000 });
      expect(r.success).toBe(false);
    });
  });

  describe('PayrollStatusSchema', () => {
    it('validates all statuses', () => {
      ['draft', 'calculated', 'approved', 'paid'].forEach((s) => {
        expect(PayrollStatusSchema.safeParse(s).success).toBe(true);
      });
    });

    it('validates status lifecycle order', () => {
      const order = ['draft', 'calculated', 'approved', 'paid'];
      order.forEach((status, i) => {
        const r = PayrollStatusSchema.safeParse(status);
        expect(r.success).toBe(true);
        if (r.success) expect(r.data).toBe(order[i]);
      });
    });
  });
});
