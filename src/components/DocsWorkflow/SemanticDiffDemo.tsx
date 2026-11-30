import React from 'react'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

export default function SemanticDiffDemo({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  return (
    <figure className={styles.widget} aria-label={tr('整段不换行与语义换行的 Git Diff 并排对照', 'Comparison of Git diff for single-line paragraph vs semantic line breaks')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('Diff 对照 · 同样改动，两种写法', 'Diff comparison · Same edit, two line-break styles')}</span>
          <h3 className={styles.title}>{tr('只把超时默认值从 30 秒改成 60 秒，评审者看到什么？', 'What does a reviewer see when 30 changes to 60?')}</h3>
          <p className={styles.subtitle}>
            {tr('渲染成网页时，段内单个换行通常会合并；在 Git 中，变更按行记录。对比下方两份 Diff：', 'Rendered HTML collapses single line breaks inside a paragraph, while Git tracks diffs line by line. Compare both diffs below:')}
          </p>
        </div>
      </div>

      <div className={styles.compareStack}>
        <div className={styles.diffFrame}>
          <div className={styles.paneBar}>
            <span>{tr('写法 A · 整段不换行（docs/reference/timeout.md）', 'Style A · One long line per paragraph (docs/reference/timeout.md)')}</span>
            <span className={styles.diffStats}>
              <span className={styles.metricBadge} data-tone="bad">
                {tr('整段 4 句标红标绿 · 合并冲突率高', 'All 4 sentences highlighted · High conflict risk')}
              </span>
              <span className={styles.statAdd}>{tr('+1（整段 4 句）', '+1 (4 sentences)')}</span>
              <span className={styles.statDel}>{tr('-1（整段 4 句）', '-1 (4 sentences)')}</span>
              <span>@@ -12,1 +12,1 @@</span>
            </span>
          </div>

          <div className={styles.diffScroll}>
            <table className={styles.diffTable}>
              <tbody>
                <tr className={styles.rowDel}>
                  <td className={styles.lineNum}>12</td>
                  <td className={styles.lineNum} />
                  <td className={styles.lineSign}>-</td>
                  <td className={styles.lineCode}>
                    {tr(
                      '`query_timeout` 限制单次查询的执行时间，单位为秒，默认值为 ',
                      '`query_timeout` limits a single query’s execution time in seconds, defaulting to ',
                    )}
                    <span className={styles.markDel}>30</span>
                    {tr(
                      '。接受 0～3600 的整数，0 表示不设置时限。修改只影响当前会话之后发起的查询，正在执行的查询不受影响。达到时限时，当前查询终止并返回 `QUERY_TIMEOUT`。',
                      '. It accepts integers from 0 to 3600, where 0 disables the limit. Changes apply only to queries started afterward in the current session, leaving active queries untouched. When the limit expires, the query stops and returns `QUERY_TIMEOUT`.',
                    )}
                  </td>
                </tr>
                <tr className={styles.rowAdd}>
                  <td className={styles.lineNum} />
                  <td className={styles.lineNum}>12</td>
                  <td className={styles.lineSign}>+</td>
                  <td className={styles.lineCode}>
                    {tr(
                      '`query_timeout` 限制单次查询的执行时间，单位为秒，默认值为 ',
                      '`query_timeout` limits a single query’s execution time in seconds, defaulting to ',
                    )}
                    <span className={styles.markAdd}>60</span>
                    {tr(
                      '。接受 0～3600 的整数，0 表示不设置时限。修改只影响当前会话之后发起的查询，正在执行的查询不受影响。达到时限时，当前查询终止并返回 `QUERY_TIMEOUT`。',
                      '. It accepts integers from 0 to 3600, where 0 disables the limit. Changes apply only to queries started afterward in the current session, leaving active queries untouched. When the limit expires, the query stops and returns `QUERY_TIMEOUT`.',
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className={styles.diffFrame}>
          <div className={styles.paneBar}>
            <span>{tr('写法 B · 语义换行，一句一行（docs/reference/timeout.md）', 'Style B · Semantic line breaks, one sentence per line (docs/reference/timeout.md)')}</span>
            <span className={styles.diffStats}>
              <span className={styles.metricBadge} data-tone="good">
                {tr('仅 1 句改动（2 行 Diff）· 合并冲突率低', 'Only 1 sentence changed (2 lines) · Low conflict risk')}
              </span>
              <span className={styles.statAdd}>+1</span>
              <span className={styles.statDel}>-1</span>
              <span>@@ -12,4 +12,4 @@</span>
            </span>
          </div>

          <div className={styles.diffScroll}>
            <table className={styles.diffTable}>
              <tbody>
                <tr className={styles.rowDel}>
                  <td className={styles.lineNum}>12</td>
                  <td className={styles.lineNum} />
                  <td className={styles.lineSign}>-</td>
                  <td className={styles.lineCode}>
                    {tr('`query_timeout` 限制单次查询的执行时间，单位为秒，默认值为 ', '`query_timeout` limits a single query’s execution time in seconds, defaulting to ')}
                    <span className={styles.markDel}>30</span>
                    {tr('。', '.')}
                  </td>
                </tr>
                <tr className={styles.rowAdd}>
                  <td className={styles.lineNum} />
                  <td className={styles.lineNum}>12</td>
                  <td className={styles.lineSign}>+</td>
                  <td className={styles.lineCode}>
                    {tr('`query_timeout` 限制单次查询的执行时间，单位为秒，默认值为 ', '`query_timeout` limits a single query’s execution time in seconds, defaulting to ')}
                    <span className={styles.markAdd}>60</span>
                    {tr('。', '.')}
                  </td>
                </tr>
                <tr>
                  <td className={styles.lineNum}>13</td>
                  <td className={styles.lineNum}>13</td>
                  <td className={styles.lineSign}>&nbsp;</td>
                  <td className={styles.lineCode}>
                    {tr('接受 0～3600 的整数，0 表示不设置时限。', 'It accepts integers from 0 to 3600, where 0 disables the limit.')}
                  </td>
                </tr>
                <tr>
                  <td className={styles.lineNum}>14</td>
                  <td className={styles.lineNum}>14</td>
                  <td className={styles.lineSign}>&nbsp;</td>
                  <td className={styles.lineCode}>
                    {tr('修改只影响当前会话之后发起的查询，正在执行的查询不受影响。', 'Changes apply only to queries started afterward in the current session, leaving active queries untouched.')}
                  </td>
                </tr>
                <tr>
                  <td className={styles.lineNum}>15</td>
                  <td className={styles.lineNum}>15</td>
                  <td className={styles.lineSign}>&nbsp;</td>
                  <td className={styles.lineCode}>
                    {tr('达到时限时，当前查询终止并返回 `QUERY_TIMEOUT`。', 'When the limit expires, the query stops and returns `QUERY_TIMEOUT`.')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <p className={styles.takeaway}>
        {tr(
          '整段写成一行时，改一个数字会让整段 4 句全部高亮，并行编辑句尾必然触发合并冲突；改为一句一行后，评审者一眼能确认“只改了默认值，未动后面三条行为说明”，另一位同事同时改第 15 行错误码也能干净合并。注意：中文环境在部分 Markdown 渲染器下会把源码单换行渲染成空格，采用前需先实测目标站点的渲染效果。',
          'In a single-line paragraph, changing one number marks all four sentences changed and causes merge conflicts with concurrent edits at the end. With one sentence per line, reviewers immediately verify that only the default changed while a teammate editing the error code on line 15 merges cleanly.',
        )}
      </p>
    </figure>
  )
}
