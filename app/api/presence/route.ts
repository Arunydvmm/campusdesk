export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getSession, getUserProfile } from '@/lib/auth/session'
import { getRequestGeo } from '@/lib/geo'

const ACTIVE_WINDOW_MS = 90_000      // considered "online" if seen within 90s
const STALE_DELETE_MS = 15 * 60_000  // hard-delete rows older than 15min

// POST /api/presence — heartbeat: { session_id, path }
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const sessionId = typeof body?.session_id === 'string' ? body.session_id.slice(0, 64) : ''
    const path = typeof body?.path === 'string' ? body.path : ''
    if (!sessionId || !path.startsWith('/') || path.startsWith('/api/') || path.length > 300) {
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

    // Staff browsing shouldn't appear as visitors
    if (role === 'admin' || role === 'super_admin') {
      return NextResponse.json({ ok: true, skipped: 'staff' })
    }

    const service: any = createServiceClient()
    const geo = getRequestGeo(request)
    const base = {
      session_id: sessionId,
      user_id: userId,
      path,
      referrer: typeof body?.referrer === 'string' ? body.referrer.slice(0, 500) : null,
      user_agent: (request.headers.get('user-agent') || '').slice(0, 300),
      last_seen: new Date().toISOString(),
    }
    let { error } = await service.from('visitor_presence').upsert(
      { ...base, country: geo.country, city: geo.city },
      { onConflict: 'session_id' }
    ) as any
    // Fallback if geo columns don't exist yet (migration 025 not run)
    if (error && /country|city|column/i.test(error.message || '')) {
      ;({ error } = await service.from('visitor_presence').upsert(base, { onConflict: 'session_id' }) as any)
    }

    if (error) {
      console.error('[presence] upsert failed:', error.message)
      return NextResponse.json({ ok: false }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}

// GET /api/presence — list currently-active visitors (super admin / admin only)
export async function GET() {
  try {
    const profile = await getUserProfile() as any
    if (!(profile && (profile.role === 'super_admin' || profile.role === 'admin'))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const service: any = createServiceClient()
    const cutoff = new Date(Date.now() - ACTIVE_WINDOW_MS).toISOString()

    let { data, error } = await service
      .from('visitor_presence')
      .select('session_id, user_id, path, referrer, user_agent, last_seen, country, city, profiles(full_name, email)')
      .gte('last_seen', cutoff)
      .order('last_seen', { ascending: false })
      .limit(200) as any

    // Fallback if geo columns don't exist yet (migration 025 not run)
    if (error && /country|city|column/i.test(error.message || '')) {
      ;({ data, error } = await service
        .from('visitor_presence')
        .select('session_id, user_id, path, referrer, user_agent, last_seen, profiles(full_name, email)')
        .gte('last_seen', cutoff)
        .order('last_seen', { ascending: false })
        .limit(200) as any)
    }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Opportunistic cleanup of long-dead rows (cheap, indexed)
    const staleCutoff = new Date(Date.now() - STALE_DELETE_MS).toISOString()
    service.from('visitor_presence').delete().lt('last_seen', staleCutoff).then(() => {}).catch(() => {})

    const now = Date.now()
    const visitors = (data || []).map((r: any) => ({
      session_id: r.session_id,
      path: r.path,
      referrer: r.referrer,
      last_seen: r.last_seen,
      seconds_ago: Math.max(0, Math.round((now - new Date(r.last_seen).getTime()) / 1000)),
      name: r.profiles?.full_name || null,
      email: r.profiles?.email || null,
      logged_in: !!r.user_id,
      device: /mobile|android|iphone|ipad/i.test(r.user_agent || '') ? 'mobile' : 'desktop',
      country: r.country || null,
      city: r.city || null,
    }))

    return NextResponse.json({ visitors, count: visitors.length, server_time: new Date().toISOString() })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 })
  }
}
