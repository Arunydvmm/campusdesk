import { NextResponse } from 'next/server'
import { getUserProfile } from '@/lib/auth/session'
import { createServiceClient } from '@/lib/supabase/server'
import { sendCustomEmail, SITE_URL, SUPPORT_ADDR, isAllowedSenderAddress } from '@/lib/email'
import { logActivity } from '@/lib/permissions'

const BATCH = 10 // concurrent sends for broadcasts

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { to, subject, body, senderName, senderRole, audience, fromAddress } = await request.json()
    if (!subject || !body) return NextResponse.json({ error: 'subject and body are required' }, { status: 400 })
    if (!to && audience !== 'students') return NextResponse.json({ error: 'to is required' }, { status: 400 })

    const service = createServiceClient()
    const sName = senderName || profile.full_name
    const sRole = senderRole || profile.role
    // Replies go back to the same mailbox the mail is sent from (support@ by default)
    const replyTo = isAllowedSenderAddress(fromAddress) ? fromAddress!.trim().toLowerCase() : SUPPORT_ADDR

    let sent = 0
    let failed = 0
    const errors: string[] = []

    if (audience === 'students') {
      // Broadcast: every recorded student EXCEPT unsubscribed ones.
      // Each recipient gets a personal unsubscribe link + List-Unsubscribe header.
      const { data: rows } = await service
        .from('student_emails')
        .select('email, unsubscribe_token')
        .is('unsubscribed_at', null)
        .order('last_seen_at', { ascending: false })
        .limit(5000) as any

      const recipients = (rows || []).filter((r: any) => r.email && r.unsubscribe_token)
      if (!recipients.length) return NextResponse.json({ error: 'No subscribed student emails recorded yet' }, { status: 400 })

      for (let i = 0; i < recipients.length; i += BATCH) {
        const chunk = recipients.slice(i, i + BATCH)
        const results = await Promise.all(chunk.map((r: any) => {
          const unsubPage = `${SITE_URL}/unsubscribe/${r.unsubscribe_token}`
          const unsubApi = `${SITE_URL}/api/unsubscribe?token=${r.unsubscribe_token}`
          const html = `${body}\n\n—\nDon't want announcement emails? Unsubscribe: ${unsubPage}`
          return sendCustomEmail(r.email, subject, html, sName, sRole, replyTo, false, fromAddress, {
            unsubscribeUrl: unsubApi,
            kind: 'broadcast',
          })
        }))
        results.forEach(res => {
          if (res.ok) sent++
          else { failed++; if (res.error) errors.push(res.error) }
        })
      }

      await logActivity({
        adminId: profile.id, adminName: profile.full_name,
        action: `Broadcast "${subject}" → ${sent} students (${failed} failed, unsubscribed excluded)`,
        category: 'system',
      })

      return NextResponse.json({ success: sent > 0, sent, failed, total: recipients.length })
    }

    // Manual recipients — chunked at Resend's 50-recipient limit
    const recipients = (Array.isArray(to) ? to : String(to).split(',')).map((e: string) => e.trim()).filter(Boolean)
    if (!recipients.length) return NextResponse.json({ error: 'No valid recipients' }, { status: 400 })

    const CHUNK = 50
    for (let i = 0; i < recipients.length; i += CHUNK) {
      const chunk = recipients.slice(i, i + CHUNK)
      const result = await sendCustomEmail(chunk, subject, body, sName, sRole, replyTo, false, fromAddress, { kind: 'custom' })
      if (result.ok) sent += chunk.length
      else { failed += chunk.length; errors.push(result.error || 'send failed') }
    }

    if (sent === 0) return NextResponse.json({ error: errors[0] || 'Failed to send' }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name,
      action: `Sent email: "${subject}" to ${sent} recipient${sent > 1 ? 's' : ''}`,
      category: 'system',
    })

    return NextResponse.json({ success: true, sent, failed, total: recipients.length })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
