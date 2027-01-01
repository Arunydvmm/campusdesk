import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

async function sendEmailNotification(data: {
  name: string; email: string; subject: string; message: string
}) {
  const adminEmail = process.env.ADMIN_EMAIL
  const resendKey  = process.env.RESEND_API_KEY

  if (!resendKey || !adminEmail) return // Email not configured — skip silently

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'CampusDesk <noreply@campusdesk-uak2.vercel.app>',
        to: adminEmail,
        reply_to: data.email,
        subject: `[CampusDesk Contact] ${data.subject} — from ${data.name}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f8fafc; border-radius: 12px;">
            <div style="background: linear-gradient(135deg,#2563eb,#4f46e5); padding: 24px; border-radius: 10px; color: white; margin-bottom: 24px;">
              <h1 style="margin: 0; font-size: 22px;">📨 New Contact Message</h1>
              <p style="margin: 8px 0 0; opacity: 0.85;">CampusDesk — Contact Form Submission</p>
            </div>

            <div style="background: white; border-radius: 10px; padding: 24px; margin-bottom: 16px; border: 1px solid #e2e8f0;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr><td style="padding: 8px 0; font-weight: 600; color: #374151; width: 120px;">Name:</td><td style="padding: 8px 0; color: #111827;">${data.name}</td></tr>
                <tr><td style="padding: 8px 0; font-weight: 600; color: #374151;">Email:</td><td style="padding: 8px 0; color: #111827;"><a href="mailto:${data.email}">${data.email}</a></td></tr>
                <tr><td style="padding: 8px 0; font-weight: 600; color: #374151;">Subject:</td><td style="padding: 8px 0; color: #111827;">${data.subject}</td></tr>
              </table>
            </div>

            <div style="background: white; border-radius: 10px; padding: 24px; border: 1px solid #e2e8f0;">
              <h3 style="margin: 0 0 12px; color: #374151;">Message:</h3>
              <p style="color: #111827; line-height: 1.7; white-space: pre-wrap; margin: 0;">${data.message}</p>
            </div>

            <p style="color: #94a3b8; font-size: 12px; margin-top: 20px; text-align: center;">
              Reply directly to this email to respond to ${data.name}.<br/>
              CampusDesk — campusdesk-uak2.vercel.app
            </p>
          </div>
        `,
      }),
    })
  } catch (e) {
    console.error('Email send failed:', e)
    // Non-fatal — form submission still succeeds
  }
}

async function sendConfirmationEmail(data: { name: string; email: string; subject: string }) {
  const resendKey = process.env.RESEND_API_KEY
  if (!resendKey) return

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'CampusDesk <noreply@campusdesk-uak2.vercel.app>',
        to: data.email,
        subject: `We received your message — CampusDesk`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f8fafc; border-radius: 12px;">
            <div style="background: linear-gradient(135deg,#2563eb,#4f46e5); padding: 24px; border-radius: 10px; color: white; margin-bottom: 24px; text-align: center;">
              <div style="font-size: 36px; margin-bottom: 8px;">🎓</div>
              <h1 style="margin: 0; font-size: 22px;">CampusDesk</h1>
            </div>

            <div style="background: white; border-radius: 10px; padding: 28px; border: 1px solid #e2e8f0;">
              <h2 style="color: #0f172a; margin: 0 0 16px;">Hi ${data.name}! 👋</h2>
              <p style="color: #475569; line-height: 1.7;">Thank you for contacting us. We have received your message about:</p>
              <div style="background: #eff6ff; border-radius: 8px; padding: 12px 16px; margin: 16px 0;">
                <strong style="color: #2563eb;">${data.subject}</strong>
              </div>
              <p style="color: #475569; line-height: 1.7;">Our team will review your message and get back to you within <strong>24-48 hours</strong>.</p>
              <p style="color: #475569; line-height: 1.7;">In the meantime, you can:</p>
              <ul style="color: #475569; line-height: 1.8;">
                <li>Browse our <a href="https://campusdesk-uak2.vercel.app/courses" style="color: #2563eb;">study materials</a></li>
                <li>Check our <a href="https://campusdesk-uak2.vercel.app/faq" style="color: #2563eb;">FAQ page</a></li>
              </ul>
            </div>

            <p style="color: #94a3b8; font-size: 12px; margin-top: 20px; text-align: center;">
              CampusDesk — Free AKTU Study Materials<br/>
              <a href="https://campusdesk-uak2.vercel.app" style="color: #94a3b8;">campusdesk-uak2.vercel.app</a>
            </p>
          </div>
        `,
      }),
    })
  } catch (e) {
    console.error('Confirmation email failed:', e)
  }
}

export async function POST(request: Request) {
  try {
    const { name, email, subject, message } = await request.json()

    if (!name || !email || !subject || !message) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
    }

    // Save to DB as a query record
    try {
      const service = createServiceClient()
      await service.from('queries').insert({
        student_id:  null,
        title:       `[Contact] ${subject} — ${name}`,
        description: `From: ${name} <${email}>\n\n${message}`,
        category:    'general',
        priority:    'medium',
        status:      'open',
      }) as any
    } catch { /* DB save failure non-fatal */ }

    // Send email to admin
    await sendEmailNotification({ name, email, subject, message })

    // Send confirmation to user
    await sendConfirmationEmail({ name, email, subject })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
