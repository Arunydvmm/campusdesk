'use client'
import { ReactNode } from 'react'
import { usePathname } from 'next/navigation'

interface Props {
  children: ReactNode
}

export default function PageTransition({ children }: Props) {
  const pathname = usePathname()

  return (
    <div key={pathname} className="page-enter">
      {children}
    </div>
  )
}
