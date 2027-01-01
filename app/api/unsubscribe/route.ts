import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

// GET/POST /api/unsubscribe?token=<uuid>
// One-click unsubscribe for bulk/announcement mail. GET also works so the
// link in the email footer and List-Unsubscribe header both function.
async function handle(token: string | null) {
  if (!token || !/^[a-f0-9-]{36}$/i.test(token)) {
    return NextResponse.json({ error: 'Invalid unsubscribe link' }, { status: 400 })
  }
  const service = createServiceClient()
  const { data, error } = await (service.from('student_emails') as any)
    .update({ unsubscribed_at: new Date().toISOString() })
    .eq('unsubscribe_token', token)
    .select('email')
    .maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Link not found' }, { status: 404 })
  return NextResponse.json({ success: true, email: data.email })
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token')
  return handle(token)
}

export async function POST(request: Request) {
  try {
    const url = new URL(request.url)
    let token = url.searchParams.get('token')
    // Mail clients send body "List-Unsubscribe=One-Click"; also accept JSON {token}
    if (!token) {
      const ct = request.headers.get('content-type') || ''
      if (ct.includes('application/json')) {
        const j = await request.json().catch(() => ({}))
        token = j?.token || null
      }
    }
    return handle(token)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
