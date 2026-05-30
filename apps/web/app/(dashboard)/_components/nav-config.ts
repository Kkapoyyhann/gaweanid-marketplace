import type { UserRole } from '@gaweanid/db';

export type NavItem = {
  href: string;
  label: string;
  /** Lucide-style icon key — resolved in nav components. */
  icon: NavIcon;
};

export type NavIcon =
  | 'home'
  | 'plus'
  | 'briefcase'
  | 'search'
  | 'wallet'
  | 'user'
  | 'gauge'
  | 'users'
  | 'tag'
  | 'star';

const CLIENT_NAV: NavItem[] = [
  { href: '/dashboard', label: 'Beranda', icon: 'home' },
  { href: '/pekerjaan/baru', label: 'Buat Pekerjaan', icon: 'plus' },
  { href: '/pekerjaan', label: 'Pekerjaan Saya', icon: 'briefcase' },
  { href: '/profile', label: 'Profil', icon: 'user' },
];

const WORKER_NAV: NavItem[] = [
  { href: '/worker', label: 'Beranda', icon: 'home' },
  { href: '/jobs', label: 'Cari Pekerjaan', icon: 'search' },
  { href: '/worker/jobs', label: 'Pekerjaan Saya', icon: 'briefcase' },
  { href: '/worker/earnings', label: 'Penghasilan', icon: 'wallet' },
  { href: '/profile', label: 'Profil', icon: 'user' },
];

const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: 'gauge' },
  { href: '/admin/users', label: 'Pengguna', icon: 'users' },
  { href: '/admin/jobs', label: 'Pekerjaan', icon: 'briefcase' },
  { href: '/admin/categories', label: 'Kategori', icon: 'tag' },
  { href: '/admin/reviews', label: 'Ulasan', icon: 'star' },
];

export function navItemsForRole(role: UserRole): NavItem[] {
  switch (role) {
    case 'CLIENT':
      return CLIENT_NAV;
    case 'WORKER':
      return WORKER_NAV;
    case 'ADMIN':
      return ADMIN_NAV;
    default:
      return CLIENT_NAV;
  }
}

/** Items shown in the mobile bottom tab bar (max 5). */
export function bottomTabItemsForRole(role: UserRole): NavItem[] {
  return navItemsForRole(role).slice(0, 5);
}
