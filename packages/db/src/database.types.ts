/**
 * Hand-written types that mirror the Phase 1 schema in
 * `supabase/migrations/20260301000000_init_phase1_schema.sql`.
 *
 * After T5's Supabase project is provisioned, this file should be regenerated with:
 *   pnpm --filter @gaweanid/db db:gen-types
 *
 * Until then, this file is the source of truth so TypeScript compiles end-to-end.
 */

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type UserRole = 'CLIENT' | 'WORKER' | 'ADMIN';

export type JobStatus =
  | 'open'
  | 'matching'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'reviewed'
  | 'cancelled';

export type JobUrgency = 'low' | 'normal' | 'urgent';

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected';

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
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: UserRole;
          full_name: string;
          phone?: string | null;
          avatar_url?: string | null;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [];
      };
      worker_profiles: {
        Row: {
          id: string;
          user_id: string;
          bio: string | null;
          skills: string[];
          service_radius_km: number;
          hourly_rate: number | null;
          is_available: boolean;
          location: unknown | null;
          rating_avg: number;
          rating_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          bio?: string | null;
          skills?: string[];
          service_radius_km?: number;
          hourly_rate?: number | null;
          is_available?: boolean;
          location?: unknown | null;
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
        };
        Update: Partial<Database['public']['Tables']['categories']['Insert']>;
        Relationships: [];
      };
      jobs: {
        Row: {
          id: string;
          client_id: string;
          category_id: string;
          title: string;
          description: string;
          location: unknown;
          address_text: string | null;
          budget_min: number | null;
          budget_max: number | null;
          urgency: JobUrgency;
          scheduled_date: string | null;
          status: JobStatus;
          assigned_worker_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          client_id: string;
          category_id: string;
          title: string;
          description: string;
          location: unknown;
          address_text?: string | null;
          budget_min?: number | null;
          budget_max?: number | null;
          urgency?: JobUrgency;
          scheduled_date?: string | null;
          status?: JobStatus;
          assigned_worker_id?: string | null;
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
          created_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          worker_id: string;
          message?: string | null;
          proposed_rate?: number | null;
          status?: ApplicationStatus;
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
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: { uid?: string };
        Returns: boolean;
      };
      recalculate_worker_rating: {
        Args: { target_user_id: string };
        Returns: void;
      };
    };
    Enums: {
      user_role: UserRole;
      job_status: JobStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}

// Convenience aliases used across the codebase ------------------------------
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];
export type WorkerProfileRow = Database['public']['Tables']['worker_profiles']['Row'];
export type Category = Database['public']['Tables']['categories']['Row'];
export type JobRow = Database['public']['Tables']['jobs']['Row'];
export type JobApplicationRow = Database['public']['Tables']['job_applications']['Row'];
export type ReviewRow = Database['public']['Tables']['reviews']['Row'];
