/**
 * Opaque keyset-pagination cursors.
 *
 * Originally introduced for the jobs list (T10) and reused by the reviews
 * list (T11). The shared shape is `{ created_at, id }` with optional
 * sort-specific extras (e.g. `budget` for the jobs list "by price" sort).
 *
 * Encoding: base64url(JSON.stringify(payload)) — opaque to clients, easy to
 * extend with new sort keys without changing the wire format.
 */
export interface JobCursor {
  created_at: string;
  id: string;
  budget?: number;
}

/** Alias kept for callers that don't need the budget extra (e.g. T11 reviews). */
export type DecodedCursor = Pick<JobCursor, 'created_at' | 'id'>;

export function encodeCursor(cursor: JobCursor | DecodedCursor): string {
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url');
}

export function decodeCursor(raw: string | undefined | null): JobCursor | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    if (typeof parsed?.created_at === 'string' && typeof parsed?.id === 'string') {
      return parsed as JobCursor;
    }
    return null;
  } catch {
    return null;
  }
}
