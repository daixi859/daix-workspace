/*
 * 2D 游戏开发模块 · 译文渲染
 *
 * markdown-it（GFM 子集）+ KaTeX。译文只包含我们自己的内容：
 * html 关闭，只额外放行译文里的 <sup>/<sub>；插图从 images.ts 取 Vite 地址；
 * 站内链接 #/book/… 改写成模块路由 #/2dgd/…。
 */
import katex from 'katex'
import MarkdownIt, { type StateBlock, type StateInline, type Token } from 'markdown-it'
import { bookImages } from './images.ts'
import type { TocHeading } from './model.ts'

export const BOOK_ROUTE_PREFIX = '/2dgd/'

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: false,
  breaks: false,
})

/** 译文里只有上标和下标用了行内 HTML，其余标签一律按文本处理。 */
const supSub = (state: StateInline, silent: boolean): boolean => {
  const match = /^<(sup|sub)>([^<]*)<\/\1>/.exec(state.src.slice(state.pos))
  if (!match) return false
  if (!silent) {
    const token = state.push('html_inline', '', 0)
    token.content = '<' + match[1] + '>' + md.utils.escapeHtml(match[2]) + '</' + match[1] + '>'
  }
  state.pos += match[0].length
  return true
}

const inlineMath = (state: StateInline, silent: boolean): boolean => {
  if (state.src.charCodeAt(state.pos) !== 0x24) return false
  if (state.src.charCodeAt(state.pos + 1) === 0x24) return false
  const start = state.pos + 1
  let end = start
  while (end < state.posMax) {
    const code = state.src.charCodeAt(end)
    if (code === 0x5c) {
      end += 2
      continue
    }
    if (code === 0x24) break
    end += 1
  }
  if (end >= state.posMax || end === start) return false
  const tex = state.src.slice(start, end)
  if (!tex.trim() || /^\s|\s$/.test(tex)) return false
  if (!silent) {
    const token = state.push('math_inline', 'math', 0)
    token.content = tex
    token.markup = '$'
  }
  state.pos = end + 1
  return true
}

const blockMath = (state: StateBlock, startLine: number, endLine: number, silent: boolean): boolean => {
  const lineStart = state.bMarks[startLine] + state.tShift[startLine]
  const lineEnd = state.eMarks[startLine]
  if (!state.src.startsWith('$$', lineStart)) return false

  const firstLine = state.src.slice(lineStart + 2, lineEnd)
  const inlineClose = firstLine.indexOf('$$')
  let tex = ''
  let nextLine = startLine + 1
  if (inlineClose >= 0) {
    tex = firstLine.slice(0, inlineClose)
  } else {
    tex = firstLine + '\n'
    let found = false
    for (; nextLine < endLine; nextLine += 1) {
      const from = state.bMarks[nextLine] + state.tShift[nextLine]
      const to = state.eMarks[nextLine]
      const line = state.src.slice(from, to)
      const close = line.indexOf('$$')
      if (close >= 0) {
        tex += line.slice(0, close)
        found = true
        break
      }
      tex += line + '\n'
    }
    if (!found) return false
  }

  if (silent) return true
  const token = state.push('math_block', 'math', 0)
  token.block = true
  token.content = tex.trim()
  token.markup = '$$'
  token.map = [startLine, nextLine + 1]
  state.line = nextLine + 1
  return true
}

md.inline.ruler.before('autolink', 'book_sup_sub', supSub)
md.inline.ruler.before('autolink', 'book_math_inline', inlineMath)
md.block.ruler.before('paragraph', 'book_math_block', blockMath)

md.renderer.rules.math_inline = (tokens, index) =>
  katex.renderToString(tokens[index].content, { displayMode: false, throwOnError: false, strict: false })

md.renderer.rules.math_block = (tokens, index) =>
  '<div class="book-math-block">' +
  katex.renderToString(tokens[index].content, { displayMode: true, throwOnError: false, strict: false }) +
  '</div>\n'

/** 表格横向滚动：外壳不替模块管内容宽度，包一层自己的滚动盒。 */
md.renderer.rules.table_open = () => '<div class="book-table"><table>\n'
md.renderer.rules.table_close = () => '</table></div>\n'

function inlineText(token: Token | undefined): string {
  if (!token?.children) return ''
  return token.children
    .map((child) => {
      if (child.type === 'text' || child.type === 'code_inline') return child.content
      return ''
    })
    .join('')
}

function headingId(text: string, seq: number): string {
  const slug = text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
  return 'bk-' + seq + (slug ? '-' + slug : '')
}

/** 把 tokens 里与渲染环境有关的属性统一改好：标题锚点、题注、站内链接、插图地址。 */
function normalize(tokens: Token[]): TocHeading[] {
  const headings: TocHeading[] = []
  let seq = 0
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (token.type === 'heading_open') {
      const inline = tokens[index + 1]
      const text = inlineText(inline).trim()
      const id = headingId(text, (seq += 1))
      token.attrSet('id', id)
      const level = Number(token.tag.slice(1))
      if (level === 2 || level === 3) headings.push({ level, text, id })
    }
    if (token.type === 'paragraph_open') {
      // 题注在译文里是整段斜体：*代码清单：…*、*表：…*
      const text = (tokens[index + 1]?.content ?? '').trim().replace(/^[*_]+|[*_]+$/g, '')
      if (/^(代码清单|图|表)[：:]/.test(text)) token.attrJoin('class', 'book-caption')
    }
    if (token.type !== 'inline' || !token.children) continue
    for (const child of token.children) {
      if (child.type === 'link_open') {
        const href = child.attrGet('href')
        if (typeof href === 'string' && href.startsWith('#/book/')) {
          child.attrSet('href', '#' + BOOK_ROUTE_PREFIX + href.slice('#/book/'.length))
        }
      }
      if (child.type === 'image') {
        const raw = child.attrGet('src')
        const src = typeof raw === 'string' ? raw : ''
        child.attrSet('src', bookImages[src] ?? src)
        child.attrSet('loading', 'lazy')
        child.attrSet('decoding', 'async')
        child.attrJoin('class', 'book-image')
      }
    }
  }
  return headings
}

export interface RenderedBook {
  html: string
  headings: TocHeading[]
}

export function renderBook(source: string): RenderedBook {
  const env: Record<string, unknown> = {}
  const tokens = md.parse(source, env)
  const headings = normalize(tokens)
  return { html: md.renderer.render(tokens, md.options, env), headings }
}
