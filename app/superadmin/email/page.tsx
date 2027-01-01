export const dynamic = 'force-dynamic'
import { getUserProfile } from '@/lib/auth/session'
import { createServiceClient } from '@/lib/supabase/server'
import { EMAIL_SENDER_OPTIONS } from '@/lib/email'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import EmailComposer from './EmailComposer'

export default async function EmailPage({ searchParams }: { searchParams: Promise<{ to?: string; audience?: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')
  const { to, audience } = await searchParams

  let studentCount = 0
  try {
    const service = createServiceClient()
    const { count } = await service.from('student_emails').select('id', { count: 'exact', head: true }).is('unsubscribed_at', null) as any
    studentCount = count ?? 0
  } catch {}

  return (
    <div style={{ padding: '32px 24px', maxWidth: 900, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>
      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>✉️ Send Email</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>
          Send emails to admins or students · <strong>{studentCount}</strong> student email{studentCount === 1 ? '' : 's'} recorded automatically ·{' '}
          <Link href="/superadmin/students" style={{ color: '#7c3aed', fontWeight: 600 }}>view directory →</Link>
        </p>
      </div>
      <EmailComposer
        senderName={profile.full_name || 'Super Admin'}
        senderRole="Super Admin"
        studentCount={studentCount}
        senderOptions={EMAIL_SENDER_OPTIONS}
        initialTo={to || ''}
        initialAudience={audience === 'students' ? 'students' : 'manual'}
      />
    </div>
  )
}
