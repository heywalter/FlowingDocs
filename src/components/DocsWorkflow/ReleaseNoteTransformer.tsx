import React from 'react'
import InlineText from './InlineText'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

export default function ReleaseNoteTransformer({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const rawCommits = [
    {
      text: 'chore: bump eslint and internal build scripts (#501)',
      kind: 'drop' as const,
      tag: tr('剔除 · 内部工程', 'Omit · internal'),
    },
    {
      text: 'refactor(config): rewrite yaml parser state machine (#504)',
      kind: 'drop' as const,
      tag: tr('剔除 · 无外部变化', 'Omit · no user impact'),
    },
    {
      text: 'fix: close idle socket when query_timeout triggers (#509)',
      kind: 'fix' as const,
      tag: tr('改写 · 写清现象', 'Rewrite · user impact'),
    },
    {
      text: 'feat: change default ssl_mode to REQUIRED (#512)',
      kind: 'break' as const,
      tag: tr('置顶 · 破坏性变更', 'Promote · breaking'),
    },
    {
      text: 'test: add unit tests for retry backoff (#515)',
      kind: 'drop' as const,
      tag: tr('剔除 · 内部测试', 'Omit · tests only'),
    },
  ]

  return (
    <figure className={styles.widget} aria-label={tr('Git 提交记录与发版说明改写对照', 'Side-by-side comparison of raw Git commits vs edited release notes')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('发版说明对照 · v2.0.0', 'Release note comparison · v2.0.0')}</span>
          <h3 className={styles.title}>{tr('原始提交记录 vs 面向升级者的发版说明', 'Raw Git commit log vs reader-focused release notes')}</h3>
          <p className={styles.subtitle}>
            {tr(
              '左侧是直接导出的 5 条提交日志；右侧是筛选、改写并把破坏性变更置顶后的对外发版说明。',
              'Left: five raw commits exported directly from Git. Right: the same release filtered, rewritten for user impact, and led with the breaking change.',
            )}
          </p>
        </div>
      </div>

      <div className={styles.chatCompare}>
        <div className={`${styles.chatCard} ${styles.chatCardBad}`}>
          <span className={styles.controlLabel}>{tr('改写前 · 直接导出的 Git 提交记录', 'Before · Raw Git log dump')}</span>

          <ul className={styles.commitList}>
            {rawCommits.map(commit => (
              <li
                key={commit.text}
                className={`${styles.commitItem} ${commit.kind === 'drop' ? styles.commitMuted : ''}`}
              >
                <span className={commit.kind === 'drop' ? styles.commitMutedText : ''}>{commit.text}</span>
                <span
                  className={`${styles.commitTag} ${
                    commit.kind === 'break'
                      ? styles.commitTagBreak
                      : commit.kind === 'fix'
                        ? styles.commitTagFix
                        : styles.commitTagDrop
                  }`}
                >
                  {commit.tag}
                </span>
              </li>
            ))}
          </ul>

          <div className={`${styles.chatReply} ${styles.chatReplyBad}`}>
            {tr(
              '问题：5 条记录里有 3 条内部杂项（#501、#504、#515）；会导致未配证书客户端升级断连的 #512 藏在第 4 行，既没说明影响范围，也没给兼容配置。',
              'Problem: 3 of 5 lines are internal noise (#501, #504, #515), while #512—which breaks plaintext clients on upgrade—sits buried near the bottom without migration steps.',
            )}
          </div>
        </div>

        <div className={`${styles.chatCard} ${styles.chatCardGood}`}>
          <span className={styles.controlLabel}>{tr('改写后 · 面向升级决策的发版说明', 'After · Edited release notes for upgrades')}</span>

          <div className={styles.breakingBox}>
            <div className={styles.breakingTitle}>{tr('⚠ 破坏性变更（来自 #512，升级前必读）', '⚠ Breaking change (from #512 · action required)')}</div>
            <div>
              <strong>
                <InlineText
                  text={tr('默认强制开启 TLS 连接（`ssl_mode=REQUIRED`）：', 'TLS required by default (`ssl_mode=REQUIRED`): ')}
                />
              </strong>
              <InlineText
                text={tr(
                  '自 2.0.0 起，未配置 TLS 的明文客户端连接将被拒绝（1.x 默认值为 `PREFERRED`）。',
                  'Starting in 2.0.0, plaintext connections without TLS are rejected (1.x defaulted to `PREFERRED`).',
                )}
              />
            </div>
            <pre className={styles.miniCode} style={{ marginBottom: 0 }}>
              <code>
                {tr(
                  '# 若内网暂未签发证书，升级前显式保留旧行为：\nssl_mode = PREFERRED',
                  '# Keep 1.x behavior explicitly until certs are ready:\nssl_mode = PREFERRED',
                )}
              </code>
            </pre>
          </div>

          <div className={styles.chatBubble}>
            <strong style={{ fontSize: '0.83rem' }}>{tr('问题修复（改写自 #509）', 'Bug fixes (rewritten from #509)')}</strong>
            <ul className={styles.bulletList} style={{ marginTop: '0.3rem' }}>
              <li>
                <InlineText
                  text={tr(
                    '修复查询触发 `query_timeout` 后偶发未释放空闲连接、长期运行导致连接池耗尽的问题。',
                    'Fixed an idle socket leak after `query_timeout` that could gradually exhaust the connection pool.',
                  )}
                />
              </li>
            </ul>
          </div>

          <div className={`${styles.chatReply} ${styles.chatReplyGood}`}>
            {tr(
              '已剔除 3 条无外部影响的内部提交（#501、#504、#515），保留读者做升级决策所需的影响范围与兼容配置。',
              'Omitted 3 internal commits (#501, #504, #515) so upgrade impact and fallback configuration stand out immediately.',
            )}
          </div>
        </div>
      </div>
    </figure>
  )
}
