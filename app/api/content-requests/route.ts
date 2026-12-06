import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// POST — public content request / issue report (no login required)
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { type, name, email, mobile, details, resource_id } = body || {}

    if (!name?.trim())            return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    if (!email?.trim() || !EMAIL_RE.test(email.trim())) return NextResponse.json({ error: 'Valid email is required' }, { status: 400 })
    if (!details?.trim())         return NextResponse.json({ error: 'Please describe your request or issue' }, { status: 400 })
    if (details.trim().length > 5000) return NextResponse.json({ error: 'Details too long (max 5000 chars)' }, { status: 400 })

    const service = createServiceClient()
    const { data, error } = await service.from('content_requests').insert({
      type:        type === 'report' ? 'report' : 'request',
      name:        name.trim().slice(0, 120),
      email:       email.trim().toLowerCase().slice(0, 200),
      mobile:      mobile?.trim() ? mobile.trim().slice(0, 20) : null,
      details:     details.trim(),
      resource_id: resource_id || null,
      status:      'new',
    }).select('id').single() as any

    if (error) {
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return NextResponse.json({ error: 'Submissions are not set up yet. Please run the latest database migration.' }, { status: 503 })
      }
      if (error.code === '42501' || error.message?.includes('permission denied')) {
        return NextResponse.json({ error: 'Database permission error — run migration 013_fix_content_requests_grants.sql in Supabase.' }, { status: 500 })
      }
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, id: data?.id })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
