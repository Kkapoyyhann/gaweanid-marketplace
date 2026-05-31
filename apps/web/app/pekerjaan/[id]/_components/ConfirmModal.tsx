'use client';

import { AlertDialog } from '@gaweanid/ui';

export interface ConfirmModalProps {
  /** Controlled open state. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dialog heading (Bahasa Indonesia). */
  title: string;
  /** Supporting copy under the heading. */
  description?: React.ReactNode;
  /** Confirm button label, e.g. "Terima", "Batalkan Pekerjaan". */
  confirmLabel?: string;
  cancelLabel?: string;
  /** Confirm button colour intent. */
  confirmVariant?: 'default' | 'accent' | 'destructive';
  /** Fired when the user presses confirm. */
  onConfirm: () => void;
  /** Disables the buttons and shows a spinner while an API call is in flight. */
  loading?: boolean;
}

/**
 * Reusable confirmation dialog for the job detail flows (cancel, accept worker,
 * mark complete, start work, apply). Wraps the shared `AlertDialog`, whose
 * confirm button already carries `data-testid="btn-konfirmasi"` and a built-in
 * loading state.
 */
export function ConfirmModal({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  confirmVariant = 'default',
  onConfirm,
  loading = false,
}: ConfirmModalProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      confirmVariant={confirmVariant}
      onConfirm={onConfirm}
      loading={loading}
    />
  );
}

export default ConfirmModal;
