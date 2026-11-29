import { z } from 'zod';

export const PayrollStatusSchema = z.enum(['draft', 'calculated', 'approved', 'paid']);
export type PayrollStatus = z.infer<typeof PayrollStatusSchema>;

export const CalculatePayrollSchema = z.object({
  org_id: z.string().uuid('ID organisasi tidak valid'),
  worker_id: z.string().uuid().optional(),
  pay_period_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal: YYYY-MM-DD'),
  pay_period_end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal: YYYY-MM-DD'),
  hourly_rate: z.number().positive('Tarif per jam harus lebih dari 0').optional(),
});
export type CalculatePayrollInput = z.infer<typeof CalculatePayrollSchema>;

export const PayrollFilterSchema = z.object({
  org_id: z.string().uuid('ID organisasi tidak valid'),
  status: PayrollStatusSchema.optional(),
  worker_id: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
export type PayrollFilter = z.infer<typeof PayrollFilterSchema>;

export interface PayrollRecord {
  id: string;
  org_id: string;
  worker_id: string;
  pay_period_start: string;
  pay_period_end: string;
  total_hours: number;
  hourly_rate: number;
  overtime_hours: number;
  overtime_rate: number;
  total_amount: number;
  deductions: number;
  net_amount: number;
  status: PayrollStatus;
  approved_by: string | null;
  approved_at: string | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  worker_name?: string | null;
}

export const PayrollAdjustSchema = z.object({
  deductions: z.number().min(0).optional(),
  notes: z.string().max(1000).optional(),
});
export type PayrollAdjustInput = z.infer<typeof PayrollAdjustSchema>;
