'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@gaweanid/ui';
import type { PaymentMethodType } from '@gaweanid/types';

type BankOption = { id: string; label: string };
type EWalletOption = { id: string; label: string };

const BANK_OPTIONS: BankOption[] = [
  { id: 'BCA', label: 'BCA' },
  { id: 'MANDIRI', label: 'Mandiri' },
  { id: 'BNI', label: 'BNI' },
];

const EWALLET_OPTIONS: EWalletOption[] = [
  { id: 'OVO', label: 'OVO' },
  { id: 'GOPAY', label: 'GoPay' },
  { id: 'DANA', label: 'DANA' },
];

type Tab = 'bank_transfer' | 'ewallet' | 'qris';

interface PaymentFormProps {
  jobId: string;
}

export function PaymentForm({ jobId }: PaymentFormProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('bank_transfer');
  const [selectedBank, setSelectedBank] = useState<string>('BCA');
  const [selectedEwallet, setSelectedEwallet] = useState<string>('OVO');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tabs: { value: Tab; label: string }[] = [
    { value: 'bank_transfer', label: 'Transfer Bank' },
    { value: 'ewallet', label: 'E-Wallet' },
    { value: 'qris', label: 'QRIS' },
  ];

  function getPaymentMethod(): PaymentMethodType {
    return activeTab;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: jobId,
          payment_method: getPaymentMethod(),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Gagal memproses pembayaran');
      }
      const body = await res.json();
      const transactionId: string = body.data?.transaction_id ?? body.transaction_id;
      router.push(`/pembayaran/status/${transactionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Tab selector */}
      <div className="flex rounded-lg border border-border overflow-hidden" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={
              'flex-1 py-2.5 text-sm font-medium transition-colors ' +
              (activeTab === tab.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-card text-foreground hover:bg-accent/20')
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="space-y-3" role="tabpanel">
        {activeTab === 'bank_transfer' ? (
          <>
            <p className="text-sm font-medium text-foreground">Pilih Bank</p>
            <div className="grid grid-cols-3 gap-3">
              {BANK_OPTIONS.map((bank) => (
                <button
                  key={bank.id}
                  type="button"
                  onClick={() => setSelectedBank(bank.id)}
                  className={
                    'rounded-lg border px-4 py-3 text-sm font-medium transition-colors ' +
                    (selectedBank === bank.id
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-foreground hover:border-primary/50')
                  }
                >
                  {bank.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Nomor Virtual Account akan diberikan setelah pembayaran dikonfirmasi.
            </p>
          </>
        ) : activeTab === 'ewallet' ? (
          <>
            <p className="text-sm font-medium text-foreground">Pilih E-Wallet</p>
            <div className="grid grid-cols-3 gap-3">
              {EWALLET_OPTIONS.map((ew) => (
                <button
                  key={ew.id}
                  type="button"
                  onClick={() => setSelectedEwallet(ew.id)}
                  className={
                    'rounded-lg border px-4 py-3 text-sm font-medium transition-colors ' +
                    (selectedEwallet === ew.id
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-foreground hover:border-primary/50')
                  }
                >
                  {ew.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Anda akan diarahkan ke aplikasi e-wallet untuk menyelesaikan pembayaran.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-foreground">Scan QRIS</p>
            <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-muted/30 py-8">
              {/* QR Placeholder */}
              <div className="flex h-40 w-40 items-center justify-center rounded-lg border-2 border-dashed border-border bg-white">
                <span className="text-xs text-muted-foreground text-center px-2">
                  QR Code akan tampil setelah konfirmasi
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Scan menggunakan aplikasi mobile banking atau e-wallet apa pun.
              </p>
            </div>
          </>
        )}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      <Button
        type="submit"
        disabled={submitting}
        className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3"
      >
        {submitting ? 'Memproses...' : 'Bayar Sekarang'}
      </Button>
    </form>
  );
}
