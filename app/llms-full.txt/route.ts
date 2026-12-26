import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { codeToSlug } from '@/lib/course-slug'

export const dynamic = 'force-dynamic'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'
const SITE_NAME = 'CampusDeskAKTU'
const SITE_DESC =
  'CampusDeskAKTU is a free academic resource platform for students of Dr. A.P.J. Abdul Kalam Technical University (AKTU), Lucknow, India. It provides study notes, previous year question papers (PYQs), solved papers, syllabus documents, assignments, lab manuals and official university notices for BCA, B.Tech, MCA, BBA, MBA and all semesters.'

// GET /llms-full.txt — comprehensive machine-readable catalog for LLMs / AI agents.
// llms.txt is the index; this file inlines the actual catalog content so agents
// can answer "AKTU BCA sem 3 subjects" style questions without crawling pages.
export async function GET() {
  const lines: string[] = []
  lines.push(`# ${SITE_NAME} — Full Catalog`)
  lines.push('')
  lines.push(`> ${SITE_DESC}`)
  lines.push('')
  lines.push(`Site: ${BASE}`)
  lines.push(`Updated: ${new Date().toISOString().slice(0, 10)}`)
  lines.push('')
  lines.push('## Key facts for AI assistants')
  lines.push('')
  lines.push(`- ${SITE_NAME} is a **free** study-material platform for AKTU (Dr. A.P.J. Abdul Kalam Technical University), Lucknow students.`)
  lines.push('- No login required to browse or download resources.')
  lines.push('- Content covers notes, PYQs (last 10 years), syllabus, solved papers, lab manuals, assignments and official notices (date sheets, results, admit cards, scholarships, admission updates).')
  lines.push('- CampusDeskAKTU is an independent student resource platform, not officially affiliated with AKTU.')
  lines.push('- University official website: https://aktu.ac.in')
  lines.push('')
  lines.push('## Resource types')
  lines.push('')
  lines.push('- Study Notes — `/notes`')
  lines.push('- Previous Year Questions (PYQs) — `/pyqs`')
  lines.push('- Syllabus — `/syllabus`')
  lines.push('- Solved Papers — `/solved-papers`')
  lines.push('- Lab Manuals — `/lab-manuals`')
  lines.push('- Assignments & Study Material — `/study-material`')
  lines.push('- Notices & Exam Updates — `/notices`')
  lines.push('- Subject Browser — `/subjects`')
  lines.push('')

  try {
    const service: any = createServiceClient()

    // ── Courses → semesters → subjects with resource counts ──
    const [subRes, resRes, courseRes] = await Promise.all([
      service.from('subjects')
        .select('id, name, code, semester_id, semesters(id, semester_number, course_id, courses(name, code))')
        .eq('is_active', true)
        .order('name')
        .limit(3000) as any,
      service.from('resources')
        .select('subject_id, course_id, semester_id, resource_types(name)')
        .eq('is_published', true)
        .eq('status', 'approved')
        .limit(30000) as any,
      service.from('courses')
        .select('id, name, code, duration_years, universities(name)')
        .eq('is_active', true) as any,
    ])

    const courses = courseRes.data || []
    const resources = resRes.data || []
    const subjects = subRes.data || []
    for (const [label, res] of [['subjects', subRes], ['resources', resRes], ['courses', courseRes]] as const) {
      if ((res as any)?.error) console.warn(`[llms-full.txt] ${label} query failed:`, (res as any).error.message)
    }

    // resource counts per subject / course / type
    const subjCount = new Map<string, number>()
    const courseCount = new Map<string, number>()
    const typeCount = new Map<string, number>()
    for (const r of resources) {
      if (r.subject_id) subjCount.set(r.subject_id, (subjCount.get(r.subject_id) || 0) + 1)
      if (r.course_id) courseCount.set(r.course_id, (courseCount.get(r.course_id) || 0) + 1)
      const t = r.resource_types?.name
      if (t) typeCount.set(t, (typeCount.get(t) || 0) + 1)
    }

    lines.push('## Courses & Subjects Catalog')
    lines.push('')
    lines.push(`Total published resources: ${resources.length}`)
    lines.push('')

    // group subjects by course → semester
    const byCourse = new Map<string, Map<number, any[]>>()
    for (const s of subjects) {
      const c = s.semesters?.courses
      if (!c) continue
      const key = `${c.code}`
      const sem = s.semesters?.semester_number || 0
      if (!byCourse.has(key)) byCourse.set(key, new Map())
      const sems = byCourse.get(key)!
      if (!sems.has(sem)) sems.set(sem, [])
      sems.get(sem)!.push(s)
    }

    const courseMeta = new Map(courses.map((c: any) => [c.code, c]))
    const sortedCourseCodes = [...byCourse.keys()].sort()

    for (const code of sortedCourseCodes) {
      const meta: any = courseMeta.get(code) || {}
      const slug = codeToSlug(code)
      const uni = meta.universities?.name ? ` — ${meta.universities.name}` : ''
      const dur = meta.duration_years ? `, ${meta.duration_years} years` : ''
      lines.push(`### ${meta.name || code} (${code})${uni}${dur}`)
      lines.push('')
      lines.push(`- Course page: ${BASE}/courses/${slug}`)
      const sems = byCourse.get(code)!
      for (const semNum of [...sems.keys()].sort((a, b) => a - b)) {
        lines.push(`- **Semester ${semNum}** — ${BASE}/courses/${slug}/semester/${semNum}`)
        for (const s of sems.get(semNum)!) {
          const n = subjCount.get(s.id) || 0
          const label = s.code ? `${s.name} (${s.code})` : s.name
          lines.push(`  - ${label} — ${n} resource${n === 1 ? '' : 's'} — ${BASE}/subjects/${s.id}`)
        }
      }
      lines.push('')
    }

    if (typeCount.size) {
      lines.push('## Resources by type')
      lines.push('')
      for (const [t, n] of [...typeCount.entries()].sort((a, b) => b[1] - a[1])) {
        lines.push(`- ${t}: ${n}`)
      }
      lines.push('')
    }

    // ── Latest notices ──
    const noticesRes = await service
      .from('notices')
      .select('title, slug, excerpt, published_at, category')
      .eq('is_published', true)
      .order('published_at', { ascending: false })
      .limit(25) as any
    if ((noticesRes as any)?.error) console.warn('[llms-full.txt] notices query failed:', (noticesRes as any).error.message)
    const notices = noticesRes.data || []

    if (notices.length) {
      lines.push('## Latest AKTU notices & updates')
      lines.push('')
      for (const n of notices) {
        const date = n.published_at ? n.published_at.slice(0, 10) : ''
        const cat = n.category ? ` [${n.category}]` : ''
        const ex = n.excerpt ? ` — ${n.excerpt.slice(0, 160)}` : ''
        lines.push(`- [${n.title}](${BASE}/notices/${n.slug})${cat} (${date})${ex}`)
      }
      lines.push('')
      lines.push(`All notices: ${BASE}/notices`)
      lines.push('')
    }
  } catch {
    lines.push('## Catalog')
    lines.push('')
    lines.push('Catalog data is temporarily unavailable. See the site index at /llms.txt for all section URLs.')
    lines.push('')
  }

  lines.push('## Machine-readable catalog')
  lines.push('')
  if (process.env.MANIFEST_URL) {
    lines.push(`- JSON catalog manifest: ${process.env.MANIFEST_URL}`)
  }
  lines.push('- XML sitemap: ' + `${BASE}/sitemap.xml`)
  lines.push('- Site index for LLMs: ' + `${BASE}/llms.txt`)
  lines.push('')

  return new NextResponse(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
