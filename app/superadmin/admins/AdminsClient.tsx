'use client'
import { useState } from 'react'
import Link from 'next/link'

interface Admin { id: string; email: string; full_name: string; is_active: boolean; created_at: string }

export default function AdminsClient({ admins: initialAdmins }: { admins: Admin[] }) {
  const [admins, setAdmins] = useState(initialAdmins)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', full_name: '' })
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [loading, setLoading] = useState(false)

  async function createAdmin() {
    setLoading(true); setMsg(null)
    const res = await fetch('/api/admin/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    const json = await res.json()
    setLoading(false)
    if (res.ok) { setMsg({ text: 'Admin created!', ok: true }); setShowCreate(false); setForm({ email: '', password: '', full_name: '' }); setAdmins([...admins, json.admin]) }
    else setMsg({ text: json.error || 'Failed', ok: false })
  }

  async function toggleActive(id: string, current: boolean) {
    const res = await fetch('/api/admin/toggle-active', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adminId: id, isActive: !current }) })
    if (res.ok) setAdmins(admins.map(a => a.id === id ? { ...a, is_active: !current } : a))
  }

  const s = {
    page: { minHeight: '100vh', background: '#f8fafc', padding: '32px 24px' } as any,
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, flexWrap: 'wrap' as any, gap: 16 },
    title: { fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 },
    btn: (bg: string) => ({ padding: '10px 20px', background: bg, color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'pointer' }),
    card: { background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' } as any,
    row: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #f1f5f9', flexWrap: 'wrap' as any, gap: 12 },
    input: { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box' as any },
    modal: { position: 'fixed' as any, inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
    modalBox: { background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 440, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' },
  }

  return (
    <div style={s.page}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        {/* Back link */}
        <Link href="/superadmin" style={{ color: '#6366f1', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Super Admin Dashboard</Link>

        <div style={s.header}>
          <div>
            <h1 style={s.title}>👥 Admin Accounts</h1>
            <p style={{ color: '#64748b', marginTop: 4 }}>{admins.length} admin{admins.length !== 1 ? 's' : ''} registered</p>
          </div>
          <button style={s.btn('linear-gradient(135deg,#2563eb,#4f46e5)')} onClick={() => setShowCreate(true)}>+ Create Admin</button>
        </div>

        {msg && (
          <div style={{ padding: '12px 16px', borderRadius: 10, marginBottom: 20, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}`, fontSize: 14 }}>
            {msg.ok ? '✅' : '❌'} {msg.text}
          </div>
        )}

        <div style={s.card}>
          {/* Table header */}
          <div style={{ ...s.row, background: '#f8fafc', fontWeight: 700, fontSize: 13, color: '#64748b' }}>
            <span style={{ flex: 2 }}>Name / Email</span>
            <span style={{ flex: 1 }}>Status</span>
            <span style={{ flex: 1 }}>Created</span>
            <span style={{ flex: 1 }}>Actions</span>
          </div>

          {admins.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
              No admins yet. Create one to get started.
            </div>
          )}

          {admins.map(admin => (
            <div key={admin.id} style={s.row}>
              <div style={{ flex: 2 }}>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{admin.full_name || 'Unnamed'}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>{admin.email}</div>
              </div>
              <div style={{ flex: 1 }}>
                <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: admin.is_active ? '#dcfce7' : '#fee2e2', color: admin.is_active ? '#16a34a' : '#dc2626' }}>
                  {admin.is_active ? '● Active' : '○ Inactive'}
                </span>
              </div>
              <div style={{ flex: 1, fontSize: 13, color: '#64748b' }}>
                {new Date(admin.created_at).toLocaleDateString()}
              </div>
              <div style={{ flex: 1, display: 'flex', gap: 8, flexWrap: 'wrap' as any }}>
                <Link href={`/superadmin/admins/${admin.id}/permissions`}
                  style={{ padding: '6px 12px', background: '#eff6ff', color: '#3b82f6', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                  Permissions
                </Link>
                <button onClick={() => toggleActive(admin.id, admin.is_active)}
                  style={{ padding: '6px 12px', background: admin.is_active ? '#fef2f2' : '#f0fdf4', color: admin.is_active ? '#dc2626' : '#16a34a', border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                  {admin.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Admin Modal */}
      {showCreate && (
        <div style={s.modal} onClick={e => e.target === e.currentTarget && setShowCreate(false)}>
          <div style={s.modalBox}>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginBottom: 24 }}>Create Admin Account</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>Full Name</label>
                <input style={s.input} placeholder="John Smith" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>Email</label>
                <input style={s.input} type="email" placeholder="admin@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>Password</label>
                <input style={s.input} type="password" placeholder="Min. 8 characters" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <button onClick={() => setShowCreate(false)} style={{ flex: 1, padding: 12, background: '#f1f5f9', color: '#374151', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
              <button onClick={createAdmin} disabled={loading || !form.email || !form.password} style={{ flex: 1, padding: 12, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: (loading || !form.email || !form.password) ? 0.6 : 1 }}>
                {loading ? 'Creating…' : 'Create Admin'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
