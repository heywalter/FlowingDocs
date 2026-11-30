import React from 'react'
import { EXPORT_PIPELINE_TRACKS } from './workflowData'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

const BADGE_CLASS = {
  word: styles.badgeWord,
  pdf: styles.badgePdf,
  webPdf: styles.badgeWebPdf,
} as const

export default function ExportPipelineDiagram({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const tracks = EXPORT_PIPELINE_TRACKS.map(track => ({
    name: track.name,
    meta: locale === 'zh' ? track.zhMeta : track.enMeta,
    badge: track.badge,
    badgeClass: BADGE_CLASS[track.id],
  }))

  return (
    <figure className={styles.widget} aria-label={tr('Markdown 到 PDF 与 Word 的自定义样式转换管线图', 'Markdown to PDF and Word custom styling pipeline')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('转换结构', 'Export layers')}</span>
          <h3 className={styles.title}>{tr('将源内容、语法转换和样式模板分开维护', 'Keep source content, syntax conversion and templates separate')}</h3>
        </div>
      </div>

      <div className={styles.archFlow}>
        <div className={styles.archBar}>
          <div className={styles.archMetaGroup}>
            <span className={styles.stageLabel}>{tr('第 1 层 · 单一源内容', 'Layer 1 · Source content')}</span>
            <strong className={styles.stageTitle}>{tr('Markdown / MDX 源文件', 'Markdown / MDX source files')}</strong>
            <p className={styles.stageDesc}>{tr('只描述文档结构与内容，不在正文中手写字体、字号和分页控制', 'Focus on structure and facts rather than manual fonts, sizing and page breaks')}</p>
          </div>
          <div className={styles.archTagList}>
            <span className={styles.chip}>*.md / *.mdx</span>
            <span className={styles.chip}>assets/</span>
          </div>
        </div>

        <div className={styles.archConnector} aria-hidden="true">
          <svg width="24" height="28" viewBox="0 0 24 28" fill="none">
            <path d="M12 2 V24 M7 19 L12 25 L17 19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div className={`${styles.archBar} ${styles.archBarAccent}`}>
          <div className={styles.archMetaGroup}>
            <span className={styles.stageLabel}>{tr('第 2 层 · 语法降级与预处理', 'Layer 2 · Normalization & filters')}</span>
            <strong className={styles.stageTitle}>{tr('把网页交互组件整理成可印刷结构', 'Normalize web-only extensions for print & Word')}</strong>
            <p className={styles.stageDesc}>{tr('按目录合并章节、用 Lua Filter 或脚本转换 :::note / Tabs、改写相对链接与图表', 'Order chapters, map :::note and Tabs via Lua filters or scripts, and resolve links & diagrams')}</p>
          </div>
          <div className={styles.archTagList}>
            <span className={styles.chip}>Lua Filter</span>
            <span className={styles.chip}>AST</span>
          </div>
        </div>

        <svg className={styles.archFanout} viewBox="0 0 600 36" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 300 0 C 300 20, 100 14, 100 35" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M 300 0 L 300 35" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M 300 0 C 300 20, 500 14, 500 35" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>

        <div className={styles.archTracks}>
          {tracks.map(track => (
            <div key={track.name} className={styles.trackCard}>
              <div className={styles.trackHead}>
                <span className={styles.trackName}>{track.name}</span>
                <span className={`${styles.formatBadge} ${track.badgeClass}`}>{track.badge}</span>
              </div>
              <p className={styles.trackMeta}>{track.meta}</p>
            </div>
          ))}
        </div>
      </div>

      <figcaption className={styles.caption}>
        {tr(
          '内容、降级规则和版式模板解耦后，换一套客户封面或调整全书样式只需改模板层，不必改动几十个源文档。',
          'Decoupling content, normalization and styling templates lets you swap covers or typography in one place without touching source documents.',
        )}
      </figcaption>
    </figure>
  )
}
