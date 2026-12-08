export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

interface ImportRow {
  course_code: string
  course_name: string
  semester_number: number
  subject_code: string
  subject_name: string
  subject_type?: string
  credits?: number
  description?: string
}

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { rows, mode, filename, targetCourseId } = body as {
      rows: ImportRow[]
      mode: 'create_only' | 'update_existing'
      filename?: string
      targetCourseId?: string
    }

    if (!rows || !Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: 'No rows provided' }, { status: 400 })
    }
    if (!mode || !['create_only', 'update_existing'].includes(mode)) {
      return NextResponse.json({ error: 'mode must be create_only or update_existing' }, { status: 400 })
    }

    const service = createServiceClient()

    // Create import record
    const { data: importRecord, error: importErr } = await service
      .from('academic_imports')
      .insert({
        filename: filename || 'import.xlsx',
        imported_by: profile.id,
        mode,
        status: 'processing',
        total_rows: rows.length,
      })
      .select()
      .single() as any

    if (importErr || !importRecord) {
      return NextResponse.json({ error: importErr?.message || 'Failed to create import record' }, { status: 500 })
    }

    const importId = importRecord.id

    // Get first active university as fallback
    const { data: defaultUni } = await service
      .from('universities')
      .select('id')
      .eq('is_active', true)
      .order('created_at')
      .limit(1)
      .single() as any

    const defaultUniversityId = defaultUni?.id || null

    // Optional target course — when set, every row imports under this course
    let targetCourse: any = null
    if (targetCourseId) {
      const { data: course } = await service
        .from('courses')
        .select('id, university_id, name, code')
        .eq('id', targetCourseId)
        .maybeSingle() as any
      if (!course) {
        return NextResponse.json({ error: 'Selected course not found' }, { status: 400 })
      }
      targetCourse = course
    }

    // Cache for courses and semesters to avoid duplicate lookups
    const courseCache: Record<string, any> = {}
    const semesterCache: Record<string, any> = {}

    let created = 0
    let updated = 0
    let skipped = 0
    let failed = 0
    const errors: { row: number; message: string }[] = []
    const logs: any[] = []

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      const rowNumber = i + 1

      try {
        // 1. Find or create course (skipped when a target course is selected)
        const courseKey = (row.course_code || '').toUpperCase()
        let course = targetCourse || courseCache[courseKey]

        if (!course) {
          const { data: existingCourse } = await service
            .from('courses')
            .select('id, university_id, name, code')
            .eq('code', courseKey)
            .maybeSingle() as any

          if (existingCourse) {
            course = existingCourse
          } else {
            const { data: newCourse, error: courseErr } = await service
              .from('courses')
              .insert({
                code: courseKey,
                name: row.course_name,
                university_id: defaultUniversityId,
                is_active: true,
              })
              .select('id, university_id, name, code')
              .single() as any

            if (courseErr || !newCourse) {
              throw new Error(`Failed to create course ${courseKey}: ${courseErr?.message}`)
            }
            course = newCourse
            logs.push({
              import_id: importId,
              row_number: rowNumber,
              course_code: row.course_code,
              subject_code: row.subject_code,
              action: 'create',
              status: 'success',
              entity_type: 'course',
              entity_id: course.id,
              message: `Created course ${courseKey}`,
            })
          }
          courseCache[courseKey] = course
        }

        const universityId = course.university_id || defaultUniversityId

        // 2. Find or create semester
        const semesterKey = `${course.id}_${row.semester_number}`
        let semester = semesterCache[semesterKey]

        if (!semester) {
          const { data: existingSemester } = await service
            .from('semesters')
            .select('id, course_id, semester_number')
            .eq('course_id', course.id)
            .eq('semester_number', row.semester_number)
            .maybeSingle() as any

          if (existingSemester) {
            semester = existingSemester
          } else {
            const { data: newSemester, error: semErr } = await service
              .from('semesters')
              .insert({
                course_id: course.id,
                semester_number: row.semester_number,
                name: `Semester ${row.semester_number}`,
                is_active: true,
              })
              .select('id, course_id, semester_number')
              .single() as any

            if (semErr || !newSemester) {
              throw new Error(`Failed to create semester ${row.semester_number} for course ${courseKey}: ${semErr?.message}`)
            }
            semester = newSemester
            logs.push({
              import_id: importId,
              row_number: rowNumber,
              course_code: row.course_code,
              subject_code: row.subject_code,
              action: 'create',
              status: 'success',
              entity_type: 'semester',
              entity_id: semester.id,
              message: `Created semester ${row.semester_number} for course ${courseKey}`,
            })
          }
          semesterCache[semesterKey] = semester
        }

        // 3. Find or create/update subject
        const { data: existingSubject } = await service
          .from('subjects')
          .select('id, code, name, credits, description')
          .eq('course_id', course.id)
          .eq('semester_id', semester.id)
          .eq('code', row.subject_code)
          .maybeSingle() as any

        if (existingSubject) {
          if (mode === 'create_only') {
            skipped++
            logs.push({
              import_id: importId,
              row_number: rowNumber,
              course_code: row.course_code,
              subject_code: row.subject_code,
              action: 'skip',
              status: 'skipped',
              message: `Subject ${row.subject_code} already exists in course ${courseKey} semester ${row.semester_number}`,
            })
          } else {
            // update_existing: upsert
            const { error: updateErr } = await service
              .from('subjects')
              .update({
                name: row.subject_name,
                credits: row.credits || null,
                description: row.description || null,
              })
              .eq('id', existingSubject.id) as any

            if (updateErr) throw new Error(`Failed to update subject ${row.subject_code}: ${updateErr.message}`)
            updated++
            logs.push({
              import_id: importId,
              row_number: rowNumber,
              course_code: row.course_code,
              subject_code: row.subject_code,
              action: 'update',
              status: 'success',
              entity_type: 'subject',
              entity_id: existingSubject.id,
              previous_values: {
                name: existingSubject.name,
                credits: existingSubject.credits,
                description: existingSubject.description,
              },
              message: `Updated subject ${row.subject_code}`,
            })
          }
        } else {
          // Insert new subject
          const { data: newSubject, error: insertErr } = await service
            .from('subjects')
            .insert({
              university_id: universityId,
              course_id: course.id,
              semester_id: semester.id,
              code: row.subject_code,
              name: row.subject_name,
              credits: row.credits || null,
              description: row.description || null,
              is_active: true,
            })
            .select('id')
            .single() as any

          if (insertErr || !newSubject) throw new Error(`Failed to insert subject ${row.subject_code}: ${insertErr?.message}`)
          created++
          logs.push({
            import_id: importId,
            row_number: rowNumber,
            course_code: row.course_code,
            subject_code: row.subject_code,
            action: 'create',
            status: 'success',
            entity_type: 'subject',
            entity_id: newSubject.id,
            message: `Created subject ${row.subject_code}`,
          })
        }
      } catch (rowError: any) {
        failed++
        errors.push({ row: rowNumber, message: rowError.message })
        logs.push({
          import_id: importId,
          row_number: rowNumber,
          course_code: row.course_code,
          subject_code: row.subject_code,
          action: 'error',
          status: 'error',
          message: rowError.message,
        })
      }
    }

    // Bulk insert logs
    if (logs.length > 0) {
      await service.from('academic_import_logs').insert(logs)
    }

    // Update import record with final counts
    await service
      .from('academic_imports')
      .update({
        status: failed > 0 && created === 0 && updated === 0 ? 'failed' : 'completed',
        created_rows: created,
        updated_rows: updated,
        skipped_rows: skipped,
        failed_rows: failed,
      })
      .eq('id', importId)

    return NextResponse.json({
      success: true,
      importId,
      created,
      updated,
      skipped,
      failed,
      errors,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
