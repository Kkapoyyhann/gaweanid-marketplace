import { z } from 'zod';

export const PayrollStatusEnum = z.enum(['draft', 'calculated', 'approved', 'paid']);
export type PayrollStatus = z.infer<typeof PayrollStatusEnum>;

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD');

export const PayrollRecordSchema = z.object({
  id: z.string().uuid(),
  org_id: z.string().uuid(),
  worker_id: z.string().uuid(),
  pay_period_start: z.string(),
  pay_period_end: z.string(),
  total_hours: z.number().min(0),
  hourly_rate: z.number().min(0),
  overtime_hours: z.number().min(0),
  overtime_rate: z.number().min(0),
  total_amount: z.number().min(0),
  deductions: z.number().min(0),
  net_amount: z.number().min(0),
  status: PayrollStatusEnum,
  approved_by: z.string().uuid().nullable(),
  approved_at: z.string().nullable(),
  paid_at: z.string().nullable(),
  notes: z.string().nullable(),
  created_at: z.string(),
});
export type PayrollRecordDto = z.infer<typeof PayrollRecordSchema>;

/** POST /api/payroll/calculate — omit worker_id to calculate for all members. */
export const CalculatePayrollSchema = z
  .object({
    org_id: z.string().uuid(),
    worker_id: z.string().uuid().optional(),
    pay_period_start: dateOnly,
    pay_period_end: dateOnly,
    hourly_rate: z.number().positive().optional(),
  })
  .refine((v) => v.pay_period_end >= v.pay_period_start, {
    message: 'Akhir periode harus setelah awal periode',
    path: ['pay_period_end'],
  });
export type CalculatePayrollInput = z.infer<typeof CalculatePayrollSchema>;

/** PUT /api/payroll/[id] — update deductions/notes (draft/calculated only). */
export const PayrollAdjustSchema = z.object({
  deductions: z.number().min(0).optional(),
  notes: z.string().max(500).optional(),
});
export type PayrollAdjustInput = z.infer<typeof PayrollAdjustSchema>;

export const PayrollListQuerySchema = z.object({
  org_id: z.string().uuid(),
  period_start: dateOnly.optional(),
  period_end: dateOnly.optional(),
  status: PayrollStatusEnum.optional(),
  worker_id: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type PayrollListQuery = z.infer<typeof PayrollListQuerySchema>;

export interface PayrollConfig {
  overtimeThresholdHoursPerDay: number;
  overtimeMultiplier: number;
}

export const DEFAULT_PAYROLL_CONFIG: PayrollConfig = {
  overtimeThresholdHoursPerDay: 8,
  overtimeMultiplier: 1.5,
};
