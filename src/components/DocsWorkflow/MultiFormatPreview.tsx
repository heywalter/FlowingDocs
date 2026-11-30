import React, { useEffect, useId, useRef, useState } from 'react'
import Tabs from '@theme/Tabs'
import TabItem from '@theme/TabItem'
import SegmentedTabs from './SegmentedTabs'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'
type OutputMode = 'web' | 'pdf' | 'word'

export default function MultiFormatPreview({ locale = 'zh' }: { locale?: Locale }) {
  const [mode, setMode] = useState<OutputMode>('pdf')
  const panelId = useId()
  const source = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 961px)')
    const syncSource = () => {
      if (source.current) source.current.open = desktop.matches
    }
    syncSource()
    desktop.addEventListener('change', syncSource)
    return () => desktop.removeEventListener('change', syncSource)
  }, [])

  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const modes: readonly (readonly [OutputMode, string])[] = [
    ['pdf', tr('A4 PDF（分页印刷）', 'A4 PDF (paged print)')],
    ['word', tr('Word .docx（样式映射）', 'Word .docx (style map)')],
    ['web', tr('Web 网页', 'Web page')],
  ]

  const sourceCode = `import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# ${tr('查询超时设置', 'Query Timeout Settings')}

:::warning[${tr('修改前确认', 'Before you change it')}]
${tr('修改只影响当前会话之后发起的查询。', 'Applies only to queries started afterward in the current session.')}
:::

<Tabs>
<TabItem value="json" label="JSON">

~~~json
{"query_timeout": 30}
~~~

</TabItem>
<TabItem value="yaml" label="YAML">

~~~yaml
query_timeout: 30
~~~

</TabItem>
</Tabs>

<details>
<summary>${tr('为什么不写“立即生效”？', 'Why avoid “immediately”?')}</summary>

${tr('正在执行的查询不受本次修改影响。', 'Already-running queries are unaffected.')}

</details>

| ${tr('参数 | 默认值 | 说明', 'Parameter | Default | Description')} |
| --- | --- | --- |
| query_timeout | 30 | ${tr('单位秒，0 表示不限', 'Seconds; 0 disables the limit')} |`

  const notes: Record<OutputMode, [string, string, string]> = {
    web: [
      tr('Tabs 与折叠块保持交互：读者只看自己选中的配置格式，页面更紧凑。', 'Tabs and disclosures stay interactive, keeping the page compact.'),
      tr('提示框与表格由站点 CSS 控制；窄屏时表格横向滚动，不破坏布局。', 'Admonitions and tables follow site CSS; narrow screens scroll tables sideways.'),
      tr('适合在线查文档，但不能假设这些交互形态可以直接原样进打印版。', 'Ideal for browsing online, but interactive widgets cannot transfer verbatim to print.'),
    ],
    pdf: [
      tr('Tabs 不能点击，转换前需展开为并列或顺序小节，否则会丢失另一半内容。', 'Tabs are non-interactive; expand them into sequential blocks before export or half the content disappears.'),
      tr('折叠块展平为正文补充块；长表格跨页需配置表头重复，代码块需防超宽截断。', 'Disclosures flatten into visible notes; tables need repeating headers and wrapped code lines.'),
      tr('样式由 Typst / LaTeX 模板或 @page CSS 控制页眉、页脚、页码与分页边界。', 'Running headers, footers, page numbers and breaks are driven by Typst/LaTeX or @page CSS.'),
    ],
    word: [
      tr('标题、提示框、代码块和表格都映射到 reference.docx 里的命名样式。', 'Headings, callouts, code blocks and tables map onto named styles in reference.docx.'),
      tr('Pandoc 默认不认识 Docusaurus 的 :::warning 和 <Tabs>，需经 Lua Filter 或预处理降级。', 'Pandoc does not natively parse :::warning or <Tabs>; a Lua filter or preprocessor normalizes them first.'),
      tr('交付后客户可在 Word 中继续审阅、加批注和调整章节，适合招投标与合规归档。', 'Recipients can edit, track changes and comment directly in Word—useful for tenders and compliance.'),
    ],
  }

  const [noteKeep, noteDegrade, noteControl] = notes[mode]

  return (
    <section className={styles.widget} aria-label={tr('同一份源文档的多端输出与降级模拟器', 'Single-source multi-format output and degradation preview')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('多端输出对照', 'Multi-format comparison')}</span>
          <h3 className={styles.title}>{tr('切换输出格式，查看交互元素的转换方式', 'Switch output formats to see how interactive blocks convert')}</h3>
          <p className={styles.subtitle}>
            {tr('网页上的标签页和折叠块在纸面或 Word 中无法点击，提前了解转换方式便于调整源码写法。', 'Tabs and collapsible blocks cannot be clicked on paper or in Word. Knowing how they convert helps you write portable sources.')}
          </p>
        </div>

        <SegmentedTabs
          label={tr('选择输出格式', 'Select output format')}
          panelId={panelId}
          options={modes}
          value={mode}
          onChange={setMode}
        />
      </div>

      <div className={styles.splitPreview}>
        <div className={styles.outputCard} role="tabpanel" id={panelId} aria-labelledby={`${panelId}-${mode}`} tabIndex={0}>
          <div className={styles.paneBar}>
            <span>
              {mode === 'web'
                ? 'docs/timeout-guide/'
                : mode === 'pdf'
                  ? 'timeout-guide-v2.pdf'
                  : 'timeout-guide-v2.docx'}
            </span>
            <span>
              {mode === 'web'
                ? tr('浏览器交互视图', 'Interactive browser view')
                : mode === 'pdf'
                  ? tr('A4 分页预览（示意）', 'A4 paged preview (simulated)')
                  : tr('Word 样式映射（示意）', 'Word style mapping (simulated)')}
            </span>
          </div>

          <div className={styles.outputCanvas}>
            {mode === 'web' && (
              <div>
                <h4 style={{ margin: '0 0 0.45rem', fontSize: '1.02rem' }}>{tr('查询超时设置', 'Query Timeout Settings')}</h4>
                <div className={styles.webNotice}>
                  <div className={styles.webNoticeTitle}>{tr('⚠ 修改前确认', '⚠ Before you change it')}</div>
                  <div>{tr('修改只影响当前会话之后发起的查询。', 'Applies only to queries started afterward in the current session.')}</div>
                </div>

                <Tabs>
                  <TabItem value="json" label="JSON">
                    <pre className={styles.miniCode}><code>{'{"query_timeout": 30}'}</code></pre>
                  </TabItem>
                  <TabItem value="yaml" label="YAML">
                    <pre className={styles.miniCode}><code>query_timeout: 30</code></pre>
                  </TabItem>
                </Tabs>

                <details className={styles.miniDetails}>
                  <summary>{tr('为什么不写“立即生效”？', 'Why avoid “immediately”?')}</summary>
                  <p>{tr('正在执行的查询不受本次修改影响。', 'Already-running queries are unaffected.')}</p>
                </details>

                <table className={styles.miniTable}>
                  <thead>
                    <tr>
                      <th>{tr('参数', 'Parameter')}</th>
                      <th>{tr('默认值', 'Default')}</th>
                      <th>{tr('说明', 'Description')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><code>query_timeout</code></td>
                      <td><code>30</code></td>
                      <td>{tr('单位秒，0 表示不限', 'Seconds; 0 disables limit')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {mode === 'pdf' && (
              <div className={styles.pdfBackdrop}>
                <div className={styles.pdfSheet}>
                  <div className={styles.pdfRunningHeader}>
                    <span>{tr('操作手册 · v2.x', 'Operations Guide · v2.x')}</span>
                    <span>{tr('查询超时设置', 'Query Timeout Settings')}</span>
                  </div>

                  <div className={styles.pdfHeading}>{tr('1.2 查询超时设置', '1.2 Query Timeout Settings')}</div>

                  <div className={styles.pdfCallout}>
                    <strong>{tr('修改前确认：', 'Before you change it: ')}</strong>
                    {tr('修改只影响当前会话之后发起的查询。', 'Applies only to queries started afterward in the current session.')}
                  </div>

                  <div className={styles.pdfExpandedGroup}>
                    <div className={styles.pdfSubBlock}>
                      <div className={styles.pdfSubLabel}>{tr('写法 A · JSON（已自动展开）', 'Option A · JSON (expanded)')}</div>
                      <pre className={styles.pdfCode}>{'{"query_timeout": 30}'}</pre>
                    </div>
                    <div className={styles.pdfSubBlock}>
                      <div className={styles.pdfSubLabel}>{tr('写法 B · YAML（已自动展开）', 'Option B · YAML (expanded)')}</div>
                      <pre className={styles.pdfCode}>query_timeout: 30</pre>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.74rem', color: '#475569', margin: '0.4rem 0' }}>
                    <strong>{tr('补充说明（原折叠块已展平）：', 'Note (flattened disclosure): ')}</strong>
                    {tr('正在执行的查询不受本次修改影响。', 'Already-running queries are unaffected.')}
                  </div>

                  <div className={styles.pdfPageBreak}>{tr('分页检查：避免把表头与首行拆断', 'Page break guard: keep table header with first row')}</div>

                  <table className={styles.miniTable} style={{ color: '#0f172a' }}>
                    <thead>
                      <tr>
                        <th style={{ background: '#f1f5f9', color: '#0f172a' }}>{tr('参数', 'Parameter')}</th>
                        <th style={{ background: '#f1f5f9', color: '#0f172a' }}>{tr('默认值', 'Default')}</th>
                        <th style={{ background: '#f1f5f9', color: '#0f172a' }}>{tr('说明', 'Description')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>query_timeout</td>
                        <td>30</td>
                        <td>{tr('单位秒，0 表示不限', 'Seconds; 0 disables limit')}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className={styles.pdfRunningFooter}>
                    <span>{tr('内部交付版 · 仅限参考', 'Offline Distribution Copy')}</span>
                    <span>{tr('第 12 页', 'Page 12')}</span>
                  </div>
                </div>
              </div>
            )}

            {mode === 'word' && (
              <div className={styles.wordFrame}>
                <div className={styles.wordRibbon}>
                  <span>{tr('Word 样式库映射（reference.docx）', 'Word Style Gallery Map (reference.docx)')}</span>
                  <span>.docx</span>
                </div>
                <div className={styles.wordSheet}>
                  <div className={styles.wordRow}>
                    <span className={styles.wordStyleTag}>Heading 1</span>
                    <div className={`${styles.wordContent} ${styles.wordH1}`}>{tr('查询超时设置', 'Query Timeout Settings')}</div>
                  </div>
                  <div className={styles.wordRow}>
                    <span className={styles.wordStyleTag}>Callout Box</span>
                    <div className={`${styles.wordContent} ${styles.wordCallout}`}>
                      <strong>{tr('修改前确认：', 'Before you change it: ')}</strong>
                      {tr('修改只影响当前会话之后发起的查询。', 'Applies only to queries started afterward in the current session.')}
                    </div>
                  </div>
                  <div className={styles.wordRow}>
                    <span className={styles.wordStyleTag}>Source Code</span>
                    <div className={styles.wordContent}>
                      <div className={styles.wordCode}>
                        {tr('// Tabs 经预处理拆成两段代码块\n{"query_timeout": 30}\nquery_timeout: 30', '// Tabs expanded into sequential code blocks\n{"query_timeout": 30}\nquery_timeout: 30')}
                      </div>
                    </div>
                  </div>
                  <div className={styles.wordRow}>
                    <span className={styles.wordStyleTag}>Body Text</span>
                    <div className={styles.wordContent}>
                      <strong>{tr('为什么不写“立即生效”？ ', 'Why avoid “immediately”? ')}</strong>
                      {tr('正在执行的查询不受本次修改影响。', 'Already-running queries are unaffected.')}
                    </div>
                  </div>
                  <div className={styles.wordRow}>
                    <span className={styles.wordStyleTag}>Table Grid</span>
                    <div className={styles.wordContent}>
                      <code>query_timeout</code>
                      {' · '}
                      <code>30</code>
                      {' · '}
                      {tr('单位秒，0 表示不限', 'Seconds; 0 disables limit')}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        <details className={styles.previewSource} ref={source}>
          <summary>
            {tr('查看源码', 'View source')}
            {' · timeout-guide.mdx'}
          </summary>
          <pre className={styles.sourcePre}><code>{sourceCode}</code></pre>
        </details>
      </div>

      <div className={styles.conversionNote}>
        <div className={styles.noteItem}>
          <div className={styles.noteItemLabel}>{tr('交互与结构处理', 'Structure & interaction')}</div>
          <p className={styles.noteItemText}>{noteKeep}</p>
        </div>
        <div className={styles.noteItem}>
          <div className={styles.noteItemLabel}>{tr('转换注意点', 'Conversion caveats')}</div>
          <p className={styles.noteItemText}>{noteDegrade}</p>
        </div>
        <div className={styles.noteItem}>
          <div className={styles.noteItemLabel}>{tr('样式控制层', 'Style control layer')}</div>
          <p className={styles.noteItemText}>{noteControl}</p>
        </div>
      </div>
    </section>
  )
}
