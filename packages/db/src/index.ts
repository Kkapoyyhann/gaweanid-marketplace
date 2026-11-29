/**
 * @gaweanid/db — typed Supabase client + database types.
 */
export * from './database.types';
export { createBrowserSupabaseClient } from './client';
export type { SupabaseBrowserClient } from './client';
export {
  createServerSupabaseClient,
  createServiceRoleClient,
} from './server';
export type { SupabaseServerClient, CookieMethods } from './server';
export { subscribeToConversation, trackTyping } from './realtime';
export type { TypingState } from './realtime';
export {
  haversineMeters,
  isWithinGeofence,
  calculateAttendanceStatus,
} from './attendance';
export { detectShiftConflict } from './shift-conflicts';
export type { ShiftConflictResult } from './shift-conflicts';
export { expandRecurrence, parseRecurrence } from './rrule';
export type { Occurrence } from './rrule';

import type { Database } from './database.types';

// Convenience row aliases for app code.
type Tables = Database['public']['Tables'];
export type Profile = Tables['profiles']['Row'];
export type WorkerProfile = Tables['worker_profiles']['Row'];
export type Category = Tables['categories']['Row'];
export type Job = Tables['jobs']['Row'];
export type JobApplication = Tables['job_applications']['Row'];
export type Review = Tables['reviews']['Row'];
export type WorkerCategory = Tables['worker_categories']['Row'];
export type Conversation = Tables['conversations']['Row'];
export type Message = Tables['messages']['Row'];
export type Dispute = Tables['disputes']['Row'];
export type Transaction = Tables['transactions']['Row'];
export type PaymentMethodRow = Tables['payment_methods']['Row'];
export type Organization = Tables['organizations']['Row'];
export type OrgMember = Tables['org_members']['Row'];
export type Notification = Tables['notifications']['Row'];
export type PushSubscription = Tables['push_subscriptions']['Row'];
export type PayrollRecord = Tables['payroll_records']['Row'];
export type Shift = Tables['shifts']['Row'];
export type AttendanceLog = Tables['attendance_logs']['Row'];

// Utility join types (Appendix B).
export type JobWithCategory = Job & { category: Category | null };
export type WorkerWithProfile = WorkerProfile & { profile: Profile };
export type ReviewWithReviewer = Review & { reviewer: Profile };
