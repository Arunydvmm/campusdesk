// All timestamps are stored in UTC (timestamptz). The audience is Indian
// students/admins, so every displayed date/time is pinned to IST — this also
// keeps server-rendered (UTC) and client-rendered output identical.
const TZ = 'Asia/Kolkata'

function toDate(v?: string | null): Date | null {
  if (!v) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

/** e.g. "08/12/2026" or "8 Dec 2026" with opts */
export function formatDate(v?: string | null, opts?: Intl.DateTimeFormatOptions): string {
  const d = toDate(v)
  if (!d) return '—'
  return d.toLocaleDateString('en-IN', { timeZone: TZ, ...opts })
}

/** e.g. "08/12/2026, 2:34:56 pm" or custom opts */
export function formatDateTime(v?: string | null, opts?: Intl.DateTimeFormatOptions): string {
  const d = toDate(v)
  if (!d) return '—'
  return d.toLocaleString('en-IN', { timeZone: TZ, ...opts })
}

/** e.g. "8 Dec, 02:34 pm" */
export function formatShortDateTime(v?: string | null): string {
  return formatDateTime(v, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
