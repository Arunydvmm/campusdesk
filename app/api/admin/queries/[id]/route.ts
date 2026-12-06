import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

// POST /api/admin/queries/[id] — respond to a query and/or update its status
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const { response, status } = await request.json()

    const service = createServiceClient()

    if (response && typeof response === 'string' && response.trim()) {
      const { error: rErr } = await service.from('query_responses').insert({
        query_id:      id,
        responder_id:  profile.id,
        response:      response.trim(),
        is_internal:   false,
      } as any)
      if (rErr) return NextResponse.json({ error: rErr.message }, { status: 500 })
    }

    const VALID = ['pending', 'in_progress', 'resolved', 'closed']
    if (status && VALID.includes(status)) {
      const { error: sErr } = await service.from('queries')
        .update({ status, updated_at: new Date().toISOString() } as any)
        .eq('id', id) as any
      if (sErr) return NextResponse.json({ error: sErr.message }, { status: 500 })
    }

    if (!response && !status) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
    }

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: response ? `Responded to query${status ? ` (status → ${status})` : ''}` : `Updated query status → ${status}`,
      category: 'content', resourceId: id, resourceType: 'query',
    })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
