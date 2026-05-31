import { EarningsQuerySchema, type EarningsMonth, type EarningsResponse } from '@gaweanid/types';

import { requireRole } from '@/lib/auth/server';
import { fail, ok, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface EarningJobRow {
  id: string;
  budget_min: number | null;
  budget_max: number | null;
  updated_at: string;
}

interface AcceptedAppRow {
  job_id: string;
  proposed_rate: number | null;
}

interface CompletionLogRow {
  job_id: string;
  created_at: string;
}

const MONTH_KEY = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit' });

/**
 * GET /api/users/me/earnings — worker earnings summary (T21).
 *
 * Aggregates jobs the worker completed (status completed | reviewed). Each
 * job's amount is the accepted application's proposed_rate, falling back to
 * budget_max then budget_min. Buckets are keyed by the actual completion date
 * (job_status_log → 'completed') so a later review can't shift the month.
 */
export async function GET(req: Request) {
  try {
    const user = await requireRole('WORKER');

    const url = new URL(req.url);
    const { months } = EarningsQuerySchema.parse(Object.fromEntries(url.searchParams));

    const supabase = await getServerSupabase();

    const { data: jobsData, error: jobsError } = await supabase
      .from('jobs')
      .select('id, budget_min, budget_max, updated_at')
      .eq('assigned_worker_id', user.id)
      .in('status', ['completed', 'reviewed'])
      .returns<EarningJobRow[]>();

    if (jobsError) return fail(400, 'Gagal memuat data pendapatan', jobsError.message);

    const jobs = jobsData ?? [];
    const jobIds = jobs.map((j) => j.id);

    const rateMap = new Map<string, number | null>();
    const completedAtMap = new Map<string, string>();

    if (jobIds.length > 0) {
      const [appsResult, logResult] = await Promise.all([
        supabase
          .from('job_applications')
          .select('job_id, proposed_rate')
          .eq('worker_id', user.id)
          .eq('status', 'accepted')
          .in('job_id', jobIds)
          .returns<AcceptedAppRow[]>(),
        supabase
          .from('job_status_log')
          .select('job_id, created_at')
          .eq('to_status', 'completed')
          .in('job_id', jobIds)
          .returns<CompletionLogRow[]>(),
      ]);

      if (appsResult.error) return fail(400, 'Gagal memuat lamaran', appsResult.error.message);
      if (logResult.error) return fail(400, 'Gagal memuat riwayat status', logResult.error.message);

      for (const a of appsResult.data ?? []) rateMap.set(a.job_id, a.proposed_rate);
      for (const l of logResult.data ?? []) {
        // Keep the earliest 'completed' transition per job.
        const existing = completedAtMap.get(l.job_id);
        if (!existing || l.created_at < existing) completedAtMap.set(l.job_id, l.created_at);
      }
    }

    const amountOf = (j: EarningJobRow): number =>
      rateMap.get(j.id) ?? j.budget_max ?? j.budget_min ?? 0;

    // Seed the last N month buckets so the chart always has a full axis.
    const buckets = new Map<string, EarningsMonth>();
    const now = new Date();
    for (let i = months - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.set(MONTH_KEY(d), {
        month: MONTH_KEY(d),
        label: monthLabel.format(d),
        total: 0,
        job_count: 0,
      });
    }

    const thisMonthKey = MONTH_KEY(now);
    let totalEarnings = 0;
    let thisMonth = 0;

    for (const job of jobs) {
      const amount = amountOf(job);
      totalEarnings += amount;

      const completedAt = completedAtMap.get(job.id) ?? job.updated_at;
      const key = MONTH_KEY(new Date(completedAt));
      if (key === thisMonthKey) thisMonth += amount;

      const bucket = buckets.get(key);
      if (bucket) {
        bucket.total += amount;
        bucket.job_count += 1;
      }
    }

    const payload: EarningsResponse = {
      total_earnings: totalEarnings,
      this_month: thisMonth,
      completed_jobs: jobs.length,
      monthly: Array.from(buckets.values()),
    };
    return ok(payload);
  } catch (err) {
    return toErrorResponse(err);
  }
}
