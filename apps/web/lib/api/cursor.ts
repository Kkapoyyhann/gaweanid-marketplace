/**
 * Opaque keyset-pagination cursors for the jobs list (T10).
 * Encodes the last row's sort keys so the next page can resume precisely.
 */
export interface JobCursor {
  created_at: string;
  id: string;
  budget?: number;
}

export function encodeCursor(cursor: JobCursor): string {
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
