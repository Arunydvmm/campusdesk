'use client'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

export default function TopLoadingBar() {
  const pathname = usePathname()
  const [width, setWidth] = useState(0)
  const [opacity, setOpacity] = useState(0)
  const [visible, setVisible] = useState(false)
  const prevPath = useRef(pathname)
  const t1 = useRef<ReturnType<typeof setTimeout> | null>(null)
  const t2 = useRef<ReturnType<typeof setTimeout> | null>(null)
  const t3 = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (prevPath.current === pathname) return
    prevPath.current = pathname

    // Reset and start
    if (t1.current) clearTimeout(t1.current)
    if (t2.current) clearTimeout(t2.current)
    if (t3.current) clearTimeout(t3.current)

    setVisible(true)
    setOpacity(1)
    setWidth(0)

    t1.current = setTimeout(() => setWidth(85), 50)
    t2.current = setTimeout(() => setWidth(100), 400)
    t3.current = setTimeout(() => {
      setOpacity(0)
      setTimeout(() => { setVisible(false); setWidth(0) }, 300)
    }, 700)

    return () => {
      if (t1.current) clearTimeout(t1.current)
      if (t2.current) clearTimeout(t2.current)
      if (t3.current) clearTimeout(t3.current)
    }
  }, [pathname])

  if (!visible) return null

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        zIndex: 9999,
        opacity,
        transition: 'opacity 0.3s ease',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${width}%`,
          background: 'linear-gradient(90deg, #2563eb, #7c3aed)',
          transition: width === 0 ? 'none' : width < 100 ? 'width 0.35s ease-out' : 'width 0.2s ease-in',
          borderRadius: '0 2px 2px 0',
        }}
      />
    </div>
  )
}
