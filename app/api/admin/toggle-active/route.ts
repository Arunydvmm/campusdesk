import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { adminId, isActive } = await request.json()
    if (!adminId) return NextResponse.json({ error: 'adminId required' }, { status: 400 })

    const supabase = await createClient()
    const { error } = await supabase.from('profiles').update({ is_active: isActive }).eq('id', adminId).eq('role', 'admin') as any
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    // Invalidate sessions if deactivating
    if (!isActive) {
      try {
        const serviceClient = createServiceClient()
        await serviceClient.auth.admin.signOut(adminId)
      } catch {}
    }

    await logActivity({
      adminId: profile.id, adminName: profile.full_name,
      action: `${isActive ? 'Activated' : 'Deactivated'} admin account`,
      category: 'permission', resourceId: adminId, resourceType: 'admin_account',
      newValue: { is_active: isActive }
    })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
