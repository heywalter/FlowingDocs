import React, { useState } from 'react'
import RadioChoices from './RadioChoices'
import { ASSET_FORMAT_META, ASSET_FORMAT_ORDER, type AssetKindKey } from './workflowData'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'
type BgTheme = 'light' | 'dark'

export default function AssetFormatChooser({ locale = 'zh' }: { locale?: Locale }) {
  const [kind, setKind] = useState<AssetKindKey>('mermaid')
  const [bg, setBg] = useState<BgTheme>('light')
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const kinds: readonly (readonly [AssetKindKey, string])[] = ASSET_FORMAT_ORDER.map(
    key => [key, ASSET_FORMAT_META[key][locale].label] as const,
  )

  const bgOptions: readonly (readonly [BgTheme, string])[] = [
    ['light', tr('浅色底', 'Light')],
    ['dark', tr('暗黑底', 'Dark')],
  ]

  const active = ASSET_FORMAT_META[kind][locale]
  const isDark = bg === 'dark'

  return (
    <section className={styles.widget} aria-label={tr('图表与图片格式对照', 'Visual asset format comparison')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('格式与主题对照', 'Format and theme check')}</span>
          <h3 className={styles.title}>{tr('三种常见配图格式在不同背景与维护场景下的差异', 'How three diagram formats behave across themes and updates')}</h3>
        </div>

        <div className={styles.pillRow}>
          <RadioChoices
            segmented
            label={tr('资产格式', 'Asset format')}
            options={kinds}
            value={kind}
            onChange={setKind}
          />

          <RadioChoices
            segmented
            label={tr('预览背景', 'Preview background')}
            options={bgOptions}
            value={bg}
            onChange={setBg}
          />
        </div>
      </div>

      <div className={`${styles.canvasStage} ${isDark ? styles.canvasDark : styles.canvasLight}`}>
        {kind === 'mermaid' && (
          <svg className={styles.assetPreviewSvg} viewBox="0 0 500 84" role="img" aria-label={tr('自适应主题配色的流程图示意', 'Theme-adaptive diagram preview')}>
            <rect x="10" y="18" width="128" height="48" rx="8" fill={isDark ? '#1e293b' : '#f1f5f9'} stroke={isDark ? '#818cf8' : '#5238ff'} strokeWidth="1.6" />
            <text x="74" y="46" textAnchor="middle" fill={isDark ? '#f1f5f9' : '#0f172a'} fontSize="12" fontWeight="650">{tr('客户端请求', 'Client request')}</text>

            <path d="M 142 42 H 182 M 176 37 L 183 42 L 176 47" stroke={isDark ? '#94a3b8' : '#475569'} strokeWidth="1.6" fill="none" strokeLinecap="round" />

            <rect x="186" y="18" width="128" height="48" rx="8" fill={isDark ? '#1e293b' : '#f1f5f9'} stroke={isDark ? '#2dd4bf' : '#0f766e'} strokeWidth="1.6" />
            <text x="250" y="46" textAnchor="middle" fill={isDark ? '#f1f5f9' : '#0f172a'} fontSize="12" fontWeight="650">{tr('连接池校验', 'Pool check')}</text>

            <path d="M 318 42 H 358 M 352 37 L 359 42 L 352 47" stroke={isDark ? '#94a3b8' : '#475569'} strokeWidth="1.6" fill="none" strokeLinecap="round" />

            <rect x="362" y="18" width="128" height="48" rx="8" fill={isDark ? '#1e293b' : '#f1f5f9'} stroke={isDark ? '#818cf8' : '#5238ff'} strokeWidth="1.6" />
            <text x="426" y="46" textAnchor="middle" fill={isDark ? '#f1f5f9' : '#0f172a'} fontSize="12" fontWeight="650">{tr('主库执行', 'Primary DB')}</text>
          </svg>
        )}

        {kind === 'drawio' && (
          <svg className={styles.assetPreviewSvg} viewBox="0 0 500 92" role="img" aria-label={tr('自带柔和底板的 .drawio.svg 矢量架构图示意', 'Editable .drawio.svg diagram with self-contained light card surface')}>
            <rect x="4" y="4" width="492" height="84" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
            <rect x="22" y="22" width="130" height="48" rx="7" fill="#ffffff" stroke="#4f46e5" strokeWidth="1.5" />
            <text x="87" y="44" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">{tr('接入层 Proxy', 'Ingress Proxy')}</text>
            <text x="87" y="59" textAnchor="middle" fill="#64748b" fontSize="10">:3306 TLS</text>

            <path d="M 156 46 H 194 M 188 41 L 195 46 L 188 51" stroke="#475569" strokeWidth="1.6" fill="none" strokeLinecap="round" />

            <rect x="198" y="22" width="130" height="48" rx="7" fill="#ffffff" stroke="#0f766e" strokeWidth="1.5" />
            <text x="263" y="44" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">{tr('主节点 Primary', 'Primary Node')}</text>
            <text x="263" y="59" textAnchor="middle" fill="#64748b" fontSize="10">WAL sync</text>

            <path d="M 332 46 H 366 M 360 41 L 367 46 L 360 51" stroke="#475569" strokeWidth="1.6" fill="none" strokeLinecap="round" />

            <rect x="370" y="22" width="110" height="48" rx="7" fill="#ffffff" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 2" />
            <text x="425" y="44" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="700">{tr('只读副本', 'Read Replica')}</text>
            <text x="425" y="59" textAnchor="middle" fill="#64748b" fontSize="10">async</text>
          </svg>
        )}

        {kind === 'bitmap' && (
          <div className={styles.bitmapMock}>
            <svg className={styles.assetPreviewSvg} viewBox="0 0 500 94" role="img" aria-label={tr('透明底深色线条 PNG 在浅色与暗黑背景下的对比度差异', 'Transparent PNG with dark ink shown against light vs dark background')}>
              <rect
                x="4"
                y="4"
                width="492"
                height="86"
                rx="6"
                fill="none"
                stroke={isDark ? 'rgba(148, 163, 184, 0.32)' : 'rgba(100, 116, 139, 0.35)'}
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <text
                x="14"
                y="18"
                fill={isDark ? '#64748b' : '#64748b'}
                fontSize="9.5"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {tr('diagram.png · 透明底（alpha）+ 深色固定像素', 'diagram.png · transparent alpha + dark fixed pixels')}
              </text>
              <g opacity={isDark ? 0.42 : 1}>
                <rect x="20" y="30" width="132" height="46" rx="4" fill="transparent" stroke={isDark ? '#475569' : '#111827'} strokeWidth="1.6" />
                <text x="86" y="57" textAnchor="middle" fill={isDark ? '#475569' : '#111827'} fontSize="12" fontWeight="650">{tr('客户端请求', 'Client request')}</text>
                <path d="M 156 53 H 198 M 192 48 L 199 53 L 192 58" stroke={isDark ? '#475569' : '#111827'} strokeWidth="1.6" fill="none" strokeLinecap="round" />
                <rect x="204" y="30" width="132" height="46" rx="4" fill="transparent" stroke={isDark ? '#475569' : '#111827'} strokeWidth="1.6" />
                <text x="270" y="57" textAnchor="middle" fill={isDark ? '#475569' : '#111827'} fontSize="12" fontWeight="650">{tr('连接池校验', 'Pool check')}</text>
                <path d="M 340 53 H 374 M 368 48 L 375 53 L 368 58" stroke={isDark ? '#475569' : '#111827'} strokeWidth="1.6" fill="none" strokeLinecap="round" />
                <rect x="380" y="30" width="100" height="46" rx="4" fill="transparent" stroke={isDark ? '#475569' : '#111827'} strokeWidth="1.6" />
                <text x="430" y="57" textAnchor="middle" fill={isDark ? '#475569' : '#111827'} fontSize="12" fontWeight="650">{tr('主库执行', 'Primary DB')}</text>
              </g>
            </svg>
            <span className={`${styles.canvasAlert} ${isDark ? '' : styles.canvasAlertLight}`}>
              {isDark
                ? tr('⚠ 透明底深色像素落到暗黑背景上会几乎融进底色（点上方“浅色底”可对比原图）', '⚠ Dark fixed pixels on transparency fade into dark backgrounds (toggle Light above to compare)')
                : tr('✓ 浅色背景下清晰可读，但切换到暗黑模式后会失去对比度', '✓ Readable on light backgrounds, but contrast collapses in dark mode')}
            </span>
          </div>
        )}
      </div>

      <div className={styles.metaMatrix}>
        <div className={styles.noteItem}>
          <div className={styles.noteItemLabel}>{tr('Git 版本对比', 'Git diffability')}</div>
          <p className={styles.noteItemText}>{active.diff}</p>
        </div>
        <div className={styles.noteItem}>
          <div className={styles.noteItemLabel}>{tr('二次修改成本', 'Future edits')}</div>
          <p className={styles.noteItemText}>{active.edit}</p>
        </div>
        <div className={styles.noteItem}>
          <div className={styles.noteItemLabel}>{tr('检索与多语言', 'Search & i18n')}</div>
          <p className={styles.noteItemText}>{active.i18n}</p>
        </div>
        <div className={styles.noteItem}>
          <div className={styles.noteItemLabel}>{tr('暗黑与离线兼容', 'Dark mode & PDF')}</div>
          <p className={styles.noteItemText}>{active.print}</p>
        </div>
      </div>
    </section>
  )
}
