import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const { id } = await params
    const { status } = await request.json()
    const service = createServiceClient()
    const { error } = await service.from('content_requests').update({ status, updated_at: new Date().toISOString() }).eq('id', id) as any
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
