'use client';

import { useEffect, useState } from 'react';

import { Card, CardContent, PriceDisplay } from '@gaweanid/ui';

interface MonthBucket {
  month: string;
  count: number;
  total: number;
}

interface Earnings {
  total_jobs: number;
  total_earnings: number;
  this_month: number;
  avg_rating: number;
  monthly_breakdown: MonthBucket[];
}

const EMPTY: Earnings = {
  total_jobs: 0,
  total_earnings: 0,
  this_month: 0,
  avg_rating: 0,
  monthly_breakdown: [],
};

export function EarningsSummary() {
  const [data, setData] = useState<Earnings>(EMPTY);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/users/me/earnings')
      .then((r) => (r.ok ? r.json() : EMPTY))
      .then((json) => active && setData({ ...EMPTY, ...json }))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const maxTotal = Math.max(1, ...data.monthly_breakdown.map((m) => m.total));

  return (
    <section data-testid="earnings-summary" className="space-y-3">
      <h2 className="text-lg font-semibold">Ringkasan Penghasilan</h2>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Pekerjaan</p>
            <p className="text-xl font-semibold" data-testid="stat-total-jobs">
              {loading ? '—' : data.total_jobs}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Pendapatan</p>
            <p className="text-xl font-semibold" data-testid="stat-total-earnings">
              {loading ? '—' : <PriceDisplay amount={data.total_earnings} />}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Rating</p>
            <p className="text-xl font-semibold" data-testid="stat-rating">
              {loading ? '—' : (Number(data.avg_rating) || 0).toLocaleString('id-ID', { maximumFractionDigits: 1 })}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Bulan Ini</p>
            <p className="text-xl font-semibold" data-testid="stat-this-month">
              {loading ? '—' : <PriceDisplay amount={data.this_month} />}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Simple CSS bar chart of monthly earnings (last 6 months). */}
      <Card>
        <CardContent className="p-4">
          <div data-testid="earnings-chart" className="flex h-40 items-end gap-2">
            {data.monthly_breakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada data penghasilan</p>
            ) : (
              data.monthly_breakdown.map((m) => (
                <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-primary"
                    style={{ height: `${Math.round((m.total / maxTotal) * 100)}%` }}
                    title={`${m.month}: ${m.total}`}
                  />
                  <span className="text-[10px] text-muted-foreground">{m.month.slice(5)}</span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
