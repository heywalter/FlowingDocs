import React, { useId, useState } from 'react'
import SegmentedTabs from './SegmentedTabs'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'
type StageKey = 'deprecated' | 'sunset' | 'abruptDelete'

export default function DeprecationLifecycleDemo({ locale = 'zh' }: { locale?: Locale }) {
  const [stage, setStage] = useState<StageKey>('deprecated')
  const panelId = useId()
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const tabs: readonly (readonly [StageKey, string])[] = [
    ['deprecated', tr('1. 标记废弃期', '1. Deprecated notice')],
    ['sunset', tr('2. 正式下线（301 跳转）', '2. Removed + 301 redirect')],
    ['abruptDelete', tr('反例：直接删除文件', 'Anti-pattern: Abrupt delete')],
  ]

  return (
    <section className={styles.widget} aria-label={tr('旧文档废弃与下线处理方式对照', 'Documentation deprecation and sunset stages')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('下线过程对照', 'Deprecation stages')}</span>
          <h3 className={styles.title}>{tr('旧功能停用时，文档页面怎样平稳退场？', 'How to retire documentation when a feature is removed')}</h3>
        </div>

        <SegmentedTabs
          label={tr('处理阶段', 'Lifecycle stage')}
          panelId={panelId}
          options={tabs}
          value={stage}
          onChange={setStage}
        />
      </div>

      <div className={styles.docPreviewCard} role="tabpanel" id={panelId} aria-labelledby={`${panelId}-${stage}`} aria-live="polite">
        <div className={styles.paneBar}>
          <span>/docs/auth/legacy-token/</span>
          <span>
            {stage === 'deprecated'
              ? tr('HTTP 200 · 侧栏收起，保留检索', 'HTTP 200 · Folded in sidebar')
              : stage === 'sunset'
                ? 'HTTP 301 → /docs/auth/oauth2-migration/'
                : 'HTTP 404 Not Found'}
          </span>
        </div>

        <div className={styles.docPreviewBody}>
          {stage === 'deprecated' && (
            <>
              <div className={styles.webNotice} style={{ margin: 0 }}>
                <div className={styles.webNoticeTitle}>{tr('已废弃（自 v2.2 起停止新增接入，将于 v3.0 移除）', 'Deprecated in v2.2 (scheduled for removal in v3.0)')}</div>
                <div>
                  {tr(
                    '静态 Token 鉴权已由短期 OAuth 2.0 凭证替代。存量节点仍可参考本页维护，新项目请直接阅读《迁移至 OAuth 2.0 鉴权》。',
                    'Static token auth is replaced by short-lived OAuth 2.0 credentials. Existing deployments can still maintain configs below; new setups should use the OAuth 2.0 Migration Guide.',
                  )}
                </div>
              </div>
              <p className={styles.flowStepDesc}>
                {tr(
                  '保留原 URL 与索引供存量老客户按旧配置词检索，同时在页首给出替代方案链接，并将条目收进侧边栏末尾折叠区，避免新用户误选（过早加 noindex 会使该页从搜索引擎彻底消失）。',
                  'Keeps the URL live and searchable for existing deployments, places the replacement link at the top, and folds the entry lower in the sidebar (adding noindex removes the page from external search entirely).',
                )}
              </p>
            </>
          )}

          {stage === 'sunset' && (
            <>
              <div className={styles.monoChain}>
                <span>GET /docs/auth/legacy-token/</span>
                <span>→ 301 Moved Permanently: /docs/auth/oauth2-migration/#from-legacy-token</span>
              </div>
              <p className={styles.flowStepDesc}>
                {tr(
                  'v3.0 正式移除该功能后，从主干侧边栏删掉旧源文件（旧版仍留在 v2.x 快照归档中），并将原地址 301 重定向到升级迁移说明的对应小节。',
                  'Once v3.0 removes the feature, delete the file from the active sidebar (leaving v2.x archived) and redirect old bookmarks straight to the migration section.',
                )}
              </p>
            </>
          )}

          {stage === 'abruptDelete' && (
            <>
              <div className={styles.breakingBox}>
                <div className={styles.breakingTitle}>404 Page Not Found</div>
                <div>
                  {tr(
                    '旧工单回复、搜索引擎缓存和老版本终端报错里附带的帮助链接直接失效；读者既不知道功能已被废弃，也不知道替代方案叫什么。',
                    'Links inside old error logs, support tickets and bookmarks hit a dead 404 without telling the reader whether the URL moved or what replaced the feature.',
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
