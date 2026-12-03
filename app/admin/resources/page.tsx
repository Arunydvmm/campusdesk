export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'

export default async function AdminResourcesPage() {
  const profile = await getUserProfile() as any
  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/admin-login" style={{ color: '#3b82f6' }}>Sign in →</a></div>
  }

  let resources: any[] = []
  try {
    const service = createServiceClient()
    let q = service
      .from('resources')
      .select('id, title, status, created_at, subjects(name), resource_types(name)')
      .order('created_at', { ascending: false }) as any
    if (profile.role === 'admin') q = q.eq('uploaded_by', profile.id)
    const { data } = await q
    resources = data || []
  } catch {}

  const statusStyle = (s: string) => ({
    padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
    background: s === 'approved' ? '#dcfce7' : s === 'pending' ? '#fef9c3' : s === 'rejected' ? '#fee2e2' : '#f1f5f9',
    color:      s === 'approved' ? '#16a34a' : s === 'pending' ? '#ca8a04' : s === 'rejected' ? '#dc2626' : '#64748b',
  } as any)

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/admin" style={{ color: '#3b82f6', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '24px 0 32px', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>📚 My Resources</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>{resources.length} total</p>
        </div>
        <Link href="/admin/resources/upload" style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
          + Upload Resource
        </Link>
      </div>
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 100px', gap: 12, padding: '14px 20px', background: '#f8fafc', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' as any }}>
          <span>Title</span><span>Subject</span><span>Date</span><span>Status</span>
        </div>
        {resources.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📂</div>
            <div style={{ fontWeight: 600 }}>No resources yet</div>
            <Link href="/admin/resources/upload" style={{ display: 'inline-block', marginTop: 16, padding: '10px 24px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
              Upload First Resource
            </Link>
          </div>
        ) : resources.map((r) => (
          <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 100px', gap: 12, padding: '14px 20px', borderTop: '1px solid #f1f5f9', alignItems: 'center' }}>
            <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14 }}>{r.title}</div>
            <div style={{ fontSize: 13, color: '#64748b' }}>{(r.subjects as any)?.name || '—'}</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>{new Date(r.created_at).toLocaleDateString('en-IN')}</div>
            <div><span style={statusStyle(r.status)}>{r.status}</span></div>
          </div>
        ))}
      </div>
    </div>
  )
}
