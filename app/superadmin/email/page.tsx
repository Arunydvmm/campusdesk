export const dynamic = 'force-dynamic'
import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import EmailComposer from './EmailComposer'

export default async function EmailPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')
  return (
    <div style={{ padding: '32px 24px', maxWidth: 900, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>
      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>✉️ Send Email</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Send emails to admins or students directly from CampusDesk</p>
      </div>
      <EmailComposer senderName={profile.full_name || 'Super Admin'} senderRole="Super Admin" />
    </div>
  )
}
