import React, { useState } from 'react'
import RadioChoices from './RadioChoices'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'
type TreeMode = 'org' | 'journey'
type ReaderGoal = 'onboarding' | 'incident' | 'config'

interface NavGroup {
  groupZh: string
  groupEn: string
  items: {
    id: string
    zh: string
    en: string
    goals: ReaderGoal[]
    scatter?: boolean
  }[]
}

const ORG_TREE: NavGroup[] = [
  {
    groupZh: '存储内核模块',
    groupEn: 'Storage Engine Module',
    items: [
      { id: 'wal', zh: 'WAL 与缓冲池机制', en: 'WAL & buffer pool internals', goals: [] },
      { id: 'err-disk', zh: '磁盘满报错说明', en: 'Disk-full error notes', goals: ['incident'], scatter: true },
      { id: 'init', zh: '数据目录初始化命令', en: 'Data directory init CLI', goals: ['onboarding'], scatter: true },
    ],
  },
  {
    groupZh: '接入网关菜单',
    groupEn: 'Gateway Console Menu',
    items: [
      { id: 'auth', zh: '创建首个连接账号', en: 'Create first user account', goals: ['onboarding'], scatter: true },
      { id: 'timeout', zh: 'query_timeout 参数', en: 'query_timeout option', goals: ['config'], scatter: true },
      { id: 'err-conn', zh: '2003 连接超时排查', en: '2003 connection timeout', goals: ['incident'], scatter: true },
    ],
  },
  {
    groupZh: '2026 春季新特性',
    groupEn: 'Spring 2026 Features',
    items: [
      { id: 'tls', zh: 'TLS 1.3 配置项补充', en: 'TLS 1.3 config additions', goals: ['config'], scatter: true },
      { id: 'err-tls', zh: '证书握手失败说明', en: 'TLS handshake errors', goals: ['incident'], scatter: true },
    ],
  },
]

const JOURNEY_TREE: NavGroup[] = [
  {
    groupZh: '快速开始',
    groupEn: 'Getting Started',
    items: [
      { id: 'quickstart', zh: '初始化并完成首次连接', en: 'Initialize & connect in 5 min', goals: ['onboarding'] },
    ],
  },
  {
    groupZh: '概念与原理',
    groupEn: 'Concepts',
    items: [
      { id: 'wal-c', zh: 'WAL 日志与崩溃恢复边界', en: 'WAL & crash-recovery limits', goals: [] },
    ],
  },
  {
    groupZh: '配置与参数参考',
    groupEn: 'Configuration Reference',
    items: [
      { id: 'timeout-r', zh: '连接与查询超时参数字典', en: 'Timeout & TLS parameter reference', goals: ['config'] },
    ],
  },
  {
    groupZh: '故障排查',
    groupEn: 'Troubleshooting',
    items: [
      { id: 'ts-all', zh: '常见报错速查（2003 / 证书 / 磁盘满）', en: 'Errors (2003 / TLS / disk full)', goals: ['incident'] },
    ],
  },
]

export default function SidebarStructureExplorer({ locale = 'zh' }: { locale?: Locale }) {
  const [mode, setMode] = useState<TreeMode>('journey')
  const [goal, setGoal] = useState<ReaderGoal>('onboarding')
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const modes: readonly (readonly [TreeMode, string])[] = [
    ['journey', tr('按读者阶段与文档类型', 'By reader stage and topic type')],
    ['org', tr('照搬功能菜单、模块与发版时间', 'Mirroring menus, modules & dates')],
  ]

  const goals: readonly (readonly [ReaderGoal, string])[] = [
    ['onboarding', tr('第一次跑通服务', 'First-time setup')],
    ['incident', tr('线上报 2003 / 握手错误', 'Fix live error 2003 / TLS')],
    ['config', tr('核对超时与加密参数', 'Look up timeout & TLS config')],
  ]

  const tree = mode === 'org' ? ORG_TREE : JOURNEY_TREE

  const feedback: Record<`${TreeMode}:${ReaderGoal}`, { title: string, detail: string, metric: string, good: boolean }> = {
    'org:onboarding': {
      title: tr('新手需要先摸清产品模块拆分，才能拼出安装步骤', 'New users must guess your module layout just to install'),
      detail: tr('“初始化目录”藏在存储模块里，“建账号连接”藏在网关菜单下。第一次上手的读者并不知道产品内部拆了哪些子模块，只能反复点开翻找。', 'Directory init sits under Storage while user creation hides under Gateway Console Menu. First-time readers do not know that split yet.'),
      metric: tr('跨越 2 个功能模块拼凑步骤', 'Scattered across 2 module folders'),
      good: false,
    },
    'org:incident': {
      title: tr('故障紧急时，排错线索散落在 3 个不同目录', 'During an outage, error docs hide in 3 unrelated folders'),
      detail: tr('读者手里只有报错现象，还不知道是网关、磁盘还是新版本 TLS 引起。按模块、菜单和发版时间堆目录，等于逼读者先猜出根因再找文档。', 'Operators only see the error message; filing by module, menu and release date forces them to guess the cause before finding the page.'),
      metric: tr('散落在 3 处，难以一次找全', 'Split across 3 folders'),
      good: false,
    },
    'org:config': {
      title: tr('老参数按菜单放，新参数按年份放，半年后没人找得到', 'Old options sit by menu while new ones sit by release quarter'),
      detail: tr('“2026 春季新特性”只在发版当周有意义。三个月后读者只想查完整参数表，不会记得某个配置是哪一季加的。', '“Spring 2026 Features” ages terribly. Months later, nobody remembers which release introduced a TLS flag.'),
      metric: tr('参数字典被时间目录割裂', 'Reference split by release date'),
      good: false,
    },
    'journey:onboarding': {
      title: tr('入口直接对应“完成首次连接”', 'One entry point matches the reader’s first task'),
      detail: tr('无论底层涉及几个服务，快速开始都按操作顺序串起最小可用步骤，完成后再链接到进阶配置。', 'Regardless of internal services, Getting Started follows one working path from start to finish.'),
      metric: tr('在一个入口内完成首次接入', 'Single path for initial setup'),
      good: true,
    },
    'journey:incident': {
      title: tr('常见报错集中在“故障排查”，按现象查找', 'Common errors stay together under Troubleshooting'),
      detail: tr('排查人员可以直接在排错目录比对错误码，再用只读命令确认具体模块，不必预先了解内部架构。', 'Operators go straight to Troubleshooting, match the error message and narrow down the module.'),
      metric: tr('按报错集中查找', 'Grouped by symptom'),
      good: true,
    },
    'journey:config': {
      title: tr('新旧参数归入同一参考页，版本作为词条属性标注', 'All parameters stay in one reference, with versions noted inline'),
      detail: tr('新增的 TLS 参数直接并入参数参考表并注明“自 2.4 起支持”，目录不会随着版本迭代变得零散。', 'New TLS flags join the main reference with an “Added in 2.4” note instead of creating date folders.'),
      metric: tr('目录结构不随发版分裂', 'Stable across releases'),
      good: true,
    },
  }

  const activeFeedback = feedback[`${mode}:${goal}`]

  return (
    <section className={styles.widget} aria-label={tr('目录结构组织对比器', 'Sidebar information architecture explorer')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('目录组织对照', 'Sidebar comparison')}</span>
          <h3 className={styles.title}>{tr('照搬产品菜单/模块排目录，还是按读者任务排目录？', 'Mirror product menus & modules, or organize by reader tasks?')}</h3>
          <p className={styles.subtitle}>
            {tr('选择一个读者问题，再切换两种目录结构，对比目标文档的位置。', 'Choose a reader question, then toggle between the two sidebar layouts to see where the relevant pages sit.')}
          </p>
        </div>

        <RadioChoices
          segmented
          label={tr('目录组织方式', 'Sidebar structure mode')}
          options={modes}
          value={mode}
          onChange={setMode}
        />
      </div>

      <div className={styles.iaGrid}>
        <div className={styles.iaTreeCard}>
          <div className={styles.paneBar}>
            <span>sidebars.ts</span>
            <span>{mode === 'org' ? tr('内部视角目录', 'Internal org view') : tr('读者任务视角目录', 'Reader task view')}</span>
          </div>
          <div className={styles.iaTreeBody}>
            {tree.map(group => (
              <div key={group.groupEn} className={styles.iaGroup}>
                <div className={styles.iaGroupTitle}>
                  <span>{tr(group.groupZh, group.groupEn)}</span>
                </div>
                <ul className={styles.iaItems}>
                  {group.items.map((item) => {
                    const matched = item.goals.includes(goal)
                    const itemClass = matched
                      ? item.scatter
                        ? styles.iaItemScatter
                        : styles.iaItemHit
                      : ''
                    return (
                      <li key={item.id} className={`${styles.iaItem} ${itemClass}`}>
                        <span>{tr(item.zh, item.en)}</span>
                        {matched && (
                          <span>{item.scatter ? tr('← 碎片', '← split') : tr('← 命中', '← hit')}</span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.iaDiagnosis} aria-live="polite">
          <div className={styles.goalBar}>
            <span className={styles.controlLabel}>{tr('切换读者此刻的问题：', 'Switch the reader’s immediate goal:')}</span>
            <RadioChoices
              label={tr('读者目标', 'Reader goal')}
              options={goals}
              value={goal}
              onChange={setGoal}
            />
          </div>

          <div>
            <span className={styles.metricBadge} data-tone={activeFeedback.good ? 'good' : 'bad'}>
              {activeFeedback.metric}
            </span>
          </div>

          <div>
            <h4 className={styles.primaryCombo}>{activeFeedback.title}</h4>
            <p className={styles.resultReason} style={{ marginBottom: 0 }}>{activeFeedback.detail}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export function UrlLifecycleDiagram({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  return (
    <figure className={styles.widget} aria-label={tr('文件路径重构与 URL 稳定性对照图', 'File path refactoring versus URL stability')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('路径与 URL 分离', 'File paths vs URLs')}</span>
          <h3 className={styles.title}>{tr('调整目录结构时，如何保持对外 URL 不失效', 'Keep public URLs working when moving source files')}</h3>
        </div>
      </div>

      <div className={styles.urlCompareGrid}>
        <div className={`${styles.urlPathCard} ${styles.urlPathBad}`}>
          <strong className={styles.flowStepTitle}>{tr('直接移动文件且不配重定向', 'Move files using default routing only')}</strong>
          <div className={styles.monoChain}>
            <span>1. mv docs/install.md docs/start/setup.md</span>
            <span>2. /docs/install/ → 404 Not Found</span>
          </div>
          <p className={styles.flowStepDesc}>
            {tr('已发出的客服链接、产品界面里的帮助跳转、搜索收录和读者书签都会失效。', 'In-product help links, support replies, search entries and reader bookmarks stop resolving.')}
          </p>
        </div>

        <div className={`${styles.urlPathCard} ${styles.urlPathGood}`}>
          <strong className={styles.flowStepTitle}>{tr('保留固定 slug 或配置 301 重定向', 'Pin Front Matter slug or add a 301 redirect')}</strong>
          <div className={styles.monoChain}>
            <span>1. slug: /install  (in docs/start/setup.md)</span>
            <span>2. or _redirects: /docs/install/* /docs/start/setup/ 301</span>
          </div>
          <p className={styles.flowStepDesc}>
            {tr('源目录可以按需要重新归类，对外地址仍保持有效，或自动跳转到新路径。', 'You can reorganize source directories while keeping existing links valid.')}
          </p>
        </div>
      </div>
    </figure>
  )
}
