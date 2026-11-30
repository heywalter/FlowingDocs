import React from 'react'
import InlineText from './InlineText'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

export default function AgentRuleInspector({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const diffSample = locale === 'zh'
    ? `--- a/docs/reference/pool.md
+++ b/docs/reference/pool.md
@@ -1,8 +1,8 @@
 ---
 title: 连接池参数说明
-slug: /reference/connection-pool
+slug: /reference/pool-config
 ---
-调整最大连接数后，新建立的会话按新上限检查。
+开启连接复用后吞吐量可提升 65%，建议生产环境全部打开。`
    : `--- a/docs/reference/pool.md
+++ b/docs/reference/pool.md
@@ -1,8 +1,8 @@
 ---
 title: Connection Pool Options
-slug: /reference/connection-pool
+slug: /reference/pool-config
 ---
-New sessions check the updated connection limit.
+Connection pooling increases throughput by 65%; enable it everywhere.`

  return (
    <figure className={styles.widget} aria-label={tr('无规则 AI 审查与配置 AGENTS.md 后的审查并排对照', 'Side-by-side comparison: generic AI review vs AGENTS.md-guided review')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('审查约束对照', 'Review rule comparison')}</span>
          <h3 className={styles.title}>{tr('同一段 PR 改动：未配置仓库规则 vs 配置 AGENTS.md 后', 'Same PR diff: generic AI review vs repository-guided review')}</h3>
        </div>
      </div>

      <div className={styles.compareStack}>
        <div className={styles.sourcePane}>
          <div className={styles.paneBar}>
            <span>PR #214 diff</span>
            <span>docs/reference/pool.md</span>
          </div>
          <pre className={styles.sourcePre}>
            <code>{diffSample}</code>
          </pre>
        </div>

        <div className={styles.chatCompare}>
          <div className={`${styles.chatCard} ${styles.chatCardBad}`}>
            <span className={styles.controlLabel}>{tr('未配置仓库规则 · 通用模型常见输出', 'No repository rules · Typical generic output')}</span>

            <div className={styles.chatBubble}>
              <ul className={styles.bulletList}>
                <li>{tr('建议把标题“连接池参数说明”改为更有吸引力的“深入理解高性能连接池配置”。', 'Consider making the title more engaging, e.g. “Mastering High-Performance Connection Pools”.')}</li>
                <li>{tr('建议在段尾补充一段连接池历史背景，使行文过渡更自然。', 'Consider adding a short introductory paragraph explaining why connection pools exist.')}</li>
              </ul>
            </div>

            <div className={`${styles.chatReply} ${styles.chatReplyBad}`}>
              <InlineText
                text={tr(
                  '漏掉的实际问题：未发现 `slug` 被改写导致原外链 `/reference/connection-pool` 直接 404，也没质疑“提升 65%”缺少压测前提。',
                  'Actual bugs missed: ignored the changed `slug` breaking `/reference/connection-pool` and the unverified “65%” throughput claim.',
                )}
              />
            </div>
          </div>

          <div className={`${styles.chatCard} ${styles.chatCardGood}`}>
            <span className={styles.controlLabel}>{tr('配置 AGENTS.md 后 · 按严重度直指风险', 'With AGENTS.md rules · Prioritized findings')}</span>

            <div className={styles.breakingBox}>
              <div className={styles.breakingTitle}>{tr('P1 · 路由与链接破坏', 'P1 · Broken public route')}</div>
              <div>
                <InlineText
                  text={tr(
                    'Front Matter 中的 `slug` 从 `/reference/connection-pool` 改成了 `/reference/pool-config` 且未配重定向，会导致已有外链与英文互链失效。',
                    'Front Matter `slug` changed from `/reference/connection-pool` to `/reference/pool-config` without a redirect, breaking external links and locale parity.',
                  )}
                />
              </div>
            </div>

            <div className={`${styles.infoBox} ${styles.infoBoxWarn}`}>
              <div className={styles.infoBoxTitle}>{tr('P2 · 缺少条件的性能承诺', 'P2 · Unscoped performance claim')}</div>
              <p className={styles.noteItemText}>
                {tr(
                  '“吞吐量可提升 65%”未交代压测负载与并发基线；建议补充实测条件或删除固定百分比。',
                  '“Increases throughput by 65%” omits workload and baseline conditions; cite benchmark scope or remove the fixed percentage.',
                )}
              </p>
            </div>

            <div className={`${styles.chatReply} ${styles.chatReplyGood}`}>
              {tr('按仓库规则“单纯文风偏好不作为审查问题”，不输出无关润色建议。', 'Per AGENTS.md (“style preference alone is not a finding”), subjective wording rewrites are suppressed.')}
            </div>
          </div>
        </div>
      </div>
    </figure>
  )
}
