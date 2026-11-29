export function jobDetailHref(jobId: string): string {
  return `/pekerjaan/${jobId}`;
}

export function jobPostingSuccessHref(job: { id: string }): string {
  return jobDetailHref(job.id);
}

export function buildCategoryJobHref(category?: string | null): string {
  if (!category) return '/jobs/new';
  const params = new URLSearchParams({ category });
  return `/jobs/new?${params.toString()}`;
}

