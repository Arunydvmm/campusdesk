'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AssignQueryInline({ queryId, currentAssigneeId, admins }: {
  queryId: string
  currentAssigneeId: string | null
  admins: { id: string; name: string }[]
}) {
  const [value, setValue] = useState(currentAssigneeId || '')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function assign(adminId: string) {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/queries/${queryId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: adminId || null }),
      })
      if (res.ok) router.refresh()
      else setValue(currentAssigneeId || '')
    } catch { setValue(currentAssigneeId || '') }
    finally { setLoading(false) }
  }

  return (
    <select
      value={value}
      disabled={loading}
      onChange={e => { setValue(e.target.value); assign(e.target.value) }}
      onClick={e => e.stopPropagation()}
      title="Assign to admin"
      style={{ padding: '5px 8px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 12, fontWeight: 600, color: value ? '#7c3aed' : '#94a3b8', background: '#fff', cursor: 'pointer', maxWidth: 150 }}
    >
      <option value="">🛠 Assign…</option>
      {admins.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
    </select>
  )
}
