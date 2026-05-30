import { NextResponse } from 'next/server';

/** Public health-check endpoint (used by deployment smoke tests). */
export function GET() {
  return NextResponse.json({ status: 'ok' });
}
