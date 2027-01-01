import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'
import { recordStudentEmail } from '@/lib/student-emails'
import { logEmailRecord } from '@/lib/email'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'
const FROM = process.env.EMAIL_FROM_NOREPLY || 'CampusDeskAKTU <noreply@campusdeskaktu.online>'

async function sendRequestNotification(data: any) {
  const adminEmail = process.env.ADMIN_EMAIL
  const resendKey  = process.env.RESEND_API_KEY
  if (!resendKey || !adminEmail) return
  const subject = `[CampusDesk] New Content Request: ${data.subject_name}`
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: adminEmail,
        subject,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:12px;">
            <div style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:24px;border-radius:10px;color:white;margin-bottom:24px;">
              <h1 style="margin:0;font-size:20px;">📥 New Content Request</h1>
            </div>
            <div style="background:white;border-radius:10px;padding:24px;border:1px solid #e2e8f0;">
              <table style="width:100%;border-collapse:collapse;">
                <tr><td style="padding:8px 0;font-weight:600;color:#374151;width:140px;">Name:</td><td style="padding:8px 0;color:#111827;">${data.guest_name || '—'}</td></tr>
                <tr><td style="padding:8px 0;font-weight:600;color:#374151;">Contact:</td><td style="padding:8px 0;color:#111827;">${[data.student_email, data.mobile].filter(Boolean).join(' · ') || '—'}</td></tr>
                <tr><td style="padding:8px 0;font-weight:600;color:#374151;">Subject:</td><td style="padding:8px 0;color:#111827;">${data.subject_name}</td></tr>
                <tr><td style="padding:8px 0;font-weight:600;color:#374151;">Resource Type:</td><td style="padding:8px 0;color:#111827;">${data.resource_type}</td></tr>
                <tr><td style="padding:8px 0;font-weight:600;color:#374151;">Description:</td><td style="padding:8px 0;color:#111827;">${data.description || '—'}</td></tr>
              </table>
            </div>
            <p style="color:#94a3b8;font-size:12px;margin-top:20px;text-align:center;">
              View all requests at <a href="${SITE_URL}/superadmin/content-requests">Super Admin Dashboard</a>
            </p>
          </div>
        `,
      }),
    })
    const json = await res.json().catch(() => ({}))
    await logEmailRecord({ to: adminEmail, subject, kind: 'request_admin_alert', from: FROM, ok: res.ok, error: res.ok ? null : json?.message, resendId: json?.id })
  } catch (e: any) {
    await logEmailRecord({ to: adminEmail, subject, kind: 'request_admin_alert', from: FROM, ok: false, error: e?.message })
  }
}

async function sendStudentConfirmation(studentEmail: string, subjectName: string, trackUrl?: string | null) {
  const resendKey = process.env.RESEND_API_KEY
  if (!resendKey || !studentEmail) return
  const subject = 'Content Request Received — CampusDesk'
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: studentEmail,
        subject,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:12px;">
            <div style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:24px;border-radius:10px;color:white;margin-bottom:24px;text-align:center;">
              <div style="font-size:36px;margin-bottom:8px;">🎓</div>
              <h1 style="margin:0;font-size:20px;">CampusDesk</h1>
            </div>
            <div style="background:white;border-radius:10px;padding:28px;border:1px solid #e2e8f0;">
              <h2 style="color:#0f172a;margin:0 0 16px;">Your request has been received! ✅</h2>
              <p style="color:#475569;line-height:1.7;">We received your request for: <strong>${subjectName}</strong></p>
              <p style="color:#475569;line-height:1.7;">Our admin team will review your request and add the resource as soon as possible. We'll notify you when it's available.</p>
              ${trackUrl ? `<a href="${trackUrl}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:white;border-radius:10px;text-decoration:none;font-weight:700;">Track Request Status →</a>` : ''}
              <p style="color:#94a3b8;font-size:12px;margin-top:16px;">No login needed — this link is unique to your request.</p>
            </div>
          </div>
        `,
      }),
    })
    const json = await res.json().catch(() => ({}))
    await logEmailRecord({ to: studentEmail, subject, kind: 'request_confirmation', from: FROM, ok: res.ok, error: res.ok ? null : json?.message, resendId: json?.id })
  } catch (e: any) {
    await logEmailRecord({ to: studentEmail, subject, kind: 'request_confirmation', from: FROM, ok: false, error: e?.message })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    const body = await request.json()

    // Two submission shapes share this endpoint:
    //  - Student flow (/student/requests/new): course_id, semester_id, subject_name, resource_type, description
    //  - Public homepage form: type, name, email, mobile, details
    // Guest form sends name/email/details (+ optional course_id/resource_type);
    // the student flow always sends subject_name.
    const isGuestForm = !body.subject_name
    const guestName  = (body.name || '').trim()
    const guestEmail = (body.email || '').trim()
    const guestMobile = body.mobile || null

    let subjectName = (body.subject_name || '').trim()
    let resourceType = body.resource_type || 'notes'
    let description = body.description || null

    if (!subjectName && isGuestForm) {
      subjectName = String(body.details).slice(0, 120)
      description = body.details
      resourceType = body.resource_type || 'other'
    }

    if (!subjectName) {
      return NextResponse.json({ error: 'Subject name and resource type are required' }, { status: 400 })
    }
    if (isGuestForm && (!guestName || !guestEmail)) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 })
    }

    const service = createServiceClient()

    // Unified row — works once migration 026 has added all columns.
    const fullRow = {
      student_id:    session?.user?.id || null,
      course_id:     body.course_id && body.course_id !== 'other' ? body.course_id : null,
      semester_id:   body.semester_id || null,
      subject_name:  subjectName,
      resource_type: resourceType,
      description,
      type:          'request',
      name:          guestName || null,
      email:         guestEmail || session?.user?.email || null,
      mobile:        guestMobile,
      details:       isGuestForm ? body.details : (description || subjectName),
      status:        'pending',
    }

    let { data, error } = await service.from('content_requests').insert(fullRow as any).select().single() as any

    // Fallback for whichever legacy column set is live (pre-026 schema)
    if (error) {
      const legacyRow = isGuestForm
        ? { type: 'request', name: guestName, email: guestEmail, mobile: guestMobile, details: body.details, resource_id: null, status: 'new' }
        : { student_id: session?.user?.id || null, course_id: body.course_id || null, semester_id: body.semester_id || null, subject_name: subjectName, resource_type: resourceType, description, status: 'pending' }
      const retry = await service.from('content_requests').insert(legacyRow as any).select().single() as any
      data = retry.data; error = retry.error

      // Guest form on a 013-shape table: no contact columns exist —
      // still record the request with the fields that do exist.
      if (error && isGuestForm) {
        const min = await service.from('content_requests').insert({
          subject_name: subjectName, resource_type: 'other',
          description: `Guest: ${guestName} <${guestEmail}>${guestMobile ? ` · ${guestMobile}` : ''}\n\n${body.details}`,
          status: 'pending',
        } as any).select().single() as any
        data = min.data; error = min.error
      }
    }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Tracking token for the no-login status page (/track/<token>)
    let trackUrl: string | null = null
    try {
      const tok = crypto.randomUUID()
      const { error: tokErr } = await (service
        .from('content_requests') as any)
        .update({ tracking_token: tok })
        .eq('id', data.id) as any
      if (!tokErr) trackUrl = `${SITE_URL}/track/${tok}`
    } catch {}

    // Get student email if logged in
    let studentEmail = guestEmail || session?.user?.email || ''
    let studentName = guestName || ''
    if (!studentEmail && session?.user?.id) {
      const { data: p } = await service.from('profiles').select('email, full_name').eq('id', session.user.id).single() as any
      studentEmail = p?.email || studentEmail
      studentName = studentName || p?.full_name || ''
    }

    // Record into the student email directory for future announcements
    await recordStudentEmail(service, {
      email: studentEmail, name: studentName,
      source: 'content_request', userId: session?.user?.id || null,
    })

    await sendRequestNotification({ subject_name: subjectName, resource_type: resourceType, description, student_email: studentEmail, guest_name: guestName || null, mobile: guestMobile })
    await sendStudentConfirmation(studentEmail, subjectName, trackUrl)

    return NextResponse.json({ success: true, id: data.id })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function GET() {
  try {
    const session = await getSession()
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const service = createServiceClient()
    const { data } = await service.from('content_requests').select('id, subject_name, resource_type, status, created_at, description').eq('student_id', session.user.id).order('created_at', { ascending: false }) as any
    return NextResponse.json({ requests: data || [] })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
