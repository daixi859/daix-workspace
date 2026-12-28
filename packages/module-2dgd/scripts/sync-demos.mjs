/*
 * 2D 游戏开发模块 · 交互实验同步
 *
 * 把 2dgd-study 的 28 个 React/Canvas 章节（含共享 core 与 UI）搬进本包，
 * 并生成 demos/registry.ts、demos/manifest.json 与作用域化的 study.css。
 *
 * 用法：node scripts/sync-demos.mjs <2dgd-study 仓库根目录>
 * 例：   node scripts/sync-demos.mjs ../../2dgd-study
 *
 * 只读源仓库；生成物不要手改，下一次同步会覆盖。
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sourceRoot = process.argv[2] ? resolve(process.cwd(), process.argv[2]) : null
if (!sourceRoot) {
  console.error('用法：node scripts/sync-demos.mjs <2dgd-study 仓库根目录>')
  process.exit(1)
}

const chaptersRoot = join(sourceRoot, 'src/chapters')
const coreRoot = join(sourceRoot, 'src/core')
const uiRoot = join(sourceRoot, 'src/ui')
const stylePath = join(sourceRoot, 'src/style.css')
for (const required of [chaptersRoot, coreRoot, uiRoot, stylePath]) {
  if (!existsSync(required)) throw new Error('源目录缺少 ' + required)
}

const targetRoot = join(pkgRoot, 'src/renderer/demos')
const read = (path) => readFileSync(path, 'utf8').replace(/\r\n?/g, '\n')

rmSync(targetRoot, { recursive: true, force: true })
mkdirSync(join(targetRoot, 'chapters'), { recursive: true })
mkdirSync(join(targetRoot, 'core'), { recursive: true })
mkdirSync(join(targetRoot, 'ui'), { recursive: true })

const chapterFiles = readdirSync(chaptersRoot)
  .filter((name) => /^ch\d+.*\.tsx$/.test(name))
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
const coreFiles = readdirSync(coreRoot).filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
const uiFiles = ['kit.tsx', 'CodeBlock.tsx', 'QuizCard.tsx']

for (const name of ['index.ts', 'types.ts', ...chapterFiles]) {
  cpSync(join(chaptersRoot, name), join(targetRoot, 'chapters', name))
}
for (const name of coreFiles) cpSync(join(coreRoot, name), join(targetRoot, 'core', name))
for (const name of uiFiles) cpSync(join(uiRoot, name), join(targetRoot, 'ui', name))

/** 章节正文里有一条指向 study 自己 docs 路由的链接；工作台没有这条路由，退化成纯文本。 */
function fixInternalLinks(file) {
  const before = read(file)
  const after = before.replace(/<a href="#\/docs\/[^"]*">([\s\S]*?)<\/a>/g, '$1')
  if (after !== before) writeFileSync(file, after)
}
for (const name of chapterFiles) fixInternalLinks(join(targetRoot, 'chapters', name))

/**
 * 这些 demo 用 window 级键盘监听。嵌进工作台后，侧栏按钮或搜索框有焦点时
 * 不能被 demo 抢走方向键与空格：只看真实事件源，以及焦点是否在本实验内。
 * 改动只发生在副本上，study 仓库保持原样。
 */
{
  const file = join(targetRoot, 'core/input.ts')
  const before = read(file)
  const marker = '  const onKeyDown = (event: KeyboardEvent) => {\n    const key = event.key.toLowerCase();'
  const guard = `  const shouldIgnore = (event: Event): boolean => {
    const origin = event.composedPath()[0];
    if (origin instanceof HTMLElement && origin.closest('input, textarea, select, [contenteditable="true"]')) {
      return true;
    }
    const active = document.activeElement;
    return active !== null && active !== document.body && active !== document.documentElement
      && !active.closest('[data-demo]');
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (shouldIgnore(event)) return;
    const key = event.key.toLowerCase();`
  if (!before.includes(marker)) throw new Error('input.ts 的结构变了，更新 sync-demos.mjs 里的键盘守卫')
  writeFileSync(file, before.replace(marker, guard))
}

// 整页样式收进自定义元素：:root 变量改挂 :host，body 规则改挂 .demo-root
let css = read(stylePath)
  .replace(/:root\b/g, ':host')
  .replace(/^html\b/gm, ':host')
  .replace(/^body\b/gm, '.demo-root')
css += `
/* 2DGD 工作台内嵌：让整本实验章节变成一块可滚动的纸面 */
:host {
  display: block;
}
.demo-root {
  min-height: auto;
  padding: clamp(20px, 3.2vw, 44px) clamp(20px, 4vw, 56px) 56px;
  overflow: hidden;
  border: 1px solid var(--rule);
  border-radius: var(--radius-panel);
}
.demo-root .chapter {
  max-width: 1120px;
}
.demo-root .chapter-head {
  padding-right: 72px;
}
`
writeFileSync(join(targetRoot, 'study.css'), css)

/** 从章节文件里读元信息；只读标量字段，不执行 TSX。 */
function metadataOf(file) {
  const text = read(file)
  const block = /export const \w+Chapter: Chapter = \{([\s\S]*?)\n\};/.exec(text)
  if (!block) throw new Error('找不到章节元信息：' + file)
  const field = (name) => {
    const match = new RegExp('\\n\\s{2}' + name + ':\\s*"([^"]*)"').exec(block[1])
    return match ? match[1] : ''
  }
  return {
    slug: field('slug'),
    number: field('number'),
    navTitle: field('navTitle'),
    title: field('title'),
    subtitle: field('subtitle'),
    summary: field('summary'),
    kicker: field('kicker'),
    sourcePath: (/\n\s{2}source:\s*\{[\s\S]*?path:\s*"([^"]+)"/.exec(block[1]) ?? [])[1] ?? '',
    sourceUrl: (/\n\s{2}source:\s*\{[\s\S]*?url:\s*"([^"]+)"/.exec(block[1]) ?? [])[1] ?? '',
  }
}

const bookManifestPath = join(pkgRoot, 'src/renderer/book/content/manifest.json')
const bookPages = existsSync(bookManifestPath)
  ? JSON.parse(read(bookManifestPath)).pages
  : []
const bookBySource = new Map(bookPages.map((page) => [page.sourcePath, page.slug]))

const manifest = chapterFiles.map((name) => {
  const meta = metadataOf(join(targetRoot, 'chapters', name))
  return { ...meta, bookSlug: bookBySource.get(meta.sourcePath) ?? null, file: name }
})

const seenSlugs = new Set()
for (const demo of manifest) {
  if (!demo.slug) throw new Error('章节缺少 slug：' + demo.file)
  if (seenSlugs.has(demo.slug)) throw new Error('章节 slug 重复：' + demo.slug)
  seenSlugs.add(demo.slug)
}

writeFileSync(
  join(targetRoot, 'manifest.json'),
  `${JSON.stringify({ demos: manifest }, null, 2)}\n`,
)

writeFileSync(
  join(targetRoot, 'registry.ts'),
  `/*
 * 2D 游戏开发模块 · 交互实验注册表（生成文件，勿手改）
 * 由 scripts/sync-demos.mjs 从 2dgd-study 生成。
 */
import { chapters } from './chapters/index.ts'
import type { Chapter } from './chapters/types.ts'

export const demoPages: Chapter[] = chapters

export const demoBySlug: Record<string, Chapter> = Object.fromEntries(
  demoPages.map((demo) => [demo.slug, demo]),
)

/** 原书章节路径 → 交互实验；译文页据此给出「配套实验」入口。 */
export const demoBySource: Record<string, Chapter> = Object.fromEntries(
  demoPages.flatMap((demo) => (demo.source ? [[demo.source.path, demo] as const] : [])),
)

/** 每章的独立实验页；只供侧栏与页脚复用，不影响章节主体。 */
export const demoHref = (slug: string): string => '#/2dgd/lab/' + slug
`,
)

console.log(
  '同步完成：' + manifest.length + ' 个交互实验 · ' + coreFiles.length + ' 个 core 模块 · ' +
    uiFiles.length + ' 个 UI 组件 · ' + basename(join(targetRoot, 'study.css')),
)
