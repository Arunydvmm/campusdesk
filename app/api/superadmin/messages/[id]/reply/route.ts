import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { sendCustomEmail } from '@/lib/email'
import { logActivity } from '@/lib/permissions'

// POST /api/superadmin/messages/[id]/reply — email the contact-form sender
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const { body } = await request.json()
    if (!body || !String(body).trim()) {
      return NextResponse.json({ error: 'Message body is required' }, { status: 400 })
    }

    const service = createServiceClient()
    const { data: msg, error } = await (service.from('contact_messages') as any)
      .select('id, name, email, subject')
      .eq('id', id)
      .single()
    if (error || !msg) return NextResponse.json({ error: 'Message not found' }, { status: 404 })

    const senderName = profile.full_name || profile.email
    const result = await sendCustomEmail(
      msg.email,
      `Re: ${msg.subject || 'Your message'} — CampusDeskAKTU`,
      `Hi ${msg.name || 'there'},\n\n${String(body).trim()}\n\n---\n${senderName}\nCampusDeskAKTU Support`,
      senderName, profile.role === 'super_admin' ? 'Super Admin' : 'Admin',
      profile.email || process.env.ADMIN_EMAIL // student replies reach the staff member
    )

    if (!result.ok) return NextResponse.json({ error: result.error || 'Email failed' }, { status: 500 })

    await (service.from('contact_messages') as any)
      .update({ status: 'replied', replied_at: new Date().toISOString() })
      .eq('id', id)

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Replied to contact message from ${msg.email}`,
      category: 'system',
    })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
