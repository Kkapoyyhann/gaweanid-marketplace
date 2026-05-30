import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

/**
 * Unified API error response shape used across all `/api/*` routes.
 * Keeps frontend error handling predictable.
 */
export interface ApiErrorBody {
  error: string;
  code?: string;
  details?: unknown;
}

export function jsonError(
  status: number,
  message: string,
  extra?: { code?: string; details?: unknown },
): NextResponse<ApiErrorBody> {
  return NextResponse.json<ApiErrorBody>(
    { error: message, ...(extra?.code && { code: extra.code }), ...(extra?.details !== undefined && { details: extra.details }) },
    { status },
  );
}

export function unauthorized(message = 'Tidak terautentikasi'): NextResponse<ApiErrorBody> {
  return jsonError(401, message, { code: 'UNAUTHORIZED' });
}

export function forbidden(message = 'Tidak diizinkan'): NextResponse<ApiErrorBody> {
  return jsonError(403, message, { code: 'FORBIDDEN' });
}

export function notFound(message = 'Tidak ditemukan'): NextResponse<ApiErrorBody> {
  return jsonError(404, message, { code: 'NOT_FOUND' });
}

export function validationError(error: ZodError): NextResponse<ApiErrorBody> {
  return jsonError(400, 'Data tidak valid', {
    code: 'VALIDATION_ERROR',
    details: error.flatten(),
  });
}
