import { NextResponse } from 'next/server';

/**
 * Health check endpoint.
 * Public, no auth required (excluded from middleware in T9).
 */
export const dynamic = 'force-static';

export function GET(): Response {
  return NextResponse.json({ status: 'ok', service: 'gaweanid-web', phase: 0 });
}
