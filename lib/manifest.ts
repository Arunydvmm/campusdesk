// Catalog manifest — a JSON snapshot of all published resources + taxonomy,
// mirrored to a public GitHub file so the site keeps working when Supabase is down.
// See lib/manifest-sync.ts for how it's generated.

export interface ManifestResource {
  id: string
  title: string
  description: string | null
  year: number | null
  file_url: string | null
  file_size: number | null
  file_type: string | null
  storage_backend: string | null
  status: string | null
  is_published: boolean
  download_count: number
  view_count: number
  created_at: string | null
  published_at: string | null
  tags: string[] | null
  resource_type_id: string | null
  university_id: string | null
  course_id: string | null
  branch_id: string | null
  semester_id: string | null
  subject_id: string | null
  unit_id: string | null
  academic_year_id: string | null
  resource_type: { name: string; slug: string; icon: string | null; description: string | null } | null
  university: { name: string; short_name: string | null } | null
  course: { name: string; code: string | null; short_name?: string | null; duration_years: number | null } | null
  semester: { name: string; semester_number: number } | null
  subject: { name: string; code: string | null; description?: string | null } | null
}

export interface ManifestTaxonomy {
  resource_types: any[]
  courses: any[]
  semesters: any[]
  subjects: any[]
  universities: any[]
  branches: any[]
  units: any[]
  academic_years: any[]
}

export interface CatalogManifest {
  generated_at: string
  resources: ManifestResource[]
  taxonomy: ManifestTaxonomy
}

function manifestUrl(): string | null {
  if (process.env.MANIFEST_URL) return process.env.MANIFEST_URL
  const repo = process.env.MANIFEST_GITHUB_REPO // e.g. "owner/repo"
  if (!repo) return null
  const branch = process.env.MANIFEST_GITHUB_BRANCH || 'main'
  const path = process.env.MANIFEST_GITHUB_PATH || 'catalog/manifest.json'
  return `https://raw.githubusercontent.com/${repo}/${branch}/${path}`
}

let cached: { data: CatalogManifest | null; at: number } | null = null
const CACHE_MS = 60_000

/** Fetch the catalog manifest. Returns null if not configured or unreachable. */
export async function getManifest(): Promise<CatalogManifest | null> {
  const url = manifestUrl()
  if (!url) return null
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.data
  try {
    const headers: Record<string, string> = {}
    if (process.env.MANIFEST_GITHUB_TOKEN) {
      headers['Authorization'] = `Bearer ${process.env.MANIFEST_GITHUB_TOKEN}`
    }
    const res = await fetch(url, { headers, next: { revalidate: 300 } } as any)
    if (!res.ok) {
      cached = { data: null, at: Date.now() }
      return null
    }
    const data = (await res.json()) as CatalogManifest
    cached = { data, at: Date.now() }
    return data
  } catch {
    cached = { data: null, at: Date.now() }
    return null
  }
}

/** True when the manifest is configured (env vars present). */
export function isManifestConfigured(): boolean {
  return !!manifestUrl()
}

/** All published resources from the manifest (defensive: also filter status). */
export function manifestResources(m: CatalogManifest | null): ManifestResource[] {
  if (!m?.resources) return []
  return m.resources.filter(r => r.is_published && r.status === 'approved')
}

export function manifestResourceById(m: CatalogManifest | null, id: string): ManifestResource | null {
  return manifestResources(m).find(r => r.id === id) || null
}

export function manifestByTypeSlug(m: CatalogManifest | null, slug: string): ManifestResource[] {
  return manifestResources(m).filter(r => r.resource_type?.slug === slug)
}

export function manifestSearch(m: CatalogManifest | null, q: string): ManifestResource[] {
  const needle = q.toLowerCase()
  return manifestResources(m).filter(r =>
    r.title?.toLowerCase().includes(needle) ||
    r.description?.toLowerCase().includes(needle) ||
    r.subject?.name?.toLowerCase().includes(needle) ||
    r.course?.name?.toLowerCase().includes(needle) ||
    r.course?.code?.toLowerCase().includes(needle) ||
    r.subject?.code?.toLowerCase().includes(needle)
  )
}

export function manifestByCourse(m: CatalogManifest | null, courseId: string): ManifestResource[] {
  return manifestResources(m).filter(r => r.course_id === courseId)
}

export function manifestBySemester(m: CatalogManifest | null, semesterId: string): ManifestResource[] {
  return manifestResources(m).filter(r => r.semester_id === semesterId)
}

/**
 * Map a manifest resource to the row shape the listing pages expect
 * (Supabase join aliases: subjects/courses/semesters/resource_types/universities).
 */
export function manifestToRow(r: ManifestResource): any {
  return {
    ...r,
    subjects: r.subject,
    courses: r.course,
    semesters: r.semester,
    resource_types: r.resource_type,
    universities: r.university,
  }
}

/** Manifest courses shaped like the `courses` table query result. */
export function manifestCourses(m: CatalogManifest | null): any[] {
  return (m?.taxonomy?.courses || []).map((c: any) => ({
    id: c.id,
    name: c.name,
    code: c.code,
    duration_years: c.duration_years,
    universities: (Array.isArray(c.universities) ? c.universities[0] : c.universities) || c.university || null,
    _count: undefined,
  }))
}

/** Courses with resource_count / subject_count computed from manifest data. */
export function manifestCoursesWithCounts(m: CatalogManifest | null): any[] {
  const courses = (m?.taxonomy?.courses || []).filter((c: any) => c.is_active !== false)
  const res = manifestResources(m)
  const subjects = m?.taxonomy?.subjects || []
  return courses.map((c: any) => ({
    id: c.id,
    name: c.name,
    code: c.code,
    duration_years: c.duration_years,
    universities: (Array.isArray(c.universities) ? c.universities[0] : c.universities) || c.university || null,
    resource_count: res.filter(r => r.course_id === c.id).length,
    subject_count: subjects.filter((s: any) => s.course_id === c.id && s.is_active !== false).length,
  }))
}

/** Semesters of a course with subject/resource counts (for /courses/[slug]). */
export function manifestCourseSemesters(m: CatalogManifest | null, courseId: string): any[] {
  const semesters = (m?.taxonomy?.semesters || [])
    .filter((s: any) => s.course_id === courseId)
    .sort((a: any, b: any) => (a.semester_number || 0) - (b.semester_number || 0))
  const subjects = m?.taxonomy?.subjects || []
  const res = manifestResources(m)
  return semesters.map((sem: any) => ({
    id: sem.id,
    name: sem.name,
    semester_number: sem.semester_number,
    subject_count: subjects.filter((s: any) => s.semester_id === sem.id && s.is_active !== false).length,
    resource_count: res.filter(r => r.semester_id === sem.id).length,
  }))
}

/**
 * Full semester detail for /courses/[slug]/semester/[number]:
 * returns { semester, subjects, resourcesByType } or nulls when absent.
 */
export function manifestSemesterDetail(
  m: CatalogManifest | null,
  courseId: string,
  semNumber: number
): { semester: any; subjects: any[]; resourcesByType: Record<string, any[]> } {
  const semester = (m?.taxonomy?.semesters || []).find(
    (s: any) => s.course_id === courseId && s.semester_number === semNumber
  ) || null
  if (!semester) return { semester: null, subjects: [], resourcesByType: {} }

  const subjects = (m?.taxonomy?.subjects || [])
    .filter((s: any) => s.semester_id === semester.id && s.is_active !== false)
    .map((s: any) => ({ id: s.id, name: s.name, code: s.code }))
    .sort((a: any, b: any) => (a.name || '').localeCompare(b.name || ''))

  const resourcesByType: Record<string, any[]> = {}
  const pushRes = (r: ManifestResource, subjectName: string) => {
    const typeName = r.resource_type?.name || 'Other'
    if (!resourcesByType[typeName]) resourcesByType[typeName] = []
    resourcesByType[typeName].push({
      id: r.id,
      title: r.title,
      year: r.year,
      download_count: r.download_count,
      subject_name: subjectName,
      resource_type: typeName,
    })
  }

  for (const r of manifestResources(m)) {
    if (r.semester_id === semester.id) {
      pushRes(r, r.subject?.name || '')
    }
  }
  // Course-wide syllabus (no semester) shows on every semester
  for (const r of manifestResources(m)) {
    if (r.course_id === courseId && !r.semester_id && r.resource_type?.slug === 'syllabus') {
      const list = resourcesByType['Syllabus'] || (resourcesByType['Syllabus'] = [])
      if (!list.some((x: any) => x.id === r.id)) {
        list.push({
          id: r.id, title: r.title, year: r.year, download_count: r.download_count,
          subject_name: r.subject?.name || 'Course Syllabus', resource_type: 'Syllabus',
        })
      }
    }
  }

  return {
    semester: { id: semester.id, name: semester.name, semester_number: semester.semester_number },
    subjects,
    resourcesByType,
  }
}
