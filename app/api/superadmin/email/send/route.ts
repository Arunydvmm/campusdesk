import { NextResponse } from 'next/server'
import { getUserProfile } from '@/lib/auth/session'
import { createServiceClient } from '@/lib/supabase/server'
import { sendCustomEmail } from '@/lib/email'
import { logActivity } from '@/lib/permissions'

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

    // Expand recipient list — manual emails or the whole student directory
    let recipients: string[] = []
    if (audience === 'students') {
      const { data: rows } = await service
        .from('student_emails')
        .select('email')
        .order('last_seen_at', { ascending: false })
        .limit(5000) as any
      recipients = [...new Set<string>((rows || []).map((r: any) => String(r.email || '').toLowerCase()).filter(Boolean))]
      if (!recipients.length) return NextResponse.json({ error: 'No student emails recorded yet' }, { status: 400 })
    } else {
      recipients = (Array.isArray(to) ? to : String(to).split(',')).map((e: string) => e.trim()).filter(Boolean)
    }
    if (!recipients.length) return NextResponse.json({ error: 'No valid recipients' }, { status: 400 })

    // Resend accepts max 50 recipients per call — chunk broadcasts
    const CHUNK = 50
    let sent = 0
    const errors: string[] = []
    for (let i = 0; i < recipients.length; i += CHUNK) {
      const chunk = recipients.slice(i, i + CHUNK)
      const result = await sendCustomEmail(chunk, subject, body, senderName || profile.full_name, senderRole || profile.role, process.env.ADMIN_EMAIL || profile.email, false, fromAddress)
      if (result.ok) sent += chunk.length
      else errors.push(result.error || 'send failed')
    }

    if (sent === 0) return NextResponse.json({ error: errors[0] || 'Failed to send' }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name,
      action: `Sent email: "${subject}" to ${sent} recipient${sent > 1 ? 's' : ''}${audience === 'students' ? ' (all students)' : ''}`,
      category: 'system',
    })

    return NextResponse.json({ success: true, sent, failed: recipients.length - sent, total: recipients.length })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
