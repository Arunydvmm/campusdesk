'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function ApprovalForm({ approvalId, resourceId }: { approvalId: string; resourceId: string }) {
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState<'approve' | 'reject' | null>(null)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const router = useRouter()

  async function act(action: 'approve' | 'reject') {
    setLoading(action)
    setMsg(null)
    try {
      const res = await fetch('/api/approvals/' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvalId, resourceId, notes }),
      })
      const json = await res.json()
      if (res.ok) {
        setMsg({ text: `✅ Resource ${action === 'approve' ? 'approved and published' : 'rejected'}`, ok: true })
        setTimeout(() => router.push('/superadmin/approvals'), 1500)
      } else {
        setMsg({ text: json.error || 'Failed', ok: false })
      }
    } catch (e: any) {
      setMsg({ text: e.message, ok: false })
    } finally {
      setLoading(null)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {msg && (
        <div style={{ padding: '12px 16px', borderRadius: 10, fontSize: 14, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>
          {msg.text}
        </div>
      )}
      <div>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
          Notes (optional)
        </label>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          rows={3}
          placeholder="Add feedback for the admin..."
          style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box' as any, resize: 'vertical' as any }}
        />
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <button
          type="button"
          onClick={() => act('approve')}
          disabled={loading !== null}
          style={{ flex: 1, padding: '12px', background: loading === 'approve' ? '#94a3b8' : 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer' }}
        >
          {loading === 'approve' ? '⏳ Approving…' : '✅ Approve & Publish'}
        </button>
        <button
          type="button"
          onClick={() => act('reject')}
          disabled={loading !== null}
          style={{ flex: 1, padding: '12px', background: loading === 'reject' ? '#94a3b8' : '#fef2f2', color: '#dc2626', fontWeight: 700, fontSize: 15, border: '1.5px solid #fecaca', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer' }}
        >
          {loading === 'reject' ? '⏳ Rejecting…' : '❌ Reject'}
        </button>
      </div>
    </div>
  )
}
