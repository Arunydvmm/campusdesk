import { NextResponse } from 'next/server'
import { getUserProfile } from '@/lib/auth/session'
import { testDriveConnection } from '@/lib/services/google-drive'

export async function GET() {
  const hasOAuth = !!((process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_DRIVE_CLIENT_ID) &&
    (process.env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_DRIVE_CLIENT_SECRET) &&
    (process.env.GOOGLE_REFRESH_TOKEN || process.env.GOOGLE_DRIVE_REFRESH_TOKEN))
  const hasSA = !!((process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_EMAIL) &&
    (process.env.GOOGLE_PRIVATE_KEY || process.env.GOOGLE_DRIVE_PRIVATE_KEY))
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID || process.env.GOOGLE_FOLDER_ID
  const vars = {
    auth: hasOAuth ? 'oauth' : hasSA ? 'service_account' : 'none',
    GOOGLE_DRIVE_FOLDER_ID: !!folderId,
  }
  const allSet = (hasOAuth || hasSA) && !!folderId
  return NextResponse.json({
    configured: allSet,
    vars,
    // Diagnostic: names of Google-related env vars visible to this deployment (values never exposed)
    googleEnvKeys: Object.keys(process.env).filter(k => k.toUpperCase().includes('GOOGLE')).sort(),
    deployment: {
      env: process.env.VERCEL_ENV || 'unknown',
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'unknown',
    },
    instructions: {
      step1: 'Go to https://console.cloud.google.com and create a project',
      step2: 'Enable the Google Drive API',
      step3: 'Create OAuth 2.0 credentials (Desktop app)',
      step4: 'Get a refresh token via OAuth2 Playground: https://developers.google.com/oauthplayground',
      step5: 'Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN in your .env.local',
      step6: '(Optional) Create a Drive folder and set GOOGLE_DRIVE_FOLDER_ID',
    },
  })
}

// POST — super admin only: run a real Drive connectivity test
export async function POST() {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Super admin access required' }, { status: 403 })
    }
    const result = await testDriveConnection()
    return NextResponse.json(result)
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message || 'Connection test failed' }, { status: 500 })
  }
}
