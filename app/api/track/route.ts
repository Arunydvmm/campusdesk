export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'
import { getRequestGeo } from '@/lib/geo'
import { BOT_RE } from '@/lib/bots'

// POST /api/track — record a page view. Public, fire-and-forget.
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const path = typeof body?.path === 'string' ? body.path : ''
    const referrer = typeof body?.referrer === 'string' ? body.referrer.slice(0, 500) : null
    const sessionId = typeof body?.session_id === 'string' ? body.session_id.slice(0, 64) : null

    // Only track internal page paths
    if (!path.startsWith('/') || path.startsWith('/api/') || path.length > 300) {
      return NextResponse.json({ ok: false }, { status: 400 })
    }

    let userId: string | null = null
    let role: string | null = null
    try {
      const session = await getSession()
      userId = session?.user?.id || null
      if (userId) {
        const service0: any = createServiceClient()
        const { data: prof } = await service0.from('profiles').select('role').eq('id', userId).maybeSingle() as any
        role = prof?.role || null
      }
    } catch {}

    // Never track admins/super admins — staff browsing shouldn't pollute visitor stats
    if (role === 'admin' || role === 'super_admin') {
      return NextResponse.json({ ok: true, skipped: 'staff' })
    }

    const ua = (request.headers.get('user-agent') || '').slice(0, 300)

    // Skip crawlers/link-preview bots — they inflate visitor stats
    if (BOT_RE.test(ua)) {
      return NextResponse.json({ ok: true, skipped: 'bot' })
    }

    const service: any = createServiceClient()
    const geo = getRequestGeo(request)
    const base = {
      user_id: userId,
      session_id: sessionId,
      path,
      referrer,
      user_agent: ua,
    }
    let { error } = await service.from('page_views')
      .insert({ ...base, country: geo.country, city: geo.city }) as any
    // Fallback if geo columns don't exist yet (migration 025 not run)
    if (error && /country|city|column/i.test(error.message || '')) {
      ;({ error } = await service.from('page_views').insert(base) as any)
    }

    if (error) {
      console.error('[track] insert failed:', error.message)
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
