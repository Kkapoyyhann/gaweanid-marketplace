'use client';

import { Button } from '@gaweanid/ui';

import { signOut } from './actions';

export function Topbar({ name }: { name: string }) {
  return (
    <header className="flex items-center justify-between border-b bg-card px-6 py-3">
      <span className="font-semibold text-primary">GaweanID Admin</span>
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">{name}</span>
        <form action={signOut}>
          <Button type="submit" variant="outline" size="sm">
            Keluar
          </Button>
        </form>
      </div>
    </header>
  );
}
