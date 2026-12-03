'use client'
import { useState } from 'react'
import Link from 'next/link'

interface Props {
  admin: { id: string; full_name: string; email: string; is_active: boolean }
  activePerms: string[]
  allPermissions: string[]
  labels: Record<string, string>
  grantedBy: string
}

export default function PermissionsClient({ admin, activePerms, allPermissions, labels }: Props) {
  const [perms, setPerms] = useState<Set<string>>(new Set(activePerms))
  const [saving, setSaving] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)

  async function toggle(permission: string) {
    setSaving(permission)
    setMsg(null)
    const hasIt = perms.has(permission)
    try {
      const res = await fetch('/api/admin/permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: admin.id, permission, action: hasIt ? 'revoke' : 'grant' }),
      })
      const json = await res.json()
      if (res.ok) {
        const next = new Set(perms)
        hasIt ? next.delete(permission) : next.add(permission)
        setPerms(next)
        setMsg({ text: `${hasIt ? 'Revoked' : 'Granted'}: ${labels[permission] || permission}`, ok: !hasIt })
      } else {
        setMsg({ text: (json.error || 'Failed') + (json.hint ? '\n\nFix: ' + json.hint.slice(0,200) : ''), ok: false })
      }
    } catch (e: any) {
      setMsg({ text: 'Network error: ' + e.message, ok: false })
    } finally {
      setSaving(null)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px' }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>

        <Link href="/superadmin/admins"
          style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>
          ← All Admins
        </Link>

        <div style={{ marginTop: 24, marginBottom: 28 }}>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>🔑 Permissions</h1>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 15, color: '#475569', fontWeight: 600 }}>{admin.full_name || admin.email}</span>
            <span style={{
              padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
              background: admin.is_active ? '#dcfce7' : '#fee2e2',
              color: admin.is_active ? '#16a34a' : '#dc2626'
            }}>
              {admin.is_active ? '● Active' : '○ Inactive'}
            </span>
            <span style={{ fontSize: 13, color: '#94a3b8' }}>{perms.size} of {allPermissions.length} granted</span>
          </div>
        </div>

        {msg && (
          <div style={{
            padding: '12px 16px', borderRadius: 10, marginBottom: 20, fontSize: 14,
            background: msg.ok ? '#eff6ff' : '#fef2f2',
            color: msg.ok ? '#2563eb' : '#dc2626',
            border: `1px solid ${msg.ok ? '#bfdbfe' : '#fecaca'}`
          }}>
            {msg.ok ? '✅' : '❌'} {msg.text}
          </div>
        )}

        {/* Grant All / Revoke All */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <button onClick={() => allPermissions.forEach(p => !perms.has(p) && toggle(p))}
            style={{ padding: '8px 16px', background: '#eff6ff', color: '#3b82f6', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            Grant All
          </button>
          <button onClick={() => allPermissions.forEach(p => perms.has(p) && toggle(p))}
            style={{ padding: '8px 16px', background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            Revoke All
          </button>
        </div>

        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          {allPermissions.map((perm, i) => {
            const on = perms.has(perm)
            const isLoading = saving === perm
            return (
              <div key={perm} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: i < allPermissions.length - 1 ? '1px solid #f8fafc' : 'none',
                background: on ? '#fafeff' : '#fff',
                transition: 'background 0.2s'
              }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{labels[perm] || perm}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, fontFamily: 'monospace' }}>{perm}</div>
                </div>

                {/* Toggle switch */}
                <button
                  onClick={() => toggle(perm)}
                  disabled={isLoading}
                  aria-label={on ? `Revoke ${perm}` : `Grant ${perm}`}
                  style={{
                    width: 52, height: 28, borderRadius: 14, border: 'none', cursor: isLoading ? 'wait' : 'pointer',
                    background: on ? 'linear-gradient(135deg,#2563eb,#4f46e5)' : '#e2e8f0',
                    position: 'relative', transition: 'background 0.3s', opacity: isLoading ? 0.6 : 1,
                    flexShrink: 0
                  }}
                >
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%', background: '#fff',
                    position: 'absolute', top: 4,
                    left: on ? 28 : 4,
                    transition: 'left 0.25s cubic-bezier(0.4,0,0.2,1)',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.25)'
                  }} />
                </button>
              </div>
            )
          })}
        </div>

        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '14px 18px', marginTop: 20, fontSize: 13, color: '#92400e' }}>
          ⚠️ Changes take effect immediately. The admin must reload their page to see updated permissions.
        </div>
      </div>
    </div>
  )
}
