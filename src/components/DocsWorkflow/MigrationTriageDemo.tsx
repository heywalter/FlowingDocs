import React, { useState } from 'react'
import RadioChoices from './RadioChoices'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'
type DocId = 'manual' | 'errors' | 'notes' | 'legacy'

export default function MigrationTriageDemo({ locale = 'zh' }: { locale?: Locale }) {
  const [selected, setSelected] = useState<DocId>('manual')
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const docs: { id: DocId, name: string, route: string, tone: 'good' | 'neutral', action: string, detail: string }[] = [
    {
      id: 'manual',
      name: tr('对外《部署与运维手册_v4.docx》', 'Customer Deployment & Ops Manual.docx'),
      route: tr('迁入 Git + 按体裁拆分', 'Migrate to Git & split by genre'),
      tone: 'good',
      action: tr('先用 Pandoc 提取初稿与图片，再拆成安装步骤、参数参考与排错页，纳入版本门禁。', 'Convert via Pandoc to extract prose and images, then split into task, reference and troubleshooting pages.'),
      detail: tr('随产品发版持续更新且多人审阅，迁入代码仓收益最高。', 'Updated every release with multi-person review; highest return from Docs-as-Code.'),
    },
    {
      id: 'errors',
      name: tr('Confluence 上的《接口错误码汇总表》', 'Wiki table of HTTP API error codes'),
      route: tr('改为从源码 / 规约自动生成', 'Generate from code or OpenAPI'),
      tone: 'good',
      action: tr('不再人工搬表；改为从服务端错误码枚举或 OpenAPI 导出标准 Markdown 表格，人工只补排错建议。', 'Stop hand-copying wiki tables; export the table from error enums or OpenAPI and add human recovery notes.'),
      detail: tr('原表之所以长期过期，是因为与代码分离；直接搬成手写 Markdown 仍会继续过期。', 'Hand-migrating a stale wiki table into hand-edited Markdown leaves the root sync problem unsolved.'),
    },
    {
      id: 'notes',
      name: tr('飞书里的《2025 双周迭代会议纪要》', 'Bi-weekly sprint meeting notes in Notion/Feishu'),
      route: tr('保留在原协作平台，不迁入', 'Keep in collaborative workspace'),
      tone: 'neutral',
      action: tr('过程讨论、头脑风暴与排期表留在飞书或 Notion，只把最终定稿的产品行为提炼进文档仓。', 'Leave ephemeral discussions and schedules in Notion/Feishu; distill only shipped behavior into Git.'),
      detail: tr('把几百篇临时会议纪要搬进文档站，只会污染搜索结果并增加构建与审阅负担。', 'Importing ephemeral notes pollutes site search and adds maintenance noise.'),
    },
    {
      id: 'legacy',
      name: tr('已停产 1.0 老硬件型号参考手册', 'End-of-life v1.0 hardware jumper manual'),
      route: tr('导出静态 PDF 归档封存', 'Archive as frozen PDF'),
      tone: 'neutral',
      action: tr('不再花人力重构为 MDX；直接导出带明确版本标识的只读 PDF 挂在历史归档链接下。', 'Skip costly MDX refactoring; export a read-only PDF and link it from a legacy archive section.'),
      detail: tr('未来不再修改的历史资料，花几周重写格式的投入产出比很低。', 'Re-architecting frozen content that will never be edited again rarely pays off.'),
    },
  ]

  const current = docs.find(item => item.id === selected) ?? docs[0]!

  return (
    <section className={styles.widget} aria-label={tr('存量文档迁移盘点分流示例', 'Legacy documentation migration triage')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('迁移盘点分流', 'Inventory triage')}</span>
          <h3 className={styles.title}>{tr('存量资料先分流再动手，不必把所有旧文档都搬进 Git', 'Sort existing documents into four buckets before converting formats')}</h3>
        </div>
      </div>

      <div className={styles.iaGrid}>
        <div className={styles.iaTreeCard}>
          <div className={styles.paneBar}>
            <span>legacy-inventory</span>
            <span>{tr('点选常见存量文档类型', 'Select a legacy doc type')}</span>
          </div>
          <div className={styles.iaTreeBody}>
            <RadioChoices
              layout="stack"
              label={tr('常见存量文档类型', 'Legacy document types')}
              options={docs.map(doc => [doc.id, doc.name] as const)}
              value={selected}
              onChange={setSelected}
            />
          </div>
        </div>

        <div className={styles.iaDiagnosis} aria-live="polite">
          <div>
            <span className={styles.metricBadge} data-tone={current.tone}>
              {current.route}
            </span>
          </div>
          <h4 className={styles.primaryCombo}>{current.name}</h4>
          <p className={styles.resultReason} style={{ margin: 0 }}>{current.action}</p>
          <p className={styles.flowStepDesc}>{current.detail}</p>
        </div>
      </div>
    </section>
  )
}
