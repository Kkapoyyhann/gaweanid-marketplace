import type { UserRole } from '@gaweanid/db';

export function dashboardPathForRole(role: UserRole | null | undefined): string {
  switch (role) {
    case 'WORKER':
      return '/dashboard/pekerja';
    case 'ADMIN':
      return '/admin';
    case 'CLIENT':
    default:
      return '/dashboard';
  }
}

export function normalizeOrigin(origin: string | null | undefined): string | null {
  const trimmed = origin?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    return url.origin;
  } catch {
    return null;
  }
}

export function adminOriginFromEnv(): string | null {
  return normalizeOrigin(process.env.NEXT_PUBLIC_ADMIN_ORIGIN);
}

export function dashboardDestinationForRole(
  role: UserRole | null | undefined,
  options: { adminOrigin?: string | null } = {}
): string {
  if (role === 'ADMIN') {
    return normalizeOrigin(options.adminOrigin) ?? adminOriginFromEnv() ?? '/admin';
  }

  return dashboardPathForRole(role);
}

export function isExternalUrl(value: string): boolean {
  return /^https?:\/\//.test(value);
}

const BLOCKED_AUTH_REDIRECTS = new Set(['/masuk', '/daftar', '/lupa-sandi', '/verifikasi']);

export function getSafeRedirectTarget(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;

  const [pathname] = raw.split(/[?#]/);
  if (BLOCKED_AUTH_REDIRECTS.has(pathname ?? raw)) return null;

  return raw;
}
