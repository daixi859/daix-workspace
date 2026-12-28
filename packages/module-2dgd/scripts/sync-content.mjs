/*
 * 2D 游戏开发模块 · 内容同步
 *
 * 把中文译本目录（chapters/、images/、index.md、parts.json）搬进本包的 content/，
 * 并生成 registry.ts（页面顺序、分部、正文 raw import）与 images.ts（插图 ?url 映射）。
 *
 * 用法：node scripts/sync-content.mjs <中文译本目录>
 * 例：   node scripts/sync-content.mjs ../../2dgd-study/book
 *
 * 只读源目录，不修改；内容以 Markdown 为准，不在这里做任何翻译或改写。
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compressImages } from './compress-images.mjs'

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sourceRoot = process.argv[2] ? resolve(process.cwd(), process.argv[2]) : null
if (!sourceRoot) {
  console.error('用法：node scripts/sync-content.mjs <中文译本目录>')
  process.exit(1)
}

const chapterRoot = join(sourceRoot, 'chapters')
const partsPath = join(sourceRoot, 'parts.json')
const indexPath = join(sourceRoot, 'index.md')
const imageRoot = join(sourceRoot, 'images')
for (const required of [chapterRoot, partsPath, indexPath, imageRoot]) {
  if (!existsSync(required)) throw new Error('源目录缺少 ' + required)
}

const contentRoot = join(pkgRoot, 'src/renderer/book/content')
const parts = JSON.parse(readFileSync(partsPath, 'utf8'))
const read = (path) => readFileSync(path, 'utf8').replace(/\r\n?/g, '\n')

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, out)
    else out.push(path)
  }
  return out
}

const stripIndex = (segment) =>
  segment
    .replace(/^\d+_?/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** 与译本目录一致：p<原分部号>-<去掉序号后的路径段> */
function slugOf(file) {
  const segments = relative(chapterRoot, file)
    .replace(/\.md$/, '')
    .split(/[\\/]/)
  return ['p' + Number(segments[0].split('_')[0]), ...segments.slice(1).map(stripIndex)].filter(Boolean).join('-')
}

function titleOf(body, file) {
  const match = /^#\s+(.+)$/m.exec(body)
  if (!match) throw new Error('缺少一级标题：' + file)
  return match[1].replace(/`/g, '').replace(/\*\*/g, '').trim()
}

const cjk = (text) => (text.match(/[\u3400-\u9fff]/g) ?? []).length
const minutesOf = (text) => Math.max(1, Math.round(cjk(text) / 450))

const partsByDir = new Map()
const partOrder = Object.keys(parts)
  .map(Number)
  .filter((no) => no !== 99)
  .sort((a, b) => a - b)
for (const [no, title] of Object.entries(parts)) {
  const id = no === '99' ? 'A' : no === '1' ? 'intro' : String(partOrder.indexOf(Number(no)))
  partsByDir.set(Number(no), { id, title })
}

// 清空再复制，避免源目录删掉的页面残留在包里
rmSync(contentRoot, { recursive: true, force: true })
mkdirSync(join(contentRoot, 'chapters'), { recursive: true })
cpSync(imageRoot, join(contentRoot, 'images'), { recursive: true })
const compression =
  process.env.BOOK_SKIP_IMAGE_COMPRESSION === '1'
    ? { renames: {} }
    : await compressImages(join(contentRoot, 'images'))

// 压缩器把较大的图改成了 .webp；Markdown 里的图片路径要跟着改，否则整本会缺图。
const imageRenames = Object.fromEntries(
  Object.entries(compression.renames).map(([from, to]) => ['book/images/' + from, 'book/images/' + to]),
)
const rewriteImages = (text) =>
  text.replace(
    /(!\[(?:[^[\]]|\[[^\]]*\])*\]\()(book\/images\/[^)]+)(\))/g,
    (whole, head, target, tail) => head + (imageRenames[target] ?? target) + tail,
  )

writeFileSync(join(contentRoot, 'index.md'), rewriteImages(read(indexPath)))

const files = walk(chapterRoot)
  .filter((file) => file.endsWith('.md'))
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))

const slugs = new Set()
const pages = []
const images = new Set()
const links = new Set()
const errors = []

for (const file of files) {
  const sourcePath = relative(sourceRoot, file).replace(/[\\/]/g, '/')
  const body = rewriteImages(read(file))
  const title = titleOf(body, file)
  const slug = slugOf(file)
  if (slugs.has(slug)) errors.push('slug 重复：' + slug)
  slugs.add(slug)
  const partNo = Number(sourcePath.split('/')[1].split('_')[0])
  const part = partsByDir.get(partNo)
  if (!part) errors.push('未知分部：' + sourcePath)

  if (body.replace(/```[\s\S]*?```/g, '').match(/\.\.\/|2DGD_F0TH/)) {
    errors.push('正文引用了本地其他项目路径：' + sourcePath)
  }
  for (const match of body.matchAll(/!\[(?:[^[\]]|\[[^\]]*\])*\]\((book\/images\/[^)]+)\)/g)) {
    const image = match[1].replace(/^book\//, '')
    images.add(image)
    if (!existsSync(join(contentRoot, image))) errors.push('缺图：' + image + '（' + sourcePath + '）')
  }
  for (const match of body.matchAll(/\]\(#\/book\/([a-z0-9-]+)\)/g)) links.add(match[1])

  const target = join(contentRoot, 'chapters', sourcePath.replace(/^chapters\//, ''))
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, body)

  pages.push({
    slug,
    title,
    number: '',
    partId: part?.id ?? 'unknown',
    partTitle: part?.title ?? '未分组',
    minutes: minutesOf(body),
    sourcePath,
    body,
  })
}

for (const link of links) if (!slugs.has(link)) errors.push('站内链接指向不存在的页面：' + link)
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

// 分部内顺序编号：前言用「序N」，正文用「<分部号>.<序号>」，附录用「A.<序号>」
const counters = new Map()
for (const page of pages) {
  const seq = (counters.get(page.partId) ?? 0) + 1
  counters.set(page.partId, seq)
  page.number = page.partId === 'intro' ? '序' + seq : page.partId + '.' + seq
}

const partGroups = []
for (const page of pages) {
  const group = partGroups.find((candidate) => candidate.id === page.partId)
  if (group) group.slugs.push(page.slug)
  else partGroups.push({ id: page.partId, title: page.partTitle, slugs: [page.slug] })
}

const indexBody = rewriteImages(read(indexPath))
const indexTitle = titleOf(indexBody, indexPath)

// images.ts：插图走 Vite 资源管线，键与 Markdown 里的 book/images/... 一致
const imageFiles = walk(join(contentRoot, 'images'))
  .map((file) => relative(join(contentRoot, 'images'), file).replace(/[\\/]/g, '/'))
  .sort((a, b) => a.localeCompare(b))
const imageImports = imageFiles.map(
  (file, index) => `import image${index} from './content/images/${file}?url'`,
)
const imageEntries = imageFiles.map(
  (file, index) => `  'book/images/${file}': image${index},`,
)

writeFileSync(
  join(pkgRoot, 'src/renderer/book/images.ts'),
  `/*
 * 2D 游戏开发模块 · 插图地址（生成文件，勿手改）
 * 由 scripts/sync-content.mjs 生成；键与正文里的 Markdown 图片路径一致。
 */
${imageImports.join('\n')}

export const bookImages: Record<string, string> = {
${imageEntries.join('\n')}
}
`,
)

const bodyImports = pages.map(
  (page, index) =>
    `import body${index} from './content/chapters/${page.sourcePath.replace(/^chapters\//, '')}?raw'`,
)

const pageEntries = pages.map(
  (page, index) => `  {
    slug: ${JSON.stringify(page.slug)},
    number: ${JSON.stringify(page.number)},
    title: ${JSON.stringify(page.title)},
    partId: ${JSON.stringify(page.partId)},
    partTitle: ${JSON.stringify(page.partTitle)},
    minutes: ${page.minutes},
    sourcePath: ${JSON.stringify(page.sourcePath)},
    body: body${index},
  },`,
)

writeFileSync(
  join(pkgRoot, 'src/renderer/book/registry.ts'),
  `/*
 * 2D 游戏开发模块 · 页面注册表（生成文件，勿手改）
 * 由 scripts/sync-content.mjs 从中文译本生成。
 * 译文基于《2D Game Development: From Zero to Hero》，原书 © 2019–2026 其贡献者，CC BY-NC-SA 4.0。
 */
import type { BookPage, BookPart } from './model.ts'

import indexBody from './content/index.md?raw'
${bodyImports.join('\n')}

export const bookIndex: BookPage = {
  slug: 'index',
  number: '00',
  title: ${JSON.stringify(indexTitle)},
  partId: 'index',
  partTitle: '全书目录',
  minutes: ${minutesOf(indexBody)},
  sourcePath: '',
  body: indexBody,
}

export const bookPages: BookPage[] = [
${pageEntries.join('\n')}
]

export const bookParts: BookPart[] = ${JSON.stringify(partGroups, null, 2)}

/** 阅读顺序：目录页在最前，其余按原书顺序。 */
export const book: BookPage[] = [bookIndex, ...bookPages]
`,
)

// manifest.json 只给测试与工具用，站点运行不读它
writeFileSync(
  join(contentRoot, 'manifest.json'),
  JSON.stringify(
    {
      title: indexTitle,
      parts: partGroups,
      pages: pages.map((page) => ({
        slug: page.slug,
        title: page.title,
        number: page.number,
        partId: page.partId,
        partTitle: page.partTitle,
        minutes: page.minutes,
        sourcePath: page.sourcePath,
        bytes: statSync(join(contentRoot, 'chapters', page.sourcePath.replace(/^chapters\//, ''))).size,
        images: [...new Set(page.body.match(/book\/images\/[^)]+/g) ?? [])],
        links: [...new Set([...page.body.matchAll(/\]\(#\/book\/([a-z0-9-]+)\)/g)].map((m) => m[1]))],
      })),
      index: {
        title: indexTitle,
        bytes: statSync(join(contentRoot, 'index.md')).size,
        links: [...new Set([...indexBody.matchAll(/\]\(#\/book\/([a-z0-9-]+)\)/g)].map((m) => m[1]))],
      },
    },
    null,
    1,
  ) + '\n',
)

console.log(
  '同步完成：' + pages.length + ' 篇 · ' + partGroups.length + ' 个分部 · ' + imageFiles.length + ' 张插图',
)
