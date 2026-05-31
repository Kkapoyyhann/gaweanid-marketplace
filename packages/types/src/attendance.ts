import { z } from 'zod';

import { LatLngSchema } from './common';

export const AttendanceStatusSchema = z.enum(['on_time', 'late', 'early_leave', 'absent']);
export type AttendanceStatus = z.infer<typeof AttendanceStatusSchema>;

/** Clock in with GPS (T36). */
export const ClockInSchema = z.object({
  org_id: z.string().uuid(),
  shift_id: z.string().uuid().optional(),
  location: LatLngSchema,
  notes: z.string().max(300).optional(),
});
export type ClockInInput = z.infer<typeof ClockInSchema>;

/** Clock out with GPS (T36). */
export const ClockOutSchema = z.object({
  org_id: z.string().uuid(),
  location: LatLngSchema,
});
export type ClockOutInput = z.infer<typeof ClockOutSchema>;

/** List attendance records with filters (T36). */
export const AttendanceFilterSchema = z.object({
  org_id: z.string().uuid(),
  worker_id: z.string().uuid().optional(),
  status: AttendanceStatusSchema.optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type AttendanceFilter = z.infer<typeof AttendanceFilterSchema>;

/** Monthly summary query (T36). */
export const AttendanceSummarySchema = z.object({
  org_id: z.string().uuid(),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Format bulan harus YYYY-MM'),
});
export type AttendanceSummaryQuery = z.infer<typeof AttendanceSummarySchema>;

export interface AttendanceSummaryRow {
  worker_id: string;
  full_name: string;
  total_days: number;
  total_hours: number;
  on_time_count: number;
  late_count: number;
  early_leave_count: number;
  absent_count: number;
}
