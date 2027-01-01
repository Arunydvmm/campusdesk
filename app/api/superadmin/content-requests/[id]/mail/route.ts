import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { sendCustomEmail, SUPPORT_ADDR } from '@/lib/email'
import { logActivity } from '@/lib/permissions'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'
const STATUS_LABEL: Record<string, string> = {
  new: 'Received', pending: 'Pending Review', in_progress: 'In Progress',
  fulfilled: 'Fulfilled', done: 'Fulfilled', rejected: 'Not Available',
}

// POST /api/superadmin/content-requests/[id]/mail
// Emails the requester about THIS request — recipient + tracking link resolved automatically.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const { message } = await request.json().catch(() => ({}))

    const service = createServiceClient()
    const { data: req, error } = await (service.from('content_requests') as any)
      .select('id, subject_name, resource_type, status, description, details, student_id, email, name, tracking_token')
      .eq('id', id)
      .single()
    if (error || !req) return NextResponse.json({ error: 'Request not found' }, { status: 404 })

    // Resolve recipient: guest email column, else the student's profile email
    let to = (req.email || '').trim()
    let studentName = req.name || ''
    if (!to && req.student_id) {
      const { data: stu } = await service.from('profiles').select('email, full_name').eq('id', req.student_id).single() as any
      to = stu?.email || ''
      studentName = studentName || stu?.full_name || ''
    }
    if (!to) return NextResponse.json({ error: 'No email address on file for this requester' }, { status: 400 })

    const trackUrl = req.tracking_token ? `${SITE_URL}/track/${req.tracking_token}` : null
    const statusLabel = STATUS_LABEL[req.status] || req.status
    const senderName = profile.full_name || profile.email

    const subject = `Update on your content request: ${req.subject_name} — CampusDeskAKTU`
    const body = [
      `Hi ${studentName || 'there'},`,
      ``,
      `Here is an update on your content request:`,
      ``,
      `📄 Subject: ${req.subject_name}`,
      req.resource_type ? `🏷️ Type: ${req.resource_type}` : null,
      `📊 Status: ${statusLabel}`,
      trackUrl ? `🔗 Track this request (no login needed): ${trackUrl}` : null,
      ``,
      message ? `Message from our team:\n${String(message).trim()}` : null,
      ``,
      `You can browse all study materials here: ${SITE_URL}/notes`,
      ``,
      `Best regards,`,
      `${senderName}`,
      `CampusDeskAKTU Support`,
    ].filter((l): l is string => l !== null).join('\n')

    const result = await sendCustomEmail(to, subject, body, senderName, profile.role === 'super_admin' ? 'Super Admin' : 'Admin', SUPPORT_ADDR)
    if (!result.ok) return NextResponse.json({ error: result.error || 'Email failed' }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Emailed requester about content request "${req.subject_name}" (${to})`,
      category: 'content', resourceId: id, resourceType: 'content_request',
    })

    return NextResponse.json({ success: true, sentTo: to })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
