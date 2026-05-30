import { z } from 'zod';

/**
 * Indonesia bounding box — used to validate that any lat/lng we accept is plausibly inside the
 * country. Approximate bounds: 6° N to 11° S, 95° E to 141° E (BPS / national geodetic refs).
 */
export const INDONESIA_BOUNDS = {
  latMin: -11,
  latMax: 6,
  lngMin: 95,
  lngMax: 141,
} as const;

export const LatLngSchema = z.object({
  lat: z.number().min(INDONESIA_BOUNDS.latMin).max(INDONESIA_BOUNDS.latMax),
  lng: z.number().min(INDONESIA_BOUNDS.lngMin).max(INDONESIA_BOUNDS.lngMax),
});
export type LatLng = z.infer<typeof LatLngSchema>;

export const UuidSchema = z.string().uuid();
export type Uuid = z.infer<typeof UuidSchema>;

export const PaginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(10),
});
export type Pagination = z.infer<typeof PaginationSchema>;

export type Result<T, E = string> = { ok: true; data: T } | { ok: false; error: E };
