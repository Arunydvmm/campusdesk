import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { page_type, section_key, title, content, is_published } = body

    if (!page_type || !section_key) {
      return NextResponse.json({ error: 'page_type and section_key are required' }, { status: 400 })
    }

    const service = createServiceClient()
    const { data, error } = await service.from('cms_content').insert({
      page_type,
      section_key,
      title: title || section_key,
      content: content || '',
      is_published: is_published ?? false,
      updated_by: profile.id,
    }).select().single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, data })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
