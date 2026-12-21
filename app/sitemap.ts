import { MetadataRoute } from 'next'
import { createServiceClient } from '@/lib/supabase/server'
import { codeToSlug } from '@/lib/course-slug'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  // Static pages
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE, lastModified: now, changeFrequency: 'daily',   priority: 1.0 },
    { url: `${BASE}/courses`,   lastModified: now, changeFrequency: 'daily',   priority: 0.9 },
    { url: `${BASE}/notes`,     lastModified: now, changeFrequency: 'daily',   priority: 0.9 },
    { url: `${BASE}/pyqs`,      lastModified: now, changeFrequency: 'daily',   priority: 0.9 },
    { url: `${BASE}/syllabus`,  lastModified: now, changeFrequency: 'weekly',  priority: 0.8 },
    { url: `${BASE}/solved-papers`,  lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/lab-manuals`,    lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/study-material`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/notices`,   lastModified: now, changeFrequency: 'daily',   priority: 0.9 },
    { url: `${BASE}/subjects`,  lastModified: now, changeFrequency: 'weekly',  priority: 0.85 },
    { url: `${BASE}/about`,     lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${BASE}/contact`,   lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${BASE}/privacy`,   lastModified: now, changeFrequency: 'yearly',  priority: 0.2 },
    { url: `${BASE}/terms`,     lastModified: now, changeFrequency: 'yearly',  priority: 0.2 },
  ]

  try {
    const service = createServiceClient()

    // Course pages
    const { data: courses } = await service
      .from('courses').select('id, code, updated_at').eq('is_active', true) as any
    const courseRoutes: MetadataRoute.Sitemap = (courses || []).map((c: any) => ({
      url: `${BASE}/courses/${codeToSlug(c.code)}`,
      lastModified: c.updated_at ? new Date(c.updated_at) : now,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    }))

    // Semester pages
    const { data: semesters } = await service
      .from('semesters')
      .select('id, semester_number, course_id, courses(code), updated_at') as any
    const semesterRoutes: MetadataRoute.Sitemap = (semesters || [])
      .filter((s: any) => s.courses?.code)
      .map((s: any) => ({
        url: `${BASE}/courses/${codeToSlug(s.courses.code)}/semester/${s.semester_number}`,
        lastModified: s.updated_at ? new Date(s.updated_at) : now,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }))

    // Individual published resource pages
    const { data: resources } = await service
      .from('resources')
      .select('id, updated_at')
      .eq('is_published', true)
      .eq('status', 'approved')
      .order('updated_at', { ascending: false })
      .limit(500) as any
    const resourceRoutes: MetadataRoute.Sitemap = (resources || []).map((r: any) => ({
      url: `${BASE}/resources/${r.id}`,
      lastModified: r.updated_at ? new Date(r.updated_at) : now,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))

    // Published notice pages
    const { data: notices } = await service
      .from('notices')
      .select('slug, updated_at')
      .eq('is_published', true)
      .order('updated_at', { ascending: false })
      .limit(200) as any
    const noticeRoutes: MetadataRoute.Sitemap = (notices || []).map((n: any) => ({
      url: `${BASE}/notices/${n.slug}`,
      lastModified: n.updated_at ? new Date(n.updated_at) : now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }))

    // Subject pages
    const { data: subjectRows } = await service
      .from('subjects')
      .select('id, updated_at')
      .eq('is_active', true)
      .limit(500) as any
    const subjectRoutes: MetadataRoute.Sitemap = (subjectRows || []).map((s: any) => ({
      url: `${BASE}/subjects/${s.id}`,
      lastModified: s.updated_at ? new Date(s.updated_at) : now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))

    return [...staticRoutes, ...courseRoutes, ...semesterRoutes, ...resourceRoutes, ...noticeRoutes, ...subjectRoutes]
  } catch {
    return staticRoutes
  }
}
