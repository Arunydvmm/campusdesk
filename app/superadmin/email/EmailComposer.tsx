'use client'
import { useEffect, useState } from 'react'

const TEMPLATES = [
  { label: 'Blank', subject: '', body: '' },
  { label: 'Resource Approved', subject: 'Your resource has been approved ✅', body: 'Hi,\n\nYour resource has been reviewed and approved. It is now live on CampusDesk and accessible to all students.\n\nThank you for your contribution!\n\nBest regards,\nCampusDesk Super Admin' },
  { label: 'Resource Needs Changes', subject: 'Your resource requires changes', body: 'Hi,\n\nYour submitted resource requires some changes before it can be published.\n\nPlease review the feedback, make the necessary edits, and resubmit.\n\nBest regards,\nCampusDesk Super Admin' },
  { label: 'Welcome New Admin', subject: 'Welcome to CampusDesk Admin Panel 🎓', body: 'Hi,\n\nWelcome to the CampusDesk Admin Panel! Your account has been created and you can now upload study materials for students.\n\nLogin at: https://campusdeskaktu.online/admin-login\n\nBest regards,\nCampusDesk Super Admin' },
  { label: 'Announcement', subject: 'Important Announcement from CampusDesk', body: 'Dear Students,\n\nWe have an important announcement for all CampusDesk users.\n\n[Write your announcement here]\n\nThank you for using CampusDesk.\n\nBest regards,\nCampusDesk Team' },
]

type SenderOption = { address: string; label: string; hint: string }
type StudentRow = { id: string; email: string; name: string | null; source: string }

export default function EmailComposer({ senderName, senderRole, studentCount = 0, senderOptions = [], initialTo = '', initialAudience = 'manual' }: {
  senderName: string; senderRole: string; studentCount?: number
  senderOptions?: SenderOption[]; initialTo?: string; initialAudience?: 'manual' | 'students'
}) {
  const [to, setTo] = useState(initialTo)
  const [audience, setAudience] = useState<'manual' | 'students'>(initialAudience)
  const [fromAddress, setFromAddress] = useState(senderOptions[0]?.address || 'support@campusdeskaktu.online')
  const [students, setStudents] = useState<StudentRow[]>([])
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [preview, setPreview] = useState(false)

  // Load recorded students for the recipient picker (once)
  useEffect(() => {
    fetch('/api/superadmin/students')
      .then(r => r.json())
      .then(j => setStudents(j.students || []))
      .catch(() => {})
  }, [])

  function applyTemplate(t: typeof TEMPLATES[0]) {
    setSubject(t.subject)
    setBody(t.body)
  }

  const canSend = !!subject && !!body && (audience === 'students' ? studentCount > 0 : !!to.trim())

  async function handleSend() {
    if (!canSend) { setMsg({ text: 'Fill in all required fields', ok: false }); return }
    setSending(true); setMsg(null)
    try {
      const emails = to.split(',').map(e => e.trim()).filter(Boolean)
      const res = await fetch('/api/superadmin/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(audience === 'students' ? { audience: 'students' } : { to: emails }),
          subject, body, senderName, senderRole, fromAddress,
        }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed to send', ok: false }); return }
      setMsg({ text: `✅ Email sent to ${json.sent ?? emails.length} recipient${(json.sent ?? emails.length) > 1 ? 's' : ''}${json.failed ? ` (${json.failed} failed)` : ''}!`, ok: true })
      setTo(''); setSubject(''); setBody('')
    } catch (e: any) { setMsg({ text: e.message, ok: false }) }
    finally { setSending(false) }
  }

  const inp: any = { width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 15, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 24, alignItems: 'start' }}>
      {/* Composer */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: '0 0 20px' }}>Compose Email</h2>

        {msg && <div style={{ padding: '12px 16px', borderRadius: 9, marginBottom: 20, fontSize: 14, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>{msg.text}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={lbl}>Send to *</label>
            <select value={audience} onChange={e => setAudience(e.target.value as any)} style={inp} disabled={sending}>
              <option value="manual">Manual recipients (enter emails)</option>
              <option value="students" disabled={studentCount === 0}>
                📣 All subscribed students{studentCount > 0 ? ` (${studentCount})` : ' (none yet)'}
              </option>
            </select>
          </div>
          {audience === 'manual' && (
            <div>
              <label style={lbl}>Recipients (comma-separated) *</label>
              <input value={to} onChange={e => setTo(e.target.value)} placeholder="admin@example.com, student@example.com" style={inp} disabled={sending} />
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>Separate multiple emails with commas</div>
              {students.length > 0 && (
                <select
                  value=""
                  onChange={e => {
                    const s = students.find(x => x.id === e.target.value)
                    if (s && !to.split(',').map(x => x.trim()).includes(s.email)) {
                      setTo(to.trim() ? `${to.trim()}, ${s.email}` : s.email)
                    }
                  }}
                  style={{ ...inp, marginTop: 8, fontSize: 13, color: '#475569' }}
                  disabled={sending}
                >
                  <option value="">＋ Pick a recorded student… ({students.length})</option>
                  {students.slice(0, 200).map(s => (
                    <option key={s.id} value={s.id}>{s.name ? `${s.name} — ` : ''}{s.email}</option>
                  ))}
                </select>
              )}
            </div>
          )}
          {audience === 'students' && (
            <div style={{ padding: '12px 16px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 9, fontSize: 13, color: '#1d4ed8' }}>
              📣 This will email <strong>all {studentCount} subscribed student{studentCount === 1 ? '' : 's'}</strong> — collected automatically from content requests, queries and contact form. Students who unsubscribed are excluded automatically, and each email includes an unsubscribe link.
            </div>
          )}
          {senderOptions.length > 0 && (
            <div>
              <label style={lbl}>Send from *</label>
              <select value={fromAddress} onChange={e => setFromAddress(e.target.value)} style={inp} disabled={sending}>
                {senderOptions.map(o => (
                  <option key={o.address} value={o.address}>{o.label} — {o.address}</option>
                ))}
              </select>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                {senderOptions.find(o => o.address === fromAddress)?.hint}
              </div>
            </div>
          )}
          <div>
            <label style={lbl}>Subject *</label>
            <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Email subject" style={inp} disabled={sending} />
          </div>
          <div>
            <label style={lbl}>Message *</label>
            <textarea value={body} onChange={e => setBody(e.target.value)} rows={10} placeholder="Write your message here..." style={{ ...inp, resize: 'vertical' as any }} disabled={sending} />
          </div>
        </div>

        <div style={{ marginTop: 12, padding: '12px 16px', background: '#f8fafc', borderRadius: 9, fontSize: 13, color: '#64748b' }}>
          From: <strong>"{senderName}"</strong> &lt;{fromAddress}&gt; · via CampusDesk
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button type="button" onClick={handleSend} disabled={sending || !canSend}
            style={{ flex: 1, padding: '13px', background: (sending || !canSend) ? '#94a3b8' : 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: (sending || !canSend) ? 'not-allowed' : 'pointer' }}>
            {sending ? '⏳ Sending…' : '📨 Send Email'}
          </button>
          <button type="button" onClick={() => setPreview(!preview)}
            style={{ padding: '13px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 14, border: 'none', borderRadius: 10, cursor: 'pointer' }}>
            {preview ? '✏️ Edit' : '👁 Preview'}
          </button>
        </div>

        {preview && body && (
          <div style={{ marginTop: 20, padding: 20, background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 8 }}>EMAIL PREVIEW</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>{subject || '(No subject)'}</div>
            {body.split('\n').map((p, i) => p.trim() ? <p key={i} style={{ color: '#475569', margin: '0 0 8px', lineHeight: 1.6 }}>{p}</p> : <br key={i} />)}
          </div>
        )}
      </div>

      {/* Templates */}
      <div>
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.05)', marginBottom: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: '0 0 14px' }}>📋 Templates</h3>
          {TEMPLATES.map(t => (
            <button key={t.label} type="button" onClick={() => applyTemplate(t)}
              style={{ display: 'block', width: '100%', padding: '10px 14px', background: '#f8fafc', color: '#374151', border: '1px solid #e2e8f0', borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: 'pointer', marginBottom: 8, textAlign: 'left' as any }}>
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '14px 16px', fontSize: 13, color: '#92400e' }}>
          ⚠️ Emails are sent from CampusDesk servers. Make sure <strong>RESEND_API_KEY</strong> is set in Vercel environment variables.
        </div>
      </div>
    </div>
  )
}
