import * as React from 'react';

import { cn } from '../lib/utils';
import { formatIDR } from '../lib/utils';
import { CategoryBadge } from './category-badge';
import { StatusBadge, type JobStatusValue } from './status-badge';
import { UrgencyBadge, type UrgencyValue } from './urgency-badge';

export interface JobCardJob {
  id: string;
  title: string;
  category_name: string | null;
  address_text: string | null;
  budget_min: number | null;
  budget_max: number | null;
  urgency: UrgencyValue;
  status: JobStatusValue;
  created_at: string;
}

export interface JobCardProps {
  job: JobCardJob;
  /** Wrap the card in a link to this href (e.g. `/jobs/abc`). */
  href?: string;
  className?: string;
}

/** "x menit/jam/hari lalu" relative time in Bahasa Indonesia. */
function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diffMs = Date.now() - then;
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return 'Baru saja';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} hari lalu`;
  const month = Math.floor(day / 30);
  if (month < 12) return `${month} bulan lalu`;
  return `${Math.floor(month / 12)} tahun lalu`;
}

/** Render the budget range, tolerating missing min/max. */
function formatBudget(min: number | null, max: number | null): string {
  if (min != null && max != null) {
    return min === max ? formatIDR(min) : `${formatIDR(min)} – ${formatIDR(max)}`;
  }
  if (min != null) return `Mulai ${formatIDR(min)}`;
  if (max != null) return `Hingga ${formatIDR(max)}`;
  return 'Nego';
}

/**
 * Reusable job card — used on the job listing page (T17) and the worker/client
 * dashboards (T18/T21). Shows title, category, location, budget range,
 * urgency + status badges, and relative time. All text in Bahasa Indonesia.
 */
export function JobCard({ job, href, className }: JobCardProps) {
  const content = (
    <article
      data-testid="job-card"
      className={cn(
        'flex flex-col gap-3 rounded-none border-2 border-ink bg-paper p-5 transition-all shadow-thin',
        href && 'hover:shadow-mid hover:-translate-y-0.5 hover:bg-paper-2/20',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 flex-1 text-base font-bold leading-snug text-ink font-serif">
          {job.title}
        </h3>
        <StatusBadge status={job.status} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {job.category_name ? <CategoryBadge category={job.category_name} /> : null}
        <UrgencyBadge urgency={job.urgency} />
      </div>

      {job.address_text ? (
        <p className="line-clamp-1 text-xs font-medium text-ink-soft">📍 {job.address_text}</p>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-3 pt-2 border-t border-ink/10">
        <span
          className="text-sm font-bold text-ink"
          data-testid="job-card-budget"
        >
          {formatBudget(job.budget_min, job.budget_max)}
        </span>
        <span className="text-[0.7rem] font-medium text-ink-soft">{timeAgo(job.created_at)}</span>
      </div>
    </article>
  );

  if (!href) return content;

  return (
    <a href={href} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta rounded-none">
      {content}
    </a>
  );
}
