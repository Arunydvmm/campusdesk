export const dynamic = 'force-dynamic'

import { NextResponse, after } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'
import { noticeSlugify as slugify } from '@/lib/notice-slug'
import { notifyNewNotice } from '@/lib/push'

const CATEGORIES = ['notice', 'exam', 'results', 'scholarship'] as const

function canManageNotices(profile: any) {
  return profile && (profile.role === 'super_admin' || profile.role === 'admin')
}

// GET /api/superadmin/notices — list all notices (super_admin only)
export async function GET() {
  try {
    const profile = await getUserProfile() as any
    if (!canManageNotices(profile)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const service: any = createServiceClient()
    const { data, error } = await service
      .from('notices')
      .select('id, title, slug, category, excerpt, content_html, is_published, published_at, views, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(500) as any
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ notices: data || [] })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 })
  }
}

// POST /api/superadmin/notices — create a notice
export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!canManageNotices(profile)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const body = await request.json()
    const title = String(body.title || '').trim().slice(0, 200)
    const category = CATEGORIES.includes(body.category) ? body.category : 'notice'
    const contentHtml = String(body.content_html || '').slice(0, 200000)
    if (!title || !contentHtml) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 })
    }

    const service: any = createServiceClient()
    let slug = slugify(String(body.slug || '').trim() || title)
    // ensure uniqueness
    const { data: existing } = await service.from('notices').select('id').eq('slug', slug).maybeSingle() as any
    if (existing) slug = `${slug}-${Date.now().toString(36)}`

    const { data, error } = await service.from('notices').insert({
      title,
      slug,
      category,
      excerpt: String(body.excerpt || '').trim().slice(0, 500) || null,
      content_html: contentHtml,
      is_published: !!body.is_published,
      published_at: body.is_published ? new Date().toISOString() : null,
      created_by: profile.id,
    }).select('id, slug').single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Created notice: ${title} [${category}]`,
      category: 'content', resourceId: data?.id, resourceType: 'notice',
      newValue: { slug: data?.slug, is_published: !!body.is_published },
    })

    // Push notification to subscribed devices when published
    if (body.is_published && data?.slug) {
      const notice = { title, slug: data.slug, excerpt: body.excerpt || null, category }
      after(() => notifyNewNotice(notice).catch(() => {}))
    }

    return NextResponse.json({ ok: true, id: data?.id, slug: data?.slug })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 })
  }
}
