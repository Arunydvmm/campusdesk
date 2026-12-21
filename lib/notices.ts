import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestResources, manifestToRow } from '@/lib/manifest'

export const NOTICE_CATEGORIES = {
  notice:     { label: 'AKTU Notices',            short: 'Notice',     icon: '📢', color: '#1d4ed8', bg: '#eff6ff' },
  exam:       { label: 'Exam Schedule & Datesheet',short: 'Exam',     icon: '🗓️', color: '#b45309', bg: '#fffbeb' },
  results:    { label: 'Results & Admit Cards',   short: 'Results',    icon: '🏆', color: '#047857', bg: '#ecfdf5' },
  scholarship:{ label: 'Scholarship & Admissions',short: 'Scholarship',icon: '🎓', color: '#7c3aed', bg: '#f5f3ff' },
} as const

export type NoticeCategory = keyof typeof NOTICE_CATEGORIES

const LIST_SELECT = 'id, title, slug, category, excerpt, is_published, published_at, views, created_at'

export async function getPublishedNotices(category?: string, limit = 100) {
  try {
    const service: any = createServiceClient()
    let q = service.from('notices').select(LIST_SELECT)
      .eq('is_published', true)
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(limit) as any
    if (category && category !== 'all' && category in NOTICE_CATEGORIES) {
      q = q.eq('category', category)
    }
    const { data, error } = await q
    if (!error) return data || []
  } catch {}
  return []
}

export async function getNoticeBySlug(slug: string) {
  try {
    const service: any = createServiceClient()
    const { data } = await service.from('notices').select('*').eq('slug', slug).eq('is_published', true).maybeSingle() as any
    return data || null
  } catch {
    return null
  }
}

// Latest published resources — resources are always the priority content
export async function getLatestResources(limit = 6) {
  try {
    const service: any = createServiceClient()
    const { data } = await service
      .from('resources')
      .select('id, title, description, download_count, resource_types(name, icon, slug), subjects(name), courses(name, code), semesters(semester_number)')
      .eq('is_published', true).eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(limit) as any
    if (data && data.length > 0) return data
  } catch {}
  // manifest fallback
  try {
    const m = await getManifest()
    return manifestResources(m)
      .sort((a: any, b: any) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, limit)
      .map(manifestToRow)
  } catch {
    return []
  }
}
