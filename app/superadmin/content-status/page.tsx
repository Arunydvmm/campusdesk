export const dynamic = 'force-dynamic'

import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import ContentStatusReport from '@/components/ContentStatusReport'

export default async function SuperAdminContentStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; type?: string; course?: string }>
}) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in →</a></div>
  }

  const { status, q, type, course } = await searchParams

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1200, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📊 Content Status</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Complete overview — what's live, what's pending review, and what content is still missing</p>
      </div>

      <ContentStatusReport scope="all" status={status} q={q} type={type} course={course} />
    </div>
  )
}
