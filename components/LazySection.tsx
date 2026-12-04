'use client'
import { ReactNode, useEffect, useRef, useState } from 'react'

type AnimationType = 'fadeInUp' | 'fadeIn' | 'slideLeft' | 'scaleIn'

const animationClassMap: Record<AnimationType, string> = {
  fadeInUp: 'animate-fade-in-up',
  fadeIn:   'animate-fade-in',
  slideLeft: 'animate-slide-left',
  scaleIn:  'animate-scale-in',
}

interface Props {
  children: ReactNode
  animation?: AnimationType
  delay?: number
  threshold?: number
  className?: string
}

export default function LazySection({
  children,
  animation = 'fadeIn',
  delay = 0,
  threshold = 0.1,
  className,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (delay > 0) {
            setTimeout(() => setVisible(true), delay)
          } else {
            setVisible(true)
          }
          observer.unobserve(el)
        }
      },
      { threshold }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [delay, threshold])

  const animClass = animationClassMap[animation]
  const combinedClass = [visible ? animClass : '', className].filter(Boolean).join(' ')

  return (
    <div
      ref={ref}
      className={combinedClass || undefined}
      style={{ opacity: visible ? undefined : 0 }}
    >
      {children}
    </div>
  )
}
