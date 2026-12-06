export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import ApprovalForm from './ApprovalForm'
import { storageBackend, getPreviewUrl } from '@/lib/utils'

export default async function ApprovalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  const { id } = await params
  const service = createServiceClient()

  let approval: any = null
  let resource: any = null
  let submitter: any = null

  try {
    // Try looking up as approval ID first
    const { data: approvalData } = await service
      .from('approvals')
      .select('*')
      .eq('id', id)
      .maybeSingle() as any

    if (approvalData) {
      approval = approvalData
      const resourceId = approvalData.entity_id || approvalData.resource_id || null

      if (resourceId) {
        const { data: r } = await service
          .from('resources')
          .select('id, title, description, file_url, storage_backend, file_size, year, tags, status, uploaded_by, subjects(name, code), resource_types(name), universities(name), courses(name, code), semesters(name, semester_number)')
          .eq('id', resourceId)
          .maybeSingle() as any
        resource = r

        const submitterId = approvalData.requested_by || r?.uploaded_by
        if (submitterId) {
          const { data: s } = await service.from('profiles').select('full_name, email').eq('id', submitterId).maybeSingle() as any
          submitter = s
        }
      }
    } else {
      // Maybe the ID passed is actually a resource ID - look it up that way
      const { data: r } = await service
        .from('resources')
        .select('id, title, description, file_url, storage_backend, file_size, year, tags, status, uploaded_by, subjects(name, code), resource_types(name), universities(name), courses(name, code), semesters(name, semester_number)')
        .eq('id', id)
        .maybeSingle() as any

      if (r) {
        resource = r
        // Find the approval for this resource
        const { data: a } = await service
          .from('approvals')
          .select('*')
          .eq('entity_id', id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle() as any
        approval = a || { id: null, entity_id: id, status: r.status }

        if (r.uploaded_by) {
          const { data: s } = await service.from('profiles').select('full_name, email').eq('id', r.uploaded_by).maybeSingle() as any
          submitter = s
        }
      }
    }
  } catch (e: any) {
    console.error('Approval detail error:', e.message)
  }

  if (!resource) {
    return (
      <div style={{ padding: 40, maxWidth: 600, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif', textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>❌</div>
        <h2 style={{ color: '#0f172a', marginBottom: 8 }}>Approval not found</h2>
        <p style={{ color: '#64748b', fontSize: 15, marginBottom: 8 }}>ID: <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{id}</code></p>
        <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 24 }}>
          This may happen if the approvals table is missing the entity_id column.
          Run migration 009 in Supabase SQL Editor.
        </p>
        <Link href="/superadmin/approvals" style={{ color: '#7c3aed', fontWeight: 700, textDecoration: 'none' }}>← Back to Approvals</Link>
      </div>
    )
  }

  const approvalId = approval?.id || id
  const resourceId = resource.id

  return (
    <div style={{ padding: '32px 24px', maxWidth: 800, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin/approvals" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Approvals Queue</Link>

      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>📋 Review Submission</h1>
        <div style={{ marginTop: 8, display: 'flex', gap: 10, flexWrap: 'wrap' as any }}>
          <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: resource.status === 'approved' ? '#dcfce7' : resource.status === 'pending' ? '#fef9c3' : '#fee2e2', color: resource.status === 'approved' ? '#16a34a' : resource.status === 'pending' ? '#ca8a04' : '#dc2626' }}>
            {resource.status?.toUpperCase()}
          </span>
          {submitter && <span style={{ fontSize: 13, color: '#64748b' }}>by {submitter.full_name || submitter.email}</span>}
        </div>
      </div>

      {/* Resource details card */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.05)', marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 20px' }}>{resource.title}</h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 24px' }}>
          {[
            ['Type',       resource.resource_types?.name],
            ['Subject',    resource.subjects?.name + (resource.subjects?.code ? ` (${resource.subjects.code})` : '')],
            ['Course',     resource.courses?.name + (resource.courses?.code ? ` (${resource.courses.code})` : '')],
            ['Semester',   resource.semesters ? `Semester ${resource.semesters.semester_number} — ${resource.semesters.name}` : null],
            ['University', resource.universities?.name],
            ['Year',       resource.year],
            ['File Size',  resource.file_size ? (resource.file_size / 1024 / 1024).toFixed(1) + ' MB' : null],
            ['Storage',    resource.file_url ? ({ drive: '☁️ Google Drive', r2: '🪣 Cloudflare R2', b2: '📦 Backblaze B2', supabase: '🗄️ Supabase Storage' } as any)[storageBackend(resource.storage_backend, resource.file_url)] || '—' : null],
          ].filter(([, v]) => v).map(([label, value]) => (
            <div key={label as string}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' as any, letterSpacing: '0.05em', marginBottom: 3 }}>{label}</div>
              <div style={{ fontSize: 14, color: '#1e293b', fontWeight: 500 }}>{value}</div>
            </div>
          ))}
        </div>

        {resource.description && (
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' as any, letterSpacing: '0.05em', marginBottom: 6 }}>Description</div>
            <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.6, margin: 0 }}>{resource.description}</p>
          </div>
        )}

        {resource.tags?.length > 0 && (
          <div style={{ marginTop: 16, display: 'flex', gap: 6, flexWrap: 'wrap' as any }}>
            {resource.tags.map((t: string) => (
              <span key={t} style={{ padding: '3px 10px', background: '#eff6ff', color: '#3b82f6', borderRadius: 999, fontSize: 12, fontWeight: 600 }}>{t}</span>
            ))}
          </div>
        )}

        {resource.file_url && !resource.file_url.startsWith('pending-') && getPreviewUrl(resource.file_url) && (
          <div style={{ marginTop: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' as any, gap: 8 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#475569' }}>📄 PDF Preview</div>
              <a href={resource.file_url} target="_blank" rel="noopener noreferrer"
                style={{ fontSize: 12, fontWeight: 700, color: '#3b82f6', textDecoration: 'none' }}>
                Open file ↗
              </a>
            </div>
            <iframe
              src={getPreviewUrl(resource.file_url)!}
              title={`Preview: ${resource.title}`}
              style={{ width: '100%', height: '70vh', minHeight: 420, border: '1.5px solid #e2e8f0', borderRadius: 12, background: '#f8fafc' }}
            />
          </div>
        )}
      </div>

      {/* Approve/Reject form */}
      {resource.status === 'pending' ? (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 16px' }}>Review Decision</h3>
          <ApprovalForm approvalId={approvalId} resourceId={resourceId} />
        </div>
      ) : (
        <div style={{ background: '#f8fafc', borderRadius: 12, padding: '14px 20px', fontSize: 14, color: '#64748b' }}>
          This resource has already been <strong>{resource.status}</strong>.
          <Link href="/superadmin/approvals" style={{ marginLeft: 12, color: '#7c3aed', fontWeight: 700, textDecoration: 'none' }}>← Back to queue</Link>
        </div>
      )}
    </div>
  )
}
