import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PauseIcon, PlayIcon } from '@radix-ui/react-icons'
import type { Locale } from './model'
import styles from './AssemblyLoop.module.css'

type Props = { locale: Locale }

type Wires = {
  width: number
  height: number
  toGenerator: string
  toOutput: string
}

// Time spent on each step (steps 1–5 loop continuously unless paused or reduced-motion).
const DURATIONS = [900, 2600, 3200, 2600, 2600, 3600]
const LAST_STEP = DURATIONS.length - 1
const SEGMENTS = [0, 1, 2, 3]

const COPY = {
  zh: {
    label: '文档流转与多端生成过程',
    eyebrow: '全流程示意 · 自动循环，点击步骤可停在任意阶段',
    summary: '以 Markdown、AsciiDoc 或 DITA 编写的正文内容、目录与 Git 版本、网页主题与离线模板分开维护。构建与导出管线把同一套源文件生成静态网页、离线 PDF 或可编辑 Word，源文件修改后经评审同步重新生成。',
    tagContent: '内容 · Markdown / AsciiDoc / DITA',
    tagStructure: '结构与版本 · 目录 + Git',
    gitBadge: 'PR #42 ✓',
    tagTheme: '样式 · 主题与模板',
    brand: 'Web · PDF · Word',
    tagGenerator: '构建与导出管线',
    steps: ['解析源码与校验链接', '组织目录与产品版本', '套用网页主题或导出模板', '产出网站与离线手册'],
    status: ['待命', '待命', '构建与导出中', '已完成', '已完成', '重新生成'],
    titleOld: 'MySQL 服务运维指南',
    titleNew: 'MySQL 运维手册',
    tree: ['├ 实例初始化', '├ 存储引擎', '└ 故障排查'],
    body: '初始化数据库前，核实数据目录权限与 3306 端口占用。',
    url: 'example.com/docs/install',
    deliveries: ['在线网页', 'PDF 手册', 'Word .docx'],
    unchanged: '未变化',
    updated: '已更新',
    captions: [
      '正文、目录和样式模板分开存放，改文字不用动排版。',
      '构建和导出管线统一解析源码、检查链接，按不同出口套用样式。',
      '同一份源文件可以按需要生成静态网页、离线 PDF 或可编辑 Word。',
      '读者在线看网页，断网或内网环境直接拿同源的离线手册。',
      '源文件改完合入后，网页和离线手册一起重新生成，省得两边对不上。',
    ],
    reduced: '正文、目录和样式分开存放，经 Git 评审后由构建管线输出网页与离线 PDF / Word；源文件改动后重新生成即可同步更新。',
    pause: '暂停',
    play: '播放',
  },
  en: {
    label: 'Document flow and multi-channel build explainer',
    eyebrow: 'End-to-end flow · loops automatically, or click any step to pause',
    summary: 'Plain-text sources (Markdown, AsciiDoc or DITA), navigation with Git history, and web themes or print templates stay separate. Build and export pipelines turn one source into static HTML, offline PDFs and editable Word files.',
    tagContent: 'Source · Markdown / AsciiDoc / DITA',
    tagStructure: 'Structure & Git',
    gitBadge: 'PR #42 ✓',
    tagTheme: 'Styling · Themes & templates',
    brand: 'Web · PDF · Word',
    tagGenerator: 'Build & export pipeline',
    steps: ['Parse source & check links', 'Resolve sidebar & versions', 'Apply web theme or template', 'Output site & offline files'],
    status: ['Idle', 'Idle', 'Building & exporting', 'Done', 'Done', 'Rebuild'],
    titleOld: 'MySQL Operations Guide',
    titleNew: 'MySQL Operations Handbook',
    tree: ['├ Instance setup', '├ Storage engines', '└ Troubleshooting'],
    body: 'Check data directory permissions and port 3306 before you initialize the database.',
    url: 'example.com/docs/install',
    deliveries: ['Web site', 'Offline PDF', 'Word .docx'],
    unchanged: 'Unchanged',
    updated: 'Updated',
    captions: [
      'Prose, navigation, and styling templates live separately, so text edits never fight layout.',
      'Build and export pipelines parse sources, check links, and apply the right theme or print template.',
      'One source produces static HTML pages alongside styled PDF and editable Word deliverables.',
      'Online readers browse the site while air-gapped teams receive matching offline manuals.',
      'Once a reviewed edit merges, every output rebuilds from the same source so copies stay in sync.',
    ],
    reduced: 'Content and styling stay separate; reviewed changes in Git rebuild into both websites and offline PDF/Word files.',
    pause: 'Pause',
    play: 'Play',
  },
}

const SWATCHES = ['#6654d9', '#087f78', '#334155']
const FILES = [
  { name: 'docs/install.html', updated: true },
  { name: 'manual-v2.pdf', updated: true },
  { name: 'manual-v2.docx', updated: true },
]

// Smooth S-curve between two points, used for the connectors.
function curve(x1: number, y1: number, x2: number, y2: number) {
  const mid = (x2 - x1) / 2
  return `M${x1} ${y1} C${x1 + mid} ${y1} ${x2 - mid} ${y2} ${x2} ${y2}`
}

export default function AssemblyLoop({ locale }: Props) {
  const c = COPY[locale]
  const [step, setStep] = useState(1)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [wires, setWires] = useState<Wires | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const sourceRef = useRef<HTMLDivElement>(null)
  const generatorRef = useRef<HTMLDivElement>(null)
  const outputRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => {
      setReduced(query.matches)
      if (query.matches) {
        setStep(LAST_STEP)
        setPaused(true)
      }
    }
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [])

  useEffect(() => {
    if (paused || reduced) return
    const timer = window.setTimeout(() => {
      setStep(prev => (prev >= LAST_STEP ? 1 : prev + 1))
    }, DURATIONS[step])
    return () => window.clearTimeout(timer)
  }, [step, paused, reduced])

  // Connectors are measured from the real layout, so they follow the columns at any width.
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const measure = () => {
      const base = stage.getBoundingClientRect()
      const source = sourceRef.current?.getBoundingClientRect()
      const generator = generatorRef.current?.getBoundingClientRect()
      const output = outputRef.current?.getBoundingClientRect()
      if (!source || !generator || !output || Math.abs(generator.left - source.left) < 20) {
        setWires(null)
        return
      }
      const sourceY = source.top + source.height / 2 - base.top
      const generatorY = generator.top + generator.height / 2 - base.top
      const outputY = output.top + output.height / 2 - base.top
      setWires({
        width: base.width,
        height: base.height,
        toGenerator: curve(source.right - base.left, sourceY, generator.left - base.left, generatorY),
        toOutput: curve(generator.right - base.left, generatorY, output.left - base.left, outputY),
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  // SMIL packets are paused with the rest of the loop.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    if (paused) svg.pauseAnimations()
    else svg.unpauseAnimations()
  }, [paused, wires])

  const caption = reduced ? c.reduced : c.captions[Math.max(0, step - 1)]

  return (
    <section className={styles.loop} aria-label={c.label}>
      <p className={styles.eyebrow}>{c.eyebrow}</p>
      <p className={styles.srOnly}>{c.summary}</p>

      <div ref={stageRef} className={styles.stage} data-step={step} data-paused={paused} aria-hidden="true">
        {wires && !reduced && (
          <svg
            ref={svgRef}
            className={styles.wires}
            width={wires.width}
            height={wires.height}
            focusable="false"
          >
            <path d={wires.toGenerator} className={styles.track} />
            <path d={wires.toGenerator} className={styles.flowIn} />
            <path d={wires.toOutput} className={styles.track} />
            <path d={wires.toOutput} className={styles.flowOut} />
            {[0, 0.9].map(begin => (
              <circle key={`in-${begin}`} r="3.5" className={styles.packetIn}>
                <animateMotion dur="1.8s" begin={`${begin}s`} repeatCount="indefinite" path={wires.toGenerator} />
              </circle>
            ))}
            {[0, 0.9].map(begin => (
              <circle key={`out-${begin}`} r="3.5" className={styles.packetOut}>
                <animateMotion dur="1.8s" begin={`${begin}s`} repeatCount="indefinite" path={wires.toOutput} />
              </circle>
            ))}
          </svg>
        )}

        <div ref={sourceRef} className={styles.col}>
          <div className={`${styles.card} ${styles.src} ${styles.srcContent}`} style={{ '--d': '0s' } as React.CSSProperties}>
            <div className={styles.tag}>{c.tagContent}</div>
            <div className={styles.mdLine}>
              <span className={styles.hash}>#</span>
              <span className={styles.old}>{c.titleOld}</span>
              <span className={styles.new}>{c.titleNew}</span>
            </div>
            <div className={styles.ln} />
            <div className={`${styles.ln} ${styles.lnShort}`} />
          </div>
          <div className={`${styles.card} ${styles.src}`} style={{ '--d': '0.7s' } as React.CSSProperties}>
            <div className={styles.tagRow}>
              <span className={styles.tag}>{c.tagStructure}</span>
              <span className={styles.gitPill}>{c.gitBadge}</span>
            </div>
            <div className={styles.tree}>
              {c.tree.map(line => (
                <div key={line}>{line}</div>
              ))}
            </div>
          </div>
          <div className={`${styles.card} ${styles.src}`} style={{ '--d': '1.4s' } as React.CSSProperties}>
            <div className={styles.tag}>{c.tagTheme}</div>
            <div className={styles.swatchRow}>
              {SWATCHES.map(color => (
                <span key={color} className={styles.swatch} style={{ background: color }} />
              ))}
              <span className={styles.swatchLabel}>{c.brand}</span>
            </div>
          </div>
        </div>

        <div className={styles.col}>
          <div ref={generatorRef} className={`${styles.card} ${styles.gen}`}>
            <div className={styles.tag}>{c.tagGenerator}</div>
            <div className={styles.segments}>
              {SEGMENTS.map(index => (
                <span key={index} className={styles.segment} style={{ '--i': index } as React.CSSProperties}>
                  <i />
                </span>
              ))}
            </div>
            <div className={styles.status}>{c.status[step]}</div>
            <ul className={styles.steps}>
              {c.steps.map((label, index) => (
                <li key={label} style={{ '--i': index } as React.CSSProperties}>
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div ref={outputRef} className={styles.col}>
          <div className={styles.files}>
            {FILES.map((file, index) => (
              <div
                key={file.name}
                className={`${styles.file} ${file.updated ? styles.fileUpdated : ''}`}
                style={{ '--d': `${index * 0.18}s` } as React.CSSProperties}
              >
                <span>{file.name}</span>
                <span className={file.updated ? styles.tagNew : styles.tagSame}>
                  {file.updated ? c.updated : c.unchanged}
                </span>
              </div>
            ))}
          </div>
          <div className={styles.browser}>
            <div className={styles.browserBar}>
              <span className={styles.dot} />
              <span className={styles.dot} />
              <span className={styles.dot} />
              <span className={styles.url}>{c.url}</span>
            </div>
            <div className={styles.browserBody}>
              <h3>
                <span className={styles.old}>{c.titleOld}</span>
                <span className={styles.new}>{c.titleNew}</span>
              </h3>
              <p className={styles.bodyText}>{c.body}</p>
              <div className={styles.deliveryStrip}>
                {c.deliveries.map(item => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.controls}>
        <p key={step} className={styles.caption}>{caption}</p>
        <div className={styles.stepChoices} aria-label={locale === 'zh' ? '选择生成阶段' : 'Choose a stage'}>
          {(locale === 'zh' ? ['源文件', '构建与导出', '多端产物', '读者获取', '修改后'] : ['Source', 'Build & export', 'Outputs', 'Readers', 'Edit again']).map((label, index) => (
            <button
              key={label}
              type="button"
              aria-pressed={step === index + 1}
              onClick={() => {
                setPaused(true)
                setStep(index + 1)
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {!reduced && (
          <button
            type="button"
            className={styles.pause}
            onClick={() => {
              setPaused((value) => {
                if (value) setStep(prev => (prev >= LAST_STEP ? 1 : prev + 1))
                return !value
              })
            }}
          >
            {paused ? <PlayIcon /> : <PauseIcon />}
            <span>{paused ? c.play : c.pause}</span>
          </button>
        )}
      </div>
    </section>
  )
}
