import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'
import { sendContentFulfilledEmail, sendCustomEmail } from '@/lib/email'

const VALID = ['new', 'pending', 'in_progress', 'fulfilled', 'rejected']
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const { id } = await params
    const { status, resourceId, rejectionReason } = await request.json()
    if (!VALID.includes(status)) {
      return NextResponse.json({ error: `Status must be one of: ${VALID.join(', ')}` }, { status: 400 })
    }
    const service = createServiceClient()

    const update: any = { status, updated_at: new Date().toISOString() }
    if (resourceId) update.fulfilled_resource_id = resourceId
    if (status === 'rejected') {
      if (rejectionReason) update.rejection_reason = String(rejectionReason).slice(0, 1000)
    } else {
      // Reopening/any non-rejected state clears the appeal + reason
      update.appealed_at = null
      update.rejection_reason = null
    }

    const { data: req, error } = await (service
      .from('content_requests') as any)
      .update(update)
      .eq('id', id)
      .select('id, subject_name, student_id, tracking_token')
      .single() as any
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!req) return NextResponse.json({ error: 'Request not found' }, { status: 404 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Content request "${req.subject_name}" → ${status}`,
      category: 'content', resourceId: id, resourceType: 'content_request',
    })

    // Automated student notification on terminal states
    if (status === 'fulfilled' || status === 'rejected') {
      const trackUrl = req.tracking_token ? `${SITE_URL}/track/${req.tracking_token}` : null
      try {
        const { data: stu } = req.student_id
          ? await service.from('profiles').select('email, full_name').eq('id', req.student_id).single() as any
          : { data: null }
        const email = stu?.email
        if (email) {
          if (status === 'fulfilled') {
            // Best-effort lookup of a linked resource (column may not exist on older schemas)
            let rid: string | null = resourceId || null
            if (!rid) {
              try {
                const { data: fr } = await service.from('content_requests').select('fulfilled_resource_id').eq('id', id).single() as any
                rid = fr?.fulfilled_resource_id || null
              } catch {}
            }
            if (rid) {
              await sendContentFulfilledEmail(email, req.subject_name, rid, trackUrl)
            } else {
              await sendCustomEmail(
                email,
                'Your content request was fulfilled — CampusDeskAKTU',
                `Hi ${stu?.full_name || 'there'},\n\nGood news! Your request for "${req.subject_name}" has been marked as fulfilled.\n\nBrowse the latest study materials here: ${SITE_URL}/notes${trackUrl ? `\n\nTrack your request anytime (no login needed): ${trackUrl}` : ''}\n\nBest regards,\nCampusDeskAKTU Team`,
                'CampusDeskAKTU Team', 'Support', undefined, true
              )
            }
          } else {
            await sendCustomEmail(
              email,
              'Update on your content request — CampusDeskAKTU',
              `Hi ${stu?.full_name || 'there'},\n\nThank you for your content request for "${req.subject_name}". After review, we're unable to add this resource right now.${rejectionReason ? `\n\nReason: ${String(rejectionReason).slice(0, 500)}` : ''}\n\nYou can browse existing materials, submit a different request, or reply to this email / use your tracking link to appeal if you think this is a mistake: ${SITE_URL}/student/requests${trackUrl ? `\n\nRequest details: ${trackUrl}` : ''}\n\nBest regards,\nCampusDeskAKTU Team`,
              'CampusDeskAKTU Team', 'Support', undefined, true
            )
          }
        }
      } catch {}
    }

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
