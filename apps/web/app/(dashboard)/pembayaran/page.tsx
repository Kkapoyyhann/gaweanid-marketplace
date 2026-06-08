import { redirect } from 'next/navigation';
import Link from 'next/link';

import { Card, CardContent, buttonVariants, cn } from '@gaweanid/ui';
import type { TransactionStatus } from '@gaweanid/types';

import { requireAuth, getProfile } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 10;

interface SearchParams {
  status?: string;
  page?: string;
}

interface Transaction {
  id: string;
  job_id: string;
  client_id: string;
  worker_id: string;
  amount: number;
  platform_fee: number;
  worker_payout: number;
  status: TransactionStatus;
  payment_method: string | null;
  paid_at: string | null;
  released_at: string | null;
  created_at: string;
}

const STATUS_LABEL: Record<TransactionStatus, string> = {
  pending_payment: 'Menunggu Pembayaran',
  paid: 'Dibayar',
  held_in_escrow: 'Dana Ditahan',
  released: 'Selesai',
  refunded: 'Dikembalikan',
  disputed: 'Dalam Sengketa',
};

const STATUS_BADGE_CLASS: Record<TransactionStatus, string> = {
  pending_payment: 'bg-yellow-100 text-yellow-800',
  paid: 'bg-blue-100 text-blue-800',
  held_in_escrow: 'bg-blue-100 text-blue-800',
  released: 'bg-green-100 text-green-800',
  refunded: 'bg-red-100 text-red-800',
  disputed: 'bg-orange-100 text-orange-800',
};

type FilterStatus = TransactionStatus | 'all';

const FILTER_OPTIONS: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'pending_payment', label: 'Menunggu' },
  { value: 'held_in_escrow', label: 'Ditahan' },
  { value: 'released', label: 'Selesai' },
  { value: 'refunded', label: 'Dikembalikan' },
];

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  bank_transfer: 'Transfer Bank',
  ewallet: 'E-Wallet',
  qris: 'QRIS',
};

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function parseStatusFilter(raw: string | undefined): TransactionStatus | undefined {
  const valid: TransactionStatus[] = [
    'pending_payment',
    'paid',
    'held_in_escrow',
    'released',
    'refunded',
    'disputed',
  ];
  if (raw && valid.includes(raw as TransactionStatus)) {
    return raw as TransactionStatus;
  }
  return undefined;
}

function parsePage(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

function buildQuery(
  current: SearchParams,
  overrides: Partial<Record<keyof SearchParams, string | undefined>>
): string {
  const params = new URLSearchParams();
  const merged: SearchParams = { ...current, ...overrides };
  if (merged.status && merged.status !== 'all') params.set('status', merged.status);
  if (merged.page && merged.page !== '1') params.set('page', merged.page);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

function buildPageNumbers(page: number, totalPages: number): number[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>([1, totalPages, page, page - 1, page + 1]);
  return Array.from(pages)
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);
}

export default async function PaymentHistoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAuth();
  const profile = await getProfile();

  if (!profile) {
    redirect('/masuk');
  }

  const sp = await searchParams;
  const statusFilter = parseStatusFilter(sp.status);
  const page = parsePage(sp.page);

  const supabase = await getServerSupabase();

  let query = supabase
    .from('transactions')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (statusFilter) {
    query = query.eq('status', statusFilter);
  }

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  query = query.range(from, to);

  const { data, count, error } = await query.returns<Transaction[]>();
  const transactions = data ?? [];
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const currentParams: SearchParams = {
    status: statusFilter ?? 'all',
    page: String(safePage),
  };

  const isClient = profile.role === 'CLIENT';

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Riwayat Pembayaran</h1>
          <p className="text-sm text-muted-foreground">
            Pantau semua transaksi pembayaran Anda.
          </p>
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((opt) => {
          const active =
            (opt.value === 'all' && !statusFilter) ||
            opt.value === statusFilter;
          return (
            <Link
              key={opt.value}
              href={`/pembayaran${buildQuery(currentParams, { status: opt.value, page: '1' })}`}
              className={cn(
                'border-2 border-ink px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all shadow-thin',
                active
                  ? 'bg-terracotta text-cream shadow-mid'
                  : 'bg-paper text-ink hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid'
              )}
              aria-current={active ? 'page' : undefined}
            >
              {opt.label}
            </Link>
          );
        })}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          Gagal memuat transaksi. Silakan coba lagi.
        </div>
      ) : null}

      {transactions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <span className="text-4xl" role="img" aria-label="Kosong">💳</span>
            <p className="text-base font-semibold text-foreground">Belum ada transaksi</p>
            <p className="text-sm text-muted-foreground">
              Transaksi Anda akan muncul di sini setelah melakukan pembayaran.
            </p>
            {isClient ? (
              <Link href="/jobs" className={buttonVariants()}>
                Lihat Pekerjaan
              </Link>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {transactions.map((tx) => (
              <Link
                key={tx.id}
                href={`/pembayaran/status/${tx.id}`}
                className="block"
              >
                <Card className="transition-shadow hover:shadow-md">
                  <CardContent className="flex items-center justify-between gap-4 py-4">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                            STATUS_BADGE_CLASS[tx.status]
                          )}
                        >
                          {STATUS_LABEL[tx.status]}
                        </span>
                        {tx.payment_method ? (
                          <span className="text-xs text-muted-foreground">
                            {PAYMENT_METHOD_LABEL[tx.payment_method] ?? tx.payment_method}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground font-mono truncate">
                        ID: {tx.id}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(tx.created_at)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-semibold">{formatRupiah(tx.amount)}</p>
                      <p className="text-xs text-muted-foreground">
                        Biaya: {formatRupiah(tx.platform_fee)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 ? (
            <nav
              aria-labelledby="pagination-label"
              className="flex flex-wrap items-center justify-center gap-2 pt-2"
            >
              <span id="pagination-label" className="sr-only">
                Navigasi halaman
              </span>
              {safePage <= 1 ? (
                <span
                  aria-disabled="true"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'pointer-events-none opacity-50'
                  )}
                >
                  Sebelumnya
                </span>
              ) : (
                <Link
                  href={`/pembayaran${buildQuery(currentParams, { page: String(safePage - 1) })}`}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  Sebelumnya
                </Link>
              )}

              {buildPageNumbers(safePage, totalPages).map((p, idx, arr) => {
                const showEllipsis = idx > 0 && p - arr[idx - 1]! > 1;
                const isActive = p === safePage;
                return (
                  <span key={p} className="flex items-center gap-2">
                    {showEllipsis ? (
                      <span className="px-1 text-sm text-muted-foreground" aria-hidden="true">
                        …
                      </span>
                    ) : null}
                    <Link
                      href={`/pembayaran${buildQuery(currentParams, { page: String(p) })}`}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        buttonVariants({
                          variant: isActive ? 'default' : 'outline',
                          size: 'sm',
                        }),
                        'min-w-9'
                      )}
                    >
                      {p}
                    </Link>
                  </span>
                );
              })}

              {safePage >= totalPages ? (
                <span
                  aria-disabled="true"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'pointer-events-none opacity-50'
                  )}
                >
                  Berikutnya
                </span>
              ) : (
                <Link
                  href={`/pembayaran${buildQuery(currentParams, { page: String(safePage + 1) })}`}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  Berikutnya
                </Link>
              )}
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
