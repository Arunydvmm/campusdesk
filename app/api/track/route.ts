export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'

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
    try {
      const session = await getSession()
      userId = session?.user?.id || null
    } catch {}

    const service: any = createServiceClient()
    const { error } = await service.from('page_views').insert({
      user_id: userId,
      session_id: sessionId,
      path,
      referrer,
      user_agent: (request.headers.get('user-agent') || '').slice(0, 300),
    }) as any

    if (error) {
      console.error('[track] insert failed:', error.message)
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
