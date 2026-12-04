'use client'
import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

// Wraps a Next.js Link with an immediate visual ripple on tap/click
// Use instead of plain <Link> for navigation buttons in student portal
export function QuickLink({
  href,
  children,
  style,
  className,
}: {
  href: string
  children: React.ReactNode
  style?: React.CSSProperties
  className?: string
}) {
  const [pressed, setPressed] = useState(false)

  return (
    <Link
      href={href}
      style={{
        ...style,
        transform: pressed ? 'scale(0.97)' : 'scale(1)',
        transition: 'transform 0.1s ease, opacity 0.1s ease',
        opacity: pressed ? 0.85 : 1,
        display: style?.display || 'inline-flex',
      }}
      className={className}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onMouseLeave={() => setPressed(false)}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => setPressed(false)}
    >
      {children}
    </Link>
  )
}

// Loading button — shows spinner during async operations
export function LoadingButton({
  onClick,
  children,
  loadingText = 'Loading…',
  style,
  disabled,
  type = 'button',
}: {
  onClick?: () => Promise<void> | void
  children: React.ReactNode
  loadingText?: string
  style?: React.CSSProperties
  disabled?: boolean
  type?: 'button' | 'submit'
}) {
  const [loading, setLoading] = useState(false)
  const [isPending, startTransition] = useTransition()

  const isLoading = loading || isPending

  async function handleClick() {
    if (!onClick || isLoading) return
    setLoading(true)
    try {
      await onClick()
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      type={type}
      onClick={handleClick}
      disabled={disabled || isLoading}
      style={{
        ...style,
        cursor: (disabled || isLoading) ? 'not-allowed' : 'pointer',
        opacity: (disabled || isLoading) ? 0.75 : 1,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        transition: 'transform 0.1s ease, opacity 0.15s ease',
      }}
    >
      {isLoading ? (
        <>
          <span style={{
            width: 14, height: 14, border: '2px solid currentColor',
            borderTopColor: 'transparent', borderRadius: '50%',
            animation: 'spin 0.6s linear infinite', display: 'inline-block', flexShrink: 0,
          }} />
          {loadingText}
        </>
      ) : children}
    </button>
  )
}
