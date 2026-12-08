import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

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

    // Remove profile row first, then the auth user (FK may cascade, but be explicit)
    await service.from('profiles').delete().eq('id', adminId)
    const { error: authError } = await service.auth.admin.deleteUser(adminId)
    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 })
    }

    await logActivity({
      adminId: profile.id,
      adminName: profile.full_name,
      action: `Deleted admin account: ${target.email}`,
      category: 'permission',
      resourceId: adminId,
      resourceType: 'admin_account',
      newValue: { email: target.email, full_name: target.full_name }
    })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
