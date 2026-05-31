import * as React from 'react';

import { cn } from '../lib/utils';
import { Button } from './button';

export interface AlertDialogProps {
  /** Controlled open state. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  /** Confirm button label (Bahasa Indonesia). */
  confirmLabel?: string;
  cancelLabel?: string;
  /** Variant for the confirm button. */
  confirmVariant?: 'default' | 'accent' | 'destructive';
  /** Called when the user confirms. */
  onConfirm: () => void;
  /** Disable + spinner the confirm button during an async action. */
  loading?: boolean;
  className?: string;
}

/**
 * Self-contained confirmation modal (no Radix). Renders an overlay + centered
 * panel when `open`. Used by the job detail flows (cancel, accept, complete,
 * apply) in T20. The confirm button carries `data-testid="btn-konfirmasi"`.
 */
export function AlertDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  confirmVariant = 'default',
  onConfirm,
  loading = false,
  className,
}: AlertDialogProps) {
  // Close on Escape (unless an action is in flight).
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onOpenChange(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, loading, onOpenChange]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      data-testid="confirm-modal"
    >
      {/* Overlay */}
      <button
        type="button"
        aria-label="Tutup"
        tabIndex={-1}
        onClick={() => !loading && onOpenChange(false)}
        className="absolute inset-0 cursor-default bg-black/50"
      />

      {/* Panel */}
      <div
        className={cn(
          'relative z-10 w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-lg',
          className
        )}
      >
        <h2 className="text-lg font-semibold leading-none tracking-tight text-foreground">
          {title}
        </h2>
        {description ? (
          <div className="mt-2 text-sm text-muted-foreground">{description}</div>
        ) : null}

        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
            data-testid="btn-batal"
          >
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            onClick={onConfirm}
            disabled={loading}
            data-testid="btn-konfirmasi"
          >
            {loading ? 'Memproses…' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
