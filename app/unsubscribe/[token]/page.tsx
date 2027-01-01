export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import UnsubscribeButton from './UnsubscribeButton'

export const metadata = { title: 'Unsubscribe — CampusDeskAKTU', robots: { index: false, follow: false } }

export default async function UnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const valid = /^[a-f0-9-]{36}$/i.test(token)

  let email: string | null = null
  let already = false
  if (valid) {
    try {
      const service = createServiceClient()
      const { data } = await (service.from('student_emails') as any)
        .select('email, unsubscribed_at')
        .eq('unsubscribe_token', token)
        .maybeSingle()
      email = data?.email || null
      already = !!data?.unsubscribed_at
    } catch {}
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ maxWidth: 460, width: '100%', background: '#fff', borderRadius: 20, border: '1.5px solid #f1f5f9', padding: '40px 32px', textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}>
        <div style={{ fontSize: 44, marginBottom: 12 }}>📭</div>
        {!valid || !email ? (
          <>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 10px' }}>Invalid link</h1>
            <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.6 }}>
              This unsubscribe link is invalid or has expired. If you keep receiving emails, reply to any CampusDeskAKTU email and ask us to remove you.
            </p>
          </>
        ) : already ? (
          <>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 10px' }}>Already unsubscribed</h1>
            <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.6 }}>
              <strong>{email}</strong> is already opted out of CampusDeskAKTU announcements and bulk emails.
            </p>
          </>
        ) : (
          <>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 10px' }}>Unsubscribe?</h1>
            <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
              Stop announcement and bulk emails to <strong style={{ color: '#0f172a' }}>{email}</strong>.
              You'll still receive important service emails like request confirmations and query replies.
            </p>
            <UnsubscribeButton token={token} email={email} />
          </>
        )}
        <p style={{ marginTop: 28, fontSize: 12, color: '#94a3b8' }}>
          <a href="https://campusdeskaktu.online" style={{ color: '#94a3b8' }}>campusdeskaktu.online</a>
        </p>
      </div>
    </div>
  )
}
