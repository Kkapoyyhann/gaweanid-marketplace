import * as React from 'react';

/**
 * Inline SVG icon set used by the landing page (T12).
 * Names match the `icon` slugs stored in the seeded `categories` table
 * (packages/db/seed/index.ts) so future API-driven listings can map to them.
 *
 * All icons are decorative — they sit next to readable Bahasa Indonesia labels —
 * so each gets `aria-hidden="true"` and no accessible name.
 */
type IconProps = React.SVGAttributes<SVGSVGElement>;

function Icon({
  children,
  className,
  ...rest
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...rest}
    >
      {children}
    </svg>
  );
}

export function SnowflakeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 2v20" />
      <path d="m4 6 8 4 8-4" />
      <path d="m4 18 8-4 8 4" />
      <path d="M2 12h20" />
      <path d="m6 4 6 4 6-4" />
      <path d="m6 20 6-4 6 4" />
    </Icon>
  );
}

export function WrenchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14.7 6.3a4.5 4.5 0 0 0-6.1 6.1L3 18l3 3 5.6-5.6a4.5 4.5 0 0 0 6.1-6.1l-2.9 2.9-3-3 2.9-2.9z" />
    </Icon>
  );
}

export function ZapIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />
    </Icon>
  );
}

export function SparklesIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9.5 3 11 7l4 1.5L11 10l-1.5 4L8 10 4 8.5 8 7z" />
      <path d="M18 14.5 19 17l2.5 1L19 19l-1 2.5L17 19l-2.5-1 2.5-1z" />
      <path d="M18 4 18.7 5.7 20.5 6.5 18.7 7.3 18 9 17.3 7.3 15.5 6.5 17.3 5.7z" />
    </Icon>
  );
}

export function HammerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m15 12-8.5 8.5a2.12 2.12 0 0 1-3-3L12 9" />
      <path d="m22 8-3-3-7 7 3 3z" />
      <path d="m18 4 4 4" />
    </Icon>
  );
}

export function PaintbrushIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14 17.5 9.5 22 7 19.5 11.5 15" />
      <path d="M16 4 20 8l-7 7-4-4z" />
      <path d="M3 21h6" />
    </Icon>
  );
}

export function LeafIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M11 20A7 7 0 0 1 4 13c0-6 7-10 16-10 0 8-3 17-9 17z" />
      <path d="M2 22c2-3 5-5 9-7" />
    </Icon>
  );
}

export function TruckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 17V6h11v11" />
      <path d="M14 9h4l3 4v4h-7" />
      <circle cx="7.5" cy="17.5" r="2" />
      <circle cx="17.5" cy="17.5" r="2" />
    </Icon>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Icon>
  );
}

export function CalendarIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </Icon>
  );
}

export function CompassIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z" />
    </Icon>
  );
}

export function MapPinIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3" />
    </Icon>
  );
}

export function CheckCircleIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </Icon>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <Icon {...props} fill="currentColor" stroke="none">
      <path d="m12 3 2.6 5.6 6 .6-4.5 4.2 1.3 6L12 16.5 6.6 19.4l1.3-6L3.4 9.2l6-.6z" />
    </Icon>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </Icon>
  );
}

export function HelpCircleIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </Icon>
  );
}

/** Map an icon slug (matches the categories.icon column) to a component. */
export const CATEGORY_ICONS = {
  snowflake: SnowflakeIcon,
  wrench: WrenchIcon,
  zap: ZapIcon,
  sparkles: SparklesIcon,
  hammer: HammerIcon,
  paintbrush: PaintbrushIcon,
  leaf: LeafIcon,
  truck: TruckIcon,
} as const;

export type CategoryIconName = keyof typeof CATEGORY_ICONS;
