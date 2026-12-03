export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'

export default async function UniversitiesPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in as Super Admin</a></div>
  }

  let universities: any[] = []
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('universities')
      .select('id, name, short_name, description, website_url, is_active')
      .order('name') as any
    universities = data || []
  } catch {}

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '24px 0 32px', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>🏫 Universities</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>{universities.length} universities</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
        {universities.map(u => (
          <div key={u.id} style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>{u.short_name || u.name}</div>
                <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>{u.name}</div>
              </div>
              <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: u.is_active ? '#dcfce7' : '#fee2e2', color: u.is_active ? '#16a34a' : '#dc2626' }}>
                {u.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            {u.description && <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 12px', lineHeight: 1.5 }}>{u.description}</p>}
            {u.website_url && (
              <a href={u.website_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: '#3b82f6', textDecoration: 'none' }}>🌐 {u.website_url}</a>
            )}
          </div>
        ))}
        {universities.length === 0 && (
          <div style={{ gridColumn: '1/-1', padding: 48, textAlign: 'center', color: '#94a3b8', background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9' }}>
            No universities found. Add seed data via Supabase.
          </div>
        )}
      </div>
    </div>
  )
}
