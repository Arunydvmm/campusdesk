import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

// Every column that references profiles(id) and could block or orphan the
// admin's work. Ownership moves to the acting superadmin — content stays
// live on the site, nothing is deleted except the login itself.
const REASSIGN: [string, string][] = [
  ['resources', 'uploaded_by'],
  ['resources', 'published_by'],
  ['approvals', 'requested_by'],
  ['approvals', 'reviewed_by'],
  ['activity_logs', 'admin_id'],
  ['login_history', 'user_id'],
  ['queries', 'student_id'],
  ['queries', 'user_id'],
  ['query_responses', 'responder_id'],
  ['notifications', 'user_id'],
  ['bookmarks', 'user_id'],
  ['downloads', 'user_id'],
  ['cms_content', 'updated_by'],
  ['academic_imports', 'imported_by'],
]

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { adminId } = await request.json()
    if (!adminId) return NextResponse.json({ error: 'adminId required' }, { status: 400 })

    // Never allow deleting your own account or a super_admin
    if (adminId === profile.id) {
      return NextResponse.json({ error: 'You cannot delete your own account' }, { status: 400 })
    }

    const service = createServiceClient()

    const { data: target } = await service
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', adminId)
      .maybeSingle() as any

    if (!target || target.role !== 'admin') {
      return NextResponse.json({ error: 'Admin account not found' }, { status: 404 })
    }

    // Hand all of the admin's content/records to the superadmin before
    // removing the profile — resources stay published, approvals keep working.
    const moved: string[] = []
    for (const [table, column] of REASSIGN) {
      try {
        const { error } = await (service.from(table) as any).update({ [column]: profile.id }).eq(column, adminId)
        if (!error) moved.push(`${table}.${column}`)
      } catch { /* column/table may not exist — skip */ }
    }

    // Remove profile row first, then the auth user (FK may cascade, but be explicit)
    await service.from('profiles').delete().eq('id', adminId)
    const { error: authError } = await service.auth.admin.deleteUser(adminId)
    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 })
    }

    await logActivity({
      adminId: profile.id,
      adminName: profile.full_name,
      action: `Deleted admin account: ${target.email} (content reassigned to superadmin: ${moved.join(', ') || 'none'})`,
      category: 'permission',
      resourceId: adminId,
      resourceType: 'admin_account',
      newValue: { email: target.email, full_name: target.full_name, reassigned: moved }
    })

    return NextResponse.json({ success: true, reassigned: moved })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
