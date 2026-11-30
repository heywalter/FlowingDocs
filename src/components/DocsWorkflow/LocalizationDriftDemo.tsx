import React from 'react'
import InlineText from './InlineText'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

export default function LocalizationDriftDemo({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  return (
    <figure className={styles.widget} aria-label={tr('多语言文档源文本与未对齐、对齐译本的并排对照', 'Side-by-side comparison of source doc, drifted translation, and aligned translation')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('双语对齐对照', 'Bilingual parity check')}</span>
          <h3 className={styles.title}>{tr('同一段中文源：未对齐直译 vs 对齐后的英文译本', 'Same Chinese source: drifted translation vs aligned English')}</h3>
        </div>
      </div>

      <div className={styles.compareStack}>
        <div className={styles.docPreviewCard}>
          <div className={styles.paneBar}>
            <span>docs/reference/timeout.md</span>
            <span>{tr('基准源文档（中文源已新增 0 值边界与固定锚点）', 'Source of truth (updated with 0-value rule & explicit ID)')}</span>
          </div>
          <div className={styles.docPreviewBody}>
            <div className={styles.localeLine}>## 参数限制 &#123;#limits&#125;</div>
            <div className={styles.localeLine}>
              在控制台“首选项 → 连接”中修改 `query_timeout`。默认 `30` 秒，`0` 表示不限制。
            </div>
            <p className={styles.noteItemText}>
              <InlineText
                text={tr(
                  '中文源显式声明了 `{#limits}`（若不写，中文默认生成 `#参数限制`、英文生成 `#parameter-limits`，切换语言或跨页引用都会失效），并新补充了 `0` 表示不限制。',
                  'Source declares explicit `{#limits}` (without it, zh generates `#参数限制` and en generates `#parameter-limits`, breaking locale switching) and documents that `0` disables the limit.',
                )}
              />
            </p>
          </div>
        </div>

        <div className={styles.chatCompare}>
          <div className={`${styles.chatCard} ${styles.chatCardBad}`}>
            <span className={styles.controlLabel}>{tr('未对齐的英文译本 · 常见 3 处错位', 'Unaligned English translation · 3 common drifts')}</span>

            <div className={styles.localeLine}>## Parameter limits</div>
            <div className={styles.localeLine}>
              Update `query_timeout` under **First Options → Connect**. Defaults to `30` seconds.
            </div>

            <div className={`${styles.chatReply} ${styles.chatReplyBad}`}>
              <InlineText
                text={tr(
                  '✗ 漏掉 `{#limits}`，锚点变成 `#parameter-limits`（原跨页链接失效）；“首选项”字面错译成 First Options；漏同步中文刚补的“0 表示不限制”。',
                  '✗ Missing `{#limits}` shifts the anchor to `#parameter-limits`; “First Options” is a literal mistranslation; the new `0` rule was never synced.',
                )}
              />
            </div>
          </div>

          <div className={`${styles.chatCard} ${styles.chatCardGood}`}>
            <span className={styles.controlLabel}>{tr('对齐后的英文译本 · 锚点 / 界面词 / 边界同步', 'Aligned English translation · ID, UI labels, and edge case synced')}</span>

            <div className={styles.localeLine}>## Parameter limits &#123;#limits&#125;</div>
            <div className={styles.localeLine}>
              Update `query_timeout` under **Preferences → Connections**. Defaults to `30` seconds; `0` disables the limit.
            </div>

            <div className={`${styles.chatReply} ${styles.chatReplyGood}`}>
              <InlineText
                text={tr(
                  '✓ 锚点保持 `#limits`；核对英文产品界面后使用真实菜单名 Preferences → Connections；`0` 值行为与中文源保持一致。',
                  '✓ Anchor stays `#limits`; verified against the English UI (`Preferences → Connections`); the `0` behavior matches the source.',
                )}
              />
            </div>
          </div>
        </div>
      </div>
    </figure>
  )
}
