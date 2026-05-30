import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge Tailwind class names with conflict resolution. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Format an integer amount as Indonesian Rupiah (no decimals). */
export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

/** Format a distance in meters as "x,y km" (Indonesian decimal comma). */
export function formatDistanceKm(meters: number): string {
  const km = meters / 1000;
  return `${km.toLocaleString('id-ID', { maximumFractionDigits: 1 })} km`;
}
