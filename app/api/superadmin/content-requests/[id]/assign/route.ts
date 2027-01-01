import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

// POST /api/superadmin/content-requests/[id]/assign — super admin assigns a request to an admin
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden — super admin only' }, { status: 403 })
    }

    const { id } = await params
    const { adminId } = await request.json()

    const service = createServiceClient()

    let assigneeName: string | null = null
    if (adminId) {
      const { data: admin } = await service
        .from('profiles')
        .select('id, full_name, email, role, is_active')
        .eq('id', adminId)
        .single() as any
      if (!admin || admin.role !== 'admin' || admin.is_active === false) {
        return NextResponse.json({ error: 'Invalid or inactive admin' }, { status: 400 })
      }
      assigneeName = admin.full_name || admin.email
    }

    const { error } = await (service.from('content_requests') as any)
      .update({ assigned_to: adminId || null, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const { data: req } = await (service.from('content_requests') as any)
      .select('subject_name').eq('id', id).single()

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: adminId ? `Assigned content request "${req?.subject_name || id}" to ${assigneeName}` : `Unassigned content request "${req?.subject_name || id}"`,
      category: 'content', resourceId: id, resourceType: 'content_request',
    })

    return NextResponse.json({ success: true, assignee: assigneeName })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
