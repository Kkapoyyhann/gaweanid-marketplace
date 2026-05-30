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
    };
    Views: Record<string, never>;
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
    };
    Enums: {
      user_role: UserRole;
      job_status: JobStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
