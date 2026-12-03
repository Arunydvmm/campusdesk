import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden — only Super Admin can manage permissions' }, { status: 403 })
    }

    const { adminId, permission, action } = await request.json()
    if (!adminId || !permission || !action) return NextResponse.json({ error: 'adminId, permission and action required' }, { status: 400 })

    const supabase = await createClient()

    if (action === 'grant') {
      await supabase.from('admin_permissions').upsert({
        admin_id: adminId, permission, granted_by: profile.id,
        granted_at: new Date().toISOString(), is_active: true, revoked_at: null
      }, { onConflict: 'admin_id,permission' }) as any
    } else if (action === 'revoke') {
      await supabase.from('admin_permissions').update({ is_active: false, revoked_at: new Date().toISOString() })
        .eq('admin_id', adminId).eq('permission', permission) as any
    } else {
      return NextResponse.json({ error: 'action must be grant or revoke' }, { status: 400 })
    }

    await logActivity({
      adminId: profile.id, adminName: profile.full_name,
      action: `${action === 'grant' ? 'Granted' : 'Revoked'} permission: ${permission}`,
      category: 'permission', resourceId: adminId, resourceType: 'admin_permission',
      newValue: { permission, action }
    })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
