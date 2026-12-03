// Convert course code to URL slug
// "BCA" → "bca"
// "B.Tech CSE" → "btech-cse"
// "B.Tech IT" → "btech-it"
// "MCA" → "mca"
export function codeToSlug(code: string): string {
  return code
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function slugToCode(slug: string): string {
  // Map known slugs back to codes
  const map: Record<string, string> = {
    'bca': 'BCA',
    'btech-cse': 'B.Tech CSE',
    'btech-it': 'B.Tech IT',
    'mca': 'MCA',
  }
  return map[slug.toLowerCase()] || slug.toUpperCase()
}
