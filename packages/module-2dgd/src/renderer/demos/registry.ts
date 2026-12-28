/*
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
