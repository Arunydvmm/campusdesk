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
  'img', 'picture', 'source',
  'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'defs', 'linearGradient', 'radialGradient', 'stop',
  'style',
]

const ALLOWED_ATTR = [
  'href', 'title', 'target', 'rel', 'src', 'alt', 'width', 'height',
  'colspan', 'rowspan', 'scope', 'class', 'id', 'style', 'loading',
  'viewBox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'd', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'points',
  'offset', 'stop-color', 'stop-opacity', 'opacity', 'transform',
  'text-anchor', 'font-size', 'font-family', 'font-weight',
  'xmlns', 'preserveAspectRatio', 'role', 'aria-label',
]

export function sanitizeHtml(html: string): string {
  if (!html) return ''
  return sanitizeHtmlLib(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: Object.fromEntries(ALLOWED_ATTR.map(a => [a, ['*']])),
    allowedSchemes: ['http', 'https', 'mailto', 'tel', 'data'],
    allowedSchemesByTag: { img: ['http', 'https', 'data'], source: ['http', 'https', 'data'] },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, rel: 'noopener noreferrer' },
      }),
    },
  })
}
