import { z } from 'zod';

export const AttendanceStatusSchema = z.enum(['on_time', 'late', 'early_leave', 'absent']);
export type AttendanceStatus = z.infer<typeof AttendanceStatusSchema>;

export const GeoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type GeoPoint = z.infer<typeof GeoPointSchema>;

export const ClockInSchema = z.object({
  org_id: z.string().uuid('ID organisasi tidak valid'),
  shift_id: z.string().uuid().optional(),
  location: GeoPointSchema,
  notes: z.string().max(500).optional(),
});
export type ClockInInput = z.infer<typeof ClockInSchema>;

export const ClockOutSchema = z.object({
  location: GeoPointSchema,
  notes: z.string().max(500).optional(),
});
export type ClockOutInput = z.infer<typeof ClockOutSchema>;

export const AttendanceFilterSchema = z.object({
  org_id: z.string().uuid('ID organisasi tidak valid'),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  worker_id: z.string().uuid().optional(),
  status: AttendanceStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
export type AttendanceFilter = z.infer<typeof AttendanceFilterSchema>;

export interface AttendanceLogResponse {
  id: string;
  worker_id: string;
  org_id: string;
  shift_id: string | null;
  clock_in: string;
  clock_out: string | null;
  clock_in_lat: number;
  clock_in_lng: number;
  clock_out_lat: number | null;
  clock_out_lng: number | null;
  status: AttendanceStatus;
  notes: string | null;
  created_at: string;
  worker_name?: string | null;
  duration_hours?: number | null;
}

export const AttendanceSummarySchema = z.object({
  org_id: z.string().uuid('ID organisasi tidak valid'),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Format bulan: YYYY-MM'),
});
export type AttendanceSummaryInput = z.infer<typeof AttendanceSummarySchema>;

export interface AttendanceSummaryRow {
  worker_id: string;
  worker_name: string | null;
  total_days: number;
  on_time_days: number;
  late_days: number;
  early_leave_days: number;
  absent_days: number;
  total_hours: number;
}
