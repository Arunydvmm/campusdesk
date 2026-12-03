import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

export async function POST(request: Request) {
  try {
    // Only super_admin can create admins
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { email, password, full_name } = await request.json()
    if (!email || !password) return NextResponse.json({ error: 'Email and password required' }, { status: 400 })
    if (password.length < 8) return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })

    // Never allow creating another super_admin via this route
    const serviceClient = createServiceClient()

    const { data: authData, error: authError } = await serviceClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: full_name || '' }
    })
    if (authError) return NextResponse.json({ error: authError.message }, { status: 400 })

    // Always role = 'admin', never super_admin
    const { data: adminProfile, error: profileError } = await serviceClient
      .from('profiles')
      .insert({ id: authData.user.id, email, full_name: full_name || '', role: 'admin', is_active: true })
      .select()
      .single() as any
    if (profileError) return NextResponse.json({ error: profileError.message }, { status: 400 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name,
      action: `Created admin account: ${email}`,
      category: 'permission', resourceId: authData.user.id, resourceType: 'admin_account',
      newValue: { email, full_name }
    })

    return NextResponse.json({ success: true, admin: adminProfile })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
