export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

const SECTION = { page_type: 'system', section_key: 'maintenance' }

async function readFlag(service: any) {
  const { data } = await service
    .from('cms_content')
    .select('content')
    .eq('page_type', SECTION.page_type)
    .eq('section_key', SECTION.section_key)
    .maybeSingle() as any
  try {
    const parsed = JSON.parse(data?.content || '{}')
    return { enabled: !!parsed.enabled, message: parsed.message || '' }
  } catch {
    return { enabled: false, message: '' }
  }
}

export async function GET() {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const service: any = createServiceClient()
    return NextResponse.json(await readFlag(service))
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const enabled = !!body.enabled
    const message = String(body.message || '').trim().slice(0, 500)

    const service: any = createServiceClient()
    const { error } = await service.from('cms_content').upsert({
      page_type: SECTION.page_type,
      section_key: SECTION.section_key,
      title: 'Maintenance Mode',
      content: JSON.stringify({ enabled, message }),
      is_published: true,
      updated_by: profile.id,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'page_type,section_key' }) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: enabled ? '🚨 Enabled maintenance mode' : '✅ Disabled maintenance mode',
      category: 'security',
      newValue: { enabled, message },
    })

    return NextResponse.json({ success: true, enabled, message })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
