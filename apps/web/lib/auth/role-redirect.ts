import type { UserRole } from '@gaweanid/db';

export function dashboardPathForRole(role: UserRole | null | undefined): string {
  switch (role) {
    case 'WORKER':
      return '/worker';
    case 'ADMIN':
      return '/admin';
    case 'CLIENT':
    default:
      return '/dashboard';
  }
}
