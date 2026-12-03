'use client'
import { useState, useCallback } from 'react'
import Link from 'next/link'

interface Props {
  admin: { id: string; full_name: string; email: string; is_active: boolean }
  activePerms: string[]
  allPermissions: string[]
  labels: Record<string, string>
  grantedBy: string
  tableExists: boolean
}

export default function PermissionsClient({ admin, activePerms, allPermissions, labels, tableExists }: Props) {
  const [perms, setPerms] = useState<Set<string>>(new Set(activePerms))
  const [saving, setSaving] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)

  const toggle = useCallback(async (e: React.MouseEvent, permission: string) => {
    // Critical: prevent any default browser behavior
    e.preventDefault()
    e.stopPropagation()

    if (saving) return
    setSaving(permission)
    setMsg(null)

    const hasIt = perms.has(permission)

    try {
      const res = await fetch('/api/admin/permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminId: admin.id,
          permission,
          action: hasIt ? 'revoke' : 'grant'
        }),
      })

      const json = await res.json()

      if (res.ok) {
        setPerms(prev => {
          const next = new Set(prev)
          hasIt ? next.delete(permission) : next.add(permission)
          return next
        })
        setMsg({ text: `${hasIt ? 'Revoked' : 'Granted'}: ${labels[permission] || permission}`, ok: !hasIt })
      } else {
        setMsg({ text: json.error || 'Failed', ok: false })
      }
    } catch (err: any) {
      setMsg({ text: 'Network error: ' + err.message, ok: false })
    } finally {
      setSaving(null)
    }
  }, [perms, saving, admin.id, labels])

  const grantAll = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    allPermissions.filter(p => !perms.has(p)).forEach(p => {
      // Fire sequentially
      setTimeout(() => {
        const btn = document.querySelector(`[data-perm="${p}"]`) as HTMLButtonElement
        btn?.click()
      }, 0)
    })
  }, [perms, allPermissions])

  const revokeAll = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    allPermissions.filter(p => perms.has(p)).forEach(p => {
      setTimeout(() => {
        const btn = document.querySelector(`[data-perm="${p}"]`) as HTMLButtonElement
        btn?.click()
      }, 0)
    })
  }, [perms, allPermissions])

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>

        <Link href="/superadmin/admins"
          style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>
          ← All Admins
        </Link>

        <div style={{ marginTop: 24, marginBottom: 24 }}>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>🔑 Permissions</h1>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' as any }}>
            <span style={{ fontSize: 15, color: '#475569', fontWeight: 600 }}>
              {admin.full_name || admin.email}
            </span>
            <span style={{
              padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
              background: admin.is_active ? '#dcfce7' : '#fee2e2',
              color: admin.is_active ? '#16a34a' : '#dc2626'
            }}>
              {admin.is_active ? '● Active' : '○ Inactive'}
            </span>
            <span style={{ fontSize: 13, color: '#94a3b8' }}>
              {perms.size}/{allPermissions.length} granted
            </span>
          </div>
        </div>

        {!tableExists && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 16, marginBottom: 20, fontSize: 14, color: '#dc2626' }}>
            ⚠️ The <code>admin_permissions</code> table does not exist yet.<br />
            Run this in <strong>Supabase SQL Editor</strong>:<br />
            <code style={{ display: 'block', marginTop: 8, padding: 8, background: '#fff', borderRadius: 6, fontSize: 12, whiteSpace: 'pre-wrap' as any }}>
{`CREATE TABLE IF NOT EXISTS admin_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  permission TEXT NOT NULL,
  granted_by UUID REFERENCES profiles(id),
  granted_at TIMESTAMPTZ DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  UNIQUE(admin_id, permission)
);
GRANT ALL ON admin_permissions TO service_role, authenticated;`}
            </code>
          </div>
        )}

        {msg && (
          <div style={{
            padding: '12px 16px', borderRadius: 10, marginBottom: 20, fontSize: 14,
            background: msg.ok ? '#f0fdf4' : '#fef2f2',
            color: msg.ok ? '#16a34a' : '#dc2626',
            border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}`
          }}>
            {msg.ok ? '✅' : '❌'} {msg.text}
          </div>
        )}

        {/* Grant/Revoke all buttons */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <button type="button" onClick={grantAll}
            style={{ padding: '8px 16px', background: '#eff6ff', color: '#3b82f6', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            ✅ Grant All
          </button>
          <button type="button" onClick={revokeAll}
            style={{ padding: '8px 16px', background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            ❌ Revoke All
          </button>
        </div>

        {/* Permission rows */}
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          {allPermissions.map((perm, i) => {
            const on = perms.has(perm)
            const isLoading = saving === perm

            return (
              <div key={perm} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: i < allPermissions.length - 1 ? '1px solid #f8fafc' : 'none',
                background: on ? '#f8fdff' : '#fff',
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>
                    {labels[perm] || perm}
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{perm}</div>
                </div>

                {/* Toggle — type="button" is CRITICAL to prevent form submit */}
                <button
                  type="button"
                  data-perm={perm}
                  onClick={(e) => toggle(e, perm)}
                  disabled={isLoading}
                  style={{
                    width: 52, height: 28, borderRadius: 14,
                    border: 'none',
                    cursor: isLoading ? 'wait' : 'pointer',
                    background: on ? '#2563eb' : '#e2e8f0',
                    position: 'relative',
                    flexShrink: 0,
                    opacity: isLoading ? 0.5 : 1,
                    transition: 'background 0.25s',
                  }}
                >
                  <span style={{
                    display: 'block',
                    width: 20, height: 20,
                    borderRadius: '50%',
                    background: '#fff',
                    position: 'absolute',
                    top: 4,
                    left: on ? 28 : 4,
                    transition: 'left 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                  }} />
                </button>
              </div>
            )
          })}
        </div>

        <p style={{ marginTop: 16, fontSize: 13, color: '#94a3b8', textAlign: 'center' as any }}>
          Changes are saved instantly. Admin must refresh their page to see new permissions.
        </p>
      </div>
    </div>
  )
}
