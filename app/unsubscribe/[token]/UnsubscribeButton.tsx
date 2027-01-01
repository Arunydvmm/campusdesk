'use client'
import { useState } from 'react'

export default function UnsubscribeButton({ token, email }: { token: string; email: string }) {
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')

  async function unsub() {
    setState('loading')
    try {
      const res = await fetch(`/api/unsubscribe?token=${token}`, { method: 'POST' })
      setState(res.ok ? 'done' : 'error')
    } catch { setState('error') }
  }

  if (state === 'done') {
    return (
      <div style={{ padding: '14px 20px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, color: '#15803d', fontWeight: 700, fontSize: 14 }}>
        ✅ You've been unsubscribed — no more bulk emails to {email}
      </div>
    )
  }

  return (
    <div>
      <button onClick={unsub} disabled={state === 'loading'}
        style={{ padding: '13px 32px', background: 'linear-gradient(135deg,#dc2626,#b91c1c)', color: '#fff', border: 'none', borderRadius: 11, fontWeight: 800, fontSize: 15, cursor: state === 'loading' ? 'wait' : 'pointer', opacity: state === 'loading' ? 0.7 : 1 }}>
        {state === 'loading' ? 'Unsubscribing…' : 'Unsubscribe me'}
      </button>
      {state === 'error' && <div style={{ marginTop: 10, fontSize: 13, color: '#dc2626', fontWeight: 600 }}>Something went wrong — please try again.</div>}
    </div>
  )
}
