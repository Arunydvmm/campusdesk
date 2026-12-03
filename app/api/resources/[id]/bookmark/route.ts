import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession()
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    const supabase = await createServerSupabaseClient()

    // Check if already bookmarked
    const { data: existing } = await supabase
      .from('bookmarks')
      .select('id')
      .eq('resource_id', id)
      .eq('user_id', session.user.id)
      .single() as any

    if (existing) {
      // Remove bookmark
      await supabase.from('bookmarks').delete().eq('id', existing.id) as any
      return NextResponse.json({ bookmarked: false })
    } else {
      // Add bookmark
      await supabase.from('bookmarks').insert({ resource_id: id, user_id: session.user.id }) as any
      return NextResponse.json({ bookmarked: true })
    }
  } catch {
    return NextResponse.json({ error: 'Failed to toggle bookmark' }, { status: 500 })
  }
}
