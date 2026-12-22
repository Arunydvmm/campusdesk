export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|discordbot|headless|preview|curl|wget|python-requests/i

// POST /api/resources/[id]/view — count one view (called once per session client-side)
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ua = request.headers.get('user-agent') || ''
    if (BOT_RE.test(ua)) return NextResponse.json({ ok: true, skipped: 'bot' })

    const { id } = await params
    const service: any = createServiceClient()
    const { error } = await service.rpc('increment_view_count', { resource_id: id }) as any
    if (error) {
      // RPC missing → best-effort manual increment
      const { data: r } = await service.from('resources').select('view_count').eq('id', id).maybeSingle() as any
      if (r) {
        await service.from('resources').update({ view_count: (r.view_count || 0) + 1 }).eq('id', id) as any
      }
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
