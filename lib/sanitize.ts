import DOMPurify from 'isomorphic-dompurify'

// Sanitize admin-authored HTML for public rendering.
// Allows rich formatting: tables, lists, headings, inline styles, images, SVG charts.
const ALLOWED_TAGS = [
  'a','b','strong','i','em','u','s','del','ins','mark','small','sub','sup',
  'p','br','hr','blockquote','pre','code',
  'h1','h2','h3','h4','h5','h6',
  'ul','ol','li','dl','dt','dd',
  'table','thead','tbody','tfoot','tr','th','td','caption','colgroup','col',
  'div','span','section','article','header','footer','figure','figcaption',
  'img','picture','source',
  'svg','g','path','rect','circle','ellipse','line','polyline','polygon',
  'text','tspan','defs','linearGradient','radialGradient','stop',
  'style',
]

const ALLOWED_ATTR = [
  'href','title','target','rel','src','alt','width','height',
  'colspan','rowspan','scope','class','id','style','loading',
  'viewBox','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin',
  'd','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','points',
  'offset','stop-color','stop-opacity','opacity','transform',
  'text-anchor','font-size','font-family','font-weight',
  'xmlns','preserveAspectRatio','role','aria-label',
]

export function sanitizeHtml(html: string): string {
  if (!html) return ''
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel|data:image\/\w+):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i,
    ADD_ATTR: ['target'],
    FORCE_BODY: true,
  })
}
