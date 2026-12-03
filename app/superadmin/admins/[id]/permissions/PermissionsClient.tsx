'use client'
import { useState } from 'react'
import Link from 'next/link'

interface Props { admin: any; activePerms: string[]; allPermissions: string[]; labels: Record<string, string>; grantedBy: string }

export default function PermissionsClient({ admin, activePerms, allPermissions, labels, grantedBy }: Props) {
  const [perms, setPerms] = useState<Set<string>>(new Set(activePerms))
  const [saving, setSaving] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)

  async function toggle(permission: string) {
    setSaving(permission); setMsg(null)
    const hasIt = perms.has(permission)
    const res = await fetch('/api/admin/permissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminId: admin.id, permission, action: hasIt ? 'revoke' : 'grant', grantedBy })
    })
    setSaving(null)
    if (res.ok) {
      const next = new Set(perms)
      hasIt ? next.delete(permission) : next.add(permission)
      setPerms(next)
      setMsg({ text: `${hasIt ? 'Revoked' : 'Granted'}: ${labels[permission as keyof typeof labels]}`, ok: !hasIt })
    } else {
      const j = await res.json()
      setMsg({ text: j.error || 'Failed', ok: false })
    }
  }

  const s = {
    page: { minHeight: '100vh', background: '#f8fafc', padding: '32px 24px' } as any,
    card: { background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.05)', marginBottom: 16 } as any,
    row: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid #f1f5f9' } as any,
    toggle: (on: boolean, loading: boolean) => ({
      width: 48, height: 26, borderRadius: 13,
      background: on ? 'linear-gradient(135deg,#2563eb,#4f46e5)' : '#e2e8f0',
      border: 'none', cursor: loading ? 'wait' : 'pointer',
      position: 'relative' as any, transition: 'background 0.3s',
      opacity: loading ? 0.5 : 1,
    }),
  }

  return (
    <div style={s.page}>
      <div style={{ maxWidth: 700, margin: '0 auto' }}>
        <Link href="/superadmin/admins" style={{ color: '#6366f1', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← All Admins</Link>

        <div style={{ marginTop: 24, marginBottom: 28 }}>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', margin: 0 }}>🔑 Permissions</h1>
          <p style={{ color: '#64748b', marginTop: 6 }}>
            <strong>{admin.full_name || admin.email}</strong> — {perms.size} permission{perms.size !== 1 ? 's' : ''} granted
            <span style={{ marginLeft: 12, padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: admin.is_active ? '#dcfce7' : '#fee2e2', color: admin.is_active ? '#16a34a' : '#dc2626' }}>
              {admin.is_active ? 'Active' : 'Inactive'}
            </span>
          </p>
        </div>

        {msg && (
          <div style={{ padding: '12px 16px', borderRadius: 10, marginBottom: 20, background: msg.ok ? '#eff6ff' : '#fef2f2', color: msg.ok ? '#2563eb' : '#dc2626', border: `1px solid ${msg.ok ? '#bfdbfe' : '#fecaca'}`, fontSize: 14 }}>
            {msg.ok ? '✅' : '❌'} {msg.text}
          </div>
        )}

        <div style={s.card}>
          {allPermissions.map((perm, i) => {
            const on = perms.has(perm)
            const isLoading = saving === perm
            return (
              <div key={perm} style={{ ...s.row, borderBottom: i === allPermissions.length - 1 ? 'none' : '1px solid #f1f5f9' }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{labels[perm as keyof typeof labels]}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{perm}</div>
                </div>
                <button onClick={() => toggle(perm)} disabled={isLoading} style={s.toggle(on, isLoading)} aria-label={on ? 'Revoke' : 'Grant'}>
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%', background: '#fff',
                    position: 'absolute', top: 3, left: on ? 25 : 3,
                    transition: 'left 0.3s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                  }} />
                </button>
              </div>
            )
          })}
        </div>

        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: 16, fontSize: 13, color: '#92400e' }}>
          ⚠️ Permissions take effect immediately. The admin must reload their browser to see changes.
        </div>
      </div>
    </div>
  )
}
