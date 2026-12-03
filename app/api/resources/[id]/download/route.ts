import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession()
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    const supabase = await createServerSupabaseClient()

    // Fetch resource
    const { data: resource } = await supabase
      .from('resources')
      .select('id, file_url, is_published, status')
      .eq('id', id)
      .single() as any

    if (!resource) return NextResponse.json({ error: 'Resource not found' }, { status: 404 })
    if (!resource.is_published || resource.status !== 'approved') {
      return NextResponse.json({ error: 'Resource not available' }, { status: 403 })
    }

    // Log download
    try {
      await supabase.from('downloads').insert({ resource_id: id, user_id: session.user.id }) as any
      await supabase.from('resources').update({ download_count: supabase.rpc('increment') }).eq('id', id) as any
    } catch {}

    return NextResponse.json({ file_url: resource.file_url })
  } catch {
    return NextResponse.json({ error: 'Failed to process download' }, { status: 500 })
  }
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  return POST(request, { params })
}
