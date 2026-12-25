import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({ html: false, linkify: true, typographer: false })

let headingSeq = 0

function headingId(text: string): string {
  const slug = text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
  headingSeq += 1
  return 'md-' + headingSeq + (slug ? '-' + slug : '')
}

md.renderer.rules.heading_open = (tokens, index) => {
  const token = tokens[index]
  const inline = tokens[index + 1]
  if (!token) return ''
  const id = headingId(inline?.content ?? '')
  return '<' + token.tag + ' id="' + id + '">'
}

export function renderMarkdown(source: string): string {
  headingSeq = 0
  return md.render(source)
}
