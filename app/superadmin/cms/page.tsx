export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'

export default async function CMSPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in as Super Admin</a></div>
  }

  let pages: any[] = []
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('cms_content')
      .select('id, page_type, section_key, title, is_published, updated_at')
      .order('updated_at', { ascending: false }) as any
    pages = data || []
  } catch {}

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📝 CMS</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Manage website content</p>
      </div>

      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        {pages.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📝</div>
            <div style={{ fontWeight: 600 }}>No CMS content yet</div>
            <div style={{ fontSize: 14, marginTop: 4 }}>Add content via Supabase table editor</div>
          </div>
        ) : pages.map((p, i) => (
          <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', borderTop: i === 0 ? 'none' : '1px solid #f1f5f9', gap: 12, flexWrap: 'wrap' as any }}>
            <div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{p.title || p.section_key}</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{p.page_type} · {p.section_key}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: p.is_published ? '#dcfce7' : '#fef9c3', color: p.is_published ? '#16a34a' : '#ca8a04' }}>
                {p.is_published ? 'Published' : 'Draft'}
              </span>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>{new Date(p.updated_at).toLocaleDateString('en-IN')}</span>
              <Link href={'/superadmin/cms/' + p.id} style={{ padding: '6px 14px', background: '#eff6ff', color: '#3b82f6', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                Edit
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
