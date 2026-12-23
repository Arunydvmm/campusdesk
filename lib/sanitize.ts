import sanitizeHtmlLib from 'sanitize-html'

// Sanitize admin-authored HTML for public rendering.
// Allows rich formatting: tables, lists, headings, inline styles, images, SVG charts.
// Pure-JS (no jsdom) — safe for Next.js serverless.
const ALLOWED_TAGS = [
  'a', 'b', 'strong', 'i', 'em', 'u', 's', 'del', 'ins', 'mark', 'small', 'sub', 'sup',
  'p', 'br', 'hr', 'blockquote', 'pre', 'code',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'colgroup', 'col',
  'div', 'span', 'section', 'article', 'header', 'footer', 'figure', 'figcaption',
  'nav', 'main', 'details', 'summary',
  'img', 'picture', 'source',
  'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'defs', 'linearGradient', 'radialGradient', 'stop',
  'style',
]

const ALLOWED_ATTR = [
  'href', 'title', 'target', 'rel', 'src', 'alt', 'width', 'height',
  'colspan', 'rowspan', 'scope', 'class', 'id', 'style', 'loading', 'open',
  'viewBox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'd', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'points',
  'offset', 'stop-color', 'stop-opacity', 'opacity', 'transform',
  'text-anchor', 'font-size', 'font-family', 'font-weight',
  'xmlns', 'preserveAspectRatio', 'role', 'aria-label',
]

// Fix pasted links that lack a scheme (e.g. "aktujofficial.com/x" or
// "www.example.com") — browsers treat them as relative URLs and they 404.
function fixHref(href: string | undefined): string | undefined {
  if (!href) return href
  const h = href.trim()
  if (/^(https?:|mailto:|tel:|data:|\/|#)/i.test(h) && !h.startsWith('//')) return h
  // Protocol-relative "//example.com/x" → absolute https
  if (h.startsWith('//')) return `https:${h}`
  // Looks like a bare domain (has a dot, no spaces) → make it absolute https
  if (/^[^\s/]+\.[^\s/]+/.test(h)) return `https://${h}`
  return h
}

// Embedded <style> blocks in notice HTML contain global selectors
// (body, nav a, table, .c …) that would restyle the whole site. Scope every
// selector under .notice-content so the notice keeps its design without
// leaking styles into the page chrome.
function scopeCss(css: string): string {
  return css.replace(/([^{}@]+)\{([^{}]*)\}/g, (_m, sel: string, body: string) => {
    const scoped = sel
      .split(',')
      .map(s => {
        const t = s.trim()
        if (!t || t.startsWith('@') || t.startsWith('(')) return t
        return `.notice-content ${t}`
      })
      .join(',')
    return `${scoped}{${body}}`
  })
}

export function sanitizeHtml(html: string): string {
  if (!html) return ''
  const out = sanitizeHtmlLib(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: { '*': ALLOWED_ATTR },
    allowedSchemes: ['http', 'https', 'mailto', 'tel', 'data'],
    allowedSchemesByTag: { img: ['http', 'https', 'data'], source: ['http', 'https', 'data'] },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = fixHref(attribs.href) || attribs.href
        const isExternal = /^https?:/i.test(href || '')
        return {
          tagName,
          attribs: {
            ...attribs,
            href,
            ...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
          },
        }
      },
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, src: fixHref(attribs.src) || attribs.src },
      }),
    },
  })
  return out.replace(/<style>([\s\S]*?)<\/style>/gi, (_m, css: string) => `<style>${scopeCss(css)}</style>`)
}
