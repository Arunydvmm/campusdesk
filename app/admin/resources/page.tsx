export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import ResourceList from './ResourceList'

export default async function AdminResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const profile = await getUserProfile() as any
  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/admin-login" style={{ color: '#3b82f6' }}>Sign in →</a></div>
  }

  const { status: statusFilter } = await searchParams

  let resources: any[] = []
  try {
    const service = createServiceClient()
    // ALWAYS filter by this admin's uploads — no admin sees another admin's content
    const { data, error } = await service
      .from('resources')
      .select('id, title, status, created_at, file_url, storage_backend, subjects(name), resource_types(name)')
      .eq('uploaded_by', profile.id)
      .order('created_at', { ascending: false }) as any
    if (error) {
      console.error('[admin/resources] select failed, retrying plain:', error.message)
      const { data: plain } = await service
        .from('resources')
        .select('id, title, status, created_at, file_url')
        .eq('uploaded_by', profile.id)
        .order('created_at', { ascending: false }) as any
      resources = plain || []
    } else {
      resources = data || []
    }
  } catch {}

  const tabs = [
    { label: 'All', value: 'all' },
    { label: 'Pending', value: 'pending' },
    { label: 'Approved', value: 'approved' },
    { label: 'Rejected', value: 'rejected' },
  ]

  const activeTab = statusFilter || 'all'

  const tabCount = (val: string) => val === 'all'
    ? resources.length
    : resources.filter(r => r.status === val).length

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/admin" style={{ color: '#3b82f6', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '24px 0 24px', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>📚 My Resources</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>{resources.length} total</p>
        </div>
        <Link href="/admin/resources/upload" style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
          + Upload Resource
        </Link>
      </div>

      {/* Status filter tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: '#f1f5f9', borderRadius: 10, padding: 4, width: 'fit-content' }}>
        {tabs.map(tab => (
          <Link
            key={tab.value}
            href={tab.value === 'all' ? '/admin/resources' : `/admin/resources?status=${tab.value}`}
            style={{
              padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: 'none',
              background: activeTab === tab.value ? '#fff' : 'transparent',
              color: activeTab === tab.value ? '#2563eb' : '#64748b',
              boxShadow: activeTab === tab.value ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            {tab.label}
            <span style={{ marginLeft: 6, padding: '1px 7px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: activeTab === tab.value ? '#dbeafe' : '#e2e8f0', color: activeTab === tab.value ? '#2563eb' : '#64748b' }}>
              {tabCount(tab.value)}
            </span>
          </Link>
        ))}
      </div>

      <ResourceList resources={resources} statusFilter={activeTab} />
    </div>
  )
}
