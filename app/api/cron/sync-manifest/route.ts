import { NextRequest, NextResponse } from 'next/server'
import { syncManifestToGitHub, buildManifest } from '@/lib/manifest-sync'

// GET /api/cron/sync-manifest — Vercel Cron (or manual with CRON_SECRET).
// Rebuilds the public catalog manifest and mirrors it to GitHub so the
// site can keep serving resources if Supabase goes down.
export async function GET(request: NextRequest) {
  const auth = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && auth !== `Bearer ${cronSecret}`) {
    // Also allow ?secret= for manual browser triggers
    if (request.nextUrl.searchParams.get('secret') !== cronSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  try {
    const manifest = await buildManifest()
    const sync = await syncManifestToGitHub()
    return NextResponse.json({
      ok: sync.ok,
      resources: manifest.resources.length,
      generated_at: manifest.generated_at,
      sync,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'sync failed' }, { status: 500 })
  }
}
