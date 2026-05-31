import { z } from 'zod';

/** Query for `GET /api/users/me/earnings` (T21). */
export const EarningsQuerySchema = z.object({
  months: z.coerce.number().int().min(1).max(12).default(6),
});
export type EarningsQuery = z.infer<typeof EarningsQuerySchema>;

/** One month bucket for the earnings bar chart. */
export interface EarningsMonth {
  month: string;
  label: string;
  total: number;
  job_count: number;
}

/** Aggregated worker earnings from completed + reviewed jobs (IDR). */
export interface EarningsResponse {
  total_earnings: number;
  this_month: number;
  completed_jobs: number;
  monthly: EarningsMonth[];
}
