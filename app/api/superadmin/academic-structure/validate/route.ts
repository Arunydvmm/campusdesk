export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

interface ParsedRow {
  rowNumber: number
  course_code: string
  course_name: string
  semester_number: string | number
  subject_code: string
  subject_name: string
  subject_type?: string
  credits?: string | number
  description?: string
}

interface ValidationError {
  row: number
  field: string
  message: string
}

interface PreviewRow {
  rowNumber: number
  course_code: string
  course_name: string
  semester_number: number | string
  subject_code: string
  subject_name: string
  status: 'valid' | 'error'
}

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Optional target course — when set, course columns in the file are ignored
    const targetCourseId = String(formData.get('course_id') || '')
    let targetCourse: { id: string; code: string | null; name: string } | null = null
    if (targetCourseId) {
      const service = createServiceClient()
      const { data: course } = await service
        .from('courses')
        .select('id, code, name')
        .eq('id', targetCourseId)
        .maybeSingle() as any
      if (!course) {
        return NextResponse.json({ error: 'Selected course not found' }, { status: 400 })
      }
      targetCourse = course
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const wb = XLSX.read(buffer, { type: 'buffer' })

    // Use first sheet
    const sheetName = wb.SheetNames[0]
    const ws = wb.Sheets[sheetName]
    const rawRows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(ws, { defval: '' })

    const errors: ValidationError[] = []
    const preview: PreviewRow[] = []
    let validRows = 0

    for (let i = 0; i < rawRows.length; i++) {
      const raw = rawRows[i] as Record<string, unknown>
      const rowNumber = i + 2 // 1-indexed with header on row 1

      const row: ParsedRow = {
        rowNumber,
        course_code: targetCourse ? (targetCourse.code || targetCourse.name) : String(raw['course_code'] || '').trim(),
        course_name: targetCourse ? targetCourse.name : String(raw['course_name'] || '').trim(),
        semester_number: raw['semester_number'] !== undefined ? raw['semester_number'] as string | number : '',
        subject_code: String(raw['subject_code'] || '').trim(),
        subject_name: String(raw['subject_name'] || '').trim(),
        subject_type: String(raw['subject_type'] || '').trim(),
        credits: raw['credits'] !== undefined ? raw['credits'] as string | number : '',
        description: String(raw['description'] || '').trim(),
      }

      const rowErrors: ValidationError[] = []

      if (!targetCourse) {
        if (!row.course_code) {
          rowErrors.push({ row: rowNumber, field: 'course_code', message: 'course_code is required' })
        }
        if (!row.course_name) {
          rowErrors.push({ row: rowNumber, field: 'course_name', message: 'course_name is required' })
        }
      }
      if (!row.subject_code) {
        rowErrors.push({ row: rowNumber, field: 'subject_code', message: 'subject_code is required' })
      }
      if (!row.subject_name) {
        rowErrors.push({ row: rowNumber, field: 'subject_name', message: 'subject_name is required' })
      }

      const semNum = Number(row.semester_number)
      if (row.semester_number === '' || row.semester_number === null || row.semester_number === undefined) {
        rowErrors.push({ row: rowNumber, field: 'semester_number', message: 'semester_number is required' })
      } else if (isNaN(semNum) || !Number.isInteger(semNum) || semNum < 1 || semNum > 12) {
        rowErrors.push({ row: rowNumber, field: 'semester_number', message: 'semester_number must be a whole number between 1 and 12' })
      }

      if (row.credits !== '' && row.credits !== null && row.credits !== undefined) {
        const credits = Number(row.credits)
        if (isNaN(credits)) {
          rowErrors.push({ row: rowNumber, field: 'credits', message: 'credits must be a number' })
        }
      }

      errors.push(...rowErrors)

      preview.push({
        rowNumber,
        course_code: row.course_code,
        course_name: row.course_name,
        semester_number: row.semester_number,
        subject_code: row.subject_code,
        subject_name: row.subject_name,
        status: rowErrors.length === 0 ? 'valid' : 'error',
      })

      if (rowErrors.length === 0) validRows++
    }

    const totalRows = rawRows.length
    const errorRows = totalRows - validRows

    return NextResponse.json({
      valid: errors.length === 0,
      totalRows,
      validRows,
      errorRows,
      errors,
      preview,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
