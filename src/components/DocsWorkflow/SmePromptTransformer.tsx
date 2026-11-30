import React, { useId, useState } from 'react'
import InlineText from './InlineText'
import SegmentedTabs from './SegmentedTabs'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'
type ScenarioKey = 'param' | 'error' | 'compat'

interface SmeCase {
  vagueAsk: string
  vagueReply: string
  sharpAsk: string
  sharpReply: string
  whyItWorks: string
}

const CASES: Record<ScenarioKey, { zh: SmeCase, en: SmeCase }> = {
  param: {
    zh: {
      vagueAsk: '“王工，这次 2.4 新增的自动重试参数麻烦给我讲一下怎么配、有什么注意点？我今天要补文档。”',
      vagueReply: '常见回复：等待较久，或简短回复“默认开着就行，最大 3 次，看下 PR 吧”，仍然缺少单位、0 值含义和哪些错误不重试。',
      sharpAsk: '“我看完 PR #412 整理了草稿：`max_retries` 默认 `3`（范围 0～10），`0` 表示关闭重试。剩两点请帮确认：① 只对网络超时重试，语法错误不重试对吗？② 改完对存量长连接立即生效，还是新连接才生效？”',
      sharpReply: '研发简短回复：“① 对，只重试连接和读超时；② 新连接才生效，存量连接不变。”——可直接整理进文档。',
      whyItWorks: '把开放式提问改为两道具体的边界确认题，既节省对方回复时间，也更容易核实容易遗漏的条件。',
    },
    en: {
      vagueAsk: '“Could you explain how the new 2.4 auto-retry option works and any caveats? I need to document it today.”',
      vagueReply: 'Common reply: delayed response, or a brief “defaults to 3, see the PR”, which still leaves units, 0 behavior and retryable errors unanswered.',
      sharpAsk: '“From PR #412 I drafted: `max_retries` defaults to `3` (range 0–10), and `0` disables retries. Two checks: (1) does it retry only network/read timeouts and not syntax errors? (2) does it apply only to new connections?”',
      sharpReply: 'Short reply: “1) Yes, connection and read timeouts only. 2) New connections only.” Ready to put in the doc.',
      whyItWorks: 'Replacing an open-ended request with two concrete checks takes less time to answer and surfaces edge cases early.',
    },
  },
  error: {
    zh: {
      vagueAsk: '“这个 `ERR_LEASE_EXPIRED` 是什么意思？用户遇到该怎么解决？”',
      vagueReply: '常见回复：“租约过期了，让用户重试或者检查网络和时钟就行。”——读者遇到报错时依然不知道先执行哪条检查命令。',
      sharpAsk: '“用户看到 `ERR_LEASE_EXPIRED` 时，我准备按这三步写排错：① 先跑 `ntpq -p` 看节点时钟偏移是否超 500ms；② 再看客户端 GC 暂停日志；③ 恢复方式是重新发起会话，不会丢已提交数据。顺序和结论准吗？”',
      sharpReply: '研发回复：“阈值是 1 秒不是 500ms；另外未提交事务会自动回滚，最好提醒用户幂等重试。”——同时补出了回滚前提。',
      whyItWorks: '先给出具体的阈值和步骤草案，研发更容易指出数值偏差并补充遗漏的异常前提。',
    },
    en: {
      vagueAsk: '“What does `ERR_LEASE_EXPIRED` mean, and how should users fix it?”',
      vagueReply: 'Typical outcome: “Lease expired—tell them to retry or check network/clock.” Readers still lack a diagnostic command or rollback warning.',
      sharpAsk: '“For `ERR_LEASE_EXPIRED`, I drafted this order: (1) check clock skew > 500ms via `ntpq -p`; (2) check client GC pauses; (3) reconnect—committed data stays intact. Does that match the implementation?”',
      sharpReply: 'Engineer reply: “Threshold is 1s, not 500ms. Also uncommitted transactions roll back, so remind callers to retry idempotently.”',
      whyItWorks: 'Engineers spot wrong numbers quickly; proposing concrete thresholds helps surface accurate corrections.',
    },
  },
  compat: {
    zh: {
      vagueAsk: '“这次升级 2.0 有没有什么不兼容的地方需要写进发版说明？”',
      vagueReply: '常见回复：“主体接口都兼容的，正常升就行。”——上线后未配置证书的存量节点才发现升级后连接被拒绝。',
      sharpAsk: '“我对比了 1.x 和 2.0 的默认配置表，发现两处变化：① `ssl_mode` 默认从 `PREFERRED` 改成了 `REQUIRED`；② 废弃了 `--legacy-auth` 启动参数。旧节点如果没配证书直接升 2.0 会启动失败还是降级告警？”',
      sharpReply: '研发回复：“客户端没开 TLS 会拒绝连接，服务端能启动；升级前必须先发证书或显式设回 `PREFERRED`。”',
      whyItWorks: '先对比配置或接口差异再询问具体表现，更容易确认影响旧版本升级的默认行为变化。',
    },
    en: {
      vagueAsk: '“Are there any breaking changes in 2.0 we should mention in the release notes?”',
      vagueReply: 'Typical outcome: “Main APIs are backward compatible, upgrades should be smooth”—until customers hit startup failures on old configs.',
      sharpAsk: '“Diffing the 1.x vs 2.0 config defaults showed two shifts: (1) `ssl_mode` changed from `PREFERRED` to `REQUIRED`; (2) `--legacy-auth` was removed. If an unconfigured 1.x deployment upgrades, does the server fail to start or reject plaintext clients?”',
      sharpReply: 'Engineer reply: “Server starts, but plaintext clients get rejected—users must deploy certs or set `PREFERRED` explicitly before upgrading.”',
      whyItWorks: 'Diffing configs or schemas before asking uncovers breaking behavior engineers already take for granted.',
    },
  },
}

export default function SmePromptTransformer({ locale = 'zh' }: { locale?: Locale }) {
  const [scenario, setScenario] = useState<ScenarioKey>('param')
  const panelId = useId()
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const tabs: readonly (readonly [ScenarioKey, string])[] = [
    ['param', tr('核实新参数', 'New parameter')],
    ['error', tr('核实报错与恢复', 'Error & recovery')],
    ['compat', tr('核实升级兼容性', 'Upgrade compatibility')],
  ]

  const current = CASES[scenario][locale]

  return (
    <section className={styles.widget} aria-label={tr('研发访谈提问方式对比器', 'SME interview prompt transformer')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('提问方式对照', 'Question comparison')}</span>
          <h3 className={styles.title}>{tr('向研发核实技术细节的两种问法', 'Two ways to confirm technical details with engineers')}</h3>
        </div>

        <SegmentedTabs
          label={tr('调研场景', 'Research scenario')}
          panelId={panelId}
          options={tabs}
          value={scenario}
          onChange={setScenario}
        />
      </div>

      <div className={styles.chatCompare} role="tabpanel" id={panelId} aria-labelledby={`${panelId}-${scenario}`} aria-live="polite">
        <div className={`${styles.chatCard} ${styles.chatCardBad}`}>
          <span className={styles.controlLabel}>{tr('宽泛提问（需要对方自行整理范围）', 'Broad question (leaves scope open)')}</span>
          <div className={styles.chatBubble}><InlineText text={current.vagueAsk} /></div>
          <div className={`${styles.chatReply} ${styles.chatReplyBad}`}><InlineText text={current.vagueReply} /></div>
        </div>

        <div className={`${styles.chatCard} ${styles.chatCardGood}`}>
          <span className={styles.controlLabel}>{tr('带草稿核对（只需确认边界对错）', 'Draft with specific boundary checks')}</span>
          <div className={styles.chatBubble}><InlineText text={current.sharpAsk} /></div>
          <div className={`${styles.chatReply} ${styles.chatReplyGood}`}><InlineText text={current.sharpReply} /></div>
        </div>
      </div>

      <p className={styles.takeaway}>{current.whyItWorks}</p>
    </section>
  )
}
