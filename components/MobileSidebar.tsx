'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface NavItem { href: string; label: string }

interface Props {
  navItems: NavItem[]
  title: string
  color: string        // gradient e.g. 'linear-gradient(180deg,#4c1d95,#5b21b6)'
  email?: string
  signOutAction?: string
}

export default function MobileSidebar({ navItems, title, color, email, signOutAction = '/api/auth/signout' }: Props) {
  const [open, setOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // Close sidebar on route change
  useEffect(() => { setOpen(false) }, [pathname])

  const sidebarContent = (
    <>
      <div style={{ padding: '20px 16px 14px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: '#fff' }}>{title}</div>
        {isMobile && (
          <button type="button" onClick={() => setOpen(false)}
            style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)', fontSize: 20, cursor: 'pointer', lineHeight: 1, padding: 4 }}>
            ✕
          </button>
        )}
      </div>
      <nav style={{ flex: 1, padding: '10px 8px', overflowY: 'auto' }}>
        {navItems.map(item => {
          const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))
          return (
            <Link key={item.href} href={item.href} style={{
              display: 'block', padding: '10px 12px', borderRadius: 8,
              color: active ? '#fff' : 'rgba(255,255,255,0.75)',
              textDecoration: 'none', fontSize: 14, fontWeight: active ? 700 : 500,
              marginBottom: 2,
              background: active ? 'rgba(255,255,255,0.15)' : 'transparent',
            }}>
              {item.label}
            </Link>
          )
        })}
      </nav>
      {email && (
        <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginBottom: 6, wordBreak: 'break-all' }}>{email}</div>
          <form action={signOutAction} method="POST">
            <button type="submit" style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontWeight: 600 }}>
              Sign Out →
            </button>
          </form>
        </div>
      )}
    </>
  )

  if (!isMobile) {
    // Desktop: always-visible sidebar
    return (
      <aside style={{ width: 220, background: color, color: '#fff', display: 'flex', flexDirection: 'column', flexShrink: 0, height: '100vh', position: 'sticky', top: 0, overflowY: 'auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        {sidebarContent}
      </aside>
    )
  }

  // Mobile: hamburger + overlay
  return (
    <>
      {/* Hamburger button */}
      <button type="button" onClick={() => setOpen(true)}
        style={{
          position: 'fixed', top: 12, left: 12, zIndex: 200,
          width: 44, height: 44, borderRadius: 10,
          background: color.includes('1e3a8a') ? '#2563eb' : color.includes('059669') ? '#059669' : '#7c3aed',
          border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5,
          boxShadow: '0 2px 12px rgba(0,0,0,0.2)',
        }}>
        <span style={{ width: 20, height: 2, background: '#fff', borderRadius: 2 }} />
        <span style={{ width: 20, height: 2, background: '#fff', borderRadius: 2 }} />
        <span style={{ width: 20, height: 2, background: '#fff', borderRadius: 2 }} />
      </button>

      {/* Overlay */}
      {open && (
        <div onClick={() => setOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 300, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }} />
      )}

      {/* Slide-in sidebar */}
      <aside style={{
        position: 'fixed', top: 0, left: 0, bottom: 0, width: 260, zIndex: 400,
        background: color,
        color: '#fff', display: 'flex', flexDirection: 'column',
        transform: open ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.3s cubic-bezier(0.4,0,0.2,1)',
        overflowY: 'auto',
        fontFamily: 'ui-sans-serif,system-ui,sans-serif',
      }}>
        {sidebarContent}
      </aside>
    </>
  )
}
