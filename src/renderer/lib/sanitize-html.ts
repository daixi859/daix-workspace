/**
 * 富文本净化：只保留白名单里的标签与属性，用来渲染社群动态的正文。
 * 不保留颜色（暗色主题下会看不清），只留字号、字重、对齐这类与主题无关的样式。
 */
const KEEP = new Set([
  'p',
  'br',
  'hr',
  'span',
  'img',
  'a',
  'b',
  'strong',
  'i',
  'em',
  'u',
  's',
  'del',
  'blockquote',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'div',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'td',
  'th',
  'code',
  'pre',
  'sup',
  'sub',
  'figure',
  'figcaption',
  'video',
])
/** 连内容一起丢弃的标签。 */
const DROP = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'link',
  'meta',
  'svg',
  'math',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'canvas',
  'audio',
  'source',
])
const STYLE_PROPS = [
  'font-weight',
  'font-size',
  'font-style',
  'text-align',
  'text-decoration-line',
  'white-space',
  'vertical-align',
  'width',
  'height',
  'max-width',
]
const SIZED = new Set(['img', 'table', 'td', 'th'])
const SIZE_ATTR = /^\d{1,4}%?$/
const DANGEROUS = /url\(|expression\(|var\(|javascript:/i

/** 只认 http(s) 地址，并统一升级成 https。 */
function safeUrl(value: string | null): string {
  const url = (value ?? '').trim()
  if (!/^https?:\/\//i.test(url) || /[\s"'<>\\]/.test(url)) return ''
  return url.replace(/^http:\/\//i, 'https://')
}

/** 只抄白名单里的样式属性；借浏览器自己的样式解析器拆出各条声明。 */
function copyStyle(source: Element, target: HTMLElement): void {
  const raw = source.getAttribute('style')
  if (!raw) return
  target.setAttribute('style', raw)
  const kept: [string, string][] = []
  for (const prop of STYLE_PROPS) {
    const value = target.style.getPropertyValue(prop)
    if (value && !DANGEROUS.test(value)) kept.push([prop, value])
  }
  target.removeAttribute('style')
  for (const [prop, value] of kept) target.style.setProperty(prop, value)
}

function copySize(source: Element, target: HTMLElement): void {
  for (const name of ['width', 'height']) {
    const value = source.getAttribute(name) ?? ''
    if (SIZE_ATTR.test(value)) target.setAttribute(name, value)
  }
}

function cleanElement(source: Element, doc: Document): Node | null {
  const tag = source.localName.toLowerCase()
  if (DROP.has(tag)) return null
  if (!KEEP.has(tag)) {
    // 不认识的标签只留内容
    const fragment = doc.createDocumentFragment()
    for (const child of source.childNodes) {
      const clean = cleanNode(child, doc)
      if (clean) fragment.appendChild(clean)
    }
    return fragment
  }
  const target = doc.createElement(tag)
  if (tag === 'a') {
    const href = safeUrl(source.getAttribute('href'))
    if (!href) return null
    target.setAttribute('href', href)
    target.setAttribute('target', '_blank')
    target.setAttribute('rel', 'noopener noreferrer')
  } else if (tag === 'img' || tag === 'video') {
    const src = safeUrl(source.getAttribute('src'))
    if (!src) return null
    target.setAttribute('src', src)
    target.setAttribute('loading', 'lazy')
    if (tag === 'img') target.setAttribute('alt', source.getAttribute('alt') ?? '')
    else {
      target.setAttribute('controls', '')
      target.setAttribute('preload', 'none')
    }
  } else if (tag === 'td' || tag === 'th') {
    for (const name of ['colspan', 'rowspan']) {
      const value = source.getAttribute(name) ?? ''
      if (/^\d{1,3}$/.test(value)) target.setAttribute(name, value)
    }
  } else if (tag === 'ol') {
    const start = source.getAttribute('start') ?? ''
    if (/^\d{1,6}$/.test(start)) target.setAttribute('start', start)
  }
  if (SIZED.has(tag)) copySize(source, target)
  copyStyle(source, target)
  for (const child of source.childNodes) {
    const clean = cleanNode(child, doc)
    if (clean) target.appendChild(clean)
  }
  return target
}

function cleanNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) return doc.createTextNode(node.nodeValue ?? '')
  // 元素以外的节点（注释、处理指令）一律丢弃
  if (node.nodeType !== Node.ELEMENT_NODE) return null
  return cleanElement(node as Element, doc)
}

/** 把不可信的 HTML 净化成可以安全 v-html 的子集。 */
export function sanitizeHtml(html: string): string {
  if (!html) return ''
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  const doc = document.implementation.createHTMLDocument('')
  const output = doc.createElement('template')
  for (const child of parsed.body.childNodes) {
    const clean = cleanNode(child, doc)
    if (clean) output.content.appendChild(clean)
  }
  return output.innerHTML
}
