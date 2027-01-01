import { NextResponse } from 'next/server'
import { getUserProfile } from '@/lib/auth/session'
import { sendCustomEmail } from '@/lib/email'

export async function GET() {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const adminEmail = process.env.ADMIN_EMAIL
    const resendKey  = process.env.RESEND_API_KEY

    if (!resendKey) return NextResponse.json({ error: '❌ RESEND_API_KEY not set in environment variables', configured: false })
    if (!adminEmail) return NextResponse.json({ error: '❌ ADMIN_EMAIL not set in environment variables', configured: false })

    const result = await sendCustomEmail(
      adminEmail,
      '✅ CampusDesk Email Test',
      'This is a test email from CampusDesk.\n\nIf you received this, your email system is working correctly!\n\nResend API Key: Configured ✅\nAdmin Email: Configured ✅',
      profile.full_name || 'Super Admin',
      'Super Admin',
    )

    if (!result.ok) return NextResponse.json({ error: result.error, configured: true, sent: false })

    return NextResponse.json({
      success: true,
      message: `✅ Test email sent to ${adminEmail}`,
      resendId: result.id,
      configured: true,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
