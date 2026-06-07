export interface AdminAnalyticsKPI {
  total_jobs: number;
  total_workers: number;
  total_clients: number;
  avg_rating: number;
  total_reviews: number;
  total_revenue: number;
}

export interface AdminAnalyticsResponse {
  kpi: AdminAnalyticsKPI;
  jobs_by_status: Record<string, number>;
  monthly_revenue: Array<{ label: string; amount: number }>;
}

export interface B2BAnalyticsKPI {
  total_members: number;
  total_attendance_days: number;
  completed_shifts: number;
  approved_payroll_amount: number;
}

export interface B2BAnalyticsResponse {
  kpi: B2BAnalyticsKPI;
  attendance_by_status: Record<string, number>;
  monthly_hours: Array<{ label: string; hours: number }>;
}
