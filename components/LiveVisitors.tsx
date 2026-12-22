'use client'

import { useEffect, useState } from 'react'
import { countryFlag } from '@/lib/geo'

interface Visitor {
  session_id: string
  path: string
  referrer: string | null
  seconds_ago: number
  name: string | null
  email: string | null
  logged_in: boolean
  device: 'mobile' | 'desktop'
  country: string | null
  city: string | null
}

function timeAgo(sec: number) {
  if (sec < 5) return 'just now'
  if (sec < 60) return `${sec}s ago`
  return `${Math.floor(sec / 60)}m ago`
}

export default function LiveVisitors() {
  const [visitors, setVisitors] = useState<Visitor[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    async function poll() {
      try {
        const r = await fetch('/api/presence', { cache: 'no-store' })
        const j = await r.json()
        if (!alive) return
        if (r.ok) { setVisitors(j.visitors || []); setError('') }
        else setError(j.error || 'Failed to load')
      } catch {
        if (alive) setError('Failed to load')
      }
    }
    poll()
    const t = setInterval(poll, 10_000)
    return () => { alive = false; clearInterval(t) }
  }, [])

  const count = visitors?.length ?? 0

  return (
    <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: '20px 22px', marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{
            width: 10, height: 10, borderRadius: '50%', background: count > 0 ? '#22c55e' : '#cbd5e1',
            boxShadow: count > 0 ? '0 0 0 0 rgba(34,197,94,0.5)' : 'none',
            animation: count > 0 ? 'livePulse 1.6s infinite' : 'none', display: 'inline-block',
          }} />
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
            Live Visitors
          </h2>
          <span style={{
            fontSize: 12, fontWeight: 800, padding: '3px 10px', borderRadius: 20,
            background: count > 0 ? '#dcfce7' : '#f1f5f9', color: count > 0 ? '#15803d' : '#64748b',
          }}>
            {visitors === null ? '…' : `${count} online`}
          </span>
        </div>
        <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>auto-refreshes every 10s</span>
      </div>
      <style>{`@keyframes livePulse{0%{box-shadow:0 0 0 0 rgba(34,197,94,.5)}70%{box-shadow:0 0 0 8px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}`}</style>

      {error && <div style={{ fontSize: 13, color: '#dc2626', padding: '8px 0' }}>{error}</div>}

      {!error && visitors !== null && visitors.length === 0 && (
        <div style={{ fontSize: 13, color: '#94a3b8', padding: '10px 0' }}>
          No visitors right now — anyone browsing the public site appears here within ~30 seconds.
        </div>
      )}

      {visitors && visitors.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: '#94a3b8', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '6px 8px' }}>Visitor</th>
                <th style={{ padding: '6px 8px' }}>Current page</th>
                <th style={{ padding: '6px 8px' }}>Device</th>
                <th style={{ padding: '6px 8px' }}>Last seen</th>
              </tr>
            </thead>
            <tbody>
              {visitors.map(v => (
                <tr key={v.session_id} style={{ borderTop: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '8px' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>
                      {v.name || v.email || 'Guest'}
                    </div>
                    {v.email && v.name && <div style={{ fontSize: 11, color: '#94a3b8' }}>{v.email}</div>}
                    {(v.country || v.city) && (
                      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                        {countryFlag(v.country)} {v.city ? `${v.city}, ` : ''}{v.country || ''}
                      </div>
                    )}
                    {v.logged_in && <div style={{ fontSize: 10, fontWeight: 700, color: '#7c3aed' }}>● logged in</div>}
                  </td>
                  <td style={{ padding: '8px' }}>
                    <code style={{ fontSize: 12, background: '#f8fafc', padding: '3px 8px', borderRadius: 6, color: '#334155' }}>{v.path}</code>
                  </td>
                  <td style={{ padding: '8px', color: '#64748b', fontSize: 12 }}>{v.device === 'mobile' ? '📱' : '💻'} {v.device}</td>
                  <td style={{ padding: '8px' }}>
                    <span style={{
                      fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 10,
                      background: v.seconds_ago < 35 ? '#dcfce7' : '#fef9c3',
                      color: v.seconds_ago < 35 ? '#15803d' : '#a16207',
                    }}>{timeAgo(v.seconds_ago)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
