import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { describe, test } from 'node:test'

/** 交互实验是从 2dgd-study 同步来的 React 源码，这里只校验同步结果自洽。 */
const demosRoot = new URL('../src/renderer/demos/', import.meta.url)
const read = (path: string): string => readFileSync(new URL(path, demosRoot), 'utf8')
const manifest = JSON.parse(read('manifest.json')) as {
  demos: {
    slug: string
    number: string
    navTitle: string
    sourcePath: string
    sourceUrl: string
    bookSlug: string | null
    file: string
  }[]
}
const bookManifest = JSON.parse(
  readFileSync(new URL('../book/content/manifest.json', demosRoot), 'utf8'),
) as { pages: { slug: string; sourcePath: string }[] }

describe('交互实验', () => {
  test('28 个实验按顺序编号，slug 不重复', () => {
    assert.equal(manifest.demos.length, 28)
    assert.equal(new Set(manifest.demos.map((demo) => demo.slug)).size, 28)
    manifest.demos.forEach((demo, index) => {
      assert.equal(demo.number, String(index + 1).padStart(2, '0'))
      assert.ok(demo.navTitle.length > 0)
      assert.ok(demo.sourcePath.startsWith('chapters/'))
      assert.ok(demo.sourceUrl.startsWith('https://github.com/'))
      assert.ok(existsSync(new URL('chapters/' + demo.file, demosRoot)), demo.file)
    })
  })

  test('每个实验都找到了对应译文，映射的 slug 真实存在', () => {
    const bookSlugs = new Set(bookManifest.pages.map((page) => page.slug))
    const bySource = new Map(bookManifest.pages.map((page) => [page.sourcePath, page.slug]))
    for (const demo of manifest.demos) {
      assert.equal(demo.bookSlug, bySource.get(demo.sourcePath) ?? null, demo.slug)
      if (demo.bookSlug) assert.ok(bookSlugs.has(demo.bookSlug), demo.slug)
    }
    assert.equal(manifest.demos.filter((demo) => demo.bookSlug).length, 28)
    assert.equal(manifest.demos[0].bookSlug, 'p4-gameloop')
  })

  test('章节副本保留 Body 导出，且不引用 study 的路由或译文注册表', () => {
    for (const demo of manifest.demos) {
      const source = read('chapters/' + demo.file)
      assert.match(source, /export function \w+Body\(/)
      assert.doesNotMatch(source, /react-router|#\/docs\/|\.\.\/book\//, demo.file)
    }
  })

  test('键盘守卫与样式作用域已写进同步产物', () => {
    const input = read('core/input.ts')
    assert.match(input, /data-demo/)
    assert.match(input, /composedPath/)
    const css = read('study.css')
    assert.match(css, /^:host \{/m)
    assert.match(css, /\.demo-root \{/)
    assert.doesNotMatch(css, /^:root\b/m)
  })
})
