import React from 'react'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

export function GitCollabFlow({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const steps = [
    {
      num: '01',
      role: tr('作者', 'Author'),
      title: tr('切分支修改', 'Branch & edit'),
      desc: tr('在功能分支改动正文与配图，按语义拆小提交，不直接推送到主干。', 'Edit text and assets on a short-lived branch with focused commits.'),
      artifact: 'docs/fix-timeout',
    },
    {
      num: '02',
      role: 'CI',
      title: tr('自动校验', 'Automated checks'),
      desc: tr('发起 PR 后自动跑构建、内链校验、语法与术语规则检查。', 'PR triggers build, internal link validation and style lints.'),
      artifact: 'pnpm build ✓',
    },
    {
      num: '03',
      role: tr('部署平台', 'Host'),
      title: tr('生成预览站', 'PR preview URL'),
      desc: tr('为当前 PR 生成临时网页地址，不用本地拉分支即可看真实排版。', 'Generates an ephemeral URL so reviewers inspect real layout.'),
      artifact: 'pr-142.preview',
    },
    {
      num: '04',
      role: tr('研发 + 写作者', 'SME + Writer'),
      title: tr('双视角评审', 'Dual review'),
      desc: tr('研发核对行为与代码事实，写作者看结构与表达；逐行提修改建议。', 'Engineers verify technical facts; writers check clarity and flow.'),
      artifact: 'CODEOWNERS',
    },
    {
      num: '05',
      role: tr('主干', 'Main'),
      title: tr('合并并发布', 'Merge & publish'),
      desc: tr('检查全绿且评审通过后合并，主干自动触发线上文档站更新。', 'Merge once green; main branch deploys the live documentation.'),
      artifact: 'main → live',
    },
  ]

  return (
    <figure className={styles.widget} aria-label={tr('Docs-as-Code 协作与评审流程图', 'Docs-as-Code PR collaboration workflow')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('协作流程', 'Collaboration workflow')}</span>
          <h3 className={styles.title}>{tr('文档 PR 从修改到发布的基本过程', 'How a documentation pull request moves to publication')}</h3>
        </div>
      </div>

      <ol className={styles.timelineList}>
        {steps.map(step => (
          <li key={step.num} className={`${styles.timelineItem} ${step.num === '03' ? styles.timelineItemHighlight : ''}`}>
            <span className={styles.stepNode} aria-hidden="true">{step.num}</span>
            <div className={styles.timelineBody}>
              <div className={styles.timelineHead}>
                <strong className={styles.flowStepTitle}>{step.title}</strong>
                <span className={styles.roleTag}>{step.role}</span>
              </div>
              <p className={styles.flowStepDesc}>{step.desc}</p>
            </div>
            <span className={styles.flowArtifact}>{step.artifact}</span>
          </li>
        ))}
      </ol>

      <figcaption className={styles.caption}>
        {tr(
          '第 03 步的 PR 预览站对非研发审阅者帮助很大：直接看渲染后的网页，比读源码 Diff 更容易发现漏掉的条件和排版问题。',
          'Step 03 (PR preview URLs) makes reviews much easier for non-engineers, who can inspect the rendered page instead of reading raw diffs.',
        )}
      </figcaption>
    </figure>
  )
}

export function VersionLayerDiagram({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  return (
    <figure className={styles.widget} aria-label={tr('Git 历史线与产品文档多版本快照的区分图示', 'Difference between Git history and reader-facing product version snapshots')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('版本层次区分', 'Two kinds of versioning')}</span>
          <h3 className={styles.title}>{tr('Git 提交历史与产品多版本快照分别管什么？', 'What Git branches track vs what site version snapshots publish')}</h3>
        </div>
      </div>

      <p className={styles.svgScrollHint}>
        {tr('窄屏下可左右滑动查看完整图示 →', 'Scroll horizontally on narrow screens to view the full diagram →')}
      </p>

      <div className={styles.svgWrap}>
        <svg className={styles.diagramSvg} viewBox="0 0 780 272" role="img" aria-label={tr('上层为 Git 主干与分支提交历史，下层为文档站同时展示的 v1.x 与 v2.x 读者版本快照', 'Top layer shows Git commits and branches; bottom layer shows published v1.x and v2.x reader snapshots')}>
          <defs>
            <marker id="dw-arrow-violet" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--dw-accent)" />
            </marker>
            <marker id="dw-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--dw-amber)" />
            </marker>
          </defs>

          {/* Layer 1: Git History */}
          <rect x="10" y="10" width="760" height="106" rx="10" fill="var(--dw-panel)" stroke="var(--dw-border)" />
          <text x="26" y="34" fill="var(--dw-accent)" fontSize="12" fontWeight="700">
            {tr('层 1 · Git 源码历史（面向维护者：追踪谁在何时改了哪一行）', 'Layer 1 · Git source history (for maintainers: who changed what)')}
          </text>

          {/* Main timeline */}
          <line x1="64" y1="70" x2="734" y2="70" stroke="var(--dw-accent)" strokeWidth="2.5" markerEnd="url(#dw-arrow-violet)" />
          <text x="26" y="74" fill="var(--dw-muted-strong)" fontSize="11" fontFamily="ui-monospace, monospace">main</text>

          {/* Commits on main */}
          <circle cx="150" cy="70" r="6" fill="var(--dw-surface)" stroke="var(--dw-accent)" strokeWidth="2.5" />
          <text x="150" y="96" textAnchor="middle" fill="var(--dw-muted)" fontSize="11">v1.0 tag</text>

          <circle cx="345" cy="70" r="6" fill="var(--dw-surface)" stroke="var(--dw-accent)" strokeWidth="2.5" />
          <text x="345" y="96" textAnchor="middle" fill="var(--dw-muted)" fontSize="11">{tr('功能迭代', 'Feature updates')}</text>

          <circle cx="530" cy="70" r="6" fill="var(--dw-surface)" stroke="var(--dw-accent)" strokeWidth="2.5" />
          <text x="530" y="96" textAnchor="middle" fill="var(--dw-muted)" fontSize="11">v2.0 tag</text>

          {/* Feature branch & hotfix */}
          <path d="M 530 70 C 560 44, 635 44, 670 70" fill="none" stroke="var(--dw-amber)" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="600" cy="50" r="5" fill="var(--dw-amber)" />
          <text x="600" y="36" textAnchor="middle" fill="var(--dw-amber)" fontSize="11" fontWeight="650">
            {tr('勘误 PR（修错别字/补限制）', 'Doc fix PR')}
          </text>
          <circle cx="670" cy="70" r="6" fill="var(--dw-accent)" />

          {/* Vertical projection arrows */}
          <line x1="150" y1="106" x2="150" y2="156" stroke="var(--dw-accent)" strokeWidth="1.6" strokeDasharray="3 3" markerEnd="url(#dw-arrow-violet)" />
          <line x1="530" y1="106" x2="530" y2="156" stroke="var(--dw-accent)" strokeWidth="1.6" strokeDasharray="3 3" markerEnd="url(#dw-arrow-violet)" />

          {/* Backport cost arrow with clean label pill */}
          <path d="M 670 82 C 670 138, 415 130, 345 190" fill="none" stroke="var(--dw-amber)" strokeWidth="1.8" strokeDasharray="5 3" markerEnd="url(#dw-arrow-amber)" />
          <rect x="205" y="123" width="290" height="24" rx="12" fill="var(--dw-surface)" stroke="var(--dw-amber)" strokeWidth="1.2" />
          <text x="350" y="139" textAnchor="middle" fill="var(--dw-amber)" fontSize="11" fontWeight="650">
            {tr('勘误若影响旧版，需手动同步 / cherry-pick', 'Fixes affecting v1.x need manual backport')}
          </text>

          {/* Layer 2: Published Product Versions */}
          <rect x="10" y="160" width="760" height="102" rx="10" fill="var(--dw-panel)" stroke="var(--dw-border)" />
          <text x="26" y="184" fill="var(--dw-teal)" fontSize="12" fontWeight="700">
            {tr('层 2 · 文档站发布版本（面向读者：网站右上角可切换的产品版本快照）', 'Layer 2 · Published doc versions (for readers: version dropdown on the site)')}
          </text>

          {/* v1.x box */}
          <rect x="30" y="198" width="340" height="48" rx="8" fill="var(--dw-surface)" stroke="var(--dw-border)" />
          <text x="46" y="218" fill="var(--dw-ink)" fontSize="12" fontWeight="700">/docs/1.x/</text>
          <text x="128" y="218" fill="var(--dw-muted)" fontSize="11">
            {tr('· 历史快照（仅修严重错误）', '· Frozen snapshot (critical only)')}
          </text>
          <text x="46" y="236" fill="var(--dw-muted)" fontSize="10.5" fontFamily="ui-monospace, monospace">
            versioned_docs/version-1.x/ | branch release/1.x
          </text>

          {/* v2.x box */}
          <rect x="395" y="198" width="355" height="48" rx="8" fill="var(--dw-surface)" stroke="var(--dw-teal)" strokeWidth="1.5" />
          <text x="411" y="218" fill="var(--dw-teal)" fontSize="12" fontWeight="700">/docs/ (2.x latest)</text>
          <text x="548" y="218" fill="var(--dw-muted-strong)" fontSize="11">
            {tr('· 当前主版本', '· Current active version')}
          </text>
          <text x="411" y="236" fill="var(--dw-muted)" fontSize="10.5" fontFamily="ui-monospace, monospace">
            docs/ | main
          </text>
        </svg>
      </div>

      <figcaption className={styles.caption}>
        {tr(
          '有了 Git 并不等于自动拥有文档站的多版本切换；反过来，每多保留一个在线旧版本，就会多出一份勘误同步成本。',
          'Using Git does not automatically give readers a version switcher—and every extra published version multiplies backport work whenever shared errors are fixed.',
        )}
      </figcaption>
    </figure>
  )
}
