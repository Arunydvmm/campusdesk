export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import * as XLSX from 'xlsx'

export async function GET() {
  try {
    const wb = XLSX.utils.book_new()

    // Sheet 1: Academic Structure headers + empty rows
    const headers = [
      'course_code',
      'course_name',
      'semester_number',
      'subject_code',
      'subject_name',
      'subject_type',
      'credits',
      'description',
    ]
    const ws1 = XLSX.utils.aoa_to_sheet([headers])
    XLSX.utils.book_append_sheet(wb, ws1, 'Academic Structure')

    // Sheet 2: Instructions
    const instructions = [
      ['Column', 'Required', 'Description'],
      ['course_code', 'Yes', 'Unique code for the course (e.g. BCA, MCA, BTECH_CS)'],
      ['course_name', 'Yes', 'Full name of the course (e.g. Bachelor of Computer Applications)'],
      ['semester_number', 'Yes', 'Semester number (1-12 as a number)'],
      ['subject_code', 'Yes', 'Unique subject code within the course (e.g. BCA101)'],
      ['subject_name', 'Yes', 'Full subject name (e.g. Introduction to Programming)'],
      ['subject_type', 'No', 'Type of subject (e.g. theory, practical, elective)'],
      ['credits', 'No', 'Number of credits (number)'],
      ['description', 'No', 'Optional description of the subject'],
      ['', '', ''],
      ['Notes:', '', ''],
      ['- One row per subject', '', ''],
      ['- course_code and course_name must be consistent for the same course', '', ''],
      ['- semester_number must be a whole number between 1 and 12', '', ''],
      ['- credits must be a number if provided', '', ''],
      ['- Duplicate subject codes within the same course+semester will be handled per import mode', '', ''],
    ]
    const ws2 = XLSX.utils.aoa_to_sheet(instructions)
    XLSX.utils.book_append_sheet(wb, ws2, 'Instructions')

    // Sheet 3: Sample Data (BCA examples)
    const sampleHeaders = [
      'course_code',
      'course_name',
      'semester_number',
      'subject_code',
      'subject_name',
      'subject_type',
      'credits',
      'description',
    ]
    const sampleRows = [
      ['BCA', 'Bachelor of Computer Applications', 1, 'BCA101', 'Introduction to Programming', 'theory', 4, 'Basics of programming using C language'],
      ['BCA', 'Bachelor of Computer Applications', 1, 'BCA102', 'Mathematics I', 'theory', 3, 'Calculus and algebra'],
      ['BCA', 'Bachelor of Computer Applications', 2, 'BCA201', 'Data Structures', 'theory', 4, 'Arrays, linked lists, trees, and graphs'],
    ]
    const ws3 = XLSX.utils.aoa_to_sheet([sampleHeaders, ...sampleRows])
    XLSX.utils.book_append_sheet(wb, ws3, 'Sample Data')

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="academic_structure_template.xlsx"',
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
