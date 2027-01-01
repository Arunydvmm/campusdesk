'use client'
import { useState } from 'react'

const statusStyle = (s: string) => ({ padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: s === 'fulfilled' ? '#dcfce7' : s === 'in_progress' ? '#fef9c3' : s === 'rejected' ? '#fee2e2' : '#eff6ff', color: s === 'fulfilled' ? '#16a34a' : s === 'in_progress' ? '#ca8a04' : s === 'rejected' ? '#dc2626' : '#3b82f6' } as any)

export default function ContentRequestsClient({ requests: initial, admins = [] }: { requests: any[]; admins?: { id: string; name: string }[] }) {
  const [requests, setRequests] = useState(initial)
  const [filter, setFilter] = useState('all')
  const [updating, setUpdating] = useState<string | null>(null)
  const [assigning, setAssigning] = useState<string | null>(null)
  const [mailFor, setMailFor] = useState<string | null>(null)
  const [mailBody, setMailBody] = useState('')
  const [mailSending, setMailSending] = useState(false)
  const [mailMsg, setMailMsg] = useState<{ id: string; text: string; ok: boolean } | null>(null)
  const [msgFor, setMsgFor] = useState<string | null>(null)
  const [thread, setThread] = useState<any[] | null>(null)
  const [threadReq, setThreadReq] = useState<any>(null)
  const [replyText, setReplyText] = useState('')
  const [replySending, setReplySending] = useState(false)
  const [replyMsg, setReplyMsg] = useState<string | null>(null)

  const filtered = filter === 'all' ? requests : requests.filter(r => r.status === filter)

  async function updateStatus(id: string, status: string, rejectionReason?: string) {
    setUpdating(id)
    try {
      const res = await fetch(`/api/superadmin/content-requests/${id}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, rejectionReason }) })
      if (res.ok) setRequests(prev => prev.map(r => r.id === id ? { ...r, status, appealed_at: null, rejection_reason: status === 'rejected' ? rejectionReason : null } : r))
    } catch {} finally { setUpdating(null) }
  }

  function rejectWithReason(id: string) {
    const reason = window.prompt('Reason for rejection (shown to the student + in their rejection email):')
    if (reason === null) return // cancelled
    updateStatus(id, 'rejected', reason.trim() || undefined)
  }

  async function toggleMessages(id: string) {
    if (msgFor === id) { setMsgFor(null); setThread(null); return }
    setMsgFor(id); setThread(null); setReplyText(''); setReplyMsg(null)
    try {
      const res = await fetch(`/api/superadmin/content-requests/${id}/messages`)
      const json = await res.json()
      if (res.ok) { setThread(json.messages || []); setThreadReq(json.request || null) }
    } catch {}
  }

  async function sendReply(id: string) {
    if (!replyText.trim()) { setReplyMsg('Write a reply first'); return }
    setReplySending(true); setReplyMsg(null)
    try {
      const res = await fetch(`/api/superadmin/content-requests/${id}/messages`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: replyText.trim() }),
      })
      const json = await res.json()
      if (!res.ok) { setReplyMsg(json.error || 'Failed'); return }
      setReplyText(''); setReplyMsg('✅ Reply sent — student notified by email + tracking page')
      const r = await fetch(`/api/superadmin/content-requests/${id}/messages`)
      const j = await r.json()
      if (r.ok) setThread(j.messages || [])
    } catch (e: any) { setReplyMsg(e.message) }
    finally { setReplySending(false) }
  }

  function toggleMail(id: string) {
    setMailFor(mailFor === id ? null : id)
    setMailBody('')
    setMailMsg(null)
  }

  async function assign(id: string, adminId: string) {
    setAssigning(id)
    try {
      const res = await fetch(`/api/superadmin/content-requests/${id}/assign`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: adminId || null }),
      })
      if (res.ok) {
        const admin = admins.find(a => a.id === adminId)
        setRequests(prev => prev.map(r => r.id === id ? { ...r, assigned_to: adminId || null, assignee: admin ? { full_name: admin.name } : null } : r))
      }
    } catch {} finally { setAssigning(null) }
  }

  async function sendMail(id: string) {
    setMailSending(true); setMailMsg(null)
    try {
      const res = await fetch(`/api/superadmin/content-requests/${id}/mail`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: mailBody.trim() || undefined }),
      })
      const json = await res.json()
      if (!res.ok) { setMailMsg({ id, text: json.error || 'Failed to send', ok: false }); return }
      setMailMsg({ id, text: `✅ Sent to ${json.sentTo}`, ok: true })
      setMailBody('')
      setTimeout(() => { setMailFor(null); setMailMsg(null) }, 1800)
    } catch (e: any) { setMailMsg({ id, text: e.message, ok: false }) }
    finally { setMailSending(false) }
  }

  const tabs = [['all','All'],['pending','Pending'],['in_progress','In Progress'],['fulfilled','Fulfilled'],['rejected','Rejected']]

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {tabs.map(([v, l]) => (
          <button key={v} type="button" onClick={() => setFilter(v)}
            style={{ padding: '8px 16px', borderRadius: 10, fontWeight: 700, fontSize: 13, border: 'none', cursor: 'pointer', background: filter === v ? 'linear-gradient(135deg,#7c3aed,#6d28d9)' : '#f1f5f9', color: filter === v ? '#fff' : '#475569' }}>
            {l} ({v === 'all' ? requests.length : requests.filter(r => r.status === v).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', color: '#94a3b8', border: '1.5px solid #f1f5f9' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
          <div style={{ fontWeight: 600 }}>No {filter !== 'all' ? filter : ''} requests</div>
        </div>
      ) : filtered.map(r => (
        <div key={r.id}>
        <div style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', padding: '18px 22px', marginBottom: mailFor === r.id ? 0 : 12, borderBottomLeftRadius: mailFor === r.id ? 0 : 14, borderBottomRightRadius: mailFor === r.id ? 0 : 14, boxShadow: '0 2px 6px rgba(0,0,0,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' as any }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
              <span style={statusStyle(r.status)}>{r.status.replace('_', ' ')}</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', background: '#eef2ff', padding: '3px 8px', borderRadius: 6 }}>{r.resource_type}</span>
              {r.assignee && (
                <span style={{ fontSize: 11, fontWeight: 700, color: '#7c3aed', background: '#f5f3ff', padding: '3px 8px', borderRadius: 6 }}>🛠 {r.assignee.full_name}</span>
              )}
              {r.appealed_at && (
                <span style={{ fontSize: 11, fontWeight: 700, color: '#b91c1c', background: '#fee2e2', padding: '3px 8px', borderRadius: 6 }}>⚠️ Appeal</span>
              )}
            </div>
            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15, marginBottom: 4 }}>{r.subject_name}</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              {r.courses?.code && <span>{r.courses.code} · </span>}
              {r.semesters?.semester_number && <span>Sem {r.semesters.semester_number} · </span>}
              {r.profiles?.email
                ? <span>{r.profiles.full_name || r.profiles.email} · </span>
                : (r.name || r.email) && <span>👤 {r.name || ''}{r.email ? ` · ${r.email}` : ''}{r.mobile ? ` · ${r.mobile}` : ''} · </span>}
              {new Date(r.created_at).toLocaleDateString('en-IN')}
            </div>
            {r.description && <div style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>{r.description}</div>}
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' as any, alignItems: 'flex-start' }}>
            {admins.length > 0 && (
              <select
                value={r.assigned_to || ''}
                onChange={e => assign(r.id, e.target.value)}
                disabled={assigning === r.id}
                title="Assign to admin"
                style={{ padding: '6px 8px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 12, fontWeight: 600, color: '#475569', background: '#fff', cursor: 'pointer', maxWidth: 160 }}
              >
                <option value="">🛠 Assign…</option>
                {admins.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            )}
            {(r.profiles?.email || r.email) && (
              <button type="button" onClick={() => toggleMail(r.id)}
                style={{ padding: '6px 12px', background: mailFor === r.id ? '#e0e7ff' : '#eef2ff', color: '#4338ca', border: '1px solid #c7d2fe', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                ✉️ Mail
              </button>
            )}
            {r.status === 'pending' && (
              <button type="button" onClick={() => updateStatus(r.id, 'in_progress')} disabled={updating === r.id}
                style={{ padding: '6px 12px', background: '#fef9c3', color: '#ca8a04', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                In Progress
              </button>
            )}
            {(r.status === 'pending' || r.status === 'in_progress') && (
              <button type="button" onClick={() => updateStatus(r.id, 'fulfilled')} disabled={updating === r.id}
                style={{ padding: '6px 12px', background: '#dcfce7', color: '#16a34a', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                ✅ Fulfilled
              </button>
            )}
            <button type="button" onClick={() => toggleMessages(r.id)}
              style={{ padding: '6px 12px', background: msgFor === r.id ? '#e0e7ff' : '#f5f3ff', color: '#6d28d9', border: '1px solid #ddd6fe', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
              💬 Messages
            </button>
            {r.status === 'rejected' && (
              <button type="button" onClick={() => updateStatus(r.id, 'pending')} disabled={updating === r.id}
                style={{ padding: '6px 12px', background: '#e0e7ff', color: '#4338ca', border: '1px solid #c7d2fe', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                ↩️ Reopen
              </button>
            )}
            {r.status !== 'rejected' && r.status !== 'fulfilled' && (
              <button type="button" onClick={() => rejectWithReason(r.id)} disabled={updating === r.id}
                style={{ padding: '6px 12px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                Reject
              </button>
            )}
          </div>
        </div>
        {mailFor === r.id && (
        <div style={{ background: '#f8fafc', border: '1.5px solid #c7d2fe', borderTop: 'none', borderRadius: '0 0 14px 14px', padding: '16px 20px', marginBottom: 12, boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#4338ca', marginBottom: 8 }}>
            ✉️ Emailing {r.profiles?.email || r.email} — request reference & tracking link added automatically
          </div>
          <textarea
            value={mailBody}
            onChange={e => setMailBody(e.target.value)}
            rows={4}
            placeholder="Optional message to include (e.g. 'Your notes are being prepared, expected this week')…"
            style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, outline: 'none', boxSizing: 'border-box', resize: 'vertical', background: '#fff' }}
          />
          {mailMsg && mailMsg.id === r.id && (
            <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: mailMsg.ok ? '#16a34a' : '#dc2626' }}>
              {mailMsg.ok ? '✅' : '❌'} {mailMsg.text}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button type="button" onClick={() => sendMail(r.id)} disabled={mailSending}
              style={{ padding: '9px 20px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: mailSending ? 'wait' : 'pointer', opacity: mailSending ? 0.7 : 1 }}>
              {mailSending ? 'Sending…' : '📨 Send Update Email'}
            </button>
            <button type="button" onClick={() => toggleMail(r.id)}
              style={{ padding: '9px 16px', background: '#fff', color: '#64748b', border: '1.5px solid #e2e8f0', borderRadius: 9, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </div>
        )}
        {msgFor === r.id && (
        <div style={{ background: '#faf5ff', border: '1.5px solid #ddd6fe', borderTop: 'none', borderRadius: '0 0 14px 14px', padding: '16px 20px', marginBottom: 12 }}>
          {threadReq?.rejection_reason && (
            <div style={{ fontSize: 12, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px', marginBottom: 10 }}>
              🚫 Rejection reason: {threadReq.rejection_reason}
            </div>
          )}
          {threadReq?.appealed_at && (
            <div style={{ fontSize: 12, color: '#b91c1c', background: '#fee2e2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px', marginBottom: 10, fontWeight: 700 }}>
              ⚠️ Student appealed this rejection — reply below or hit ↩️ Reopen
            </div>
          )}
          {thread === null ? (
            <div style={{ fontSize: 13, color: '#94a3b8', padding: '8px 0' }}>Loading messages…</div>
          ) : thread.length === 0 ? (
            <div style={{ fontSize: 13, color: '#94a3b8', padding: '8px 0' }}>No messages yet — student can message you from their tracking link.</div>
          ) : (
            <div style={{ maxHeight: 280, overflowY: 'auto', marginBottom: 12 }}>
              {thread.map((m: any) => {
                const isAdmin = m.sender_type === 'admin'
                return (
                  <div key={m.id} style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 10, fontWeight: 800, color: isAdmin ? '#6d28d9' : '#2563eb', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {isAdmin ? `You (${m.sender_name || 'admin'})` : (m.sender_name || 'Student')}{m.is_appeal ? ' · ⚠️ appeal' : ''}
                    </div>
                    <div style={{ fontSize: 13, color: '#334155', background: '#fff', border: '1px solid #e9d5ff', borderRadius: 10, padding: '8px 12px', marginTop: 3, whiteSpace: 'pre-wrap' }}>{m.message}</div>
                  </div>
                )
              })}
            </div>
          )}
          <textarea
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Reply to student… (they're notified by email + tracking page)"
            style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, outline: 'none', boxSizing: 'border-box', resize: 'vertical', background: '#fff' }}
          />
          {replyMsg && <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: replyMsg.startsWith('✅') ? '#16a34a' : '#dc2626' }}>{replyMsg}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button type="button" onClick={() => sendReply(r.id)} disabled={replySending}
              style={{ padding: '9px 20px', background: 'linear-gradient(135deg,#6d28d9,#7c3aed)', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: replySending ? 'wait' : 'pointer', opacity: replySending ? 0.7 : 1 }}>
              {replySending ? 'Sending…' : '📨 Send Reply'}
            </button>
            <button type="button" onClick={() => toggleMessages(r.id)}
              style={{ padding: '9px 16px', background: '#fff', color: '#64748b', border: '1.5px solid #e2e8f0', borderRadius: 9, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
              Close
            </button>
          </div>
        </div>
        )}
        </div>
      ))}
    </div>
  )
}
