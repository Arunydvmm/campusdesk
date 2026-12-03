/**
 * Convert any course code to a URL-safe slug.
 * "BCA"        → "bca"
 * "B.Tech CSE" → "btech-cse"
 * "M.Tech"     → "mtech"
 * null/undefined → "unknown"
 */
export function codeToSlug(code: string | null | undefined): string {
  if (!code) return 'unknown'
  return code
    .toLowerCase()
    .replace(/\./g, '')       // remove dots
    .replace(/[^a-z0-9]+/g, '-') // non-alphanumeric → dash
    .replace(/-+/g, '-')      // collapse multiple dashes
    .replace(/^-|-$/g, '')    // trim leading/trailing dashes
}

/**
 * Reverse a slug back to a likely code for display only.
 * This is a best-effort conversion — the DB lookup should use the slug directly.
 */
export function slugToCode(slug: string): string {
  if (!slug) return ''
  // Try to restore dots: "btech" → "B.Tech", "mtech" → "M.Tech"
  return slug
    .replace(/^btech/, 'B.Tech')
    .replace(/^mtech/, 'M.Tech')
    .replace(/-/g, ' ')
    .replace(/\b(\w)/g, (c) => c.toUpperCase())
}
