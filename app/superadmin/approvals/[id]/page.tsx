export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export default async function ApprovalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  const { id } = await params

  let approval: any = null
  try {
    const service = createServiceClient()

    // Get approval record
    const { data: approvalData } = await service
      .from('approvals')
      .select('*')
      .eq('id', id)
      .single() as any

    if (!approvalData) { approval = null }
    else {
      // Get resource
      const { data: resource } = await service
        .from('resources')
        .select('id, title, description, file_url, file_size, year, tags, subjects(name, code), resource_types(name), universities(name), courses(name, code), semesters(name, semester_number)')
        .eq('id', approvalData.entity_id)
        .single() as any

      // Get submitter
      const { data: submitter } = await service
        .from('profiles')
        .select('full_name, email')
        .eq('id', approvalData.requested_by)
        .single() as any

      approval = { ...approvalData, resources: resource, profiles: submitter }
    }
  } catch {}

  if (!approval) {
    return (
      <div style={{ padding: 40, textAlign: 'center', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>❌</div>
        <h2 style={{ color: '#0f172a' }}>Approval not found</h2>
        <Link href="/superadmin/approvals" style={{ color: '#7c3aed', fontWeight: 700, textDecoration: 'none' }}>← Back to Approvals</Link>
      </div>
    )
  }

  const resource = approval.resources as any
  const submitter = approval.profiles as any

  return (
    <div style={{ padding: '32px 24px', maxWidth: 800, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin/approvals" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Approvals Queue</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>📋 Review Submission</h1>
      </div>

      {/* Resource details */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.05)', marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 16px' }}>{resource?.title}</h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
          {[
            ['Type',       resource?.resource_types?.name],
            ['Subject',    resource?.subjects?.name + (resource?.subjects?.code ? ` (${resource.subjects.code})` : '')],
            ['Course',     resource?.courses?.code],
            ['Semester',   resource?.semesters ? `Semester ${resource.semesters.semester_number}` : '—'],
            ['University', resource?.universities?.name],
            ['Year',       resource?.year || '—'],
            ['File Size',  resource?.file_size ? (resource.file_size / 1024 / 1024).toFixed(1) + ' MB' : '—'],
            ['Submitted',  new Date(approval.created_at).toLocaleString('en-IN')],
          ].map(([label, value]) => (
            <div key={label as string}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 2 }}>{label}</div>
              <div style={{ fontSize: 14, color: '#0f172a', fontWeight: 500 }}>{value || '—'}</div>
            </div>
          ))}
        </div>

        {resource?.description && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 4 }}>Description</div>
            <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.6, margin: 0 }}>{resource.description}</p>
          </div>
        )}

        {resource?.tags?.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {resource.tags.map((t: string) => (
              <span key={t} style={{ padding: '3px 10px', background: '#eff6ff', color: '#3b82f6', borderRadius: 999, fontSize: 12, fontWeight: 600 }}>{t}</span>
            ))}
          </div>
        )}
      </div>

      {/* Submitter */}
      <div style={{ background: '#f8fafc', borderRadius: 12, padding: '14px 20px', marginBottom: 24, fontSize: 14, color: '#475569' }}>
        Submitted by <strong>{submitter?.full_name || submitter?.email || 'Unknown'}</strong>
      </div>

      {/* Action buttons */}
      <ApprovalActions approvalId={approval.id} resourceId={resource?.id} />
    </div>
  )
}

function ApprovalActions({ approvalId, resourceId }: { approvalId: string; resourceId: string }) {
  return (
    <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: '0 0 16px' }}>Review Decision</h3>
      <ApprovalForm approvalId={approvalId} resourceId={resourceId} />
    </div>
  )
}

// Client component for approval actions
import ApprovalForm from './ApprovalForm'
