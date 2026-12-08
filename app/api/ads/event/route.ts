import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

// POST /api/ads/event { id, type: 'impression' | 'click' } — public counter bump.
export async function POST(request: Request) {
  try {
    const { id, type } = await request.json()
    if (!id || (type !== 'impression' && type !== 'click')) {
      return NextResponse.json({ error: 'id and type (impression|click) required' }, { status: 400 })
    }

    const service: any = createServiceClient()
    const column = type === 'click' ? 'clicks' : 'impressions'
    const { data: ad } = await service.from('advertisements').select(column).eq('id', id).maybeSingle() as any
    if (!ad) return NextResponse.json({ error: 'Ad not found' }, { status: 404 })
    await service.from('advertisements').update({ [column]: (ad[column] || 0) + 1 }).eq('id', id) as any

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
