/*
 * 2D 游戏开发模块 · 书籍模型的纯规则（不碰 Vue、不碰 DOM，可单测）。
 */

export interface BookPage {
  slug: string
  number: string
  title: string
  partId: string
  partTitle: string
  /** 预计阅读分钟数 */
  minutes: number
  /** 原书仓库里的章节路径，用于「英文原文」链接 */
  sourcePath: string
  /** Markdown 正文 */
  body: string
}

export interface BookPart {
  id: string
  title: string
  slugs: string[]
}

export interface TocHeading {
  level: number
  text: string
  id: string
}

/** 目录页的 slug；书籍顺序里它排在最前。 */
export const INDEX_SLUG = 'index'

const ORIGINAL_BASE = 'https://github.com/2DGD-F0TH/2DGD_F0TH/blob/main'

export function findPage(pages: readonly BookPage[], slug: string): BookPage | undefined {
  return pages.find((page) => page.slug === slug)
}

/** 上一页 / 下一页；目录页与正文页在同一条链上。 */
export function neighbours(
  pages: readonly BookPage[],
  slug: string,
): { prev: BookPage | null; next: BookPage | null } {
  const index = pages.findIndex((page) => page.slug === slug)
  if (index < 0) return { prev: null, next: null }
  return { prev: pages[index - 1] ?? null, next: pages[index + 1] ?? null }
}

/** 正文页在阅读顺序里的位置（1 起）；目录页返回 0。 */
export function positionOf(pages: readonly BookPage[], slug: string): number {
  return pages.findIndex((page) => page.slug === slug)
}

/** 按标题、分部与正文做包含匹配；空查询返回空数组，由视图决定是否展示全部。 */
export function searchPages(pages: readonly BookPage[], rawQuery: string): BookPage[] {
  const query = rawQuery.trim().toLowerCase()
  if (!query) return []
  return pages.filter(
    (page) =>
      page.title.toLowerCase().includes(query) ||
      page.partTitle.toLowerCase().includes(query) ||
      page.body.toLowerCase().includes(query),
  )
}

/** 原书英文原文地址；目录页没有来源章节，返回空串。 */
export function originalUrl(sourcePath: string): string {
  return sourcePath ? ORIGINAL_BASE + '/' + sourcePath : ''
}

export interface PartGroup {
  part: BookPart
  pages: BookPage[]
}

/** 侧边栏用：把页面按分部收拢，保持阅读顺序；查询命中时只保留命中的页面。 */
export function groupByPart(
  pages: readonly BookPage[],
  parts: readonly BookPart[],
  matches: readonly BookPage[] | null,
): PartGroup[] {
  const visible = matches ? new Set(matches.map((page) => page.slug)) : null
  return parts
    .map((part) => ({
      part,
      pages: part.slugs
        .map((slug) => findPage(pages, slug))
        .filter((page): page is BookPage => page !== undefined)
        .filter((page) => !visible || visible.has(page.slug)),
    }))
    .filter((group) => group.pages.length > 0)
}
