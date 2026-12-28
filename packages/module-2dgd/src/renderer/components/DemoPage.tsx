/*
 * 2D 游戏开发模块 · 交互实验页（React）
 *
 * 2dgd-study 的章节本来就是 React 组件；这里只补一层工作台页眉，
 * 正文仍由各章的 Body 渲染，样式由影子 DOM 里的 study.css 负责。
 */
import type { Chapter } from '../demos/chapters/types.ts'

export interface DemoPageProps {
  chapter: Chapter
  bookSlug?: string | null
}

export function DemoPage({ chapter, bookSlug }: DemoPageProps) {
  const [, ...domainParts] = chapter.kicker.split('·')
  const domain = domainParts.join('·').trim() || chapter.kicker

  return (
    <article className="chapter">
      <header className="chapter-head">
        <p className="chapter-kicker">{domain}</p>
        <h1 className="chapter-title">{chapter.title}</h1>
        <p className="chapter-subtitle">{chapter.subtitle}</p>
        {chapter.source ? (
          <p className="chapter-source">
            <span className="chapter-source-label">原书对应章节</span>
            <span className="chapter-source-path">{chapter.source.path}</span>
            {bookSlug ? (
              <a className="chapter-source-link" href={'#/2dgd/' + bookSlug}>
                读本篇中文全译
              </a>
            ) : null}
          </p>
        ) : null}
        <span className="chapter-folio" aria-hidden="true">
          <span className="chapter-folio-num">{chapter.number}</span>
          <span className="chapter-folio-unit">章</span>
        </span>
      </header>
      <div className="chapter-body">
        <chapter.Body />
      </div>
    </article>
  )
}
