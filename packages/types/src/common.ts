import { z } from 'zod';

/** Geographic coordinate (WGS84). Indonesia bounds enforced. */
export const LatLngSchema = z.object({
  lat: z.number().min(-11).max(6), // Indonesia approx latitude range
  lng: z.number().min(95).max(141), // Indonesia approx longitude range
});
export type LatLng = z.infer<typeof LatLngSchema>;

/** Cursor-based pagination query (keyset). */
export const CursorPaginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type CursorPagination = z.infer<typeof CursorPaginationSchema>;

/** Offset pagination (admin list endpoints). */
export const OffsetPaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type OffsetPagination = z.infer<typeof OffsetPaginationSchema>;

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginatedMeta;
}
