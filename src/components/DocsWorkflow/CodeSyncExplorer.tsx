import React from 'react'
import InlineText from './InlineText'
import { extractBackupSchemaRows, renderBackupOpenApiYaml } from './workflowData'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

const SCHEMA_YAML = renderBackupOpenApiYaml()
const SCHEMA_ROWS = extractBackupSchemaRows()

export default function CodeSyncExplorer({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  return (
    <figure className={styles.widget} aria-label={tr('代码自动生成字段表与人工场景说明的分工对照', 'Side-by-side comparison of generated API schema table vs authored operational notes')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('分工对照', 'Division of work')}</span>
          <h3 className={styles.title}>{tr('同一份接口规约：自动生成管字段，人工补充管调用边界', 'One API schema: generated tables cover fields, authored notes cover workflow rules')}</h3>
        </div>
      </div>

      <div className={styles.compareStack}>
        <div className={styles.splitPreview}>
          <div className={styles.sourcePane}>
            <div className={styles.paneBar}>
              <span>openapi/backups.yaml</span>
              <span>{tr('单一规约源（OpenAPI 3.1）', 'Single schema source (OpenAPI 3.1)')}</span>
            </div>
            <pre className={styles.sourcePre}>
              <code>{SCHEMA_YAML}</code>
            </pre>
          </div>

          <div className={styles.outputCard}>
            <div className={styles.paneBar}>
              <span>docs/api/create-backup/schema.mdx</span>
              <span>{tr('由同一份 OpenAPI 自动生成（禁止手改）', 'Generated from the same OpenAPI spec (do not hand-edit)')}</span>
            </div>

            <div className={styles.outputCanvas} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <span className={styles.layerBadgeAuto}>{tr('自动生成层 · 字段类型 / 必填 / 默认值自动同步', 'Generated layer · Types, required flags, and defaults stay in sync')}</span>
              <table className={styles.miniTable}>
                <thead>
                  <tr>
                    <th>{tr('字段', 'Field')}</th>
                    <th>{tr('必填', 'Required')}</th>
                    <th>{tr('类型 / 范围', 'Type / Range')}</th>
                    <th>{tr('默认值', 'Default')}</th>
                  </tr>
                </thead>
                <tbody>
                  {SCHEMA_ROWS.map(row => (
                    <tr key={row.name}>
                      <td><code>{row.name}</code></td>
                      <td>{row.required ? tr('是', 'Yes') : tr('否', 'No')}</td>
                      <td><code>{row.typeRange}</code></td>
                      <td>{row.defaultValue === '—' ? '—' : <code>{row.defaultValue}</code>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className={styles.chatCompare}>
          <div className={`${styles.chatCard} ${styles.chatCardBad}`}>
            <span className={styles.controlLabel}>{tr('仅靠自动生成字段表 · 读者调用仍会卡住', 'Generated schema table alone · Where callers get stuck')}</span>

            <div className={styles.chatBubble}>
              <ul className={styles.bulletList}>
                <li>
                  <InlineText
                    text={tr(
                      '第一次备份能不能直接传 `incremental`（增量），还是必须先有全量备份？',
                      'Can the very first backup use `incremental`, or must a full backup exist first?',
                    )}
                  />
                </li>
                <li>
                  <InlineText
                    text={tr(
                      '接口返回 `202` 是备份已完成，还是后台刚开始异步执行？',
                      'Does HTTP `202` mean the backup finished, or only that an async job started?',
                    )}
                  />
                </li>
                <li>
                  <InlineText
                    text={tr(
                      '同一实例并发调用两次会排队等待，还是直接报 `409`？',
                      'What happens if two backup requests run concurrently on the same instance?',
                    )}
                  />
                </li>
              </ul>
            </div>

            <div className={`${styles.chatReply} ${styles.chatReplyBad}`}>
              {tr('字段表能防止类型、必填和枚举值漂移，但无法替代跨步骤前提、异步轮询和并发限制说明。', 'Schema tables keep types and enums accurate, but do not explain cross-step preconditions, async polling, or concurrency limits.')}
            </div>
          </div>

          <div className={`${styles.chatCard} ${styles.chatCardGood}`}>
            <span className={styles.controlLabel}>{tr('人工编写补充（独立文件，重生成不覆盖）', 'Authored operational notes (separate file, preserved on regen)')}</span>

            <div className={styles.chatBubble}>
              <ul className={styles.bulletList}>
                <li>
                  <InlineText
                    text={tr(
                      '首次执行必须先完成一次 `full` 全量备份，否则传 `incremental` 会返回 `400 PRECONDITION_FAILED`。',
                      'Run at least one `full` backup before requesting `incremental`; otherwise the endpoint returns `400 PRECONDITION_FAILED`.',
                    )}
                  />
                </li>
                <li>
                  <InlineText
                    text={tr(
                      '接口采用异步执行，返回 `202` 与 `job_id` 后需轮询 `GET /v1/jobs/{id}` 确认完成。',
                      'Execution is asynchronous: HTTP `202` returns a `job_id`; poll `GET /v1/jobs/{id}` for completion.',
                    )}
                  />
                </li>
                <li>
                  <InlineText
                    text={tr(
                      '单实例同一时刻仅允许运行一个备份任务，重复发起返回 `409 CONFLICT`。',
                      'Only one backup job runs per instance at a time; concurrent calls return `409 CONFLICT`.',
                    )}
                  />
                </li>
              </ul>
            </div>

            <div className={`${styles.chatReply} ${styles.chatReplyGood}`}>
              {tr('自动生成层与人工说明分文件存放并由页面组合，既保证参数与代码同步，又避免重新生成覆盖手写内容。', 'Keeping generated tables and authored notes in separate files lets CI regenerate specs safely without overwriting human guidance.')}
            </div>
          </div>
        </div>
      </div>
    </figure>
  )
}
