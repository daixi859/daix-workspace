import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  findPage,
  groupByPart,
  neighbours,
  originalUrl,
  positionOf,
  searchPages,
  type BookPage,
  type BookPart,
} from '../src/renderer/book/model.ts'

function page(slug: string, title: string, body = ''): BookPage {
  return {
    slug,
    number: '1.1',
    title,
    partId: 'p1',
    partTitle: '第一部分：基础',
    minutes: 4,
    sourcePath: 'chapters/002_Basics/x.md',
    body,
  }
}

const index = page('index', '全书目录')
const first = page('p2-maths-introduction', '游戏开发背后的数学', '向量与矩阵')
const second = page('p2-maths-vectors', '向量', '归一化与点积')
const third: BookPage = {
  ...page('p2-maths-geometry', '几何'),
  partId: 'p2',
  partTitle: '第二部分：项目管理',
}
const pages = [index, first, second, third]

const parts: BookPart[] = [
  { id: 'p1', title: '第一部分：基础', slugs: [first.slug, second.slug] },
  { id: 'p2', title: '第二部分：项目管理', slugs: [third.slug] },
]

describe('译文模型', () => {
  test('按 slug 找到页面，找不到返回 undefined', () => {
    assert.equal(findPage(pages, second.slug)?.title, '向量')
    assert.equal(findPage(pages, 'nope'), undefined)
  })

  test('上一篇 / 下一篇连成一条链，首尾各空一侧', () => {
    assert.deepEqual(neighbours(pages, 'index'), { prev: null, next: first })
    assert.deepEqual(neighbours(pages, second.slug), { prev: first, next: third })
    assert.deepEqual(neighbours(pages, third.slug), { prev: second, next: null })
    assert.deepEqual(neighbours(pages, 'nope'), { prev: null, next: null })
  })

  test('正文页的位置从 1 数起，目录页是 0', () => {
    assert.equal(positionOf(pages, first.slug), 1)
    assert.equal(positionOf(pages, third.slug), 3)
    assert.equal(positionOf(pages, 'index'), 0)
  })

  test('搜索命中标题、分部与正文，空查询返回空数组', () => {
    assert.deepEqual(searchPages(pages, ''), [])
    assert.deepEqual(
      searchPages(pages, '向量').map((item) => item.slug),
      [first.slug, second.slug],
    )
    assert.deepEqual(
      searchPages(pages, '项目管理').map((item) => item.slug),
      [third.slug],
    )
    assert.deepEqual(
      searchPages(pages, '点积').map((item) => item.slug),
      [second.slug],
    )
  })

  test('原书链接只对正文页给出，目录页为空', () => {
    assert.equal(
      originalUrl('chapters/002_Basics/x.md'),
      'https://github.com/2DGD-F0TH/2DGD_F0TH/blob/main/chapters/002_Basics/x.md',
    )
    assert.equal(originalUrl(''), '')
  })

  test('按分部收拢页面，命中筛选时只留命中的页面', () => {
    const groups = groupByPart(pages, parts, null)
    assert.deepEqual(
      groups.map((group) => [group.part.id, group.pages.map((item) => item.slug)]),
      [
        ['p1', [first.slug, second.slug]],
        ['p2', [third.slug]],
      ],
    )

    const filtered = groupByPart(pages, parts, [second])
    assert.deepEqual(
      filtered.map((group) => [group.part.id, group.pages.map((item) => item.slug)]),
      [['p1', [second.slug]]],
    )
  })
})
