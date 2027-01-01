import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { sendCustomEmail, SUPPORT_ADDR, SITE_URL } from '@/lib/email'
import { logActivity } from '@/lib/permissions'

// GET /api/superadmin/content-requests/[id]/messages — thread for a request
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const { id } = await params
    const service = createServiceClient()

    const { data: req } = await (service.from('content_requests') as any)
      .select('id, subject_name, status, rejection_reason, appealed_at, tracking_token')
      .eq('id', id).single()

    const { data: messages } = await (service.from('content_request_messages') as any)
      .select('*')
      .eq('request_id', id)
      .order('created_at', { ascending: true }) as any

    return NextResponse.json({
      request: req || null,
      messages: messages || [],
      trackUrl: req?.tracking_token ? `${SITE_URL}/track/${req.tracking_token}` : null,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST — admin replies; student sees it on the tracking page + gets emailed
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const { message } = await request.json()
    const text = String(message || '').trim()
    if (!text || text.length > 2000) return NextResponse.json({ error: 'Message required (max 2000 chars)' }, { status: 400 })

    const service = createServiceClient()
    const { data: req, error } = await (service.from('content_requests') as any)
      .select('id, subject_name, status, student_id, name, email, tracking_token')
      .eq('id', id).single()
    if (error || !req) return NextResponse.json({ error: 'Request not found' }, { status: 404 })

    const { error: mErr } = await (service.from('content_request_messages') as any).insert({
      request_id:  id,
      sender_type: 'admin',
      sender_name: profile.full_name || profile.email,
      message:     text,
      is_appeal:   false,
    })
    if (mErr) return NextResponse.json({ error: mErr.message }, { status: 500 })

    // Email the student with the tracking link
    try {
      let to = (req.email || '').trim()
      if (!to && req.student_id) {
        const { data: stu } = await service.from('profiles').select('email').eq('id', req.student_id).single() as any
        to = stu?.email || ''
      }
      if (to) {
        const trackUrl = req.tracking_token ? `${SITE_URL}/track/${req.tracking_token}` : null
        await sendCustomEmail(
          to,
          `New reply on your content request: ${req.subject_name} — CampusDeskAKTU`,
          `Hi ${req.name || 'there'},\n\nThe team replied to your message about "${req.subject_name}":\n\n${text}\n\n${trackUrl ? `View the full conversation (no login needed): ${trackUrl}\n\n` : ''}Best regards,\n${profile.full_name || 'CampusDeskAKTU'}\nCampusDeskAKTU Support`,
          profile.full_name || profile.email,
          profile.role === 'super_admin' ? 'Super Admin' : 'Admin',
          SUPPORT_ADDR
        )
      }
    } catch {}

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Replied to message on content request "${req.subject_name}"`,
      category: 'content', resourceId: id, resourceType: 'content_request',
    })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
