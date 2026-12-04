'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useCallback } from 'react'

export default function TopLoadingBar() {
  const pathname = usePathname()
  const [progress, setProgress] = useState(0)
  const [visible, setVisible] = useState(false)
  const prevPath = useRef(pathname)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const startProgress = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setVisible(true)
    setProgress(0)
    let p = 0
    intervalRef.current = setInterval(() => {
      p += p < 30 ? 8 : p < 60 ? 4 : p < 80 ? 2 : 0.5
      if (p >= 90) { clearInterval(intervalRef.current!); p = 90 }
      setProgress(p)
    }, 60)
  }, [])

  const finishProgress = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setProgress(100)
    timeoutRef.current = setTimeout(() => {
      setVisible(false)
      setProgress(0)
    }, 400)
  }, [])

  // Detect route change completion
  useEffect(() => {
    if (prevPath.current !== pathname) {
      prevPath.current = pathname
      finishProgress()
    }
  }, [pathname, finishProgress])

  // Intercept ALL link clicks to start loading bar immediately
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a')
      if (!target) return
      const href = target.getAttribute('href')
      if (!href) return
      // Only internal links, not anchors, not external
      if (href.startsWith('/') && !href.startsWith('//') && !target.hasAttribute('target')) {
        // Don't trigger for same page
        const cleanHref = href.split('?')[0].split('#')[0]
        const cleanCurrent = pathname.split('?')[0].split('#')[0]
        if (cleanHref !== cleanCurrent) {
          startProgress()
        }
      }
    }
    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [pathname, startProgress])

  if (!visible) return null

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999,
      height: 3, background: 'transparent', pointerEvents: 'none',
    }}>
      <div style={{
        height: '100%',
        width: `${progress}%`,
        background: 'linear-gradient(90deg, #2563eb, #7c3aed, #ec4899)',
        backgroundSize: '200% 100%',
        transition: progress === 100 ? 'width 0.2s ease-out' : 'width 0.4s ease-out',
        boxShadow: '0 0 10px rgba(37,99,235,0.6)',
      }} />
    </div>
  )
}
