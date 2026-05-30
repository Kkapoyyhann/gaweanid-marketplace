import { NextResponse } from 'next/server';
import type { ZodError } from 'zod';

/** Standard JSON success response. */
export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

/** Standard JSON error response. */
export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

/** 400 response built from a Zod validation error. */
export function jsonZodError(error: ZodError) {
  return NextResponse.json(
    {
      error: error.errors[0]?.message ?? 'Validasi gagal',
      issues: error.flatten().fieldErrors,
    },
    { status: 400 }
  );
}
