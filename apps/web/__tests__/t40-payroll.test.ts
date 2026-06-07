import { describe, it, expect } from 'vitest';
import {
  CalculatePayrollSchema,
  PayrollFilterSchema,
  PayrollStatusSchema,
} from '@gaweanid/types';

describe('T40 — Payroll Calculation Schemas', () => {
  const validOrgId = '550e8400-e29b-41d4-a716-446655440000';
  const validWorkerId = '550e8400-e29b-41d4-a716-446655440001';

  describe('CalculatePayrollSchema', () => {
    it('accepts valid payroll calculation input', () => {
      const r = CalculatePayrollSchema.safeParse({
        org_id: validOrgId,
        pay_period_start: '2026-06-01',
        pay_period_end: '2026-06-30',
        hourly_rate: 50000,
      });
      expect(r.success).toBe(true);
    });

    it('accepts optional worker_id for single-worker calculation', () => {
      const r = CalculatePayrollSchema.safeParse({
        org_id: validOrgId,
        worker_id: validWorkerId,
        pay_period_start: '2026-06-01',
        pay_period_end: '2026-06-30',
      });
      expect(r.success).toBe(true);
    });

    it('rejects invalid date format', () => {
      const r = CalculatePayrollSchema.safeParse({
        org_id: validOrgId,
        pay_period_start: '01-06-2026',
        pay_period_end: '30-06-2026',
      });
      expect(r.success).toBe(false);
    });

    it('rejects negative hourly_rate', () => {
      const r = CalculatePayrollSchema.safeParse({
        org_id: validOrgId,
        pay_period_start: '2026-06-01',
        pay_period_end: '2026-06-30',
        hourly_rate: -1000,
      });
      expect(r.success).toBe(false);
    });

    it('rejects zero hourly_rate', () => {
      const r = CalculatePayrollSchema.safeParse({
        org_id: validOrgId,
        pay_period_start: '2026-06-01',
        pay_period_end: '2026-06-30',
        hourly_rate: 0,
      });
      expect(r.success).toBe(false);
    });
  });

  describe('PayrollFilterSchema', () => {
    it('uses defaults when minimal params given', () => {
      const r = PayrollFilterSchema.safeParse({ org_id: validOrgId });
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.limit).toBe(20);
        expect(r.data.offset).toBe(0);
      }
    });

    it('accepts status filter', () => {
      const r = PayrollFilterSchema.safeParse({ org_id: validOrgId, status: 'approved' });
      expect(r.success).toBe(true);
    });

    it('rejects invalid status', () => {
      const r = PayrollFilterSchema.safeParse({ org_id: validOrgId, status: 'pending' });
      expect(r.success).toBe(false);
    });
  });

  describe('PayrollStatusSchema', () => {
    const validStatuses = ['draft', 'calculated', 'approved', 'paid'];

    it('validates all payroll status values', () => {
      validStatuses.forEach((s) => {
        expect(PayrollStatusSchema.safeParse(s).success).toBe(true);
      });
    });

    it('validates correct status lifecycle order (conceptual)', () => {
      // draft -> calculated -> approved -> paid
      const order = ['draft', 'calculated', 'approved', 'paid'];
      order.forEach((status, i) => {
        const r = PayrollStatusSchema.safeParse(status);
        expect(r.success).toBe(true);
        if (r.success) expect(r.data).toBe(order[i]);
      });
    });
  });
});
