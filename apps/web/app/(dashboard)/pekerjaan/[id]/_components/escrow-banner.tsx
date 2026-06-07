'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@gaweanid/ui';
import { ConfirmModal } from './confirm-modal';

interface EscrowBannerProps {
  transactionId: string;
  amount: number;
  workerName: string;
  jobId: string;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function EscrowBanner({ transactionId, amount, workerName, jobId }: EscrowBannerProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [released, setReleased] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRelease() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/payments/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transaction_id: transactionId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Gagal melepaskan pembayaran');
      }
      setReleased(true);
      setModalOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  }

  if (released) {
    return (
      <div className="rounded-lg border border-green-300 bg-green-50 px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl" role="img" aria-label="Berhasil">✅</span>
          <div>
            <p className="font-medium text-green-800">
              Pembayaran telah dilepaskan ke {workerName}
            </p>
            <p className="text-sm text-green-700 mt-0.5">
              {formatRupiah(amount)} telah dikirimkan ke pekerja.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-orange-300 bg-orange-50 px-4 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="text-2xl mt-0.5" role="img" aria-label="Dana Ditahan">🔒</span>
            <div>
              <p className="font-medium text-orange-800">
                Dana ditahan: {formatRupiah(amount)}
              </p>
              <p className="text-sm text-orange-700 mt-0.5">
                Konfirmasi untuk melepaskan pembayaran ke {workerName}.
              </p>
            </div>
          </div>
          <Button
            onClick={() => setModalOpen(true)}
            className="shrink-0 bg-orange-500 hover:bg-orange-600 text-white"
          >
            Lepaskan Pembayaran
          </Button>
        </div>
        {error ? (
          <p className="mt-3 text-sm text-red-700 border-t border-orange-200 pt-2">{error}</p>
        ) : null}
      </div>

      <ConfirmModal
        open={modalOpen}
        loading={submitting}
        title="Lepaskan Pembayaran?"
        description={`Anda yakin ingin melepaskan pembayaran ${formatRupiah(amount)} ke ${workerName}? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Lepaskan"
        cancelLabel="Batal"
        onConfirm={() => void handleRelease()}
        onCancel={() => setModalOpen(false)}
      />
    </>
  );
}
