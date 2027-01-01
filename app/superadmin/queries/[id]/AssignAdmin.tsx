'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Admin = { id: string; name: string }

export default function AssignAdmin({ queryId, currentAssigneeId, admins }: { queryId: string; currentAssigneeId: string | null; admins: Admin[] }) {
  const [value, setValue] = useState(currentAssigneeId || '')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const router = useRouter()

  async function assign() {
    setLoading(true); setMsg(null)
    try {
      const res = await fetch(`/api/admin/queries/${queryId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: value || null }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg(json.error || 'Failed'); return }
      setMsg('✅ Assignment saved')
      router.refresh()
    } catch (e: any) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  const inp: React.CSSProperties = { padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, outline: 'none', background: '#fff' }

  return (
    <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #e2e8f0', padding: '16px 20px', marginBottom: 20, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' as any }}>
      <span style={{ fontSize: 13, fontWeight: 700, color: '#374151' }}>👤 Assign to admin:</span>
      <select value={value} onChange={e => setValue(e.target.value)} style={{ ...inp, minWidth: 200 }} disabled={loading}>
        <option value="">— Unassigned —</option>
        {admins.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <button onClick={assign} disabled={loading}
        style={{ padding: '9px 18px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.7 : 1 }}>
        {loading ? 'Saving…' : 'Assign'}
      </button>
      {msg && <span style={{ fontSize: 12, color: msg.startsWith('✅') ? '#16a34a' : '#dc2626', fontWeight: 600 }}>{msg}</span>}
    </div>
  )
}
