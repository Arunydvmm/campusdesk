export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { isPushConfigured, VAPID_PUBLIC } from '@/lib/push'

// GET — public VAPID key so the client can subscribe
export async function GET() {
  return NextResponse.json({
    configured: isPushConfigured(),
    publicKey: VAPID_PUBLIC || null,
  })
}

// POST — save a push subscription { endpoint, keys: { p256dh, auth }, userAgent? }
export async function POST(request: Request) {
  try {
    if (!isPushConfigured()) {
      return NextResponse.json({ error: 'Push not configured' }, { status: 503 })
    }
    const body = await request.json()
    const endpoint = String(body?.endpoint || '').trim()
    const keys = body?.keys
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 })
    }
    if (endpoint.length > 2000) {
      return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 })
    }

    const service: any = createServiceClient()
    const { error } = await service.from('push_subscriptions').upsert({
      endpoint,
      keys: { p256dh: String(keys.p256dh), auth: String(keys.auth) },
      user_agent: String(request.headers.get('user-agent') || '').slice(0, 300) || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'endpoint' }) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 })
  }
}

// DELETE — remove a subscription by endpoint
export async function DELETE(request: Request) {
  try {
    const body = await request.json()
    const endpoint = String(body?.endpoint || '').trim()
    if (!endpoint) return NextResponse.json({ error: 'Missing endpoint' }, { status: 400 })
    const service: any = createServiceClient()
    await service.from('push_subscriptions').delete().eq('endpoint', endpoint) as any
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 })
  }
}
