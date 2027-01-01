import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'
import { sendResourceRejectedEmail } from '@/lib/email'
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

    await service.from('approvals').update({
      status: 'rejected', reviewed_by: profile.id,
      reviewed_at: now, action: 'reject', reviewer_notes: notes || null
    }).eq('id', approvalId) as any

    await service.from('resources').update({
      status: 'rejected', is_published: false
    }).eq('id', resourceId) as any

    // Email the admin who uploaded
    try {
      const { data: res } = await service.from('resources')
        .select('title, uploaded_by, profiles!resources_uploaded_by_fkey(email, full_name)')
        .eq('id', resourceId).single() as any
      if (res?.profiles?.email) {
        await sendResourceRejectedEmail(res.profiles.email, res.profiles.full_name || 'Admin', res.title, notes || 'No reason provided')
      }
    } catch {}

    await logActivity({ adminId: profile.id, adminName: profile.full_name, action: 'Rejected resource: ' + resourceId, category: 'resource', resourceId })

    scheduleManifestSync()
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
