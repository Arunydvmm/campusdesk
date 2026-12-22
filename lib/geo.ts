// Extract visitor geo from Vercel edge headers (free, no external API).
// x-vercel-ip-country → ISO country code (e.g. "IN")
// x-vercel-ip-city    → URL-encoded city name (e.g. "Lucknow")
export function getRequestGeo(request: Request): { country: string | null; city: string | null } {
  try {
    const h = request.headers
    let country = h.get('x-vercel-ip-country') || null
    let city = h.get('x-vercel-ip-city') || null
    if (city) {
      try { city = decodeURIComponent(city) } catch {}
      city = city.slice(0, 100)
    }
    if (country) country = country.slice(0, 10)
    return { country, city }
  } catch {
    return { country: null, city: null }
  }
}

// ISO country code → flag emoji (regional indicator symbols)
export function countryFlag(code: string | null | undefined): string {
  if (!code || code.length !== 2) return ''
  const c = code.toUpperCase()
  return String.fromCodePoint(...[...c].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65))
}
