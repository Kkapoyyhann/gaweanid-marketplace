/**
 * Database types for the GaweanID Phase 1 schema.
 *
 * In normal operation these are GENERATED via:
 *   pnpm --filter @gaweanid/db db:types
 * (which runs `supabase gen types typescript --local`).
 *
 * This hand-maintained version mirrors the migrations so the monorepo
 * type-checks before a local Supabase instance is available.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole = 'CLIENT' | 'WORKER' | 'ADMIN';

export type JobStatus =
  | 'open'
  | 'matching'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'reviewed'
  | 'cancelled';

export type Urgency = 'low' | 'normal' | 'urgent';

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export type AttendanceStatus = 'on_time' | 'late' | 'early_leave' | 'absent';

export type ConversationStatus = 'active' | 'archived' | 'closed';

export type MessageType = 'text' | 'system' | 'image';

export type DisputeReason =
  | 'service_not_matching'
  | 'worker_no_show'
  | 'property_damage'
  | 'payment_issue'
  | 'other';

export type DisputeStatus =
  | 'open'
  | 'under_review'
  | 'resolved_refund'
  | 'resolved_partial'
  | 'resolved_rejected'
  | 'closed';

export type TransactionStatus =
  | 'pending_payment'
  | 'paid'
  | 'held_in_escrow'
  | 'released'
  | 'refunded'
  | 'disputed';

export type PaymentMethod = 'bank_transfer' | 'ewallet' | 'qris';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: UserRole;
          full_name: string;
          phone: string | null;
          avatar_url: string | null;
          address: string | null;
          is_active: boolean;
          notification_prefs: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: UserRole;
          full_name?: string;
          phone?: string | null;
          avatar_url?: string | null;
          address?: string | null;
          is_active?: boolean;
          notification_prefs?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [];
      };
      worker_profiles: {
        Row: {
          id: string;
          user_id: string;
          bio: string | null;
          skills: string[] | null;
          service_radius_km: number;
          hourly_rate: number | null;
          is_available: boolean;
          location: unknown | null;
          rating_avg: number;
          rating_count: number;
          is_verified: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          bio?: string | null;
          skills?: string[] | null;
          service_radius_km?: number;
          hourly_rate?: number | null;
          is_available?: boolean;
          location?: unknown | null;
          rating_avg?: number;
          rating_count?: number;
          is_verified?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['worker_profiles']['Insert']>;
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          icon: string | null;
          description: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          icon?: string | null;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['categories']['Insert']>;
        Relationships: [];
      };
      jobs: {
        Row: {
          id: string;
          client_id: string;
          category_id: string | null;
          title: string;
          description: string;
          location: unknown;
          address_text: string | null;
          budget_min: number | null;
          budget_max: number | null;
          urgency: Urgency;
          scheduled_date: string | null;
          status: JobStatus;
          assigned_worker_id: string | null;
          org_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          client_id: string;
          category_id?: string | null;
          title: string;
          description: string;
          location: unknown;
          address_text?: string | null;
          budget_min?: number | null;
          budget_max?: number | null;
          urgency?: Urgency;
          scheduled_date?: string | null;
          status?: JobStatus;
          assigned_worker_id?: string | null;
          org_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['jobs']['Insert']>;
        Relationships: [];
      };
      job_applications: {
        Row: {
          id: string;
          job_id: string;
          worker_id: string;
          message: string | null;
          proposed_rate: number | null;
          status: ApplicationStatus;
          distance_m: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          worker_id: string;
          message?: string | null;
          proposed_rate?: number | null;
          status?: ApplicationStatus;
          distance_m?: number | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['job_applications']['Insert']>;
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          job_id: string;
          reviewer_id: string;
          reviewee_id: string;
          rating: number;
          comment: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          reviewer_id: string;
          reviewee_id: string;
          rating: number;
          comment?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['reviews']['Insert']>;
        Relationships: [];
      };
      worker_categories: {
        Row: {
          worker_id: string;
          category_id: string;
        };
        Insert: {
          worker_id: string;
          category_id: string;
        };
        Update: Partial<Database['public']['Tables']['worker_categories']['Insert']>;
        Relationships: [];
      };
      job_status_log: {
        Row: {
          id: string;
          job_id: string;
          from_status: JobStatus | null;
          to_status: JobStatus;
          changed_by: string | null;
          actor_role: UserRole | null;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          from_status?: JobStatus | null;
          to_status: JobStatus;
          changed_by?: string | null;
          actor_role?: UserRole | null;
          note?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['job_status_log']['Insert']>;
        Relationships: [];
      };
      worker_verifications: {
        Row: {
          id: string;
          worker_id: string;
          ktp_number_hash: string;
          ktp_number_masked: string;
          full_name_ktp: string;
          ktp_image_path: string;
          selfie_image_path: string;
          status: VerificationStatus;
          rejection_reason: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          submitted_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          worker_id: string;
          ktp_number_hash: string;
          ktp_number_masked: string;
          full_name_ktp: string;
          ktp_image_path: string;
          selfie_image_path: string;
          status?: VerificationStatus;
          rejection_reason?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          submitted_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['worker_verifications']['Insert']>;
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          business_type: string;
          address: string | null;
          logo_url: string | null;
          owner_id: string;
          subscription_plan: string;
          max_workers: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          business_type: string;
          address?: string | null;
          logo_url?: string | null;
          owner_id: string;
          subscription_plan?: string;
          max_workers?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['organizations']['Insert']>;
        Relationships: [];
      };
      org_members: {
        Row: {
          id: string;
          org_id: string;
          user_id: string;
          role: string;
          invited_at: string;
          joined_at: string | null;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id: string;
          role?: string;
          invited_at?: string;
          joined_at?: string | null;
        };
        Update: Partial<Database['public']['Tables']['org_members']['Insert']>;
        Relationships: [];
      };
      shifts: {
        Row: {
          id: string;
          org_id: string;
          worker_id: string;
          title: string;
          start_time: string;
          end_time: string;
          location: unknown | null;
          location_name: string | null;
          is_recurring: boolean;
          recurrence_rule: string | null;
          status: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          worker_id: string;
          title: string;
          start_time: string;
          end_time: string;
          location?: unknown | null;
          location_name?: string | null;
          is_recurring?: boolean;
          recurrence_rule?: string | null;
          status?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['shifts']['Insert']>;
        Relationships: [];
      };
      attendance_logs: {
        Row: {
          id: string;
          worker_id: string;
          org_id: string;
          shift_id: string | null;
          clock_in: string;
          clock_out: string | null;
          clock_in_location: unknown;
          clock_out_location: unknown | null;
          status: AttendanceStatus;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          worker_id: string;
          org_id: string;
          shift_id?: string | null;
          clock_in: string;
          clock_out?: string | null;
          clock_in_location: unknown;
          clock_out_location?: unknown | null;
          status?: AttendanceStatus;
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['attendance_logs']['Insert']>;
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          job_id: string;
          client_id: string;
          worker_id: string;
          status: ConversationStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          client_id: string;
          worker_id: string;
          status?: ConversationStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['conversations']['Insert']>;
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string | null;
          content: string;
          message_type: MessageType;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id?: string | null;
          content: string;
          message_type?: MessageType;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['messages']['Insert']>;
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          job_id: string;
          client_id: string;
          worker_id: string;
          amount: number;
          platform_fee: number;
          worker_payout: number;
          status: TransactionStatus;
          payment_method: PaymentMethod | null;
          xendit_invoice_id: string | null;
          xendit_payment_id: string | null;
          paid_at: string | null;
          released_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          client_id: string;
          worker_id: string;
          amount: number;
          platform_fee?: number;
          worker_payout?: number;
          status?: TransactionStatus;
          payment_method?: PaymentMethod | null;
          xendit_invoice_id?: string | null;
          xendit_payment_id?: string | null;
          paid_at?: string | null;
          released_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['transactions']['Insert']>;
        Relationships: [];
      };
      payment_methods: {
        Row: {
          id: string;
          user_id: string;
          type: PaymentMethod;
          provider: string;
          account_number_masked: string;
          is_default: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: PaymentMethod;
          provider: string;
          account_number_masked: string;
          is_default?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['payment_methods']['Insert']>;
        Relationships: [];
      };
      disputes: {
        Row: {
          id: string;
          job_id: string;
          transaction_id: string | null;
          filed_by: string;
          filed_against: string;
          reason: DisputeReason;
          description: string;
          evidence_urls: string[];
          status: DisputeStatus;
          admin_notes: string | null;
          resolution: string | null;
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          transaction_id?: string | null;
          filed_by: string;
          filed_against: string;
          reason: DisputeReason;
          description: string;
          evidence_urls?: string[];
          status?: DisputeStatus;
          admin_notes?: string | null;
          resolution?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['disputes']['Insert']>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          body: string;
          data: Json;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: string;
          title: string;
          body: string;
          data?: Json;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>;
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['push_subscriptions']['Insert']>;
        Relationships: [];
      };
      payroll_records: {
        Row: {
          id: string;
          org_id: string;
          worker_id: string;
          pay_period_start: string;
          pay_period_end: string;
          total_hours: number;
          hourly_rate: number;
          overtime_hours: number;
          overtime_rate: number;
          total_amount: number;
          deductions: number;
          net_amount: number;
          status: string;
          approved_by: string | null;
          approved_at: string | null;
          paid_at: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          worker_id: string;
          pay_period_start: string;
          pay_period_end: string;
          total_hours?: number;
          hourly_rate: number;
          overtime_hours?: number;
          overtime_rate?: number;
          total_amount?: number;
          deductions?: number;
          net_amount?: number;
          status?: string;
          approved_by?: string | null;
          approved_at?: string | null;
          paid_at?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['payroll_records']['Insert']>;
        Relationships: [];
      };
    };
    Views: {
      jobs_with_coords: {
        Row: {
          id: string;
          client_id: string;
          category_id: string | null;
          title: string;
          description: string;
          address_text: string | null;
          budget_min: number | null;
          budget_max: number | null;
          urgency: Urgency;
          scheduled_date: string | null;
          status: JobStatus;
          assigned_worker_id: string | null;
          created_at: string;
          updated_at: string;
          lat: number;
          lng: number;
          category_name: string | null;
          category_slug: string | null;
          category_icon: string | null;
          client_name: string | null;
          client_avatar_url: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      find_nearby_workers: {
        Args: {
          p_lng: number;
          p_lat: number;
          p_category: string;
          p_radius_m?: number;
          p_limit?: number;
        };
        Returns: {
          worker_profile_id: string;
          user_id: string;
          full_name: string;
          avatar_url: string | null;
          hourly_rate: number | null;
          rating_avg: number;
          distance_m: number;
        }[];
      };
      create_job: {
        Args: {
          p_title: string;
          p_description: string;
          p_category_id: string;
          p_lng: number;
          p_lat: number;
          p_address_text?: string | null;
          p_budget_min?: number | null;
          p_budget_max?: number | null;
          p_urgency?: string;
          p_scheduled_date?: string | null;
        };
        Returns: string;
      };
      update_job_location: {
        Args: { p_id: string; p_lng: number; p_lat: number };
        Returns: undefined;
      };
      accept_application: {
        Args: { p_job_id: string; p_application_id: string };
        Returns: undefined;
      };
      match_job: {
        Args: { p_job_id: string; p_radius_m?: number; p_limit?: number };
        Returns: {
          application_id: string;
          worker_profile_id: string;
          user_id: string;
          full_name: string;
          avatar_url: string | null;
          hourly_rate: number | null;
          rating_avg: number;
          distance_m: number;
          status: ApplicationStatus;
        }[];
      };
      worker_job_distance: {
        Args: { p_job_id: string; p_worker_id: string };
        Returns: number | null;
      };
      admin_force_cancel_job: {
        Args: { p_job_id: string; p_reason: string };
        Returns: undefined;
      };
      admin_stats: {
        Args: Record<string, never>;
        Returns: Json;
      };
      set_worker_verified: {
        Args: { p_worker_id: string; p_verified: boolean };
        Returns: undefined;
      };
      attendance_clock_in: {
        Args: {
          p_org_id: string;
          p_lng: number;
          p_lat: number;
          p_shift_id?: string | null;
          p_notes?: string | null;
        };
        Returns: Database['public']['Tables']['attendance_logs']['Row'];
      };
      attendance_clock_out: {
        Args: { p_org_id: string; p_lng: number; p_lat: number };
        Returns: Database['public']['Tables']['attendance_logs']['Row'];
      };
      attendance_summary: {
        Args: { p_org_id: string; p_month: string };
        Returns: {
          worker_id: string;
          full_name: string;
          total_days: number;
          total_hours: number;
          on_time_count: number;
          late_count: number;
          early_leave_count: number;
          absent_count: number;
        }[];
      };
      list_jobs: {
        Args: {
          p_category?: string | null;
          p_status?: JobStatus | null;
          p_urgency?: string | null;
          p_search?: string | null;
          p_sort?: string;
          p_near_lng?: number | null;
          p_near_lat?: number | null;
          p_cursor_created_at?: string | null;
          p_cursor_id?: string | null;
          p_cursor_budget?: number | null;
          p_limit?: number;
        };
        Returns: {
          id: string;
          client_id: string;
          category_id: string | null;
          title: string;
          description: string;
          address_text: string | null;
          budget_min: number | null;
          budget_max: number | null;
          urgency: Urgency;
          scheduled_date: string | null;
          status: JobStatus;
          assigned_worker_id: string | null;
          created_at: string;
          updated_at: string;
          lat: number;
          lng: number;
          category_name: string | null;
          category_slug: string | null;
          category_icon: string | null;
          client_name: string | null;
          client_avatar_url: string | null;
          distance_m: number | null;
        }[];
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      onboard_worker: {
        Args: {
          p_bio: string | null;
          p_skills: string[] | null;
          p_service_radius_km: number;
          p_hourly_rate: number | null;
          p_lat: number;
          p_lng: number;
          p_category_ids: string[];
        };
        Returns: Database['public']['Tables']['worker_profiles']['Row'];
      };
      update_worker_location: {
        Args: { p_lat: number; p_lng: number };
        Returns: undefined;
      };
      get_worker_public: {
        Args: { p_user_id: string };
        Returns: {
          user_id: string;
          full_name: string;
          avatar_url: string | null;
          bio: string | null;
          skills: string[] | null;
          service_radius_km: number;
          hourly_rate: number | null;
          is_available: boolean;
          lat: number | null;
          lng: number | null;
          rating_avg: number;
          rating_count: number;
          categories: Json;
        }[];
      };
      change_job_status: {
        Args: { p_job_id: string; p_to: JobStatus; p_note?: string | null };
        Returns: JobStatus;
      };
      confirm_job_completion: {
        Args: { p_job_id: string };
        Returns: JobStatus;
      };
      get_or_create_conversation: {
        Args: { p_job_id: string };
        Returns: Database['public']['Tables']['conversations']['Row'];
      };
      mark_conversation_read: {
        Args: { p_conversation_id: string; p_up_to?: string };
        Returns: number;
      };
      is_conversation_participant: {
        Args: { p_conversation_id: string };
        Returns: boolean;
      };
      file_dispute: {
        Args: {
          p_job_id: string;
          p_reason: DisputeReason;
          p_description: string;
          p_evidence_urls?: string[];
        };
        Returns: Database['public']['Tables']['disputes']['Row'];
      };
      review_dispute: {
        Args: { p_dispute_id: string; p_admin_notes?: string | null };
        Returns: Database['public']['Tables']['disputes']['Row'];
      };
      resolve_dispute: {
        Args: {
          p_dispute_id: string;
          p_resolution_type: string;
          p_resolution: string;
          p_refund_amount?: number | null;
          p_admin_notes?: string | null;
        };
        Returns: Database['public']['Tables']['disputes']['Row'];
      };
      seed_set_worker_location: {
        Args: { p_user_id: string; p_lng: number; p_lat: number };
        Returns: undefined;
      };
      nearby_jobs_for_worker: {
        Args: { p_category?: string | null; p_limit?: number };
        Returns: {
          id: string;
          title: string;
          description: string;
          category_id: string | null;
          category_name: string | null;
          budget_min: number | null;
          budget_max: number | null;
          urgency: string;
          created_at: string;
          distance_m: number;
        }[];
      };
      worker_earnings: {
        Args: Record<string, never>;
        Returns: Json;
      };
      create_escrow_transaction: {
        Args: { p_job_id: string; p_amount: number; p_fee_percent?: number };
        Returns: Database['public']['Tables']['transactions']['Row'];
      };
      create_organization: {
        Args: {
          p_name: string;
          p_business_type: string;
          p_address?: string | null;
          p_logo_url?: string | null;
        };
        Returns: Database['public']['Tables']['organizations']['Row'];
      };
      has_org_role: {
        Args: { p_org_id: string; p_min_role: string };
        Returns: boolean;
      };
      is_org_member: {
        Args: { p_org_id: string };
        Returns: boolean;
      };
      org_role_rank: {
        Args: { p_role: string };
        Returns: number;
      };
      mark_all_notifications_read: {
        Args: Record<string, never>;
        Returns: number;
      };
      calculate_payroll: {
        Args: {
          p_org_id: string;
          p_worker_id: string;
          p_period_start: string;
          p_period_end: string;
          p_hourly_rate: number;
          p_ot_threshold?: number;
          p_ot_multiplier?: number;
        };
        Returns: Database['public']['Tables']['payroll_records']['Row'];
      };
      detect_shift_conflict: {
        Args: {
          p_worker_id: string;
          p_start: string;
          p_end: string;
          p_exclude_id?: string | null;
        };
        Returns: string | null;
      };
      update_shift_location: {
        Args: { p_shift_id: string; p_lng: number; p_lat: number };
        Returns: undefined;
      };
    };
    Enums: {
      user_role: UserRole;
      job_status: JobStatus;
      verification_status: VerificationStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
