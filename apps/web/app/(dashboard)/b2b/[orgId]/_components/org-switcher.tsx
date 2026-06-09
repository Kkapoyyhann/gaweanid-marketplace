'use client';

import { useRouter } from 'next/navigation';

interface OrgSwitcherProps {
  orgs: { id: string; name: string }[];
  currentOrgId: string;
}

export function OrgSwitcher({ orgs, currentOrgId }: OrgSwitcherProps) {
  const router = useRouter();

  return (
    <select
      value={currentOrgId}
      onChange={(e) => router.push(`/b2b/${e.target.value}`)}
      className="w-full rounded-none border-2 border-ink bg-paper px-2 py-1.5 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
    >
      {orgs.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  );
}
