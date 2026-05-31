'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Button } from '@gaweanid/ui';
import { validateTransition } from '@gaweanid/types';
import type { JobStatus, UserRole } from '@gaweanid/types';

import { ConfirmModal } from './ConfirmModal';

const APPLIED_AT_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatAppliedAt(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return APPLIED_AT_FORMATTER.format(parsed);
}

type Actor = UserRole | 'SYSTEM';

/** A confirmable action the viewer is permitted to perform. */
interface ActionDescriptor {
  key: string;
  /** Button label. */
  label: string;
  buttonVariant: 'default' | 'accent' | 'destructive' | 'outline';
  testId?: string;
  /** Confirmation dialog copy. */
  confirmTitle: string;
  confirmDescription: string;
  confirmLabel: string;
  confirmVariant: 'default' | 'accent' | 'destructive';
  /** How to run the action; returns true on success. */
  run: () => Promise<boolean>;
  /** Where to go after success: 'refresh' re-renders, 'jobs' leaves the page. */
  after: 'refresh' | 'jobs';
}

export interface JobActionsProps {
  jobId: string;
  status: JobStatus;
  viewerRole: UserRole;
  isOwner: boolean;
  isAssignedWorker: boolean;
  /** True when the current worker has already applied to this open job. */
  alreadyApplied: boolean;
  /** ISO timestamp of the existing application, if any. */
  appliedAt: string | null;
}

/**
 * Role- and status-aware action buttons for the job detail page. Every button
 * maps to a transition the current actor is allowed to make under the T19 state
 * machine (`validateTransition`). Mutations confirm via a modal, update
 * optimistically through `router.refresh()` (or redirect to /jobs on cancel),
 * and surface success/error via toasts.
 */
export function JobActions({
  jobId,
  status,
  viewerRole,
  isOwner,
  isAssignedWorker,
  alreadyApplied,
  appliedAt,
}: JobActionsProps) {
  const router = useRouter();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [applied, setApplied] = useState(alreadyApplied);

  // Resolve the actor exactly as the status API does.
  const actor: Actor = viewerRole === 'ADMIN' ? 'ADMIN' : isOwner ? 'CLIENT' : 'WORKER';

  async function patchStatus(next: JobStatus): Promise<boolean> {
    const res = await fetch(`/api/jobs/${jobId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error ?? 'Gagal memperbarui status');
    }
    return true;
  }

  async function applyToJob(): Promise<boolean> {
    const res = await fetch(`/api/jobs/${jobId}/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error ?? 'Gagal mengirim lamaran');
    }
    return true;
  }

  const actions: ActionDescriptor[] = [];

  // ── Worker applies to an open job ───────────────────────────────
  if (viewerRole === 'WORKER' && !isOwner && status === 'open' && !applied) {
    actions.push({
      key: 'lamar',
      label: 'Lamar Pekerjaan',
      buttonVariant: 'accent',
      testId: 'btn-lamar',
      confirmTitle: 'Lamar pekerjaan',
      confirmDescription: 'Lamar pekerjaan ini?',
      confirmLabel: 'Lamar',
      confirmVariant: 'accent',
      after: 'refresh',
      run: applyToJob,
    });
  }

  // ── Assigned worker advances the job ────────────────────────────
  if (isAssignedWorker && status === 'assigned' && validateTransition(status, 'in_progress', actor).valid) {
    actions.push({
      key: 'mulai',
      label: 'Mulai Kerjakan',
      buttonVariant: 'accent',
      testId: 'btn-mulai',
      confirmTitle: 'Mulai kerjakan',
      confirmDescription: 'Mulai kerjakan pekerjaan ini sekarang?',
      confirmLabel: 'Mulai',
      confirmVariant: 'accent',
      after: 'refresh',
      run: () => patchStatus('in_progress'),
    });
  }

  if (isAssignedWorker && status === 'in_progress' && validateTransition(status, 'completed', actor).valid) {
    actions.push({
      key: 'selesai',
      label: 'Selesai',
      buttonVariant: 'default',
      testId: 'btn-selesai',
      confirmTitle: 'Selesaikan pekerjaan',
      confirmDescription: 'Tandai pekerjaan sebagai selesai?',
      confirmLabel: 'Selesai',
      confirmVariant: 'default',
      after: 'refresh',
      run: () => patchStatus('completed'),
    });
  }

  // ── Client cancels the job (only where the state machine allows) ─
  if (isOwner && validateTransition(status, 'cancelled', actor).valid) {
    actions.push({
      key: 'batalkan',
      label: 'Batalkan',
      buttonVariant: 'destructive',
      testId: 'btn-batalkan',
      confirmTitle: 'Batalkan pekerjaan',
      confirmDescription: 'Yakin ingin membatalkan pekerjaan ini?',
      confirmLabel: 'Batalkan Pekerjaan',
      confirmVariant: 'destructive',
      after: 'jobs',
      run: () => patchStatus('cancelled'),
    });
  }

  const activeAction = actions.find((a) => a.key === pendingKey) ?? null;

  async function handleConfirm() {
    if (!activeAction) return;
    setSubmitting(true);
    try {
      await activeAction.run();

      if (activeAction.key === 'lamar') {
        setApplied(true);
        toast.success('Lamaran terkirim');
      } else if (activeAction.key === 'batalkan') {
        toast.success('Pekerjaan dibatalkan');
      } else {
        toast.success('Status pekerjaan diperbarui');
      }

      setPendingKey(null);

      if (activeAction.after === 'jobs') {
        router.push('/jobs');
      } else {
        router.refresh();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  // Worker who already applied — disabled state with the application timestamp.
  const showAppliedState = viewerRole === 'WORKER' && !isOwner && status === 'open' && applied;
  const appliedLabel = formatAppliedAt(appliedAt);

  if (actions.length === 0 && !showAppliedState) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.key}
            variant={action.buttonVariant}
            data-testid={action.testId}
            onClick={() => setPendingKey(action.key)}
          >
            {action.label}
          </Button>
        ))}

        {showAppliedState ? (
          <Button variant="outline" disabled data-testid="btn-lamar">
            Sudah Melamar
          </Button>
        ) : null}
      </div>

      {showAppliedState && appliedLabel ? (
        <p className="text-xs text-muted-foreground">Dilamar pada {appliedLabel}</p>
      ) : null}

      <ConfirmModal
        open={activeAction !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setPendingKey(null);
        }}
        title={activeAction?.confirmTitle ?? ''}
        description={activeAction?.confirmDescription}
        confirmLabel={activeAction?.confirmLabel}
        confirmVariant={activeAction?.confirmVariant}
        loading={submitting}
        onConfirm={handleConfirm}
      />
    </div>
  );
}

export default JobActions;
