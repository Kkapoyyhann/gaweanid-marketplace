'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { Switch, cn } from '@gaweanid/ui';
import { AvailabilityToggleSchema } from '@gaweanid/types';

interface AvailabilityToggleProps {
  /** The worker's current availability, fetched server-side. */
  initialAvailable: boolean;
}

interface AvailabilityApiResponse {
  worker_profile?: { id: string; is_available: boolean };
  error?: string;
}

/**
 * Top-bar availability switch (T21). PATCHes the worker's `is_available` flag
 * and surfaces a toast. On failure the toggle reverts to its previous state so
 * the UI never drifts from the persisted value.
 */
export function AvailabilityToggle({ initialAvailable }: AvailabilityToggleProps) {
  const [available, setAvailable] = useState<boolean>(initialAvailable);
  const [isPending, startTransition] = useTransition();

  async function persist(next: boolean) {
    const previous = !next;
    try {
      const res = await fetch('/api/workers/me/availability', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(AvailabilityToggleSchema.parse({ is_available: next })),
      });

      const body = (await res.json().catch(() => null)) as AvailabilityApiResponse | null;

      if (!res.ok || !body?.worker_profile) {
        throw new Error(body?.error ?? 'Gagal memperbarui status');
      }

      // Reconcile with the value the server actually wrote.
      setAvailable(body.worker_profile.is_available);
      toast.success('Status diperbarui');
    } catch (err) {
      setAvailable(previous);
      const message = err instanceof Error ? err.message : 'Gagal memperbarui status';
      toast.error(message);
    }
  }

  function handleChange(next: boolean) {
    // Optimistic update; reverted in persist() on error.
    setAvailable(next);
    startTransition(() => {
      void persist(next);
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'h-3 w-3 shrink-0 rounded-full transition-colors',
            available ? 'bg-green-500' : 'bg-muted-foreground/40'
          )}
        />
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-foreground" data-testid="availability-label">
            {available ? 'Tersedia' : 'Tidak Tersedia'}
          </p>
          <p className="text-xs text-muted-foreground">
            {available
              ? 'Anda menerima pekerjaan baru di sekitar Anda.'
              : 'Anda tidak akan dicocokkan dengan pekerjaan baru.'}
          </p>
        </div>
      </div>

      <Switch
        checked={available}
        onCheckedChange={handleChange}
        disabled={isPending}
        aria-label="Ubah status ketersediaan"
        data-testid="availability-toggle"
      />
    </div>
  );
}
