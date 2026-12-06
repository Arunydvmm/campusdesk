export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { ResourceUploadForm } from '@/components/admin/resource-upload-form'
import { getAdminPermissions } from '@/lib/permissions'
import { isDriveConfigured } from '@/lib/services/google-drive'
import { isR2Configured } from '@/lib/services/r2'
import { isB2Configured } from '@/lib/services/b2'
import Link from 'next/link'

export default async function UploadResourcePage() {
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

  // Check permission (super_admin always allowed)
  if (profile.role !== 'super_admin') {
    const perms = await getAdminPermissions(profile.id)
    if (!perms.includes('upload_resources')) {
      return (
        <div style={{ padding: 40, maxWidth: 500, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 24, textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🚫</div>
            <h3 style={{ color: '#dc2626', margin: '0 0 8px' }}>Permission Required</h3>
            <p style={{ color: '#64748b', fontSize: 14 }}>You need the <strong>upload_resources</strong> permission to upload. Contact the Super Admin.</p>
            <Link href="/admin" style={{ display: 'inline-block', marginTop: 16, color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>← Back to Dashboard</Link>
          </div>
        </div>
      )
    }
  }

  let universities: any[] = []
  let resourceTypes: any[] = []

  try {
    const service = createServiceClient()
    const [u, rt] = await Promise.all([
      service.from('universities').select('id,name,short_name').eq('is_active', true).order('name'),
      service.from('resource_types').select('id,name').eq('is_active', true).order('name'),
    ]) as any[]
    universities = u.data || []
    resourceTypes = rt.data || []
  } catch {}

  return (
    <div style={{ padding: '32px 24px', maxWidth: 720, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/admin" style={{ color: '#3b82f6', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Admin Dashboard</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>⬆️ Upload Resource</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Submit for Super Admin approval before publishing</p>
      </div>

      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 32, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <ResourceUploadForm
          universities={universities}
          resourceTypes={resourceTypes}
          driveEnabled={isDriveConfigured()}
          r2Enabled={isR2Configured()}
          b2Enabled={isB2Configured()}
          academicYears={[]}
        />
      </div>
    </div>
  )
}
