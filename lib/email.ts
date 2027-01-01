/**
 * CampusDeskAKTU Email Service
 * Uses Resend API — https://resend.com
 * Set RESEND_API_KEY and ADMIN_EMAIL in environment variables
 */
import { createServiceClient } from '@/lib/supabase/server'

const RESEND_API = 'https://api.resend.com/emails'
// Sender identities — domain must be verified in Resend.
// Automated/system mail goes out as noreply@; contact/support mail as support@.
// Custom/manual mail keeps the staff member's name in the display name.
const ADDR_NOREPLY = 'noreply@campusdeskaktu.online'
const ADDR_SUPPORT = 'support@campusdeskaktu.online'
const ADDR_DIRECT  = 'arunkumaryadav@campusdeskaktu.online'
const FROM_NOREPLY = process.env.EMAIL_FROM_NOREPLY || `CampusDeskAKTU <${ADDR_NOREPLY}>`
const FROM_SUPPORT = process.env.EMAIL_FROM_SUPPORT || `CampusDeskAKTU Support <${ADDR_SUPPORT}>`

// Mailboxes staff may choose as the sender for manual emails.
// Everything must stay on the verified domain.
export const EMAIL_SENDER_OPTIONS = [
  { address: ADDR_SUPPORT, label: 'Support',        hint: 'support@campusdeskaktu.online — contact & support mail' },
  { address: ADDR_NOREPLY, label: 'No-reply',       hint: 'noreply@campusdeskaktu.online — automated-style mail' },
  { address: ADDR_DIRECT,  label: 'Direct mailbox', hint: 'arunkumaryadav@campusdeskaktu.online — personal admin mailbox' },
]
const ALLOWED_FROM = new Set<string>([
  ADDR_NOREPLY, ADDR_SUPPORT, ADDR_DIRECT,
  ...(process.env.EMAIL_EXTRA_SENDERS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
])
export const SUPPORT_ADDR = ADDR_SUPPORT
export function isAllowedSenderAddress(addr?: string | null) {
  return !!addr && ALLOWED_FROM.has(addr.trim().toLowerCase())
}
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'

// Build a valid From header: "Display Name" <addr@domain>
function fromHeader(display: string, addr = ADDR_NOREPLY) {
  const clean = (display || 'CampusDeskAKTU').replace(/["<>\\]/g, '').trim().slice(0, 60) || 'CampusDeskAKTU'
  return `"${clean}" <${addr}>`
}

// Record an email attempt in email_log — best-effort, never throws.
export async function logEmailRecord(entry: {
  to: string | string[]
  subject: string
  kind?: string
  from?: string
  ok: boolean
  error?: string | null
  resendId?: string | null
  skipped?: boolean
}) {
  try {
    const service = createServiceClient()
    const list = Array.isArray(entry.to) ? entry.to : [entry.to]
    await (service.from('email_log') as any).insert({
      to_emails: list.join(', '),
      to_count: list.length,
      subject: entry.subject,
      kind: entry.kind || 'general',
      from_addr: entry.from || null,
      status: entry.skipped ? 'skipped' : entry.ok ? 'sent' : 'failed',
      error: entry.error || null,
      resend_id: entry.resendId || null,
    })
  } catch {}
}

async function send(to: string | string[], subject: string, html: string, replyTo: string | undefined = ADDR_SUPPORT, from = FROM_NOREPLY, kind = 'general', extraHeaders?: Record<string, string>) {
  const key = process.env.RESEND_API_KEY
  const toList = Array.isArray(to) ? to : [to]
  if (!key) {
    console.warn('[Email] RESEND_API_KEY not set — email skipped')
    await logEmailRecord({ to: toList, subject, kind, from, ok: false, error: 'RESEND_API_KEY not configured', skipped: true })
    return { ok: false, error: 'RESEND_API_KEY not configured' }
  }
  try {
    const res = await fetch(RESEND_API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: toList,
        subject,
        html,
        ...(replyTo ? { reply_to: replyTo } : {}),
        ...(extraHeaders ? { headers: extraHeaders } : {}),
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      console.error('[Email] Send failed:', data)
      await logEmailRecord({ to: toList, subject, kind, from, ok: false, error: data?.message || `HTTP ${res.status}` })
      return { ok: false, error: data.message }
    }
    await logEmailRecord({ to: toList, subject, kind, from, ok: true, resendId: data.id })
    return { ok: true, id: data.id }
  } catch (e: any) {
    console.error('[Email] Error:', e.message)
    await logEmailRecord({ to: toList, subject, kind, from, ok: false, error: e.message })
    return { ok: false, error: e.message }
  }
}

// ── Email templates ──────────────────────────────────────────

function baseLayout(content: string, title = 'CampusDeskAKTU') {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:ui-sans-serif,system-ui,sans-serif;">
<div style="max-width:600px;margin:0 auto;padding:32px 16px;">
  <!-- Logo header -->
  <div style="background:linear-gradient(135deg,#2563eb,#4f46e5);border-radius:16px 16px 0 0;padding:28px 32px;text-align:center;">
    <div style="font-size:36px;margin-bottom:8px;">🎓</div>
    <h1 style="margin:0;color:#fff;font-size:22px;font-weight:800;">CampusDeskAKTU</h1>
    <p style="margin:6px 0 0;color:rgba(255,255,255,0.8);font-size:14px;">Free AKTU Study Materials</p>
  </div>
  <!-- Body -->
  <div style="background:#fff;border-radius:0 0 16px 16px;padding:32px;border:1px solid #e2e8f0;border-top:none;">
    ${content}
  </div>
  <!-- Footer -->
  <p style="text-align:center;color:#94a3b8;font-size:12px;margin-top:20px;">
    © 2026 CampusDeskAKTU · <a href="${SITE_URL}" style="color:#94a3b8;">Visit Site</a> · 
    <a href="${SITE_URL}/contact" style="color:#94a3b8;">Contact Us</a>
  </p>
</div>
</body></html>`
}

// ── Notification templates ───────────────────────────────────

export const EmailTemplates = {

  // Welcome email on signup
  welcome: (name: string) => baseLayout(`
    <h2 style="color:#0f172a;margin:0 0 16px;">Welcome to CampusDeskAKTU, ${name}! 👋</h2>
    <p style="color:#475569;line-height:1.7;">Your account has been created successfully. You can now access thousands of free study materials for AKTU.</p>
    <div style="background:#f8fafc;border-radius:10px;padding:20px;margin:20px 0;">
      <p style="margin:0 0 12px;font-weight:700;color:#374151;">Get started:</p>
      <ul style="color:#475569;line-height:2;margin:0;padding-left:20px;">
        <li>Browse <a href="${SITE_URL}/courses" style="color:#2563eb;">courses and semesters</a></li>
        <li>Download <a href="${SITE_URL}/notes" style="color:#2563eb;">study notes</a></li>
        <li>Practice with <a href="${SITE_URL}/pyqs" style="color:#2563eb;">previous year papers</a></li>
      </ul>
    </div>
    <a href="${SITE_URL}" style="display:inline-block;padding:12px 28px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;">Browse Study Materials →</a>
  `, 'Welcome to CampusDeskAKTU'),

  // Resource approved notification to admin
  resourceApproved: (adminName: string, resourceTitle: string, resourceId: string, reviewerNotes?: string) => baseLayout(`
    <h2 style="color:#0f172a;margin:0 0 16px;">Your resource was approved! ✅</h2>
    <p style="color:#475569;line-height:1.7;">Hi ${adminName}, your resource has been reviewed and approved by the Super Admin.</p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:20px;margin:20px 0;">
      <p style="margin:0 0 8px;font-weight:700;color:#166534;">📄 ${resourceTitle}</p>
      <p style="margin:0;color:#16a34a;font-size:14px;">Status: <strong>Approved & Published</strong> ✅</p>
      ${reviewerNotes ? `<p style="margin:12px 0 0;color:#374151;font-size:14px;"><strong>Reviewer notes:</strong> ${reviewerNotes}</p>` : ''}
    </div>
    <p style="color:#475569;line-height:1.7;">The resource is now live and accessible to all students.</p>
    <a href="${SITE_URL}/resources/${resourceId}" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;border-radius:10px;text-decoration:none;font-weight:700;">View Live Resource →</a>
  `, 'Resource Approved — CampusDeskAKTU'),

  // Resource rejected notification to admin
  resourceRejected: (adminName: string, resourceTitle: string, reviewerNotes: string) => baseLayout(`
    <h2 style="color:#0f172a;margin:0 0 16px;">Resource requires changes ❌</h2>
    <p style="color:#475569;line-height:1.7;">Hi ${adminName}, your submitted resource has been reviewed and requires changes before it can be published.</p>
    <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:20px;margin:20px 0;">
      <p style="margin:0 0 8px;font-weight:700;color:#991b1b;">📄 ${resourceTitle}</p>
      <p style="margin:0;color:#dc2626;font-size:14px;">Status: <strong>Rejected</strong></p>
      ${reviewerNotes ? `<p style="margin:12px 0 0;color:#374151;font-size:14px;"><strong>Reason:</strong> ${reviewerNotes}</p>` : ''}
    </div>
    <p style="color:#475569;line-height:1.7;">You can edit the resource and resubmit it for review from your Admin Dashboard.</p>
    <a href="${SITE_URL}/admin/resources" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;border-radius:10px;text-decoration:none;font-weight:700;">Edit & Resubmit →</a>
  `, 'Resource Rejected — CampusDeskAKTU'),

  // New submission notification to super admin
  newSubmissionToSuperAdmin: (resourceTitle: string, adminName: string, resourceId: string) => baseLayout(`
    <h2 style="color:#0f172a;margin:0 0 16px;">New resource pending review 📋</h2>
    <p style="color:#475569;line-height:1.7;">A new resource has been submitted and is waiting for your approval.</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:20px;margin:20px 0;">
      <p style="margin:0 0 8px;font-weight:700;color:#0f172a;">📄 ${resourceTitle}</p>
      <p style="margin:0;color:#64748b;font-size:14px;">Submitted by: <strong>${adminName}</strong></p>
    </div>
    <a href="${SITE_URL}/superadmin/approvals/${resourceId}" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#7c3aed,#6d28d9);color:#fff;border-radius:10px;text-decoration:none;font-weight:700;">Review Now →</a>
  `, 'New Resource Pending Review — CampusDeskAKTU'),

  // Query response notification to student
  queryResponseToStudent: (studentName: string, queryTitle: string, responseText: string) => baseLayout(`
    <h2 style="color:#0f172a;margin:0 0 16px;">Your query has been answered! 💬</h2>
    <p style="color:#475569;line-height:1.7;">Hi ${studentName}, the admin has responded to your query.</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:20px;margin:20px 0;">
      <p style="margin:0 0 8px;font-weight:700;color:#374151;font-size:14px;">Your query: ${queryTitle}</p>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:12px 0;">
      <p style="margin:0;color:#0f172a;line-height:1.7;">${responseText}</p>
    </div>
    <a href="${SITE_URL}/student/queries" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;border-radius:10px;text-decoration:none;font-weight:700;">View Full Response →</a>
  `, 'Query Answered — CampusDeskAKTU'),

  // Content request fulfilled
  contentRequestFulfilled: (studentEmail: string, subjectName: string, resourceId: string, trackUrl?: string | null) => baseLayout(`
    <h2 style="color:#0f172a;margin:0 0 16px;">Your requested content is available! 🎉</h2>
    <p style="color:#475569;line-height:1.7;">Great news! The resource you requested has been added to CampusDeskAKTU.</p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:20px;margin:20px 0;">
      <p style="margin:0;font-weight:700;color:#166534;">📄 ${subjectName}</p>
    </div>
    <a href="${SITE_URL}/resources/${resourceId}" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;border-radius:10px;text-decoration:none;font-weight:700;">Download Now →</a>
    ${trackUrl ? `<p style="margin-top:16px;"><a href="${trackUrl}" style="color:#2563eb;font-size:14px;">Track request status (no login needed) →</a></p>` : ''}
  `, 'Requested Content Available — CampusDeskAKTU'),

  // Custom email from super admin / admin
  custom: (toName: string, subject: string, body: string, senderName: string, senderRole: string) => baseLayout(`
    <h2 style="color:#0f172a;margin:0 0 16px;">${subject}</h2>
    ${body.split('\n').map(p => p.trim() ? `<p style="color:#475569;line-height:1.7;">${p}</p>` : '').join('')}
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0 16px;">
    <p style="color:#94a3b8;font-size:13px;">Sent by <strong>${senderName}</strong> (${senderRole}) via CampusDeskAKTU</p>
  `, subject),
}

// ── Send functions ───────────────────────────────────────────

export async function sendWelcomeEmail(email: string, name: string) {
  return send(email, 'Welcome to CampusDeskAKTU! 🎓', EmailTemplates.welcome(name), undefined, FROM_NOREPLY, 'welcome')
}

export async function sendResourceApprovedEmail(email: string, adminName: string, resourceTitle: string, resourceId: string, notes?: string) {
  return send(email, `✅ Your resource "${resourceTitle}" was approved`, EmailTemplates.resourceApproved(adminName, resourceTitle, resourceId, notes), undefined, FROM_NOREPLY, 'resource_approved')
}

export async function sendResourceRejectedEmail(email: string, adminName: string, resourceTitle: string, notes: string) {
  return send(email, `❌ Your resource "${resourceTitle}" needs changes`, EmailTemplates.resourceRejected(adminName, resourceTitle, notes), undefined, FROM_NOREPLY, 'resource_rejected')
}

export async function sendNewSubmissionEmail(superAdminEmail: string, resourceTitle: string, adminName: string, resourceId: string) {
  return send(superAdminEmail, `📋 New resource pending review: "${resourceTitle}"`, EmailTemplates.newSubmissionToSuperAdmin(resourceTitle, adminName, resourceId), undefined, FROM_NOREPLY, 'admin_alert')
}

export async function sendQueryResponseEmail(studentEmail: string, studentName: string, queryTitle: string, responseText: string) {
  return send(studentEmail, `💬 Your query has been answered`, EmailTemplates.queryResponseToStudent(studentName, queryTitle, responseText), undefined, FROM_NOREPLY, 'query_response')
}

export async function sendContentFulfilledEmail(studentEmail: string, subjectName: string, resourceId: string, trackUrl?: string | null) {
  return send(studentEmail, `🎉 Your requested content is now available!`, EmailTemplates.contentRequestFulfilled(studentEmail, subjectName, resourceId, trackUrl), undefined, FROM_NOREPLY, 'content_request')
}

export async function sendCustomEmail(to: string | string[], subject: string, body: string, senderName: string, senderRole: string, replyTo?: string, system = false, fromAddress?: string, opts?: { unsubscribeUrl?: string; kind?: string }) {
  const toName = Array.isArray(to) ? 'Student' : to
  // Manual mail shows the staff member's name; system/automated notices go out as noreply@.
  // fromAddress lets staff pick the mailbox (support@ / noreply@ / direct@) — whitelisted only.
  const addr = fromAddress && ALLOWED_FROM.has(fromAddress.toLowerCase()) ? fromAddress.toLowerCase() : ADDR_SUPPORT
  const from = system ? FROM_NOREPLY : fromHeader(senderName, addr)
  const kind = opts?.kind || (system ? 'system_notice' : (Array.isArray(to) && to.length > 10 ? 'broadcast' : 'custom'))
  const headers = opts?.unsubscribeUrl ? {
    'List-Unsubscribe': `<${opts.unsubscribeUrl}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  } : undefined
  return send(to, subject, EmailTemplates.custom(toName, subject, body, system ? 'CampusDeskAKTU' : senderName, system ? 'Notifications' : senderRole), replyTo, from, kind, headers)
}

export async function sendContactFormEmail(adminEmail: string, fromName: string, fromEmail: string, subject: string, message: string) {
  const html = baseLayout(`
    <h2 style="color:#0f172a;margin:0 0 16px;">📨 New Contact Form Message</h2>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      <tr><td style="padding:8px 0;font-weight:600;color:#374151;width:100px;">Name:</td><td style="padding:8px 0;color:#111827;">${fromName}</td></tr>
      <tr><td style="padding:8px 0;font-weight:600;color:#374151;">Email:</td><td style="padding:8px 0;"><a href="mailto:${fromEmail}" style="color:#2563eb;">${fromEmail}</a></td></tr>
      <tr><td style="padding:8px 0;font-weight:600;color:#374151;">Subject:</td><td style="padding:8px 0;color:#111827;">${subject}</td></tr>
    </table>
    <div style="background:#f8fafc;border-radius:10px;padding:20px;border:1px solid #e2e8f0;">
      <p style="margin:0;color:#111827;line-height:1.7;white-space:pre-wrap;">${message}</p>
    </div>
    <p style="color:#94a3b8;font-size:12px;margin-top:16px;">Reply directly to this email to respond to ${fromName}.</p>
  `, `Contact: ${subject}`)
  return send(adminEmail, `[CampusDeskAKTU Contact] ${subject} — from ${fromName}`, html, fromEmail, FROM_SUPPORT, 'contact_admin')
}

// Auto-reply sent to contact-form submitters — comes from support@
export async function sendSupportAutoReply(email: string, name: string, subject: string) {
  return send(email, 'We received your message — CampusDeskAKTU', baseLayout(`
    <h2 style="color:#0f172a;margin:0 0 16px;">Hi ${name}, we got your message 👋</h2>
    <p style="color:#475569;line-height:1.7;">Thank you for contacting CampusDeskAKTU. We received your message about <strong>"${subject}"</strong> and will get back to you within 24–48 hours.</p>
    <p style="color:#475569;line-height:1.7;">If it's urgent, just reply to this email.</p>
    <p style="color:#475569;line-height:1.7;">Best regards,<br><strong>CampusDeskAKTU Support Team</strong></p>
  `, 'Message Received — CampusDeskAKTU'), undefined, FROM_SUPPORT, 'contact_autoreply')
}
