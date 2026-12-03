export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import SubmissionsClient from './SubmissionsClient'

export default async function SubmissionsPage() {
  const profile = await getUserProfile() as any
  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    return (
      <div style={{ padding: 40, textAlign: 'center', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
        <h2 style={{ color: '#0f172a' }}>Admin access required</h2>
        <a href="/admin-login" style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>Sign in →</a>
      </div>
    )
  }

  let resources: any[] = []
  try {
    const service = createServiceClient()

    // Fetch resources uploaded by this admin with reviewer_notes from approvals if available
    const { data: resourcesData } = await service
      .from('resources')
      .select('id, title, status, created_at, year, subjects(name), resource_types(name)')
      .eq('uploaded_by', profile.id)
      .order('created_at', { ascending: false }) as any

    resources = resourcesData || []

    // Try to fetch reviewer_notes from approvals table
    if (resources.length > 0) {
      try {
        const resourceIds = resources.map((r: any) => r.id)
        const { data: approvalsData } = await service
          .from('approvals')
          .select('entity_id, reviewer_notes, reviewed_at')
          .in('entity_id', resourceIds)
          .order('reviewed_at', { ascending: false }) as any

        if (approvalsData && approvalsData.length > 0) {
          // Map latest reviewer_notes per entity_id
          const notesMap: Record<string, string> = {}
          for (const a of approvalsData) {
            if (a.entity_id && a.reviewer_notes && !notesMap[a.entity_id]) {
              notesMap[a.entity_id] = a.reviewer_notes
            }
          }
          resources = resources.map((r: any) => ({
            ...r,
            reviewer_notes: notesMap[r.id] || null,
          }))
        }
      } catch {}
    }
  } catch {}

  const pending = resources.filter((r: any) => r.status === 'pending')
  const approved = resources.filter((r: any) => r.status === 'approved' || r.status === 'published')
  const rejected = resources.filter((r: any) => r.status === 'rejected')

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/admin" style={{ color: '#3b82f6', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '24px 0 32px', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>📋 My Submissions</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>{resources.length} total · {pending.length} pending · {approved.length} approved · {rejected.length} rejected</p>
        </div>
        <Link href="/admin/resources/upload" style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
          + Upload New
        </Link>
      </div>

      <SubmissionsClient pending={pending} approved={approved} rejected={rejected} />
    </div>
  )
}
