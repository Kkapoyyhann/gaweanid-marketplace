'use client';

import { useState } from 'react';

import { showToast } from '../../../pekerjaan/[id]/_components/toast';

export function AvailabilityToggle({ initial }: { initial: boolean }) {
  const [available, setAvailable] = useState(initial);
  const [pending, setPending] = useState(false);

  async function toggle() {
    const next = !available;
    setPending(true);
    setAvailable(next); // optimistic
    try {
      const res = await fetch('/api/workers/me/availability', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_available: next }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.error || 'Gagal memperbarui status');
      }
      showToast('Status diperbarui', 'success');
    } catch (err) {
      setAvailable(!next); // revert
      showToast(err instanceof Error ? err.message : 'Terjadi kesalahan', 'error');
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      data-testid="availability-toggle"
      aria-pressed={available}
      className="inline-flex items-center gap-2 rounded-md border border-input px-3 py-2 text-sm font-medium disabled:opacity-50"
    >
      <span
        className={
          'inline-block h-2.5 w-2.5 rounded-full ' + (available ? 'bg-green-500' : 'bg-muted-foreground')
        }
        aria-hidden="true"
      />
      {available ? 'Tersedia' : 'Tidak Tersedia'}
    </button>
  );
}
