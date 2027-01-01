export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import { formatDateTime } from '@/lib/datetime'

const KINDS: Record<string, { label: string; color: string }> = {
  welcome:             { label: 'Welcome',            color: '#dbeafe' },
  resource_approved:   { label: 'Approved',           color: '#dcfce7' },
  resource_rejected:   { label: 'Rejected',           color: '#fee2e2' },
  admin_alert:         { label: 'Admin alert',        color: '#fef3c7' },
  query_response:      { label: 'Query reply',        color: '#e0e7ff' },
  content_request:     { label: 'Content ready',      color: '#dcfce7' },
  request_confirmation:{ label: 'Request confirm',    color: '#eff6ff' },
  request_admin_alert: { label: 'Request alert',      color: '#fef3c7' },
  custom:              { label: 'Custom',             color: '#f1f5f9' },
  broadcast:           { label: 'Broadcast',          color: '#fae8ff' },
  system_notice:       { label: 'System notice',      color: '#f1f5f9' },
  contact_admin:       { label: 'Contact → admin',    color: '#ffedd5' },
  contact_autoreply:   { label: 'Contact auto-reply', color: '#ffedd5' },
  general:             { label: 'General',            color: '#f1f5f9' },
}
const STATUS_STYLE: Record<string, { bg: string; fg: string; label: string }> = {
  sent:     { bg: '#dcfce7', fg: '#15803d', label: 'Sent' },
  failed:   { bg: '#fee2e2', fg: '#b91c1c', label: 'Failed' },
  skipped:  { bg: '#f1f5f9', fg: '#64748b', label: 'Skipped' },
}

export default async function EmailLogPage({ searchParams }: { searchParams: Promise<{ status?: string; kind?: string; q?: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48 }}>🔒</div>
          <h2 style={{ color: '#0f172a' }}>Super admin access required</h2>
          <Link href="/superadmin-login" style={{ color: '#7c3aed', fontWeight: 700 }}>Sign in →</Link>
        </div>
      </div>
    )
  }

  const { status, kind, q } = await searchParams
  const service = createServiceClient()

  let qb = service
    .from('email_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(300) as any
  if (status) qb = qb.eq('status', status)
  if (kind) qb = qb.eq('kind', kind)
  if (q) qb = qb.or(`subject.ilike.%${q}%,to_emails.ilike.%${q}%`)

  const { data: logs } = await qb
  const list = logs || []

  const kindOptions = Object.keys(KINDS)

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

        <div style={{ margin: '20px 0 8px' }}>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📧 Email Log</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>Record of every email sent by the platform — {list.length} shown</p>
        </div>

        {/* Filters */}
        <form method="GET" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any, margin: '16px 0 24px', alignItems: 'center' }}>
          <input name="q" defaultValue={q || ''} placeholder="Search subject or recipient…" style={{ padding: '9px 14px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, minWidth: 240, outline: 'none' }} />
          <select name="status" defaultValue={status || ''} style={{ padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, background: '#fff' }}>
            <option value="">All statuses</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
            <option value="skipped">Skipped</option>
          </select>
          <select name="kind" defaultValue={kind || ''} style={{ padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, background: '#fff' }}>
            <option value="">All types</option>
            {kindOptions.map(k => <option key={k} value={k}>{KINDS[k].label}</option>)}
          </select>
          <button type="submit" style={{ padding: '9px 18px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Filter</button>
          {(status || kind || q) && <Link href="/superadmin/email-log" style={{ fontSize: 13, color: '#64748b', fontWeight: 600 }}>✕ Clear</Link>}
        </form>

        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          {list.length === 0 && (
            <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
              <div style={{ fontWeight: 600 }}>No emails logged yet</div>
              <div style={{ fontSize: 13, marginTop: 6 }}>Emails will appear here once RESEND_API_KEY is configured and mail is sent.</div>
            </div>
          )}

          {list.map((m: any, i: number) => {
            const st = STATUS_STYLE[m.status] || STATUS_STYLE.sent
            const kd = KINDS[m.kind] || KINDS.general
            return (
              <div key={m.id} style={{ padding: '14px 24px', borderTop: i === 0 ? 'none' : '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' as any }}>
                  <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: st.bg, color: st.fg }}>{st.label}</span>
                  <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: kd.color, color: '#334155' }}>{kd.label}</span>
                  {m.to_count > 1 && <span style={{ fontSize: 11, fontWeight: 700, color: '#7c3aed', background: '#faf5ff', padding: '3px 9px', borderRadius: 999 }}>👥 {m.to_count} recipients</span>}
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as any }}>{m.subject}</span>
                  <span style={{ fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap' as any }}>{formatDateTime(m.created_at)}</span>
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 5, wordBreak: 'break-all' as any }}>
                  To: {m.to_emails}
                  {m.from_addr ? ` · From: ${m.from_addr}` : ''}
                  {m.error ? <span style={{ color: '#dc2626' }}> · Error: {m.error}</span> : ''}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
