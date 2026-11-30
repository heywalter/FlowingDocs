import React from 'react'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

export default function RenderDivergenceDiagram({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const targets = [
    {
      name: 'Obsidian',
      role: tr('本地双链笔记', 'Local knowledge vault'),
      accentClass: styles.targetObsidian,
      items: [
        { tone: 'ok', text: tr('✓ [[连接配置]] 跳转正常', '✓ [[connection-setup]] resolves') },
        { tone: 'fail', text: tr('✗ :::note 显示为纯文本', '✗ :::note shows raw colons') },
        { tone: 'warn', text: tr('△ 图片路径依赖库设置', '△ Image path depends on vault') },
      ],
    },
    {
      name: 'GitHub Web',
      role: tr('代码仓 PR 预览', 'Repository PR preview'),
      accentClass: styles.targetGitHub,
      items: [
        { tone: 'fail', text: tr('✗ [[连接配置]] 仅显示方括号', '✗ [[connection-setup]] is plain text') },
        { tone: 'fail', text: tr('✗ :::note 仅认 > [!NOTE]', '✗ :::note needs > [!NOTE]') },
        { tone: 'ok', text: tr('✓ 标准相对路径图片正常', '✓ Relative image works') },
      ],
    },
    {
      name: 'Docusaurus',
      role: tr('文档站点构建器', 'Static docs site build'),
      accentClass: styles.targetDocusaurus,
      items: [
        { tone: 'fail', text: tr('✗ [[连接配置]] 不是标准链接', '✗ [[connection-setup]] is plain text') },
        { tone: 'ok', text: tr('✓ :::note 渲染为提示框', '✓ :::note renders an admonition') },
        { tone: 'ok', text: tr('✓ 相对路径自动打包校验', '✓ Relative asset bundled & checked') },
      ],
    },
  ] as const

  const pillClass = (tone: 'ok' | 'warn' | 'fail') => (
    tone === 'ok'
      ? styles.statusOk
      : tone === 'warn'
        ? styles.statusWarn
        : styles.statusFail
  )

  return (
    <figure className={styles.widget} aria-label={tr('同一份 Markdown 在不同环境中的渲染分叉图', 'How one Markdown snippet diverges across renderers')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('渲染差异对照', 'Renderer differences')}</span>
          <h3 className={styles.title}>{tr('同一段 Markdown 源码，在三种环境里的解析结果', 'How one Markdown source parses across three tools')}</h3>
        </div>
      </div>

      <div className={styles.divergenceGrid}>
        <div className={styles.sourcePane}>
          <div className={styles.paneBar}>
            <span className={styles.windowDots} aria-hidden="true">
              <span className={styles.windowDot} />
              <span className={styles.windowDot} />
              <span className={styles.windowDot} />
            </span>
            <span>timeout.md</span>
          </div>
          <pre className={styles.sourcePre}>
            <code>
              {tr('请先确认 ', 'First check ')}
              <span className={styles.synHighlight}>{tr('[[连接配置]]', '[[connection-setup]]')}</span>
              {tr(' 已生效。\n\n', ' is active.\n\n')}
              <span className={styles.synHighlight}>{tr(':::note 版本说明', ':::note Version note')}</span>
              {'\n'}
              {tr('仅适用于 2.x 及以上版本。\n', 'Applies to 2.x and later.\n')}
              <span className={styles.synHighlight}>:::</span>
              {'\n\n'}
              <span className={styles.synHighlight}>{tr('![流程图](./img/flow.svg)', '![Flow](./img/flow.svg)')}</span>
            </code>
          </pre>
        </div>

        <div className={styles.branchArrows} aria-hidden="true">
          <svg width="38" height="170" viewBox="0 0 38 170" fill="none">
            <path d="M 2 85 C 18 85, 16 26, 35 26" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 2 85 L 35 85" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 2 85 C 18 85, 16 144, 35 144" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="35" cy="26" r="2.5" fill="currentColor" />
            <circle cx="35" cy="85" r="2.5" fill="currentColor" />
            <circle cx="35" cy="144" r="2.5" fill="currentColor" />
          </svg>
        </div>

        <div className={styles.targetStack}>
          {targets.map(target => (
            <div key={target.name} className={`${styles.targetCard} ${target.accentClass}`}>
              <div className={styles.targetHead}>
                <span className={styles.targetName}>{target.name}</span>
                <span className={styles.targetRole}>{target.role}</span>
              </div>
              <div className={styles.statusRow}>
                {target.items.map(item => (
                  <span key={item.text} className={`${styles.statusPill} ${pillClass(item.tone)}`}>
                    {item.text}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <figcaption className={styles.caption}>
        {tr(
          '编辑器的实时预览只代表该编辑器自己的解析规则，不等于最终发布结果。多人协作时，应以目标构建与导出链支持的语法子集为准。',
          'An editor preview reflects only that editor’s parser, not the published build. Align everyone on the syntax subset supported by the target publishing toolchain.',
        )}
      </figcaption>
    </figure>
  )
}
