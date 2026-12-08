import { NextResponse, type NextRequest } from 'next/server'

// Maintenance mode gate.
// Flag lives in cms_content (page_type='system', section_key='maintenance'),
// toggled from /superadmin dashboard. Public pages are rewritten to
// /maintenance; admin/superadmin/api paths are excluded via the matcher
// so panels keep working during an outage.

let cache: { enabled: boolean; at: number } | null = null
const TTL_MS = 20_000 // edge instances re-check the flag every 20s

async function maintenanceEnabled(): Promise<boolean> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.enabled
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return false

    const res = await fetch(
      `${url}/rest/v1/cms_content?page_type=eq.system&section_key=eq.maintenance&select=content&limit=1`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        cache: 'no-store',
      }
    )
    if (!res.ok) throw new Error(`flag fetch ${res.status}`)

    const rows = await res.json()
    let enabled = false
    try {
      enabled = !!JSON.parse(rows?.[0]?.content || '{}')?.enabled
    } catch {}
    cache = { enabled, at: Date.now() }
    return enabled
  } catch {
    // Fail open — a broken check must never take the site down by itself.
    // Still cache briefly so a Supabase outage doesn't add latency per request.
    if (!cache) cache = { enabled: false, at: Date.now() }
    return cache.enabled
  }
}

export async function proxy(request: NextRequest) {
  if (await maintenanceEnabled()) {
    const url = request.nextUrl.clone()
    url.pathname = '/maintenance'
    url.search = ''
    return NextResponse.rewrite(url)
  }
  return NextResponse.next()
}

export const config = {
  // Everything EXCEPT: api routes, Next internals, the maintenance page
  // itself, admin/superadmin panels (+ their login pages), and files
  // with extensions (images, fonts, robots.txt, sitemap.xml, ...).
  matcher: ['/((?!api|_next|maintenance|admin|superadmin|.*\\..*).*)'],
}
