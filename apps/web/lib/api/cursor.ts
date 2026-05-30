/**
 * Tiny cursor codec for keyset pagination.
 *
 * Cursor format: base64url("<created_at_iso>|<row_id>")
 *
 * Why both fields: created_at alone is not unique. Pairing it with the row id
 * gives a deterministic strict ordering and keeps page boundaries stable even
 * when many reviews land in the same millisecond.
 */
export interface DecodedCursor {
  created_at: string;
  id: string;
}

export function encodeCursor(c: DecodedCursor): string {
  return Buffer.from(`${c.created_at}|${c.id}`, 'utf-8').toString('base64url');
}

export function decodeCursor(raw: string | undefined | null): DecodedCursor | null {
  if (!raw) return null;
  try {
    const decoded = Buffer.from(raw, 'base64url').toString('utf-8');
    const [created_at, id] = decoded.split('|');
    if (!created_at || !id) return null;
    if (Number.isNaN(Date.parse(created_at))) return null;
    return { created_at, id };
  } catch {
    return null;
  }
}
