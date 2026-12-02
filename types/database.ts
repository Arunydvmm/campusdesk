// Supabase Database Types
// This file will be auto-generated using: supabase gen types typescript --local
// For now, we define the main types manually

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type UserRole = 'student' | 'admin' | 'super_admin'

export type ApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'archived'

export type ApprovalEntityType = 'resource' | 'website_content' | 'announcement' | 'media'

export type ApprovalAction = 'approved' | 'rejected' | 'modification_requested'

export type QueryStatus = 'open' | 'assigned' | 'in_progress' | 'waiting_student' | 'escalated' | 'resolved' | 'closed'

export type NotificationType = 'approval_request' | 'approval_decision' | 'query_assigned' | 'query_reply' | 'query_status' | 'announcement' | 'system'

export type AdPlacement = 'homepage_top' | 'homepage_sidebar' | 'homepage_bottom' | 'resource_sidebar' | 'resource_bottom' | 'in_content'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          role: UserRole
          avatar_url: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          role?: UserRole
          avatar_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          role?: UserRole
          avatar_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      universities: {
        Row: {
          id: string
          name: string
          short_name: string | null
          description: string | null
          logo_url: string | null
          website: string | null
          is_active: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          short_name?: string | null
          description?: string | null
          logo_url?: string | null
          website?: string | null
          is_active?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          short_name?: string | null
          description?: string | null
          logo_url?: string | null
          website?: string | null
          is_active?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
      }
      courses: {
        Row: {
          id: string
          university_id: string
          name: string
          code: string | null
          duration_years: number | null
          description: string | null
          is_active: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          university_id: string
          name: string
          code?: string | null
          duration_years?: number | null
          description?: string | null
          is_active?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          university_id?: string
          name?: string
          code?: string | null
          duration_years?: number | null
          description?: string | null
          is_active?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
      }
      semesters: {
        Row: {
          id: string
          course_id: string
          semester_number: number
          name: string
          is_active: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          course_id: string
          semester_number: number
          name: string
          is_active?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          course_id?: string
          semester_number?: number
          name?: string
          is_active?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
      }
      subjects: {
        Row: {
          id: string
          semester_id: string
          name: string
          code: string
          credits: number | null
          description: string | null
          is_active: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          semester_id: string
          name: string
          code: string
          credits?: number | null
          description?: string | null
          is_active?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          semester_id?: string
          name?: string
          code?: string
          credits?: number | null
          description?: string | null
          is_active?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
      }
      resource_types: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          icon: string | null
          is_active: boolean
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          icon?: string | null
          is_active?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          icon?: string | null
          is_active?: boolean
          display_order?: number
          created_at?: string
          updated_at?: string
        }
      }
      resources: {
        Row: {
          id: string
          title: string
          description: string | null
          university_id: string | null
          course_id: string | null
          branch_id: string | null
          semester_id: string | null
          subject_id: string | null
          unit_id: string | null
          academic_year_id: string | null
          resource_type_id: string
          tags: string[] | null
          file_url: string | null
          file_size: number | null
          file_type: string | null
          page_count: number | null
          status: ApprovalStatus
          is_published: boolean
          published_at: string | null
          view_count: number
          download_count: number
          created_by: string
          updated_by: string | null
          published_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          university_id?: string | null
          course_id?: string | null
          branch_id?: string | null
          semester_id?: string | null
          subject_id?: string | null
          unit_id?: string | null
          academic_year_id?: string | null
          resource_type_id: string
          tags?: string[] | null
          file_url?: string | null
          file_size?: number | null
          file_type?: string | null
          page_count?: number | null
          status?: ApprovalStatus
          is_published?: boolean
          published_at?: string | null
          view_count?: number
          download_count?: number
          created_by: string
          updated_by?: string | null
          published_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          university_id?: string | null
          course_id?: string | null
          branch_id?: string | null
          semester_id?: string | null
          subject_id?: string | null
          unit_id?: string | null
          academic_year_id?: string | null
          resource_type_id?: string
          tags?: string[] | null
          file_url?: string | null
          file_size?: number | null
          file_type?: string | null
          page_count?: number | null
          status?: ApprovalStatus
          is_published?: boolean
          published_at?: string | null
          view_count?: number
          download_count?: number
          created_by?: string
          updated_by?: string | null
          published_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      student_queries: {
        Row: {
          id: string
          query_number: string
          subject: string
          description: string
          category_id: string | null
          status: QueryStatus
          priority: string
          submitted_by: string
          assigned_to: string | null
          escalated_to: string | null
          submitted_at: string
          assigned_at: string | null
          resolved_at: string | null
          closed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          query_number: string
          subject: string
          description: string
          category_id?: string | null
          status?: QueryStatus
          priority?: string
          submitted_by: string
          assigned_to?: string | null
          escalated_to?: string | null
          submitted_at?: string
          assigned_at?: string | null
          resolved_at?: string | null
          closed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          query_number?: string
          subject?: string
          description?: string
          category_id?: string | null
          status?: QueryStatus
          priority?: string
          submitted_by?: string
          assigned_to?: string | null
          escalated_to?: string | null
          submitted_at?: string
          assigned_at?: string | null
          resolved_at?: string | null
          closed_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: NotificationType
          title: string
          message: string
          entity_type: string | null
          entity_id: string | null
          is_read: boolean
          read_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: NotificationType
          title: string
          message: string
          entity_type?: string | null
          entity_id?: string | null
          is_read?: boolean
          read_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: NotificationType
          title?: string
          message?: string
          entity_type?: string | null
          entity_id?: string | null
          is_read?: boolean
          read_at?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: Record<PropertyKey, never>
        Returns: UserRole
      }
      is_super_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      user_role: UserRole
      approval_status: ApprovalStatus
      query_status: QueryStatus
      notification_type: NotificationType
      ad_placement: AdPlacement
    }
  }
}
