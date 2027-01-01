import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { sendCustomEmail } from '@/lib/email'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'

// POST /api/track/[token]/message — student messages admin from the tracking page (no login)
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    if (!/^[a-f0-9-]{36}$/i.test(token)) return NextResponse.json({ error: 'Invalid link' }, { status: 400 })

    const { message, appeal } = await request.json()
    const text = String(message || '').trim()
    if (!text || text.length > 2000) return NextResponse.json({ error: 'Message required (max 2000 chars)' }, { status: 400 })

    const service = createServiceClient()
    const { data: req, error } = await (service.from('content_requests') as any)
      .select('id, subject_name, status, student_id, name')
      .eq('tracking_token', token)
      .maybeSingle()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!req) return NextResponse.json({ error: 'Request not found' }, { status: 404 })

    const isAppeal = !!appeal || req.status === 'rejected'

    const { error: mErr } = await (service.from('content_request_messages') as any).insert({
      request_id:  req.id,
      sender_type: 'student',
      sender_name: req.name || 'Student',
      message:     text,
      is_appeal:   isAppeal,
    })
    if (mErr) return NextResponse.json({ error: mErr.message }, { status: 500 })

    if (isAppeal) {
      await (service.from('content_requests') as any)
        .update({ appealed_at: new Date().toISOString() })
        .eq('id', req.id)
    }

    // Notify admin by email (system sender)
    try {
      const adminEmail = process.env.ADMIN_EMAIL
      if (adminEmail) {
        await sendCustomEmail(
          adminEmail,
          `${isAppeal ? '⚠️ Appeal' : '💬 New message'} on content request: ${req.subject_name}`,
          `A student sent a message on their content request tracking page.\n\nRequest: ${req.subject_name}\nStatus: ${req.status}${isAppeal ? '\nType: APPEAL to reopen' : ''}\n\nMessage:\n${text}\n\nView: ${SITE_URL}/superadmin/content-requests`,
          'CampusDeskAKTU', 'Notifications', undefined, true
        )
      }
    } catch {}

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
