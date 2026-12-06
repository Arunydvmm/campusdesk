export const dynamic = 'force-dynamic'

import { getUserProfile } from '@/lib/auth/session'
import DriveTestPanel from './DriveTestPanel'
import StorageMigration from './StorageMigration'
import DriveFileMigration from './DriveFileMigration'

export default async function StoragePage() {
  const profile = await getUserProfile() as any

  if (!profile || profile.role !== 'super_admin') {
    return (
      <div style={{ padding: 40, textAlign: 'center', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
        <h2 style={{ color: '#0f172a' }}>Super Admin access required</h2>
        <a href="/superadmin-login" style={{ color: '#3b82f6', fontWeight: 700, textDecoration: 'none' }}>Sign in →</a>
      </div>
    )
  }

  return (
    <div style={{ padding: '32px 24px', maxWidth: 720, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: '0 0 4px' }}>☁️ Storage</h1>
      <p style={{ color: '#64748b', marginTop: 4, marginBottom: 28 }}>
        Resource files upload to Google Drive when configured; Supabase stores the metadata and file links.
      </p>
      <DriveTestPanel />
      <DriveFileMigration />
      <StorageMigration />
    </div>
  )
}
