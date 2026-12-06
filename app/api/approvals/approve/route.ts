import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'
import { scheduleManifestSync } from '@/lib/manifest-sync'

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { approvalId, resourceId, notes } = await request.json()
    const service = createServiceClient()
    const now = new Date().toISOString()

    // Update approval
    await service.from('approvals').update({
      status: 'approved', reviewed_by: profile.id,
      reviewed_at: now, action: 'approve', reviewer_notes: notes || null
    }).eq('id', approvalId) as any

    // Publish resource
    await service.from('resources').update({
      status: 'approved', is_published: true,
      published_at: now, published_by: profile.id
    }).eq('id', resourceId) as any

    await logActivity({
      adminId: profile.id, adminName: profile.full_name,
      action: 'Approved resource: ' + resourceId,
      category: 'resource', resourceId, resourceType: 'resource',
    })

    scheduleManifestSync()
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
