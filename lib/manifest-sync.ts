import { after } from 'next/server'
import { pingIndexNow } from '@/lib/indexnow'
import { createServiceClient } from '@/lib/supabase/server'
import type { CatalogManifest, ManifestResource } from '@/lib/manifest'

/**
 * Build a full catalog snapshot from Supabase: every published+approved
 * resource (with joined taxonomy names) plus the taxonomy tables themselves.
 * Used both for the GitHub mirror and as the shape pages fall back to.
 */
export async function buildManifest(): Promise<CatalogManifest> {
  const supabase = createServiceClient()

  const [resourcesRes, typesRes, coursesRes, semestersRes, subjectsRes, universitiesRes, branchesRes, unitsRes, yearsRes] =
    await Promise.all([
      supabase.from('resources')
        .select(`
          id, title, description, year, file_url, file_size, file_type,
          storage_backend, status, is_published, download_count, view_count,
          created_at, published_at, tags,
          resource_type_id, university_id, course_id, branch_id,
          semester_id, subject_id, unit_id, academic_year_id,
          resource_type:resource_types(name, slug, icon, description),
          university:universities(name, short_name),
          course:courses(name, code, duration_years),
          semester:semesters(name, semester_number),
          subject:subjects(name, code, description)
        `)
        .eq('is_published', true)
        .eq('status', 'approved')
        .order('created_at', { ascending: false })
        .limit(5000) as any,
      supabase.from('resource_types').select('*').eq('is_active', true) as any,
      supabase.from('courses').select('id,name,code,duration_years,is_active,university_id,universities(name,short_name)').eq('is_active', true) as any,
      supabase.from('semesters').select('*').order('semester_number') as any,
      supabase.from('subjects').select('id,name,code,course_id,semester_id,is_active').eq('is_active', true) as any,
      supabase.from('universities').select('*') as any,
      supabase.from('branches').select('*') as any,
      supabase.from('units').select('*') as any,
      supabase.from('academic_years').select('*') as any,
    ])

  const resources: ManifestResource[] = (resourcesRes.data || []).map((r: any) => ({
    ...r,
    // normalize joined relations (supabase may return object or array)
    resource_type: Array.isArray(r.resource_type) ? r.resource_type[0] : r.resource_type,
    university: Array.isArray(r.university) ? r.university[0] : r.university,
    course: Array.isArray(r.course) ? r.course[0] : r.course,
    semester: Array.isArray(r.semester) ? r.semester[0] : r.semester,
    subject: Array.isArray(r.subject) ? r.subject[0] : r.subject,
  }))

  return {
    generated_at: new Date().toISOString(),
    resources,
    taxonomy: {
      resource_types: typesRes.data || [],
      courses: coursesRes.data || [],
      semesters: semestersRes.data || [],
      subjects: subjectsRes.data || [],
      universities: universitiesRes.data || [],
      branches: branchesRes.data || [],
      units: unitsRes.data || [],
      academic_years: yearsRes.data || [],
    },
  }
}

/**
 * Push the manifest to the configured GitHub repo via the Contents API.
 * Requires MANIFEST_GITHUB_TOKEN (contents:write), MANIFEST_GITHUB_REPO (owner/repo),
 * MANIFEST_GITHUB_BRANCH, MANIFEST_GITHUB_PATH.
 * No-op (returns {skipped:true}) when not configured.
 */
export async function syncManifestToGitHub(): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const token = process.env.MANIFEST_GITHUB_TOKEN
  const repo = process.env.MANIFEST_GITHUB_REPO
  if (!token || !repo) return { ok: true, skipped: true }

  const branch = process.env.MANIFEST_GITHUB_BRANCH || 'main'
  const path = process.env.MANIFEST_GITHUB_PATH || 'catalog/manifest.json'

  try {
    const manifest = await buildManifest()
    const content = Buffer.from(JSON.stringify(manifest)).toString('base64')

    // Contents API needs the current file SHA to update an existing file.
    let sha: string | undefined
    const getRes = await fetch(
      `https://api.github.com/repos/${repo}/contents/${path}?ref=${branch}`,
      { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } }
    )
    if (getRes.ok) {
      const existing = await getRes.json() as any
      sha = existing.sha
    }

    const putRes = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: `chore: update catalog manifest (${manifest.resources.length} resources)`,
        content,
        branch,
        ...(sha ? { sha } : {}),
      }),
    })

    if (!putRes.ok) {
      const text = await putRes.text()
      return { ok: false, error: `GitHub API ${putRes.status}: ${text.slice(0, 300)}` }
    }
    // Content changed — notify IndexNow (Bing/ChatGPT-search/Copilot discovery)
    pingIndexNow().catch(() => {})
    return { ok: true }
  } catch (e: any) {
    return { ok: false, error: e?.message || 'sync failed' }
  }
}

/**
 * Schedule a manifest sync after the response is sent (Next.js `after`).
 * Safe to call from route handlers; never throws and never blocks the response.
 */
export function scheduleManifestSync(): void {
  const run = async () => {
    await syncManifestToGitHub().catch(() => {})
    await pingIndexNow().catch(() => {})
  }
  try {
    after(run)
  } catch {
    // Outside a request context (e.g. build) — run detached.
    run().catch(() => {})
  }
}
