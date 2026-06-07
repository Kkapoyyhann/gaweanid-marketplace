'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { Card, CardContent, CardHeader, CardTitle, Button } from '@gaweanid/ui';
import type { TransactionStatus } from '@gaweanid/types';

interface TransactionData {
  id: string;
  job_id: string;
  amount: number;
  platform_fee: number;
  worker_payout: number;
  status: TransactionStatus;
  payment_method: string | null;
  paid_at: string | null;
  released_at: string | null;
  created_at: string;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const STATUS_LABEL: Record<TransactionStatus, string> = {
  pending_payment: 'Menunggu Pembayaran',
  paid: 'Dibayar',
  held_in_escrow: 'Dana Ditahan',
  released: 'Selesai',
  refunded: 'Dikembalikan',
  disputed: 'Dalam Sengketa',
};

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  bank_transfer: 'Transfer Bank',
  ewallet: 'E-Wallet',
  qris: 'QRIS',
};

function StatusIcon({ status }: { status: TransactionStatus }) {
  if (status === 'pending_payment') {
    return <span className="text-6xl" role="img" aria-label="Menunggu">⏳</span>;
  }
  if (status === 'released') {
    return <span className="text-6xl" role="img" aria-label="Selesai">✅</span>;
  }
  if (status === 'refunded' || status === 'disputed') {
    return <span className="text-6xl" role="img" aria-label="Dikembalikan">❌</span>;
  }
  // paid or held_in_escrow
  return <span className="text-6xl" role="img" aria-label="Berhasil">✅</span>;
}

function StatusColor(status: TransactionStatus): string {
  if (status === 'pending_payment') return 'text-yellow-600';
  if (status === 'released' || status === 'paid' || status === 'held_in_escrow') return 'text-green-600';
  if (status === 'refunded' || status === 'disputed') return 'text-red-600';
  return 'text-foreground';
}

function CountdownTimer({ expiryMinutes = 60 }: { expiryMinutes?: number }) {
  const [secondsLeft, setSecondsLeft] = useState(expiryMinutes * 60);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  return (
    <div className="rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-center">
      <p className="text-xs text-yellow-700 mb-1">Selesaikan pembayaran dalam</p>
      <p className="text-2xl font-bold text-yellow-800 tabular-nums">
        {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </p>
      <p className="text-xs text-yellow-600 mt-1">menit</p>
    </div>
  );
}

export default function PaymentStatusPage() {
  const params = useParams<{ transactionId: string }>();
  const transactionId = params?.transactionId ?? '';

  const [transaction, setTransaction] = useState<TransactionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchTransaction = useCallback(async () => {
    try {
      const res = await fetch(`/api/payments/${transactionId}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Gagal memuat transaksi');
      }
      const body = await res.json();
      const data: TransactionData = body.data ?? body;
      setTransaction(data);
      setError(null);

      // Stop polling once not pending
      if (data.status !== 'pending_payment') {
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  }, [transactionId]);

  useEffect(() => {
    if (!transactionId) return;

    void fetchTransaction();

    // Poll every 5 seconds while pending
    pollingRef.current = setInterval(() => {
      if (transaction?.status !== 'pending_payment') {
        if (pollingRef.current) clearInterval(pollingRef.current);
        return;
      }
      void fetchTransaction();
    }, 5000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactionId]);

  async function copyVA() {
    await navigator.clipboard.writeText(transactionId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-lg space-y-6">
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <span className="text-5xl">⏳</span>
          <p className="text-sm text-muted-foreground">Memuat status pembayaran...</p>
        </div>
      </div>
    );
  }

  if (error || !transaction) {
    return (
      <div className="mx-auto max-w-lg space-y-6">
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error ?? 'Transaksi tidak ditemukan'}
        </div>
        <Link href="/pembayaran" className="text-sm text-primary hover:underline">
          ← Kembali ke Riwayat Pembayaran
        </Link>
      </div>
    );
  }

  const isPending = transaction.status === 'pending_payment';
  const isSuccess = transaction.status === 'held_in_escrow' || transaction.status === 'paid';
  const isReleased = transaction.status === 'released';
  const isRefunded = transaction.status === 'refunded' || transaction.status === 'disputed';

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <header className="space-y-1">
        <Link href="/pembayaran" className="text-sm text-muted-foreground hover:text-foreground">
          ← Riwayat Pembayaran
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Status Pembayaran</h1>
      </header>

      {/* Status Hero */}
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <StatusIcon status={transaction.status} />
          <div className="space-y-1">
            <p className={`text-xl font-semibold ${StatusColor(transaction.status)}`}>
              {STATUS_LABEL[transaction.status]}
            </p>
            {isSuccess ? (
              <p className="text-sm text-muted-foreground">
                Pembayaran berhasil! Dana ditahan hingga pekerjaan selesai.
              </p>
            ) : isReleased ? (
              <p className="text-sm text-muted-foreground">
                Pembayaran telah dilepaskan ke pekerja.
              </p>
            ) : isRefunded ? (
              <p className="text-sm text-muted-foreground">Pembayaran dikembalikan.</p>
            ) : null}
          </div>

          {/* Pending: countdown + copy VA */}
          {isPending ? (
            <div className="w-full space-y-3">
              <CountdownTimer expiryMinutes={60} />
              <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Nomor Virtual Account / Referensi</p>
                <p className="text-sm font-mono font-medium break-all">{transaction.id}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => void copyVA()}
                >
                  {copied ? 'Tersalin!' : 'Salin'}
                </Button>
              </div>
            </div>
          ) : null}

          {/* Back to job button for success/held */}
          {(isSuccess || isReleased) ? (
            <Link
              href={`/pekerjaan/${transaction.job_id}`}
              className="inline-flex items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Kembali ke Pekerjaan
            </Link>
          ) : null}
        </CardContent>
      </Card>

      {/* Transaction Details */}
      <Card>
        <CardHeader>
          <CardTitle>Detail Transaksi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">ID Transaksi</span>
            <span className="font-mono text-xs break-all max-w-[60%] text-right">
              {transaction.id}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Jumlah</span>
            <span className="font-medium">{formatRupiah(transaction.amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Biaya Layanan</span>
            <span>{formatRupiah(transaction.platform_fee)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Metode Pembayaran</span>
            <span>
              {transaction.payment_method
                ? (PAYMENT_METHOD_LABEL[transaction.payment_method] ?? transaction.payment_method)
                : '-'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Status</span>
            <span className={`font-medium ${StatusColor(transaction.status)}`}>
              {STATUS_LABEL[transaction.status]}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Dibuat</span>
            <span>{formatDateTime(transaction.created_at)}</span>
          </div>
          {transaction.paid_at ? (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Dibayar</span>
              <span>{formatDateTime(transaction.paid_at)}</span>
            </div>
          ) : null}
          {transaction.released_at ? (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Dilepaskan</span>
              <span>{formatDateTime(transaction.released_at)}</span>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
