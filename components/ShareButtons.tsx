'use client'

import { useState, useEffect } from 'react'

interface Props {
  url: string
  title: string
  text?: string
}

const btn: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 6,
  padding: '8px 14px', borderRadius: 10, fontSize: 13, fontWeight: 700,
  textDecoration: 'none', border: '1.5px solid #e2e8f0', background: '#fff',
  color: '#334155', cursor: 'pointer', transition: 'all .15s',
}

export default function ShareButtons({ url, title, text }: Props) {
  const [copied, setCopied] = useState(false)
  const [canNativeShare, setCanNativeShare] = useState(false)
  useEffect(() => { setCanNativeShare(typeof navigator !== 'undefined' && 'share' in navigator) }, [])
  const fullUrl = url.startsWith('http') ? url : `https://campusdeskaktu.online${url}`
  const shareText = text || title
  const enc = encodeURIComponent

  const links = [
    { label: 'WhatsApp', icon: '💬', href: `https://wa.me/?text=${enc(shareText + ' — ' + fullUrl)}`, bg: '#25D366', border: '#25D366', color: '#fff' },
    { label: 'Telegram', icon: '✈️', href: `https://t.me/share/url?url=${enc(fullUrl)}&text=${enc(shareText)}`, bg: '#229ED9', border: '#229ED9', color: '#fff' },
    { label: 'X', icon: '𝕏', href: `https://twitter.com/intent/tweet?text=${enc(shareText)}&url=${enc(fullUrl)}`, bg: '#0f172a', border: '#0f172a', color: '#fff' },
    { label: 'Facebook', icon: 'f', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(fullUrl)}`, bg: '#1877F2', border: '#1877F2', color: '#fff' },
  ]

  async function copy() {
    try {
      await navigator.clipboard.writeText(fullUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  async function nativeShare() {
    try {
      if (navigator.share) await navigator.share({ title, text: shareText, url: fullUrl })
      else await copy()
    } catch {}
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <span style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Share:</span>
      {links.map(l => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer"
          style={{ ...btn, background: l.bg, borderColor: l.border, color: l.color }}>
          {l.icon} {l.label}
        </a>
      ))}
      <button onClick={copy} style={btn}>{copied ? '✅ Copied!' : '🔗 Copy Link'}</button>
      {canNativeShare && (
        <button onClick={nativeShare} style={{ ...btn, background: '#f8fafc' }}>📤 More…</button>
      )}
    </div>
  )
}
