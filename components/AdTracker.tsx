'use client'
import { useEffect, useRef } from 'react'

export interface AdData {
  id: string
  title: string
  image_url: string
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

// Renders one ad card: image linked to destination, impression on mount,
// click tracked. Used by the server-side AdSlot.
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
        src={ad.image_url}
        alt={ad.title}
        loading="lazy"
        style={{ width: '100%', height: 'auto', display: 'block' }}
      />
    </a>
  )
}
