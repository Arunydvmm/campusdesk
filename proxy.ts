import { NextResponse, type NextRequest } from 'next/server'

// Minimal proxy - no redirects, no auth checks
// Auth is handled by individual page layouts (server-side)
export async function proxy(request: NextRequest) {
  return NextResponse.next()
}

export const config = {
  matcher: [],
}
