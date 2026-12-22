'use client'

import { useEffect, useState } from 'react'

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(b64)
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}

export default function PushOptIn() {
  const [state, setState] = useState<'hidden' | 'prompt' | 'subscribing' | 'done'>('hidden')

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return
    if (localStorage.getItem('push-dismissed') === '1') return

    ;(async () => {
      try {
        const cfg = await fetch('/api/push/subscribe').then(r => r.json())
        if (!cfg?.configured || !cfg?.publicKey) return
        if (Notification.permission === 'denied') return

        const reg = await navigator.serviceWorker.register('/sw.js')
        const sub = await reg.pushManager.getSubscription()
        if (sub) { setState('done'); return }
        setState('prompt')
      } catch {}
    })()
  }, [])

  async function enable() {
    setState('subscribing')
    try {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') { setState('hidden'); return }

      const cfg = await fetch('/api/push/subscribe').then(r => r.json())
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(cfg.publicKey) as BufferSource,
      })
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub.toJSON()),
      })
      setState('done')
    } catch {
      setState('hidden')
    }
  }

  function dismiss() {
    localStorage.setItem('push-dismissed', '1')
    setState('hidden')
  }

  if (state === 'hidden' || state === 'done' || state === 'subscribing') return null

  return (
    <div style={{
      position: 'fixed', bottom: 16, right: 16, zIndex: 60,
      width: 'min(340px, calc(100vw - 32px))',
      background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16,
      boxShadow: '0 12px 40px rgba(15,23,42,0.15)', padding: '14px 16px',
      display: 'flex', gap: 12, alignItems: 'flex-start',
    }}>
      <div style={{ fontSize: 26, lineHeight: 1, flexShrink: 0 }}>🔔</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a', marginBottom: 3 }}>
          Get AKTU updates
        </div>
        <div style={{ fontSize: 12.5, color: '#64748b', lineHeight: 1.45, marginBottom: 10 }}>
          Notifications for new notices, exam dates & results — even when this site is closed.
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={enable}
            style={{ flex: 1, padding: '8px 12px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 12.5, cursor: 'pointer' }}>
            Enable alerts
          </button>
          <button onClick={dismiss}
            style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', color: '#64748b', fontSize: 12, cursor: 'pointer' }}>
            Not now
          </button>
        </div>
      </div>
      <button onClick={dismiss} aria-label="Dismiss"
        style={{ position: 'absolute', top: 8, right: 10, border: 'none', background: 'none', color: '#94a3b8', fontSize: 14, cursor: 'pointer', padding: 2 }}>
        ✕
      </button>
    </div>
  )
}
