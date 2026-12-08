'use client'
import { useState, useEffect } from 'react'

export default function MaintenanceToggle() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    fetch('/api/superadmin/maintenance')
      .then(r => r.json())
      .then(d => { setEnabled(!!d.enabled); setMessage(d.message || '') })
      .catch(() => setEnabled(false))
  }, [])

  async function toggle() {
    const next = !enabled
    if (next && !confirm('Enable maintenance mode?\n\nAll public pages will show a maintenance screen. Admin & superadmin panels keep working.')) return
    setSaving(true); setMsg('')
    try {
      const res = await fetch('/api/superadmin/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: next, message }),
      })
      const j = await res.json()
      if (!res.ok) { setMsg(j.error || 'Failed'); return }
      setEnabled(next)
      setMsg(next ? '🚨 Maintenance mode ON — public site is down for visitors' : '✅ Maintenance mode OFF — site is live')
    } catch (e: any) {
      setMsg(e.message || 'Failed')
    } finally {
      setSaving(false)
    }
  }

  async function saveMessage() {
    setSaving(true); setMsg('')
    try {
      const res = await fetch('/api/superadmin/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !!enabled, message }),
      })
      const j = await res.json()
      setMsg(res.ok ? 'Message saved' : (j.error || 'Failed'))
    } catch (e: any) {
      setMsg(e.message || 'Failed')
    } finally {
      setSaving(false)
    }
  }

  if (enabled === null) return null

  return (
    <div style={{
      background: enabled ? '#fef2f2' : '#fff',
      border: `1.5px solid ${enabled ? '#fecaca' : '#e2e8f0'}`,
      borderRadius: 16, padding: '20px 24px', marginBottom: 32,
      boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16, color: enabled ? '#dc2626' : '#0f172a' }}>
            {enabled ? '🚨 MAINTENANCE MODE ACTIVE' : '🛠️ Maintenance Mode'}
          </div>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
            {enabled
              ? 'Visitors see a maintenance page. Admin & superadmin panels still work.'
              : 'Take the public site offline temporarily. Admin panels keep working.'}
          </div>
        </div>
        <button
          onClick={toggle}
          disabled={saving}
          style={{
            padding: '12px 28px', border: 'none', borderRadius: 10, cursor: saving ? 'wait' : 'pointer',
            fontWeight: 800, fontSize: 15,
            background: enabled ? '#16a34a' : '#dc2626',
            color: '#fff', opacity: saving ? 0.7 : 1,
          }}
        >
          {saving ? '…' : enabled ? '✅ Bring Site Live' : '🚨 Enable Maintenance'}
        </button>
      </div>

      <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Optional message shown on the maintenance page (e.g. expected downtime)"
          style={{ flex: 1, minWidth: 240, padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none' }}
        />
        <button
          onClick={saveMessage}
          disabled={saving}
          style={{ padding: '10px 20px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
        >
          Save Message
        </button>
      </div>
      {msg && <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: msg.startsWith('✅') ? '#16a34a' : msg.startsWith('🚨') ? '#dc2626' : '#64748b' }}>{msg}</div>}
    </div>
  )
}
