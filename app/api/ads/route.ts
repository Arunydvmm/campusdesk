export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { AD_PLACEMENTS, type AdPlacement } from '../superadmin/ads/route'

// GET /api/ads?placement=homepage_top — public: returns active, in-schedule ads.
// Ordered by priority desc; caller picks the first (or rotates client-side).
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const placement = searchParams.get('placement') || ''
    if (!AD_PLACEMENTS.includes(placement as AdPlacement)) {
      return NextResponse.json({ error: 'Invalid placement' }, { status: 400 })
    }

    const service = createServiceClient()
    const now = new Date().toISOString()
    const { data, error } = await service
      .from('advertisements')
      .select('id, title, image_url, ad_code, ad_network, destination_url, placement, priority')
      .eq('placement', placement)
      .eq('is_active', true)
      .or(`start_date.is.null,start_date.lte.${now}`)
      .or(`end_date.is.null,end_date.gte.${now}`)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(3) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data || [])
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
