import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'
const FROM = process.env.EMAIL_FROM || 'CampusDeskAKTU <arunkumaryadav@campusdeskaktu.online>'

async function sendRequestNotification(data: any) {
  const adminEmail = process.env.ADMIN_EMAIL
  const resendKey  = process.env.RESEND_API_KEY
  if (!resendKey || !adminEmail) return
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: adminEmail,
        subject: `[CampusDesk] New Content Request: ${data.subject_name}`,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:12px;">
            <div style="background:linear-gradient(135deg,#2563eb,#4f46e5);padding:24px;border-radius:10px;color:white;margin-bottom:24px;">
              <h1 style="margin:0;font-size:20px;">📥 New Content Request</h1>
            </div>
            <div style="background:white;border-radius:10px;padding:24px;border:1px solid #e2e8f0;">
              <table style="width:100%;border-collapse:collapse;">
                <tr><td style="padding:8px 0;font-weight:600;color:#374151;width:140px;">Subject:</td><td style="padding:8px 0;color:#111827;">${data.subject_name}</td></tr>
                <tr><td style="padding:8px 0;font-weight:600;color:#374151;">Resource Type:</td><td style="padding:8px 0;color:#111827;">${data.resource_type}</td></tr>
                <tr><td style="padding:8px 0;font-weight:600;color:#374151;">Student Email:</td><td style="padding:8px 0;color:#111827;">${data.student_email || 'Anonymous'}</td></tr>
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
  } catch {}
}

async function sendStudentConfirmation(studentEmail: string, subjectName: string) {
  const resendKey = process.env.RESEND_API_KEY
  if (!resendKey || !studentEmail) return
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: studentEmail,
        subject: 'Content Request Received — CampusDesk',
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
              <a href="${SITE_URL}/student/requests" style="display:inline-block;margin-top:16px;padding:12px 24px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:white;border-radius:10px;text-decoration:none;font-weight:700;">
                View My Requests
              </a>
            </div>
          </div>
        `,
      }),
    })
  } catch {}
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    const body = await request.json()
    const { course_id, semester_id, subject_name, resource_type, description } = body

    if (!subject_name || !resource_type) {
      return NextResponse.json({ error: 'Subject name and resource type are required' }, { status: 400 })
    }

    const service = createServiceClient()
    const { data, error } = await service.from('content_requests').insert({
      student_id:    session?.user?.id || null,
      course_id:     course_id || null,
      semester_id:   semester_id || null,
      subject_name,
      resource_type,
      description:   description || null,
      status:        'pending',
    }).select().single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Get student email if logged in
    let studentEmail = ''
    if (session?.user?.id) {
      const { data: p } = await service.from('profiles').select('email').eq('id', session.user.id).single() as any
      studentEmail = p?.email || ''
    }

    await sendRequestNotification({ subject_name, resource_type, description, student_email: studentEmail })
    await sendStudentConfirmation(studentEmail, subject_name)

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
