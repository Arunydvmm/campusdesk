import { createServiceClient } from '@/lib/supabase/server'
import { AdCard, AdCodeRenderer, type AdData } from './AdTracker'
import type { AdPlacement } from '@/app/api/superadmin/ads/route'

// Server component: fetches the top active ad for a placement and renders it.
// Returns null when no ad is configured — safe to drop anywhere.
export async function AdSlot({
  placement,
  maxWidth = 720,
  className,
  style,
}: {
  placement: AdPlacement
  maxWidth?: number
  className?: string
  style?: React.CSSProperties
}) {
  try {
    const service: any = createServiceClient()
    const now = new Date().toISOString()
    const { data } = await service
      .from('advertisements')
      .select('id, title, image_url, ad_code, ad_network, destination_url, priority')
      .eq('placement', placement)
      .eq('is_active', true)
      .or(`start_date.is.null,start_date.lte.${now}`)
      .or(`end_date.is.null,end_date.gte.${now}`)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1) as any

    const ad = (data || [])[0] as AdData | undefined
    if (!ad) return null

    // Ad-network code ads (AdSense, Adsterra, …) render raw HTML/JS
    if (ad.ad_code) {
      return (
        <div className={className} style={style}>
          <AdCodeRenderer ad={ad} />
        </div>
      )
    }
    if (!ad.image_url) return null

    return (
      <div className={className} style={style}>
        <AdCard ad={ad} maxWidth={maxWidth} />
      </div>
    )
  } catch {
    return null
  }
}
