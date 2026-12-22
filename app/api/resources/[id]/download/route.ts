import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'
import { getManifest, manifestResourceById } from '@/lib/manifest'

// Crawlers/link-preview bots hit download URLs — don't count them as downloads
const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|discordbot|headless|preview|curl|wget|python-requests/i
const IP_RE = /^[0-9a-fA-F.:]+$/

// GET — direct redirect to file (no auth required for public resources).
// If Supabase is unreachable, falls back to the public catalog manifest
// (mirrored to GitHub) so downloads keep working during a DB outage.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const service = createServiceClient()

    const { data: resource, error } = await service
      .from('resources')
      .select('id, file_url, title, is_published, status, download_count')
      .eq('id', id)
      .single() as any

    // DB error or missing row → try the manifest fallback
    if (error || !resource) {
      const manifest = await getManifest()
      const fb = manifestResourceById(manifest, id)
      if (fb?.file_url && !fb.file_url.startsWith('pending-')) {
        return NextResponse.redirect(fb.file_url)
      }
      return new NextResponse('Resource not found', { status: 404 })
    }

    // Allow download if published/approved OR if file_url exists
    if (!resource.file_url || resource.file_url.startsWith('pending-')) {
      return new NextResponse('File not available yet', { status: 404 })
    }

    // Track download (non-blocking, best effort)
    try {
      const ua = request.headers.get('user-agent') || ''
      const isBot = BOT_RE.test(ua)
      const rawIp = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim()
        || request.headers.get('x-real-ip') || ''
      const ip = IP_RE.test(rawIp) ? rawIp : null

      if (!isBot) {
        const session = await getSession()

        // Dedupe: same IP downloading the same resource within 24h counts once
        let countIt = true
        try {
          const since = new Date(Date.now() - 86400000).toISOString()
          let q = (service.from('downloads') as any)
            .select('id').eq('resource_id', id).gte('created_at', since).limit(1)
          q = ip ? q.eq('ip_address', ip) : q.is('ip_address', null)
          const { data: recent } = await q
          if (recent?.length) countIt = false
        } catch { /* downloads table missing — count anyway */ }

        // Log the download (user_id nullable — guests tracked by IP)
        await (service.from('downloads') as any).insert({
          resource_id: id,
          user_id: session?.user?.id || null,
          ip_address: ip,
          user_agent: ua.slice(0, 300),
        }) as any

        if (countIt) {
          // Increment download count atomically (avoids lost updates from
          // concurrent read-then-write). Falls back to manual update if the
          // RPC function isn't deployed yet.
          const { error: rpcErr } = await (service as any).rpc('increment_download_count', { resource_id: id })
          if (rpcErr) {
            await (service.from('resources') as any)
              .update({ download_count: (resource.download_count || 0) + 1 })
              .eq('id', id) as any
          }
        }
      }
    } catch {}

    // Redirect directly to the file URL
    return NextResponse.redirect(resource.file_url)
  } catch (e: any) {
    // Last resort: manifest lookup even when the whole query threw
    try {
      const { id } = await params
      const manifest = await getManifest()
      const fb = manifestResourceById(manifest, id)
      if (fb?.file_url && !fb.file_url.startsWith('pending-')) {
        return NextResponse.redirect(fb.file_url)
      }
    } catch {}
    return new NextResponse('Download failed: ' + (e?.message || 'unknown'), { status: 500 })
  }
}

// POST — same as GET (for backwards compatibility)
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return GET(request, { params })
}
