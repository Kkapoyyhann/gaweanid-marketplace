'use client';

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { Card, CardContent, CardHeader, CardTitle, formatIDR } from '@gaweanid/ui';
import type { EarningsMonth, EarningsResponse } from '@gaweanid/types';

interface EarningsSummaryProps {
  /** Worker's average rating, fetched server-side from worker_profiles. */
  ratingAvg: number;
}

const EMPTY_EARNINGS: EarningsResponse = {
  total_earnings: 0,
  this_month: 0,
  completed_jobs: 0,
  monthly: [],
};

/** Compact IDR for axis ticks, e.g. "1,5 jt", "750 rb", "0". */
function compactIDR(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`;
  }
  return value.toLocaleString('id-ID');
}

/**
 * Ringkasan Penghasilan (T21) — stat cards + a 6-month earnings bar chart.
 * Earnings come from /api/users/me/earnings; the average rating is passed in
 * from the server (the earnings API does not expose it). All values render
 * zero-safe so a brand-new worker sees 0 / Rp 0 / 0.0 instead of NaN.
 */
export function EarningsSummary({ ratingAvg }: EarningsSummaryProps) {
  const [earnings, setEarnings] = useState<EarningsResponse>(EMPTY_EARNINGS);
  const [loading, setLoading] = useState<boolean>(true);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch('/api/users/me/earnings', { cache: 'no-store' });
        if (!res.ok) throw new Error('Gagal memuat pendapatan');
        const body = (await res.json()) as EarningsResponse;
        if (cancelled) return;
        setEarnings({
          total_earnings: body.total_earnings ?? 0,
          this_month: body.this_month ?? 0,
          completed_jobs: body.completed_jobs ?? 0,
          monthly: body.monthly ?? [],
        });
      } catch {
        if (!cancelled) setEarnings(EMPTY_EARNINGS);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const chartData: EarningsMonth[] = earnings.monthly;
  const hasChartData = chartData.length > 0;
  const ratingLabel = (Number.isFinite(ratingAvg) ? ratingAvg : 0).toFixed(1);

  return (
    <section className="space-y-4" data-testid="earnings-summary">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Ringkasan Penghasilan
        </h2>
        <p className="text-sm text-muted-foreground">
          Estimasi dari pekerjaan yang telah Anda selesaikan.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Pekerjaan"
          value={String(earnings.completed_jobs)}
          testid="earnings-completed-jobs"
        />
        <StatCard
          title="Total Pendapatan"
          value={formatIDR(earnings.total_earnings)}
          testid="earnings-total"
        />
        <StatCard title="Rating" value={ratingLabel} testid="earnings-rating" />
        <StatCard
          title="Bulan ini"
          value={formatIDR(earnings.this_month)}
          testid="earnings-this-month"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Penghasilan 6 Bulan Terakhir
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            data-testid="earnings-chart"
            className="h-64 w-full text-primary"
          >
            {mounted && hasChartData ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="hsl(var(--border))"
                  />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={56}
                    tickFormatter={compactIDR}
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--muted) / 0.4)' }}
                    formatter={(value: number) => [formatIDR(value), 'Penghasilan']}
                    contentStyle={{
                      borderRadius: 8,
                      border: '1px solid hsl(var(--border))',
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="total"
                    fill="currentColor"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                {loading ? 'Memuat grafik…' : 'Belum ada data penghasilan.'}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function StatCard({
  title,
  value,
  testid,
}: {
  title: string;
  value: string;
  testid: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p
          className="text-2xl font-semibold tracking-tight text-foreground"
          data-testid={testid}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  );
}
