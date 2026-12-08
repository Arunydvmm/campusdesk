'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatDate, formatShortDateTime } from '@/lib/datetime'

interface Admin { id: string; email: string; full_name: string; is_active: boolean; created_at: string; last_login?: string | null; login_count?: number; failed_logins?: number; last_activity?: string | null }

const fmtDateTime = (d?: string | null) => formatShortDateTime(d)

const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
const lbl: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

// OUTSIDE parent — prevents remount on every keystroke
function CreateAdminModal({ form, setForm, onSubmit, onClose, loading }: {
  form: any; setForm: (f: any) => void
  onSubmit: () => void; onClose: () => void; loading: boolean
}) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 440, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginBottom: 24 }}>Create Admin Account</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={lbl}>Full Name</label>
            <input style={inp} placeholder="John Smith" value={form.full_name}
              onChange={e => setForm({ ...form, full_name: e.target.value })} autoFocus />
          </div>
          <div>
            <label style={lbl}>Email</label>
            <input style={inp} type="email" placeholder="admin@example.com" value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label style={lbl}>Password</label>
            <input style={inp} type="password" placeholder="Min. 8 characters" value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
          <button type="button" onClick={onClose}
            style={{ flex: 1, padding: 12, background: '#f1f5f9', color: '#374151', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>
            Cancel
          </button>
          <button type="button" onClick={onSubmit} disabled={loading || !form.email || !form.password}
            style={{ flex: 1, padding: 12, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, cursor: (loading || !form.email || !form.password) ? 'not-allowed' : 'pointer', opacity: (loading || !form.email || !form.password) ? 0.6 : 1 }}>
            {loading ? 'Creating…' : 'Create Admin'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AdminsClient({ admins: initialAdmins }: { admins: Admin[] }) {
  const [admins, setAdmins] = useState(initialAdmins)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', full_name: '' })
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [loading, setLoading] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    function handleResize() { setIsMobile(window.innerWidth < 768) }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  async function createAdmin() {
    setLoading(true); setMsg(null)
    const res = await fetch('/api/admin/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    const json = await res.json()
    setLoading(false)
    if (res.ok) {
      setMsg({ text: 'Admin created!', ok: true })
      setShowCreate(false)
      setForm({ email: '', password: '', full_name: '' })
      setAdmins([...admins, json.admin])
    } else {
      setMsg({ text: json.error || 'Failed', ok: false })
    }
  }

  async function toggleActive(id: string, current: boolean) {
    const res = await fetch('/api/admin/toggle-active', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adminId: id, isActive: !current }) })
    if (res.ok) setAdmins(admins.map(a => a.id === id ? { ...a, is_active: !current } : a))
  }

  async function deleteAdmin(admin: Admin) {
    const ok = window.confirm(`Delete admin "${admin.full_name || admin.email}"?\n\nTheir uploaded content will be transferred to your superadmin account and stay live on the website. Only their login is removed. This cannot be undone.`)
    if (!ok) return
    setLoading(true); setMsg(null)
    const res = await fetch('/api/admin/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adminId: admin.id }) })
    const json = await res.json().catch(() => ({}))
    setLoading(false)
    if (res.ok) {
      setMsg({ text: `Admin ${admin.email} deleted.`, ok: true })
      setAdmins(admins.filter(a => a.id !== admin.id))
    } else {
      setMsg({ text: json.error || 'Failed to delete admin', ok: false })
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {showCreate && (
        <CreateAdminModal
          form={form} setForm={setForm}
          onSubmit={createAdmin} onClose={() => setShowCreate(false)}
          loading={loading}
        />
      )}

      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <Link href="/superadmin" style={{ color: '#6366f1', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Super Admin Dashboard</Link>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '24px 0 20px', flexWrap: 'wrap' as any, gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 }}>👥 Admin Accounts</h1>
            <p style={{ color: '#64748b', marginTop: 4 }}>{admins.length} admin{admins.length !== 1 ? 's' : ''} registered</p>
          </div>
          <button onClick={() => { setShowCreate(true); setMsg(null) }}
            style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            + Create Admin
          </button>
        </div>

        {msg && (
          <div style={{ padding: '12px 16px', borderRadius: 10, marginBottom: 20, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}`, fontSize: 14 }}>
            {msg.ok ? '✅' : '❌'} {msg.text}
          </div>
        )}

        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          {!isMobile && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 0.8fr 1.2fr 0.7fr 1.2fr 1fr', gap: 10, padding: '12px 20px', background: '#f8fafc', fontWeight: 700, fontSize: 11, color: '#64748b', textTransform: 'uppercase' as any }}>
              <span>Name / Email</span><span>Status</span><span>Last Login</span><span>Logins</span><span>Last Activity</span><span>Actions</span>
            </div>
          )}

          {admins.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>No admins yet. Create one to get started.</div>
          )}

          {admins.map(admin => (
            isMobile ? (
              /* Mobile card layout */
              <div key={admin.id} style={{ padding: '16px 20px', borderTop: '1px solid #f1f5f9' }}>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{admin.full_name || 'Unnamed'}</div>
                  <div style={{ fontSize: 13, color: '#64748b' }}>{admin.email}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' as any, marginBottom: 12 }}>
                  <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: admin.is_active ? '#dcfce7' : '#fee2e2', color: admin.is_active ? '#16a34a' : '#dc2626' }}>
                    {admin.is_active ? '● Active' : '○ Inactive'}
                  </span>
                  <span style={{ fontSize: 12, color: '#94a3b8' }}>Joined {formatDate(admin.created_at)}</span>
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span>🕐 Last login: <b style={{ color: '#334155' }}>{fmtDateTime(admin.last_login)}</b>{admin.failed_logins ? ` · ⚠️ ${admin.failed_logins} failed` : ''}</span>
                  <span>📊 {admin.login_count || 0} logins · Last activity: <b style={{ color: '#334155' }}>{fmtDateTime(admin.last_activity)}</b></span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any }}>
                  <Link href={`/superadmin/admins/${admin.id}/permissions`}
                    style={{ padding: '8px 14px', background: '#eff6ff', color: '#3b82f6', borderRadius: 8, fontSize: 13, fontWeight: 700, textDecoration: 'none', flex: 1, textAlign: 'center' }}>
                    Permissions
                  </Link>
                  <button onClick={() => toggleActive(admin.id, admin.is_active)}
                    style={{ padding: '8px 14px', background: admin.is_active ? '#fef2f2' : '#f0fdf4', color: admin.is_active ? '#dc2626' : '#16a34a', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', flex: 1 }}>
                    {admin.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button onClick={() => deleteAdmin(admin)} disabled={loading}
                    style={{ padding: '8px 14px', background: '#fff', color: '#dc2626', border: '1.5px solid #fecaca', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', flex: 1 }}>
                    Delete
                  </button>
                </div>
              </div>
            ) : (
              /* Desktop table row */
              <div key={admin.id} style={{ display: 'grid', gridTemplateColumns: '1.8fr 0.8fr 1.2fr 0.7fr 1.2fr 1fr', gap: 10, padding: '14px 20px', borderTop: '1px solid #f1f5f9', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{admin.full_name || 'Unnamed'}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{admin.email}</div>
                </div>
                <div>
                  <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: admin.is_active ? '#dcfce7' : '#fee2e2', color: admin.is_active ? '#16a34a' : '#dc2626' }}>
                    {admin.is_active ? '● Active' : '○ Inactive'}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#475569' }}>
                  {fmtDateTime(admin.last_login)}
                  {admin.failed_logins ? <div style={{ fontSize: 11, color: '#dc2626' }}>⚠️ {admin.failed_logins} failed</div> : null}
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>{admin.login_count || 0}</div>
                <div style={{ fontSize: 12, color: '#475569' }}>{fmtDateTime(admin.last_activity)}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any }}>
                  <Link href={`/superadmin/admins/${admin.id}/permissions`}
                    style={{ padding: '6px 12px', background: '#eff6ff', color: '#3b82f6', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                    Permissions
                  </Link>
                  <button onClick={() => toggleActive(admin.id, admin.is_active)}
                    style={{ padding: '6px 12px', background: admin.is_active ? '#fef2f2' : '#f0fdf4', color: admin.is_active ? '#dc2626' : '#16a34a', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                    {admin.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button onClick={() => deleteAdmin(admin)} disabled={loading} title="Permanently delete this admin"
                    style={{ padding: '6px 12px', background: '#fff', color: '#dc2626', border: '1.5px solid #fecaca', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                    Delete
                  </button>
                </div>
              </div>
            )
          ))}
        </div>
      </div>
    </div>
  )
}
