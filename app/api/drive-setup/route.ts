import { NextResponse } from 'next/server'
import { getUserProfile } from '@/lib/auth/session'
import { testDriveConnection, diagnoseDriveEnv } from '@/lib/services/google-drive'

export async function GET() {
  // Diagnostic endpoint — reveals Drive config state and deployment
  // details (project id, commit). Super admin only.
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Super admin access required' }, { status: 403 })
    }
  } catch {
    return NextResponse.json({ error: 'Super admin access required' }, { status: 403 })
  }

  const diag = diagnoseDriveEnv()
  const isSuperAdmin = true

  // Human-readable summary of exactly what's wrong
  let summary: string
  if (diag.configured) {
    summary = 'All required env vars are present. Use POST (super admin) or the Storage page to run a live connection test.'
  } else {
    const googleKeys = Object.keys(process.env).filter(k => k.toUpperCase().includes('GOOGLE'))
    if (googleKeys.length === 0) {
      summary = 'No GOOGLE* env vars are reaching this deployment. They were likely added to a different Vercel project, or the deployment predates them — redeploy after adding.'
    } else {
      summary = diag.problems.join(' · ') || 'Configuration incomplete'
    }
  }

  return NextResponse.json({
    configured: diag.configured,
    authOk: diag.authOk,
    folderOk: diag.folderOk,
    summary,
    vars: diag.vars,
    problems: diag.problems,
    // Diagnostic: names of env vars visible to this deployment (super admin only, values never exposed)
    ...(isSuperAdmin ? {
      envKeys: Object.keys(process.env).filter(k => !k.startsWith('npm_')).sort(),
    } : {}),
    deployment: {
      env: process.env.VERCEL_ENV || 'unknown',
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'unknown',
      project: process.env.VERCEL_PROJECT_NAME || 'unknown',
      projectId: process.env.VERCEL_PROJECT_ID || 'unknown',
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
