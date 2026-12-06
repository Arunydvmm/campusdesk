import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

const SECTION = { page_type: 'home', section_key: 'hero_overlay' }

// GET — return the current overlay opacity (0–1)
export async function GET() {
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('cms_content')
      .select('content')
      .eq('page_type', SECTION.page_type)
      .eq('section_key', SECTION.section_key)
      .eq('is_published', true)
      .maybeSingle() as any
    const value = parseFloat(String(data?.content ?? '').replace(/"/g, ''))
    return NextResponse.json({ opacity: Number.isFinite(value) ? value : 0.6 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST — set overlay opacity (super_admin only)
export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { opacity } = await request.json()
    const value = parseFloat(opacity)
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      return NextResponse.json({ error: 'Opacity must be a number between 0 and 1' }, { status: 400 })
    }

    const service = createServiceClient()
    const { error } = await service.from('cms_content').upsert({
      page_type: SECTION.page_type,
      section_key: SECTION.section_key,
      title: 'Hero Overlay Opacity',
      content: String(value),
      is_published: true,
      updated_by: profile.id,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'page_type,section_key' }) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true, opacity: value })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
