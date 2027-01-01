import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { sendContactFormEmail, sendSupportAutoReply } from '@/lib/email'
import { recordStudentEmail } from '@/lib/student-emails'

export async function POST(request: Request) {
  try {
    const { name, email, subject, message } = await request.json()
    if (!name || !email || !subject || !message) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
    }

    const adminEmail = process.env.ADMIN_EMAIL
    if (!adminEmail) return NextResponse.json({ error: 'Admin email not configured' }, { status: 500 })

    // Save as query in DB
    try {
      const service = createServiceClient()
      await service.from('queries').insert({
        student_id: null,
        title: `[Contact] ${subject} — ${name}`,
        description: `From: ${name} <${email}>\n\n${message}`,
        category: 'general', priority: 'medium', status: 'open',
      }) as any
    } catch {}

    // Store the message so staff can reply from the dashboard
    try {
      const service = createServiceClient()
      await (service.from('contact_messages') as any).insert({
        name, email, subject, message,
      })
    } catch (e: any) {
      console.warn('[contact] contact_messages insert failed:', e?.message)
    }

    // Record the sender's email in the student directory
    try {
      const service = createServiceClient()
      await recordStudentEmail(service, { email, name, source: 'contact' })
    } catch {}

    // Email to admin
    await sendContactFormEmail(adminEmail, name, email, subject, message)

    // Auto-reply to sender — from support@campusdeskaktu.online
    await sendSupportAutoReply(email, name, subject)

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
