export const dynamic = 'force-dynamic'

import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import AcademicStructureTabs from './AcademicStructureTabs'

export default async function AcademicStructurePage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <a href="/superadmin-login" style={{ color: '#7c3aed', fontWeight: 600 }}>Sign in as Super Admin</a>
      </div>
    )
  }

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1200, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📥 Bulk Academic Structure Importer</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Import courses, semesters, and subjects in bulk via Excel or CSV</p>
      </div>

      <AcademicStructureTabs />
    </div>
  )
}
