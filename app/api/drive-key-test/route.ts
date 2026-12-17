import { NextResponse } from 'next/server'
import { getUserProfile } from '@/lib/auth/session'

// GET — test private key format
export async function GET() {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const privateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY
    const serviceAccountEmail = process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_EMAIL

    const diagnostics = {
      privateKey: {
        exists: !!privateKey,
        length: privateKey?.length || 0,
        startsWith: privateKey?.substring(0, 50) || 'N/A',
        endsWith: privateKey?.substring(privateKey.length - 50) || 'N/A',
        hasNewlines: privateKey?.includes('\n') || false,
        hasEscapedNewlines: privateKey?.includes('\\n') || false,
        lineCount: privateKey?.split('\n').length || 0,
        firstLine: privateKey?.split('\n')[0] || 'N/A',
        lastLine: privateKey?.split('\n').pop() || 'N/A',
      },
      serviceAccount: {
        email: serviceAccountEmail,
        isValid: serviceAccountEmail?.includes('@') && serviceAccountEmail?.includes('.iam.gserviceaccount.com')
      }
    }

    return NextResponse.json(diagnostics)

  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
