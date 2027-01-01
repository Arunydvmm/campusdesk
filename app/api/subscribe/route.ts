import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { recordStudentEmail } from '@/lib/student-emails'
import { sendCustomEmail, SITE_URL, SUPPORT_ADDR } from '@/lib/email'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// POST /api/subscribe — public newsletter/updates subscription (no login)
export async function POST(request: Request) {
  try {
    const { email, name } = await request.json()
    const addr = String(email || '').trim().toLowerCase()
    if (!EMAIL_RE.test(addr)) return NextResponse.json({ error: 'Valid email required' }, { status: 400 })

    const service = createServiceClient()

    // Already subscribed? (and not unsubscribed)
    let existing: any = null
    try {
      const { data } = await (service.from('student_emails') as any)
        .select('id, unsubscribed_at')
        .eq('email', addr)
        .maybeSingle()
      existing = data
    } catch {}

    if (existing && !existing.unsubscribed_at) {
      return NextResponse.json({ success: true, already: true })
    }

    // Resubscribe — clear a previous unsubscribe
    if (existing?.unsubscribed_at) {
      try {
        await (service.from('student_emails') as any)
          .update({ unsubscribed_at: null })
          .eq('id', existing.id)
      } catch {}
    }

    // Record in the student email directory (source: newsletter)
    await recordStudentEmail(service, { email: addr, name: name || null, source: 'newsletter' })

    // Fetch unsubscribe token for the confirmation footer + headers
    let unsubUrl: string | null = null
    let unsubApi: string | null = null
    try {
      const { data } = await (service.from('student_emails') as any)
        .select('unsubscribe_token, unsubscribed_at')
        .eq('email', addr)
        .maybeSingle()
      if (data?.unsubscribe_token && !data?.unsubscribed_at) {
        unsubUrl = `${SITE_URL}/unsubscribe/${data.unsubscribe_token}`
        unsubApi = `${SITE_URL}/api/unsubscribe?token=${data.unsubscribe_token}`
      }
    } catch {}

    // Confirmation email
    try {
      await sendCustomEmail(
        addr,
        "You're subscribed to CampusDeskAKTU updates 🎓",
        `Hi ${name || 'there'},\n\nThanks for subscribing! You'll now get occasional emails about new study materials, notices and important AKTU updates.\n\n—\nChanged your mind? Unsubscribe anytime: ${unsubUrl || SITE_URL + '/contact'}\n\nCampusDeskAKTU Team`,
        'CampusDeskAKTU', 'Support', SUPPORT_ADDR, false, undefined,
        unsubApi ? { unsubscribeUrl: unsubApi, kind: 'newsletter_confirm' } : { kind: 'newsletter_confirm' }
      )
    } catch {}

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
