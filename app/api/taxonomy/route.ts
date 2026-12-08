export const revalidate = 300

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

// Public taxonomy endpoint for the homepage quick filter:
// courses → semesters → subjects (id, name, code).
export async function GET() {
  try {
    const supabase = createServiceClient()
    const [coursesRes, semestersRes, subjectsRes] = await Promise.all([
      supabase.from('courses').select('id,name,code').eq('is_active', true).order('name'),
      supabase.from('semesters').select('id,course_id,semester_number,name').eq('is_active', true).order('semester_number'),
      supabase.from('subjects').select('id,semester_id,name,code').eq('is_active', true).order('name'),
    ]) as any[]

    const courses = coursesRes.data || []
    const semesters = semestersRes.data || []
    const subjects = subjectsRes.data || []

    const semByCourse = new Map<string, any[]>()
    for (const s of semesters) {
      const arr = semByCourse.get(s.course_id) || []
      arr.push({ id: s.id, semester_number: s.semester_number, name: s.name })
      semByCourse.set(s.course_id, arr)
    }
    const subBySem = new Map<string, any[]>()
    for (const s of subjects) {
      const arr = subBySem.get(s.semester_id) || []
      arr.push({ id: s.id, name: s.name, code: s.code })
      subBySem.set(s.semester_id, arr)
    }

    return NextResponse.json({
      courses: courses.map((c: any) => ({
        id: c.id, name: c.name, code: c.code,
        semesters: (semByCourse.get(c.id) || []).map((s: any) => ({
          ...s,
          subjects: subBySem.get(s.id) || [],
        })),
      })),
    })
  } catch (e: any) {
    return NextResponse.json({ courses: [] }, { status: 200 })
  }
}
