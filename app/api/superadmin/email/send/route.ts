import { NextResponse } from 'next/server'
import { getUserProfile } from '@/lib/auth/session'
import { sendCustomEmail } from '@/lib/email'
import { logActivity } from '@/lib/permissions'

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { to, subject, body, senderName, senderRole } = await request.json()
    if (!to || !subject || !body) return NextResponse.json({ error: 'to, subject and body are required' }, { status: 400 })

    const adminEmail = process.env.ADMIN_EMAIL
    const result = await sendCustomEmail(to, subject, body, senderName || profile.full_name, senderRole || profile.role, adminEmail)

    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name,
      action: `Sent email: "${subject}" to ${Array.isArray(to) ? to.join(', ') : to}`,
      category: 'system',
    })

    return NextResponse.json({ success: true, id: result.id })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
