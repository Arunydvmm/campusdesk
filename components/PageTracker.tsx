'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

const SKIP = ['/admin', '/superadmin', '/student', '/sign-in', '/sign-up', '/api']

function getSessionId(): string {
  try {
    let id = sessionStorage.getItem('cd_sid')
    if (!id) {
      id = crypto.randomUUID()
      sessionStorage.setItem('cd_sid', id)
    }
    return id
  } catch {
    return ''
  }
}

export default function PageTracker() {
  const pathname = usePathname()
  const lastPath = useRef<string>('')

  useEffect(() => {
    if (!pathname || pathname === lastPath.current) return
    if (SKIP.some(p => pathname.startsWith(p))) return
    lastPath.current = pathname

    const payload = JSON.stringify({
      path: pathname,
      referrer: document.referrer || null,
      session_id: getSessionId(),
    })

    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/track', new Blob([payload], { type: 'application/json' }))
      } else {
        fetch('/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {})
      }
    } catch {}

    // Presence heartbeat — marks this session "online" for live visitor tracking
    const beat = () => {
      try {
        fetch('/api/presence', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: getSessionId(),
            path: pathname,
            referrer: document.referrer || null,
          }),
          keepalive: true,
        }).catch(() => {})
      } catch {}
    }
    beat()
    const timer = setInterval(beat, 30_000)
    return () => clearInterval(timer)
  }, [pathname])

  return null
}
