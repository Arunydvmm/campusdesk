import { NextResponse } from 'next/server'

export async function GET() {
  const vars = {
    GOOGLE_CLIENT_ID:      !!process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET:  !!process.env.GOOGLE_CLIENT_SECRET,
    GOOGLE_REFRESH_TOKEN:  !!process.env.GOOGLE_REFRESH_TOKEN,
    GOOGLE_DRIVE_FOLDER_ID: !!process.env.GOOGLE_DRIVE_FOLDER_ID,
  }
  const allSet = Object.values(vars).slice(0, 3).every(Boolean)
  return NextResponse.json({
    configured: allSet,
    vars,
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
