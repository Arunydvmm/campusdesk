export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import { formatDateTime } from '@/lib/datetime'
import MessageReply from './MessageReply'

const TABS = [
  { key: 'all',      label: 'All' },
  { key: 'new',      label: 'New' },
  { key: 'replied',  label: 'Replied' },
] as const

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48 }}>🔒</div>
          <h2 style={{ color: '#0f172a' }}>Admin access required</h2>
          <Link href="/admin-login" style={{ color: '#7c3aed', fontWeight: 700 }}>Sign in →</Link>
        </div>
      </div>
    )
  }

  const { status = 'all' } = await searchParams
  const service = createServiceClient()

  let qb = service
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200) as any
  if (status !== 'all') qb = qb.eq('status', status)

  const { data: messages } = await qb
  const list = messages || []

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <Link href={profile.role === 'super_admin' ? '/superadmin' : '/admin'} style={{ color: '#6366f1', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

        <div style={{ margin: '20px 0 8px' }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 }}>📬 Contact Messages</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>{list.length} message{list.length !== 1 ? 's' : ''} · reply by email, no login needed for the sender</p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any, margin: '16px 0 24px' }}>
          {TABS.map(t => (
            <Link
              key={t.key}
              href={t.key === 'all' ? '/superadmin/messages' : `/superadmin/messages?status=${t.key}`}
              style={{
                padding: '8px 16px', borderRadius: 999, fontSize: 13, fontWeight: 700, textDecoration: 'none',
                background: status === t.key ? '#7c3aed' : '#fff',
                color: status === t.key ? '#fff' : '#475569',
                border: `1.5px solid ${status === t.key ? '#7c3aed' : '#e2e8f0'}`,
              }}
            >
              {t.label}
            </Link>
          ))}
        </div>

        {list.length === 0 && (
          <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', color: '#94a3b8', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
            <div style={{ fontWeight: 600 }}>No messages</div>
          </div>
        )}

        {list.map((m: any) => {
          const isNew = m.status === 'new'
          return (
            <div key={m.id} style={{ background: '#fff', borderRadius: 14, border: `1px solid ${isNew ? '#fde68a' : '#e2e8f0'}`, padding: '20px 24px', marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' as any }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' as any, marginBottom: 6 }}>
                    <span style={{ fontWeight: 800, color: '#0f172a', fontSize: 15 }}>{m.subject || '(no subject)'}</span>
                    <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: isNew ? '#fef3c7' : '#dcfce7', color: isNew ? '#b45309' : '#15803d' }}>
                      {isNew ? 'New' : 'Replied'}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: '#64748b' }}>
                    👤 {m.name} · <a href={`mailto:${m.email}`} style={{ color: '#2563eb' }}>{m.email}</a> · {formatDateTime(m.created_at)}
                  </div>
                  <p style={{ fontSize: 14, color: '#334155', lineHeight: 1.7, margin: '10px 0 0', whiteSpace: 'pre-wrap' }}>{m.message}</p>
                </div>
              </div>
              <div style={{ marginTop: 14 }}>
                <MessageReply messageId={m.id} senderEmail={m.email} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
