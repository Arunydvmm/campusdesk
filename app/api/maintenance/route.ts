export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

// Public maintenance flag — lets client widgets (chatbot etc.) hide
// themselves while proxy.ts rewrites public pages to /maintenance.
let cache: { enabled: boolean; at: number } | null = null
const TTL_MS = 20_000

export async function GET() {
  try {
    if (cache && Date.now() - cache.at < TTL_MS) {
      return NextResponse.json({ enabled: cache.enabled })
    }
    const service = createServiceClient() as any
    const { data } = await service
      .from('cms_content')
      .select('content')
      .eq('page_type', 'system')
      .eq('section_key', 'maintenance')
      .maybeSingle()
    let enabled = false
    try { enabled = !!JSON.parse(data?.content || '{}')?.enabled } catch {}
    cache = { enabled, at: Date.now() }
    return NextResponse.json({ enabled })
  } catch {
    return NextResponse.json({ enabled: false })
  }
}
