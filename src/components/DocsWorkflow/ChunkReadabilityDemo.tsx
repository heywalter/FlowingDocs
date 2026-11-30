import React from 'react'
import InlineText from './InlineText'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

export default function ChunkReadabilityDemo({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  return (
    <figure className={styles.widget} aria-label={tr('搜索与 RAG 单节切片可读性并排对照', 'Side-by-side comparison of isolated retrieved sections')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('切片检索对照', 'Retrieved chunk comparison')}</span>
          <h3 className={styles.title}>{tr('当搜索或问答工具只截取其中一个小节时，哪种写法能独立看懂？', 'When search or RAG pulls out a single section, which version still makes sense?')}</h3>
        </div>
      </div>

      <div className={styles.chatCompare}>
        <div className={`${styles.chatCard} ${styles.chatCardBad}`}>
          <span className={styles.controlLabel}>{tr('反例 · 依赖前文指代（脱离上下文即失义）', 'Before · Relies on preceding pronouns')}</span>

          <pre className={styles.miniCode} style={{ margin: 0 }}>
            <code>
              {tr(
                `### 注意事项

修改上述配置后，它不会立即作用于它们。
如果将该值设为 0，系统会关闭这项限制，请谨慎使用。`,
                `### Notes

After changing the setting above, it does not apply to them immediately.
Setting this value to 0 disables the limit; use with care.`,
              )}
            </code>
          </pre>

          <ul className={styles.bulletList}>
            <li>{tr('标题只有“注意事项”四个字，全站可能有几十个同名小节，搜索结果里无法区分。', 'Generic “Notes” heading collides with dozens of identical headings in search results.')}</li>
            <li>{tr('“上述配置”“它”“它们”全靠前文指代，单独抽出后人眼和模型都容易张冠李戴。', 'Pronouns like “the setting above” and “them” lose their target once isolated.')}</li>
          </ul>
        </div>

        <div className={`${styles.chatCard} ${styles.chatCardGood}`}>
          <span className={styles.controlLabel}>{tr('推荐 · 小节自包含（搜索摘要与 RAG 均成立）', 'After · Self-contained section')}</span>

          <pre className={styles.miniCode} style={{ margin: 0 }}>
            <code>
              {tr(
                `Source: https://flowingdocs.com/docs/information-design/reference/#query_timeout

### query_timeout 的生效范围与特殊值 {#query_timeout}

修改 \`query_timeout\`（单位：秒）只影响当前会话后续发起的查询，正在执行的查询不受影响。
设为 \`0\` 表示不限制单次查询执行时长；不支持负数。`,
                `Source: https://flowingdocs.com/en/docs/information-design/reference/#query_timeout

### query_timeout scope and special values {#query_timeout}

Updating \`query_timeout\` (in seconds) affects only queries started later in the current session; active queries continue running.
\`0\` disables the execution time limit. Negative values are rejected.`,
              )}
            </code>
          </pre>

          <ul className={styles.bulletList}>
            <li>
              <InlineText text={tr('标题直接带出参数名 `query_timeout`，搜索下拉和检索片段一眼就能认出主体。', 'Heading names `query_timeout` directly so search snippets and chunks stay unambiguous.')} />
            </li>
            <li>{tr('段内写齐单位、作用域和明确否定边界（“不支持负数”），并附原始链接便于核查出处。', 'Keeps unit, scope, explicit negative bounds (“negative values are rejected”) and source URL together.')}</li>
          </ul>
        </div>
      </div>
    </figure>
  )
}
