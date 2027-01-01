export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createServiceClient } from '@/lib/supabase/server'
import TrackMessageForm from './TrackMessageForm'

export const metadata: Metadata = {
  title: 'Request Status — CampusDeskAKTU',
  robots: { index: false, follow: false },
}

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'

const STATUS_META: Record<string, { label: string; icon: string; bg: string; fg: string; desc: string }> = {
  new:          { label: 'Received',     icon: '📥', bg: '#eff6ff', fg: '#1d4ed8', desc: 'Your request has been received and is queued for review.' },
  pending:      { label: 'Pending Review', icon: '⏳', bg: '#fef9c3', fg: '#a16207', desc: 'Our team is reviewing your request.' },
  in_progress:  { label: 'In Progress',  icon: '🔧', bg: '#ffedd5', fg: '#c2410c', desc: 'We are working on adding this content.' },
  fulfilled:    { label: 'Fulfilled',    icon: '✅', bg: '#dcfce7', fg: '#15803d', desc: 'This content is now available!' },
  done:         { label: 'Fulfilled',    icon: '✅', bg: '#dcfce7', fg: '#15803d', desc: 'This content is now available!' },
  rejected:     { label: 'Not Available', icon: '❌', bg: '#fee2e2', fg: '#b91c1c', desc: 'We could not add this resource right now.' },
}

const STEPS = ['new', 'pending', 'in_progress', 'fulfilled']

export default async function TrackRequestPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!/^[a-f0-9-]{36}$/i.test(token)) notFound()

  const service = createServiceClient()
  let req: any = null
  try {
    const { data, error } = await service
      .from('content_requests')
      .select('id, subject_name, resource_type, description, details, status, created_at, updated_at, fulfilled_resource_id, resources(title)')
      .eq('tracking_token', token)
      .maybeSingle() as any
    if (error) throw error
    req = data
  } catch {
    // Fallback: select everything — works on any schema variant
    try {
      const { data, error } = await service
        .from('content_requests')
        .select('*')
        .eq('tracking_token', token)
        .maybeSingle() as any
      if (error) throw error
      req = data
    } catch {}
  }
  if (!req) notFound()

  const meta = STATUS_META[req.status] || STATUS_META.pending
  const isDone = req.status === 'fulfilled' || req.status === 'done'
  const isRejected = req.status === 'rejected'
  const stepIndex = isDone ? 3 : isRejected ? -1 : STEPS.indexOf(req.status === 'new' ? 'new' : req.status)
  const resourceTitle = (req.resources as any)?.title
  const rid = req.fulfilled_resource_id

  // Message thread (student ↔ admin) — table may not exist pre-migration
  let messages: any[] = []
  try {
    const { data } = await (service.from('content_request_messages') as any)
      .select('*')
      .eq('request_id', req.id)
      .order('created_at', { ascending: true })
    messages = data || []
  } catch {}

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif', padding: '48px 24px' }}>
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <Link href="/" style={{ color: '#2563eb', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← CampusDeskAKTU</Link>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: '14px 0 6px' }}>Request Status</h1>
          <p style={{ color: '#64748b', fontSize: 14, margin: 0 }}>No login needed — this link is unique to your request.</p>
        </div>

        <div style={{ background: '#fff', borderRadius: 20, border: '1.5px solid #f1f5f9', padding: '32px', boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span style={{ fontSize: 40 }}>{meta.icon}</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{req.resource_type || 'Resource'}</div>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: 0, lineHeight: 1.3 }}>{req.subject_name || 'Content request'}</h2>
            </div>
          </div>

          <div style={{ margin: '18px 0 24px', padding: '14px 18px', borderRadius: 12, background: meta.bg, color: meta.fg, fontWeight: 700, fontSize: 14 }}>
            {meta.label} — {meta.desc}
          </div>

          {/* Progress steps */}
          {!isRejected && (
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 24 }}>
              {STEPS.map((s, i) => {
                const state = i <= stepIndex ? 'done' : 'todo'
                return (
                  <div key={s} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                    {i > 0 && <div style={{ position: 'absolute', top: 13, right: '50%', width: '100%', height: 2, background: i <= stepIndex ? '#22c55e' : '#e2e8f0' }} />}
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%', zIndex: 1,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800,
                      background: state === 'done' ? '#22c55e' : '#e2e8f0',
                      color: state === 'done' ? '#fff' : '#94a3b8',
                    }}>{state === 'done' ? '✓' : i + 1}</div>
                    <div style={{ fontSize: 10, fontWeight: 700, marginTop: 6, color: state === 'done' ? '#166534' : '#94a3b8', textAlign: 'center' }}>
                      {s === 'new' ? 'Received' : s === 'pending' ? 'Review' : s === 'in_progress' ? 'Working' : 'Live'}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {(req.description || req.details) && (
            <div style={{ background: '#f8fafc', borderRadius: 12, padding: '14px 18px', marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Your request</div>
              <p style={{ fontSize: 14, color: '#334155', lineHeight: 1.6, margin: 0, whiteSpace: 'pre-wrap' }}>{req.description || req.details}</p>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 12, color: '#94a3b8' }}>
            <span>📅 Requested: {new Date(req.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            {req.updated_at && req.updated_at !== req.created_at && (
              <span>· Updated: {new Date(req.updated_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            )}
          </div>

          {isDone && rid && (
            <Link href={`/resources/${rid}`} style={{ display: 'block', marginTop: 20, padding: '14px 20px', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', borderRadius: 12, fontWeight: 700, fontSize: 15, textDecoration: 'none', textAlign: 'center' }}>
              📄 {resourceTitle ? `Open: ${resourceTitle}` : 'Open Resource'} →
            </Link>
          )}

          {/* Rejection reason + appeal */}
          {isRejected && req.rejection_reason && (
            <div style={{ marginTop: 20, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '14px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Reason for rejection</div>
              <p style={{ fontSize: 14, color: '#7f1d1d', lineHeight: 1.6, margin: 0, whiteSpace: 'pre-wrap' }}>{req.rejection_reason}</p>
            </div>
          )}

          {/* Message thread */}
          {messages.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>Messages with our team</div>
              {messages.map((m: any) => {
                const isAdmin = m.sender_type === 'admin'
                return (
                  <div key={m.id} style={{ display: 'flex', justifyContent: isAdmin ? 'flex-start' : 'flex-end', marginBottom: 10 }}>
                    <div style={{
                      maxWidth: '85%', padding: '10px 14px', borderRadius: 14,
                      background: isAdmin ? '#f1f5f9' : '#eef2ff',
                      border: `1px solid ${isAdmin ? '#e2e8f0' : '#c7d2fe'}`,
                    }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: isAdmin ? '#64748b' : '#4338ca', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {isAdmin ? (m.sender_name || 'CampusDesk Team') : (m.sender_name || 'You')}{m.is_appeal ? ' · ⚠️ appeal' : ''}
                      </div>
                      <p style={{ fontSize: 13, color: '#334155', lineHeight: 1.55, margin: 0, whiteSpace: 'pre-wrap' }}>{m.message}</p>
                      <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 5 }}>{new Date(m.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Student → admin message / appeal */}
          <TrackMessageForm token={token} isRejected={isRejected} />
        </div>

        <p style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8', marginTop: 24 }}>
          Bookmark this page or keep the email — you can check status anytime without logging in.
        </p>
      </div>
    </div>
  )
}
