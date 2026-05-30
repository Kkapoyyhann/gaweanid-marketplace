import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

import { AuthError } from '../auth/server';

/** Standard JSON success response. */
export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

/** Standard JSON error envelope: { error, details? }. */
export function fail(status: number, error: string, details?: unknown): NextResponse {
  return NextResponse.json({ error, ...(details ? { details } : {}) }, { status });
}

/**
 * Map a thrown error to an HTTP response.
 * - ZodError    -> 400 with field issues
 * - AuthError   -> 401/403
 * - otherwise   -> 500 (logged)
 */
export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof ZodError) {
    return fail(400, 'Validasi gagal', err.flatten().fieldErrors);
  }
  if (err instanceof AuthError) {
    return fail(err.status, err.message);
  }
  console.error('[api] Unhandled error:', err);
  return fail(500, 'Terjadi kesalahan pada server');
}

/** Parse JSON body, tolerating empty bodies. */
export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}
