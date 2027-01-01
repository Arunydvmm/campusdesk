import type { SupabaseClient } from '@supabase/supabase-js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Record a student/contact email into the student_emails directory.
 * Called whenever we learn an email (content request, query, contact form).
 * Upserts on email — updates name/source/last_seen on repeat submissions.
 */
export async function recordStudentEmail(
  service: SupabaseClient,
  opts: { email?: string | null; name?: string | null; source: string; userId?: string | null }
) {
  const email = (opts.email || '').trim().toLowerCase()
  if (!EMAIL_RE.test(email)) return
  const name = (opts.name || '').trim().slice(0, 120) || null
  try {
    await (service.from('student_emails') as any).upsert({
      email,
      name,
      source: opts.source,
      user_id: opts.userId || null,
      last_seen_at: new Date().toISOString(),
    }, { onConflict: 'email' })
  } catch (e: any) {
    console.warn('[student-emails] record failed:', e?.message)
  }
}
