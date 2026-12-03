import { createClient } from '@/lib/supabase/server'

export type Permission =
  | 'upload_resources'
  | 'edit_resources'
  | 'delete_resources'
  | 'manage_syllabus'
  | 'manage_semesters'
  | 'manage_subjects'
  | 'manage_notes'
  | 'manage_pyqs'
  | 'manage_banners'
  | 'manage_ads'
  | 'manage_queries'
  | 'edit_website_content'
  | 'direct_publish'

export const ALL_PERMISSIONS: Permission[] = [
  'upload_resources', 'edit_resources', 'delete_resources',
  'manage_syllabus', 'manage_semesters', 'manage_subjects',
  'manage_notes', 'manage_pyqs', 'manage_banners', 'manage_ads',
  'manage_queries', 'edit_website_content', 'direct_publish',
]

export const PERMISSION_LABELS: Record<Permission, string> = {
  upload_resources:     'Upload Resources',
  edit_resources:       'Edit Resources',
  delete_resources:     'Delete Resources',
  manage_syllabus:      'Manage Syllabus',
  manage_semesters:     'Manage Semesters',
  manage_subjects:      'Manage Subjects',
  manage_notes:         'Manage Notes',
  manage_pyqs:          'Manage PYQs',
  manage_banners:       'Manage Banners & Images',
  manage_ads:           'Manage Advertisements',
  manage_queries:       'Manage Student Queries',
  edit_website_content: 'Edit Website Content',
  direct_publish:       'Direct Publish (no approval)',
}

export async function getAdminPermissions(adminId: string): Promise<Permission[]> {
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('admin_permissions')
      .select('permission')
      .eq('admin_id', adminId)
      .eq('is_active', true) as any
    return (data || []).map((r: any) => r.permission) as Permission[]
  } catch {
    return []
  }
}

export async function hasPermission(adminId: string, permission: Permission): Promise<boolean> {
  const permissions = await getAdminPermissions(adminId)
  return permissions.includes(permission)
}

export interface ActivityLogParams {
  adminId?: string
  adminName?: string
  action: string
  category: 'login' | 'resource' | 'content' | 'permission' | 'security' | 'system'
  resourceId?: string
  resourceType?: string
  previousValue?: any
  newValue?: any
  approvalStatus?: string
  ipAddress?: string
  userAgent?: string
}

export async function logActivity(params: ActivityLogParams): Promise<void> {
  try {
    const supabase = await createClient()
    await supabase.from('activity_logs').insert({
      admin_id:        params.adminId,
      admin_name:      params.adminName,
      action:          params.action,
      category:        params.category,
      resource_id:     params.resourceId,
      resource_type:   params.resourceType,
      previous_value:  params.previousValue,
      new_value:       params.newValue,
      approval_status: params.approvalStatus,
      ip_address:      params.ipAddress,
    }) as any
  } catch {
    // Logging must never crash the app
  }
}
