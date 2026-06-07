import { z } from 'zod';

export const ShiftStatusSchema = z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']);
export type ShiftStatus = z.infer<typeof ShiftStatusSchema>;

export const CreateShiftSchema = z.object({
  org_id: z.string().uuid('ID organisasi tidak valid'),
  worker_id: z.string().uuid('ID pekerja tidak valid'),
  title: z.string().min(1, 'Judul shift wajib diisi').max(200),
  start_time: z.string().datetime('Format waktu mulai tidak valid'),
  end_time: z.string().datetime('Format waktu selesai tidak valid'),
  location: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .optional(),
  location_name: z.string().max(200).optional(),
  is_recurring: z.boolean().default(false),
  recurrence_rule: z.string().optional(),
});
export type CreateShiftInput = z.infer<typeof CreateShiftSchema>;

export const UpdateShiftSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  start_time: z.string().datetime().optional(),
  end_time: z.string().datetime().optional(),
  status: ShiftStatusSchema.optional(),
});
export type UpdateShiftInput = z.infer<typeof UpdateShiftSchema>;

export interface ShiftResponse {
  id: string;
  org_id: string;
  worker_id: string;
  title: string;
  start_time: string;
  end_time: string;
  location_lat: number | null;
  location_lng: number | null;
  location_name: string | null;
  is_recurring: boolean;
  recurrence_rule: string | null;
  status: ShiftStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
  worker_name?: string | null;
}
export const WorkerShiftFilterSchema = z.object({
  week: z.string().optional(), // ISO date string YYYY-MM-DD
});
export type WorkerShiftFilter = z.infer<typeof WorkerShiftFilterSchema>;

export interface ShiftOccurrence extends ShiftResponse {
  is_occurrence: boolean;
  occurrence_start: string;
  occurrence_end: string;
}
