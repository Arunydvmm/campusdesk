import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const body = await request.json()
    const { title, content, meta_title, meta_description, is_published } = body

    const service = createServiceClient()
    const { data, error } = await service.from('cms_content').update({
      title,
      content: content || '',
      meta_title:       meta_title || null,
      meta_description: meta_description || null,
      is_published:     is_published ?? false,
      published_at:     is_published ? new Date().toISOString() : null,
      published_by:     is_published ? profile.id : null,
      updated_by:       profile.id,
      updated_at:       new Date().toISOString(),
    }).eq('id', id).select().single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, data })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
