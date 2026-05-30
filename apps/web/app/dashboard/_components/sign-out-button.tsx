'use client';

import { Button } from '@gaweanid/ui';

import { signOut } from '@/lib/auth/actions';

export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button type="submit" variant="outline">
        Keluar
      </Button>
    </form>
  );
}
