'use client'

import { useState } from 'react'
import Link from 'next/link'
import NavUser from './NavUser'

const LINKS = [
  { href: '/courses', label: 'Courses' },
  { href: '/notes', label: 'Notes' },
  { href: '/pyqs', label: 'PYQs' },
  { href: '/syllabus', label: 'Syllabus' },
  { href: '/subjects', label: 'Subjects' },
  { href: '/notices', label: 'Notices' },
]

// Hamburger menu shown only on <=760px viewports (cd-mobile-nav CSS).
// The desktop link row is hidden at the same breakpoint.
export default function MobileNav() {
  const [open, setOpen] = useState(false)
  return (
    <div className="cd-mobile-nav">
      <button
        className="cd-mobile-burger"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        {open ? '✕' : '☰'}
      </button>
      {open && (
        <div className="cd-mobile-panel">
          {LINKS.map(l => (
            <Link key={l.href} href={l.href} className="cd-nav-link" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <div style={{ borderTop: '1px solid #e2e8f0', marginTop: 6, paddingTop: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <NavUser />
          </div>
        </div>
      )}
    </div>
  )
}
