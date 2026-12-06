import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

const VALID_STATUSES = ['new', 'in_progress', 'done']

// PATCH /api/superadmin/content-requests/[id] — update status (super admin only)
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Super admin access required' }, { status: 403 })
    }

    const { id } = await params
    const { status } = await request.json()
    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: `Status must be one of: ${VALID_STATUSES.join(', ')}` }, { status: 400 })
    }

    const service = createServiceClient()
    const { data, error } = await service
      .from('content_requests')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('id, status')
      .single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!data) return NextResponse.json({ error: 'Request not found' }, { status: 404 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Updated content request status → ${status}`,
      category: 'content', resourceId: id, resourceType: 'content_request',
    })

    return NextResponse.json({ success: true, status: data.status })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
