'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { Button, buttonVariants } from '@gaweanid/ui';
import type { JobStatus } from '@gaweanid/types';

import { ConfirmModal } from './confirm-modal';
import { showToast } from './toast';

export type Viewer = 'CLIENT_OWNER' | 'ASSIGNED_WORKER' | 'WORKER' | 'OTHER';

interface JobActionsProps {
  jobId: string;
  status: JobStatus;
  viewer: Viewer;
  alreadyApplied: boolean;
  alreadyReviewed?: boolean;
}

type ActionKind = 'apply' | 'cancel' | 'start' | 'complete' | 'confirm';
type Action = { kind: ActionKind } | null;

const COPY: Record<ActionKind, { title: string; label: string }> = {
  apply: { title: 'Lamar pekerjaan ini?', label: 'Lamar' },
  cancel: { title: 'Yakin ingin membatalkan pekerjaan ini?', label: 'Batalkan' },
  start: { title: 'Mulai mengerjakan pekerjaan ini?', label: 'Mulai' },
  complete: { title: 'Tandai pekerjaan sebagai selesai?', label: 'Selesai' },
  confirm: { title: 'Konfirmasi pekerjaan telah selesai?', label: 'Konfirmasi' },
};

export function JobActions({ jobId, status, viewer, alreadyApplied, alreadyReviewed }: JobActionsProps) {
  const router = useRouter();
  const [pending, setPending] = useState<Action>(null);
  const [submitting, setSubmitting] = useState(false);

  async function run(kind: ActionKind) {
    setSubmitting(true);
    try {
      let res: Response;
      if (kind === 'apply') {
        res = await fetch(`/api/jobs/${jobId}/applications`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
      } else if (kind === 'cancel') {
        res = await fetch(`/api/jobs/${jobId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'cancelled' }),
        });
      } else if (kind === 'start') {
        res = await fetch(`/api/jobs/${jobId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'in_progress' }),
        });
      } else if (kind === 'complete') {
        res = await fetch(`/api/jobs/${jobId}/complete`, { method: 'POST' });
      } else {
        res = await fetch(`/api/jobs/${jobId}/confirm`, { method: 'POST' });
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Operasi gagal');
      }

      if (kind === 'apply') {
        showToast('Lamaran terkirim', 'success');
      } else if (kind === 'cancel') {
        showToast('Pekerjaan dibatalkan', 'success');
        router.push('/jobs');
        return;
      } else {
        showToast('Status diperbarui', 'success');
      }
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Terjadi kesalahan', 'error');
    } finally {
      setSubmitting(false);
      setPending(null);
    }
  }

  const buttons: React.ReactNode[] = [];

  if (viewer === 'CLIENT_OWNER') {
    if (status === 'open') {
      buttons.push(
        <Link
          key="edit"
          href={`/pekerjaan/${jobId}/edit`}
          className={buttonVariants({ variant: 'outline' })}
        >
          Edit
        </Link>,
        <Button key="cancel" variant="destructive" onClick={() => setPending({ kind: 'cancel' })}>
          Batalkan
        </Button>
      );
    }
    if (status === 'matching' || status === 'assigned') {
      buttons.push(
        <Button key="cancel2" variant="destructive" onClick={() => setPending({ kind: 'cancel' })}>
          Batalkan
        </Button>
      );
    }
    if (status === 'completed' && !alreadyReviewed) {
      buttons.push(
        <Button key="confirm" onClick={() => setPending({ kind: 'confirm' })}>
          Konfirmasi Selesai
        </Button>
      );
    }
  }

  if (viewer === 'WORKER' && status === 'open') {
    buttons.push(
      alreadyApplied ? (
        <Button key="applied" disabled data-testid="btn-lamar">
          Sudah Melamar
        </Button>
      ) : (
        <Button key="apply" data-testid="btn-lamar" onClick={() => setPending({ kind: 'apply' })}>
          Lamar Pekerjaan
        </Button>
      )
    );
  }

  if (viewer === 'ASSIGNED_WORKER') {
    if (status === 'assigned') {
      buttons.push(
        <Button key="start" onClick={() => setPending({ kind: 'start' })}>
          Mulai Kerjakan
        </Button>
      );
    }
    if (status === 'in_progress') {
      buttons.push(
        <Button key="complete" onClick={() => setPending({ kind: 'complete' })}>
          Selesai
        </Button>
      );
    }
  }

  return (
    <div className="flex flex-wrap gap-3" data-testid="job-actions">
      {buttons}
      <ConfirmModal
        open={pending !== null}
        loading={submitting}
        title={pending ? COPY[pending.kind].title : ''}
        confirmLabel={pending ? COPY[pending.kind].label : 'Konfirmasi'}
        onConfirm={() => pending && run(pending.kind)}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
