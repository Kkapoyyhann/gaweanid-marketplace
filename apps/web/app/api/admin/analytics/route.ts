import { ok, fail, toErrorResponse } from '@/lib/api/response';
import { getServerSupabase } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/auth/server';
import type { AdminAnalyticsResponse } from '@gaweanid/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN') return fail(403, 'Akses terbatas untuk admin');

    const supabase = await getServerSupabase();

    const [jobsRes, usersRes, reviewsRes, transactionsRes] = await Promise.all([
      supabase.from('jobs').select('status'),
      supabase.from('profiles').select('role'),
      supabase.from('reviews').select('rating'),
      supabase.from('transactions').select('amount, status, created_at'),
    ]);

    const jobs = jobsRes.data ?? [];
    const users = usersRes.data ?? [];
    const reviews = reviewsRes.data ?? [];
    const transactions = transactionsRes.data ?? [];

    // Job status breakdown
    const jobs_by_status = jobs.reduce<Record<string, number>>((acc, j) => {
      acc[j.status] = (acc[j.status] ?? 0) + 1;
      return acc;
    }, {});

    // User counts
    const total_workers = users.filter((u) => u.role === 'WORKER').length;
    const total_clients = users.filter((u) => u.role === 'CLIENT').length;

    // Reviews
    const total_reviews = reviews.length;
    const avg_rating =
      total_reviews > 0
        ? Math.round((reviews.reduce((s, r) => s + (r.rating ?? 0), 0) / total_reviews) * 10) / 10
        : 0;

    // Revenue (released transactions)
    const released = transactions.filter((t) => t.status === 'released');
    const total_revenue = released.reduce((s, t) => s + (t.amount ?? 0), 0);

    // Monthly revenue — last 6 months
    const now = new Date();
    const monthly_revenue = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const label = d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
      const amount = released
        .filter((t) => {
          const td = new Date(t.created_at);
          return td.getFullYear() === d.getFullYear() && td.getMonth() === d.getMonth();
        })
        .reduce((s, t) => s + (t.amount ?? 0), 0);
      return { label, amount };
    });

    const result: AdminAnalyticsResponse = {
      kpi: { total_jobs: jobs.length, total_workers, total_clients, avg_rating, total_reviews, total_revenue },
      jobs_by_status,
      monthly_revenue,
    };

    return ok(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}
