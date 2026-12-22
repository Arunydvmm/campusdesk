'use client'

import { useEffect } from 'react'

// Counts a resource view once per browser tab session.
// Replaces the old server-side increment that fired on every render
// (SSR double-renders, prefetches and crawlers inflated view_count).
export default function ResourceViewTracker({ resourceId }: { resourceId: string }) {
  useEffect(() => {
    if (!resourceId) return
    const key = `rv_${resourceId}`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch {}
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(`/api/resources/${resourceId}/view`, new Blob([], { type: 'application/json' }))
      } else {
        fetch(`/api/resources/${resourceId}/view`, { method: 'POST', keepalive: true }).catch(() => {})
      }
    } catch {}
  }, [resourceId])
  return null
}
