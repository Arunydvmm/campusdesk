'use client'
import { usePathname } from 'next/navigation'
import Link from 'next/link'

const tabs = [
  { href: '/student',          icon: '🏠', label: 'Home'    },
  { href: '/courses',          icon: '📚', label: 'Browse'  },
  { href: '/student/queries',  icon: '💬', label: 'Queries' },
  { href: '/notes',            icon: '📝', label: 'Notes'   },
]

export default function MobileBottomNav() {
  const path = usePathname()

  return (
    <nav style={{
      position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 100,
      background: '#fff',
      borderTop: '1px solid #e2e8f0',
      boxShadow: '0 -4px 20px rgba(0,0,0,0.08)',
      display: 'flex',
      paddingBottom: 'env(safe-area-inset-bottom, 8px)',
      fontFamily: 'ui-sans-serif,system-ui,sans-serif',
    }}>
      {tabs.map(t => {
        const active = path === t.href || (t.href !== '/student' && path.startsWith(t.href))
        return (
          <Link key={t.href} href={t.href} style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', padding: '10px 4px 6px', textDecoration: 'none',
            color: active ? '#2563eb' : '#94a3b8',
            transition: 'color 0.15s',
            minHeight: 56,
          }}>
            <span style={{ fontSize: 22, lineHeight: 1, marginBottom: 3 }}>{t.icon}</span>
            <span style={{ fontSize: 11, fontWeight: active ? 700 : 500, lineHeight: 1 }}>{t.label}</span>
            {active && <span style={{ position: 'absolute', top: 0, width: 32, height: 3, borderRadius: 999, background: 'linear-gradient(90deg,#2563eb,#4f46e5)' }} />}
          </Link>
        )
      })}
    </nav>
  )
}
