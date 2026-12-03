export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import EditResourceForm from './EditResourceForm'

export default async function EditResourcePage({ params }: { params: Promise<{ id: string }> }) {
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

  const { id } = await params

  let resource: any = null
  let resourceTypes: any[] = []
  let subjects: any[] = []

  try {
    const service = createServiceClient()
    const [resourceRes, typesRes, subjectsRes] = await Promise.all([
      service.from('resources').select('id, title, description, year, tags, status, resource_type_id, subject_id, uploaded_by, file_path').eq('id', id).single(),
      service.from('resource_types').select('id, name').eq('is_active', true).order('name'),
      service.from('subjects').select('id, name').eq('is_active', true).order('name'),
    ]) as any[]
    resource = resourceRes.data
    resourceTypes = typesRes.data || []
    subjects = subjectsRes.data || []
  } catch {}

  if (!resource) {
    return (
      <div style={{ padding: 40, textAlign: 'center', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>❌</div>
        <h2 style={{ color: '#0f172a' }}>Resource not found</h2>
        <Link href="/admin/resources" style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>← Back to Resources</Link>
      </div>
    )
  }

  // Ownership check (super_admin can edit any)
  if (resource.uploaded_by !== profile.id && profile.role !== 'super_admin') {
    return (
      <div style={{ padding: 40, maxWidth: 480, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🚫</div>
          <h3 style={{ color: '#dc2626', margin: '0 0 8px' }}>Not Authorized</h3>
          <p style={{ color: '#64748b', fontSize: 14 }}>You can only edit resources you uploaded.</p>
          <Link href="/admin/resources" style={{ display: 'inline-block', marginTop: 16, color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>← Back to Resources</Link>
        </div>
      </div>
    )
  }

  // Status check
  if (resource.status === 'approved' || resource.status === 'published') {
    return (
      <div style={{ padding: 40, maxWidth: 480, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        <div style={{ background: '#fefce8', border: '1px solid #fde68a', borderRadius: 12, padding: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
          <h3 style={{ color: '#854d0e', margin: '0 0 8px' }}>Cannot Edit Approved Resource</h3>
          <p style={{ color: '#64748b', fontSize: 14 }}>This resource has been approved or published and can no longer be edited.</p>
          <Link href="/admin/resources" style={{ display: 'inline-block', marginTop: 16, color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>← Back to Resources</Link>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '32px 24px', maxWidth: 720, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/admin/resources" style={{ color: '#3b82f6', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← My Resources</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>✏️ Edit Resource</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Changes will be submitted for re-approval</p>
      </div>

      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 32, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <EditResourceForm resource={resource} resourceTypes={resourceTypes} subjects={subjects} />
      </div>
    </div>
  )
}
