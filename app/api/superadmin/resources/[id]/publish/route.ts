import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'
import { scheduleManifestSync } from '@/lib/manifest-sync'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const { id } = await params
    const { is_published } = await request.json()
    const service = createServiceClient()
    const { error } = await service.from('resources').update({
      is_published: !!is_published,
      published_at: is_published ? new Date().toISOString() : null,
      published_by: is_published ? profile.id : null,
    }).eq('id', id) as any
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `${is_published ? 'Published' : 'Unpublished'} resource: ${id}`,
      category: 'resource', resourceId: id, resourceType: 'resource',
      approvalStatus: is_published ? 'published' : 'unpublished',
    })

    scheduleManifestSync()
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
