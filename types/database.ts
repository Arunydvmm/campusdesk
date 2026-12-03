// Supabase Database Types
// Generated to match actual database schema from migrations

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type UserRole = 'student' | 'admin' | 'super_admin'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string
          role: UserRole
          university_id: string | null
          course_id: string | null
          semester_id: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      universities: {
        Row: {
          id: string
          name: string
          short_name: string
          description: string | null
          website_url: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['universities']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['universities']['Insert']>
      }
      courses: {
        Row: {
          id: string
          university_id: string
          name: string
          code: string
          duration_years: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['courses']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['courses']['Insert']>
      }
      semesters: {
        Row: {
          id: string
          course_id: string
          name: string
          short_name: string
          semester_number: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['semesters']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['semesters']['Insert']>
      }
      subjects: {
        Row: {
          id: string
          university_id: string
          course_id: string
          semester_id: string
          name: string
          code: string
          credits: number | null
          description: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['subjects']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['subjects']['Insert']>
      }
      resource_types: {
        Row: {
          id: string
          name: string
          slug: string
          icon: string | null
          description: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['resource_types']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['resource_types']['Insert']>
      }
      resources: {
        Row: {
          id: string
          title: string
          description: string | null
          resource_type_id: string
          subject_id: string
          university_id: string
          course_id: string
          semester_id: string
          year: string | null
          file_url: string
          file_size: number | null
          tags: string[] | null
          uploaded_by: string
          status: 'pending' | 'approved' | 'rejected' | 'published'
          is_published: boolean
          published_at: string | null
          published_by: string | null
          view_count: number
          download_count: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['resources']['Row'], 'id' | 'view_count' | 'download_count' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['resources']['Insert']>
      }
      approvals: {
        Row: {
          id: string
          entity_type: 'resource' | 'cms_content'
          entity_id: string
          requested_by: string
          requested_at: string
          status: 'pending' | 'approved' | 'rejected'
          reviewed_by: string | null
          reviewed_at: string | null
          action: 'approve' | 'reject' | 'request_changes' | null
          reviewer_notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['approvals']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['approvals']['Insert']>
      }
      bookmarks: {
        Row: {
          id: string
          user_id: string
          resource_id: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['bookmarks']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['bookmarks']['Insert']>
      }
      downloads: {
        Row: {
          id: string
          user_id: string
          resource_id: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['downloads']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['downloads']['Insert']>
      }
      queries: {
        Row: {
          id: string
          student_id: string
          resource_id: string | null
          category: 'technical' | 'content' | 'access' | 'general'
          priority: 'low' | 'medium' | 'high'
          title: string
          description: string
          status: 'open' | 'in_progress' | 'resolved' | 'closed'
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['queries']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['queries']['Insert']>
      }
      query_responses: {
        Row: {
          id: string
          query_id: string
          responder_id: string
          response_text: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['query_responses']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['query_responses']['Insert']>
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: 'approval' | 'resource' | 'query' | 'system'
          title: string
          message: string
          link: string | null
          is_read: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>
      }
      cms_content: {
        Row: {
          id: string
          page_type: 'home' | 'about' | 'faq' | 'announcement'
          section_key: string
          title: string | null
          content: Json
          meta_title: string | null
          meta_description: string | null
          is_published: boolean
          published_at: string | null
          published_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['cms_content']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['cms_content']['Insert']>
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
