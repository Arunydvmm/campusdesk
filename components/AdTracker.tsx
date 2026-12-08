'use client'
import { useEffect, useRef } from 'react'

export interface AdData {
  id: string
  title: string
  image_url: string | null
  ad_code?: string | null
  ad_network?: string | null
  destination_url: string
}

function track(id: string, type: 'impression' | 'click') {
  fetch('/api/ads/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, type }),
    keepalive: true,
  }).catch(() => {})
}

// Renders one image ad card: image linked to destination, impression on
// mount, click tracked. Used by the server-side AdSlot.
export function AdCard({ ad, maxWidth = 720 }: { ad: AdData; maxWidth?: number }) {
  const fired = useRef(false)

  useEffect(() => {
    if (fired.current) return
    fired.current = true
    track(ad.id, 'impression')
  }, [ad.id])

  return (
    <a
      href={ad.destination_url}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onClick={() => track(ad.id, 'click')}
      aria-label={ad.title}
      style={{ display: 'block', maxWidth, margin: '0 auto', borderRadius: 12, overflow: 'hidden', background: '#fff', border: '1px solid #e2e8f0' }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={ad.image_url!}
        alt={ad.title}
        width={1200}
        height={300}
        loading="lazy"
        style={{ width: '100%', height: 'auto', display: 'block' }}
      />
    </a>
  )
}

// Renders a third-party ad-network snippet (AdSense <ins>+script,
// Adsterra, PropellerAds, Media.net, etc.). innerHTML doesn't execute
// <script> tags, so we inject the markup then re-create each script
// element so the browser runs it.
export function AdCodeRenderer({ ad }: { ad: AdData }) {
  const ref = useRef<HTMLDivElement>(null)
  const fired = useRef(false)

  useEffect(() => {
    if (!ref.current || !ad.ad_code) return
    ref.current.innerHTML = ad.ad_code
    ref.current.querySelectorAll('script').forEach(old => {
      const s = document.createElement('script')
      Array.from(old.attributes).forEach(a => s.setAttribute(a.name, a.value))
      s.text = old.textContent || ''
      old.replaceWith(s)
    })
    if (!fired.current) {
      fired.current = true
      track(ad.id, 'impression')
    }
  }, [ad.ad_code, ad.id])

  return <div ref={ref} style={{ maxWidth: 728, margin: '0 auto', textAlign: 'center' }} />
}
