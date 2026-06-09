'use client';

import { useEffect, useState } from 'react';

type ToastKind = 'success' | 'error';
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

let counter = 0;
const listeners = new Set<(t: ToastItem) => void>();

/** Fire a toast from anywhere (client). */
export function showToast(message: string, kind: ToastKind = 'success') {
  const item: ToastItem = { id: ++counter, kind, message };
  listeners.forEach((l) => l(item));
}

/** Mount once near the page root to render toasts. */
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    function onToast(t: ToastItem) {
      setItems((prev) => [...prev, t]);
      setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== t.id));
      }, 3500);
    }
    listeners.add(onToast);
    return () => {
      listeners.delete(onToast);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2" data-testid="toaster">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={
            'rounded-lg border-2 border-ink px-4 py-3 text-sm text-cream shadow-mid ' +
            (t.kind === 'success' ? 'bg-jade' : 'bg-destructive')
          }
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
