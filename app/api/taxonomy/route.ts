export const revalidate = 300

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

// Public taxonomy endpoint for the homepage quick filter:
// courses → semesters → subjects (id, name, code).
// Only entities with at least one published+approved resource are returned,
// so filter dropdowns never offer empty options.
export async function GET() {
  try {
    const supabase = createServiceClient()
    const [coursesRes, semestersRes, subjectsRes, resourcesRes] = await Promise.all([
      supabase.from('courses').select('id,name,code').eq('is_active', true).order('name'),
      supabase.from('semesters').select('id,course_id,semester_number,name').eq('is_active', true).order('semester_number'),
      supabase.from('subjects').select('id,semester_id,name,code').eq('is_active', true).order('name'),
      supabase.from('resources').select('course_id,semester_id,subject_id').eq('is_published', true).eq('status', 'approved'),
    ]) as any[]

    const courses = coursesRes.data || []
    const semesters = semestersRes.data || []
    const subjects = subjectsRes.data || []
    const resources = resourcesRes.data || []

    // Which entities have ≥1 resource (direct FK)
    const courseHas = new Set<string>()
    const semHas = new Set<string>()
    const subHas = new Set<string>()
    for (const r of resources) {
      if (r.course_id) courseHas.add(r.course_id)
      if (r.semester_id) semHas.add(r.semester_id)
      if (r.subject_id) subHas.add(r.subject_id)
    }

    // Propagate upward: a subject with resources makes its semester
    // and course "have content" even if resources lack semester/course FKs.
    const subBySem = new Map<string, any[]>()
    for (const s of subjects) {
      const arr = subBySem.get(s.semester_id) || []
      arr.push(s)
      subBySem.set(s.semester_id, arr)
    }
    const semByCourse = new Map<string, any[]>()
    for (const s of semesters) {
      const arr = semByCourse.get(s.course_id) || []
      arr.push(s)
      semByCourse.set(s.course_id, arr)
    }

    const semesterHasContent = (semId: string): boolean => {
      if (semHas.has(semId)) return true
      return (subBySem.get(semId) || []).some((s: any) => subHas.has(s.id))
    }
    const courseHasContent = (courseId: string): boolean => {
      if (courseHas.has(courseId)) return true
      return (semByCourse.get(courseId) || []).some((s: any) => semesterHasContent(s.id))
    }

    const out = courses
      .filter((c: any) => courseHasContent(c.id))
      .map((c: any) => ({
        id: c.id, name: c.name, code: c.code,
        semesters: (semByCourse.get(c.id) || [])
          .filter((s: any) => semesterHasContent(s.id))
          .map((s: any) => ({
            id: s.id,
            semester_number: s.semester_number,
            name: s.name,
            subjects: (subBySem.get(s.id) || [])
              .filter((sub: any) => subHas.has(sub.id))
              .map((sub: any) => ({ id: sub.id, name: sub.name, code: sub.code })),
          })),
      }))
      .filter((c: any) => c.semesters.length > 0)

    return NextResponse.json({ courses: out })
  } catch {
    return NextResponse.json({ courses: [] }, { status: 200 })
  }
}
