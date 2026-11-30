import React, { useState } from 'react'
import RadioChoices from './RadioChoices'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'
type PolicyMode = 'tiered' | 'strictAll'

export default function CiGateSimulator({ locale = 'zh' }: { locale?: Locale }) {
  const [policy, setPolicy] = useState<PolicyMode>('tiered')
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)
  const options: readonly (readonly [PolicyMode, string])[] = [
    ['tiered', tr('按确定性分层（推荐）', 'Tiered by certainty')],
    ['strictAll', tr('全部设为阻塞（Error）', 'Block on everything')],
  ]

  const items = [
    {
      id: 'anchor',
      title: tr('站内链接指向了不存在的锚点 ../task.md#old-step', 'Internal link points to missing anchor ../task.md#old-step'),
      detail: tr('读者点击必然失效，且完全由本仓文件决定，检测结果确定。', 'Guaranteed broken click for readers, deterministic within the repository.'),
      tieredAction: tr('PR 阻塞合并', 'Block PR merge'),
      tieredTone: styles.gateBlock,
      strictAction: tr('PR 阻塞合并', 'Block PR merge'),
      strictTone: styles.gateBlock,
    },
    {
      id: 'json',
      title: tr('操作示例里的 JSON 配置块缺少逗号，无法解析', 'Example JSON snippet has a syntax error and fails to parse'),
      detail: tr('读者直接复制会报错，可通过语法解析在几秒内查出。', 'Readers copying the snippet hit an immediate parse error.'),
      tieredAction: tr('PR 阻塞合并', 'Block PR merge'),
      tieredTone: styles.gateBlock,
      strictAction: tr('PR 阻塞合并', 'Block PR merge'),
      strictTone: styles.gateBlock,
    },
    {
      id: 'wording',
      title: tr('正文出现了“立即生效”字样（命中 Vale / DocSifter 审校提示）', 'Prose contains “takes effect immediately” (flagged by Vale / DocSifter)'),
      detail: tr('如果后半句已写清“仅影响新会话”，则表达其实完整，需结合上下文判断。', 'Valid when the sentence already states session scope; requires human judgment.'),
      tieredAction: tr('仅出报告或评论提醒', 'Report / warning only'),
      tieredTone: styles.gateWarn,
      strictAction: tr('PR 阻塞合并（易误伤）', 'Block PR (false positive)'),
      strictTone: styles.gateBlock,
    },
    {
      id: 'ext-link',
      title: tr('引用的第三方参考网页偶发返回 503 超时', 'Referenced external documentation site returns a transient 503'),
      detail: tr('受外部网络与对方服务波动影响，与本次文档改动无关。', 'Caused by external network or third-party downtime unrelated to this PR.'),
      tieredAction: tr('移入每日定时巡检', 'Move to scheduled check'),
      tieredTone: styles.gateCron,
      strictAction: tr('PR 阻塞合并（卡住发布）', 'Block PR (stalls release)'),
      strictTone: styles.gateBlock,
    },
  ]

  return (
    <section className={styles.widget} aria-label={tr('自动化检查分级对照', 'Automated check policy comparison')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('门禁策略对照', 'Check severity policy')}</span>
          <h3 className={styles.title}>{tr('同一个 PR 里的四类提示，哪些该拦合并，哪些只做提醒？', 'Four findings on one PR: what should block merges vs warn?')}</h3>
          <p className={styles.subtitle}>
            {tr('切换下方策略，对比“全部设为阻塞”与“按确定性分层”对日常协作的影响。', 'Switch policies below to compare blocking on every rule versus separating deterministic errors, warnings and scheduled checks.')}
          </p>
        </div>

        <RadioChoices
          segmented
          label={tr('检查策略', 'Check policy')}
          options={options}
          value={policy}
          onChange={setPolicy}
        />
      </div>

      <div className={styles.checkList} aria-live="polite">
        {items.map((item, idx) => {
          const badgeText = policy === 'tiered' ? item.tieredAction : item.strictAction
          const badgeClass = policy === 'tiered' ? item.tieredTone : item.strictTone
          return (
            <div key={item.id} className={styles.checkRow}>
              <span className={styles.stepNode} aria-hidden="true">{`0${idx + 1}`}</span>
              <div className={styles.timelineBody}>
                <strong className={styles.flowStepTitle}>{item.title}</strong>
                <p className={styles.flowStepDesc}>{item.detail}</p>
              </div>
              <span className={`${styles.gatePill} ${badgeClass}`}>{badgeText}</span>
            </div>
          )
        })}
      </div>

      <p className={styles.takeaway}>
        {policy === 'tiered'
          ? tr(
              '只让“确定出错且由本仓引起”的问题阻塞合并，把依赖上下文的措辞提示留作报告或评论、把外部链接放到定时任务，团队才会长期信任并保留这套检查。',
              'Blocking merges only on deterministic, repository-owned errors, while keeping style hints as warnings and external URLs on a schedule, keeps CI fast and credible.',
            )
          : tr(
              '把措辞提醒和外部网络波动也设成合并红叉后，作者常因误报或第三方超时无法合入紧急修正，最终往往演变成频繁手动跳过或干脆关掉全部 CI。',
              'Treating style hints and transient third-party timeouts as merge blockers stalls urgent fixes and pushes contributors to bypass or disable CI.',
            )}
      </p>
    </section>
  )
}
