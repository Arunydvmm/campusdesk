// Short URL slugs for notices — first ~5 words, max 48 chars.
export function noticeSlugify(text: string): string {
  const base = text.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  const words = base.split('-').filter(Boolean).slice(0, 5)
  let slug = words.join('-').slice(0, 48).replace(/-[^-]*$/, '') || base.slice(0, 48)
  slug = slug.replace(/-+$/g, '')
  return slug || `notice-${Date.now().toString(36)}`
}
