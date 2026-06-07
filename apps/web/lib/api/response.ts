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
  // Handle org-auth errors (objects with a .status property)
  if (err && typeof err === 'object' && 'status' in err && 'message' in err) {
    const e = err as { status: number; message: string };
    if (e.status === 403 || e.status === 401) {
      return fail(e.status, e.message);
    }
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

// ─────────────────────────────────────────────────────────────
// T14 contract aliases (profiles/workers/upload APIs). Additive wrappers
// over ok()/fail() so both naming styles coexist after the merge.
// ─────────────────────────────────────────────────────────────

/** Alias of ok(). */
export function jsonOk<T>(data: T, status = 200): NextResponse {
  return ok(data, status);
}

/** Error response with message + optional extra fields. */
export function jsonError(
  message: string,
  status = 400,
  extra?: Record<string, unknown>
): NextResponse {
  return NextResponse.json({ error: message, ...(extra ?? {}) }, { status });
}

/** 400 response built from a Zod validation error. */
export function jsonZodError(error: ZodError): NextResponse {
  return NextResponse.json(
    { error: error.errors[0]?.message ?? 'Validasi gagal', issues: error.flatten().fieldErrors },
    { status: 400 }
  );
}
