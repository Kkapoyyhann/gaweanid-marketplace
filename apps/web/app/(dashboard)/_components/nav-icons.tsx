import type { ReactElement, SVGProps } from 'react';

import type { NavIcon } from './nav-config';

type IconProps = SVGProps<SVGSVGElement>;

function Frame({ children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

function Home(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M3 11l9-8 9 8" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-6h4v6" />
    </Frame>
  );
}

function Plus(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Frame>
  );
}

function Briefcase(props: IconProps) {
  return (
    <Frame {...props}>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
      <path d="M3 13h18" />
    </Frame>
  );
}

function Search(props: IconProps) {
  return (
    <Frame {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Frame>
  );
}

function Wallet(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M3 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M16 13h2" />
      <path d="M3 9h17" />
    </Frame>
  );
}

function User(props: IconProps) {
  return (
    <Frame {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </Frame>
  );
}

function Gauge(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M12 14l4-4" />
      <path d="M3 12a9 9 0 1 1 18 0" />
      <path d="M3 12h2" />
      <path d="M19 12h2" />
    </Frame>
  );
}

function Users(props: IconProps) {
  return (
    <Frame {...props}>
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21a7 7 0 0 1 14 0" />
      <path d="M16 4a4 4 0 0 1 0 8" />
      <path d="M22 21a7 7 0 0 0-5-6.7" />
    </Frame>
  );
}

function Tag(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9z" />
      <circle cx="8" cy="8" r="1.5" />
    </Frame>
  );
}

function Star(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M12 3l2.7 6 6.3.6-4.8 4.3 1.4 6.1L12 17l-5.6 3 1.4-6.1L3 9.6 9.3 9z" />
    </Frame>
  );
}

function MessageCircle(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </Frame>
  );
}

function Building2(props: IconProps) {
  return (
    <Frame {...props}>
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18" />
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
      <path d="M10 6h4" />
      <path d="M10 10h4" />
      <path d="M10 14h4" />
      <path d="M10 18h4" />
    </Frame>
  );
}

function Settings(props: IconProps) {
  return (
    <Frame {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </Frame>
  );
}

const ICONS: Record<NavIcon, (p: IconProps) => ReactElement> = {
  home: Home,
  plus: Plus,
  briefcase: Briefcase,
  search: Search,
  wallet: Wallet,
  user: User,
  gauge: Gauge,
  users: Users,
  tag: Tag,
  star: Star,
  'message-circle': MessageCircle,
  'building-2': Building2,
  settings: Settings,
};

export function NavIconGlyph({
  name,
  className,
}: {
  name: NavIcon;
  className?: string;
}) {
  const Icon = ICONS[name];
  return <Icon className={className} />;
}
