import { notFound } from 'next/navigation';
import Link from 'next/link';

import { Card, CardContent, CardHeader, CardTitle, buttonVariants } from '@gaweanid/ui';

import { requireAuth, getProfile } from '@/lib/auth/server';
import { getServerSupabase } from '@/lib/supabase/server';
import { PaymentForm } from './_components/payment-form';

interface PageProps {
  params: Promise<{ jobId: string }>;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export const dynamic = 'force-dynamic';

export default async function PaymentInitiationPage({ params }: PageProps) {
  const { jobId } = await params;
  await requireAuth();
  const profile = await getProfile();

  if (!profile) {
    return notFound();
  }

  const supabase = await getServerSupabase();

  // Fetch job data
  const { data: job } = await supabase
    .from('jobs_with_coords')
    .select('id, title, budget_max, assigned_worker_id, status')
    .eq('id', jobId)
    .eq('client_id', profile.id)
    .maybeSingle<{
      id: string;
      title: string;
      budget_max: number | null;
      assigned_worker_id: string | null;
      status: string;
    }>();

  if (!job) {
    notFound();
  }

  // Fetch worker profile if assigned
  let workerName = 'Pekerja';
  if (job.assigned_worker_id) {
    const { data: workerProfile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', job.assigned_worker_id)
      .maybeSingle<{ full_name: string | null }>();
    if (workerProfile?.full_name) {
      workerName = workerProfile.full_name;
    }
  }

  // Check for existing transaction
  const { data: existingTx } = await supabase
    .from('transactions')
    .select('id, status')
    .eq('job_id', jobId)
    .maybeSingle<{ id: string; status: string }>();

  const amount = job.budget_max ?? 0;
  const platformFee = Math.floor((amount * 10) / 100);
  const total = amount + platformFee;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-1">
        <Link
          href={`/pekerjaan/${jobId}`}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
        >
          ← Kembali ke Pekerjaan
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Pembayaran</h1>
        <p className="text-sm text-muted-foreground">
          Selesaikan pembayaran untuk mengamankan pekerjaan Anda.
        </p>
      </header>

      {existingTx ? (
        <div
          role="alert"
          className="rounded-md border border-blue-300 bg-blue-50 px-4 py-3 text-sm text-blue-800"
        >
          Transaksi untuk pekerjaan ini sudah ada.{' '}
          <Link
            href={`/pembayaran/status/${existingTx.id}`}
            className="font-medium underline underline-offset-2"
          >
            Lihat status pembayaran →
          </Link>
        </div>
      ) : null}

      {/* Job Summary Card */}
      <Card>
        <CardHeader>
          <CardTitle>Ringkasan Pekerjaan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Judul Pekerjaan</span>
            <span className="font-medium text-right max-w-xs">{job.title}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Pekerja</span>
            <span className="font-medium">{workerName}</span>
          </div>
        </CardContent>
      </Card>

      {/* Amount Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Rincian Pembayaran</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatRupiah(amount)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Biaya Layanan (10%)</span>
            <span>{formatRupiah(platformFee)}</span>
          </div>
          <div className="border-t border-border pt-3 flex justify-between text-base font-semibold">
            <span>Total</span>
            <span>{formatRupiah(total)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Payment Method & Submit */}
      <Card>
        <CardHeader>
          <CardTitle>Metode Pembayaran</CardTitle>
        </CardHeader>
        <CardContent>
          <PaymentForm jobId={jobId} />
        </CardContent>
      </Card>
    </div>
  );
}
