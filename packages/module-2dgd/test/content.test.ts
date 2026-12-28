import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { describe, test } from 'node:test'

/**
 * 译文进包以后就不再依赖外部项目，这里只校验包内内容自洽：
 * 目录、正文、插图与站内链接都指向真实存在的文件。
 */
const contentRoot = new URL('../src/renderer/book/content/', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('manifest.json', contentRoot), 'utf8')) as {
  title: string
  parts: { id: string; title: string; slugs: string[] }[]
  pages: {
    slug: string
    title: string
    number: string
    partId: string
    partTitle: string
    minutes: number
    sourcePath: string
    bytes: number
    images: string[]
    links: string[]
  }[]
  index: { title: string; bytes: number; links: string[] }
}

const slugs = new Set(manifest.pages.map((page) => page.slug))
const bodyOf = (sourcePath: string): string =>
  readFileSync(new URL('chapters/' + sourcePath.replace(/^chapters\//, ''), contentRoot), 'utf8')

describe('译文内容', () => {
  test('页面数量、分部与 slug 唯一性与 2dgd-study 的译本一致', () => {
    assert.equal(manifest.pages.length, 153)
    assert.equal(manifest.parts.length, 10)
    assert.equal(new Set(manifest.pages.map((page) => page.slug)).size, 153)
    for (const part of manifest.parts) {
      assert.ok(part.title.length > 0)
      for (const slug of part.slugs) assert.ok(slugs.has(slug), slug)
    }
    assert.equal(
      manifest.parts.reduce((sum, part) => sum + part.slugs.length, 0),
      153,
    )
  })

  test('每一页都有标题、编号、阅读时长与正文', () => {
    for (const page of manifest.pages) {
      assert.ok(page.title.length > 0, page.slug)
      assert.match(page.number, /^(序\d+|[0-9A-Z]+\.\d+)$/, page.slug)
      assert.ok(page.minutes >= 1, page.slug)
      assert.ok(page.bytes > 0, page.slug)
      assert.ok(existsSync(new URL('chapters/' + page.sourcePath.replace(/^chapters\//, ''), contentRoot)))
    }
    assert.ok(manifest.index.bytes > 100)
  })

  test('正文各自只有一个一级标题，且没有本地其他项目路径', () => {
    for (const page of manifest.pages) {
      const body = bodyOf(page.sourcePath)
      const prose = body.replace(/```[\s\S]*?```/g, '')
      const h1 = prose.split('\n').filter((line) => /^#\s+\S/.test(line))
      assert.equal(h1.length, 1, page.slug)
      assert.doesNotMatch(prose, /2DGD_F0TH|\.\.\//, page.slug)
      assert.doesNotMatch(prose, /^\s*:{3,}/m, page.slug)
    }
  })

  test('插图都真实存在于包内，且正文引用与清单一致', () => {
    let count = 0
    for (const page of manifest.pages) {
      const body = bodyOf(page.sourcePath)
      const referenced = [
        ...new Set(
          [...body.matchAll(/!\[(?:[^[\]]|\[[^\]]*\])*\]\((book\/images\/[^)]+)\)/g)].map(
            (match) => match[1],
          ),
        ),
      ]
      assert.deepEqual(referenced.sort(), [...page.images].sort(), page.slug)
      for (const image of page.images) {
        const file = 'images/' + image.replace(/^book\/images\//, '')
        assert.ok(existsSync(new URL(file, contentRoot)), page.slug + ': ' + image)
        count += 1
      }
    }
    assert.ok(count > 400, '插图数量 ' + count)
  })

  test('站内链接都指向存在的页面，目录页覆盖全部正文', () => {
    for (const page of manifest.pages) {
      for (const link of page.links) assert.ok(slugs.has(link), page.slug + ' -> ' + link)
    }
    assert.equal(manifest.index.links.length, manifest.pages.length)
    for (const link of manifest.index.links) assert.ok(slugs.has(link), 'index -> ' + link)
  })
})
