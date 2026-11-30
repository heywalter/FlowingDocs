import React, { useState } from 'react'
import RadioChoices from './RadioChoices'
import {
  EDITOR_FORMAT_LABELS,
  EDITOR_MATRIX,
  EDITOR_ROLE_LABELS,
  type EditorFormatKey,
  type EditorRoleKey,
} from './workflowData'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

export default function EditorRecommender({ locale = 'zh' }: { locale?: Locale }) {
  const [role, setRole] = useState<EditorRoleKey>('hybrid')
  const [format, setFormat] = useState<EditorFormatKey>('markdown')
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const roles: [EditorRoleKey, string][] = (['hybrid', 'devs', 'cross'] as const)
    .map(key => [key, EDITOR_ROLE_LABELS[key][locale]])

  const formats: [EditorFormatKey, string][] = (['markdown', 'asciidoc', 'dita'] as const)
    .map(key => [key, EDITOR_FORMAT_LABELS[key][locale]])

  const active = EDITOR_MATRIX[`${role}:${format}`][locale]

  return (
    <section className={styles.widget} aria-label={tr('写作环境选型对照器', 'Writing environment matcher')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('选型对照 · 按参与角色与源格式', 'Comparison · By contributor role and source format')}</span>
          <h3 className={styles.title}>{tr('不同协作方式适合哪类编辑环境？', 'Which editing setup fits your team and format?')}</h3>
          <p className={styles.subtitle}>
            {tr('选择参与写改的人员构成和源文档格式，查看对应工具组合、注意事项和基本约定。', 'Select who edits docs and which format the repository stores to see trade-offs and common conventions.')}
          </p>
        </div>
      </div>

      <div className={styles.controlGrid}>
        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>{tr('1. 谁会直接修改或审阅文档？', '1. Who edits or reviews docs?')}</span>
          <RadioChoices label={tr('参与角色', 'Contributors')} options={roles} value={role} onChange={setRole} />
        </div>

        <div className={styles.controlGroup}>
          <span className={styles.controlLabel}>{tr('2. 仓库里的主力源格式是？', '2. Primary source format in the repo?')}</span>
          <RadioChoices label={tr('源格式', 'Source format')} options={formats} value={format} onChange={setFormat} />
        </div>
      </div>

      <div className={styles.resultCard} aria-live="polite">
        <div className={styles.resultTop}>
          <h4 className={styles.primaryCombo}>{active.primary}</h4>
          <span className={styles.altCombo}>
            {tr('备选：', 'Alternative: ')}
            <strong>{active.alternative}</strong>
          </span>
        </div>

        <p className={styles.resultReason}>{active.reason}</p>

        <div className={styles.chipRow}>
          {active.chips.map(chip => (
            <span key={chip} className={styles.chip}>{chip}</span>
          ))}
        </div>

        <div className={styles.twoColBox}>
          <div className={`${styles.infoBox} ${styles.infoBoxWarn}`}>
            <h5 className={styles.infoBoxTitle}>{tr('常见问题', 'Caveats')}</h5>
            <ul className={styles.bulletList}>
              {active.watchOut.map(item => <li key={item}>{item}</li>)}
            </ul>
          </div>

          <div className={`${styles.infoBox} ${styles.infoBoxGood}`}>
            <h5 className={styles.infoBoxTitle}>{tr('基本约定', 'Recommended habits')}</h5>
            <ul className={styles.bulletList}>
              {active.baseline.map(item => <li key={item}>{item}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
