import React from 'react'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

export default function DocTestPyramid({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const layers = [
    {
      tier: 'L4',
      scope: tr('关键入门端到端用例', 'Primary quickstart E2E'),
      sub: tr('仅覆盖安装与首条链路', 'Install & first working path'),
      what: tr('在干净容器中按文档命令顺序执行并核对预期输出，防止新手第一步受阻。', 'Runs primary setup steps in a clean container and checks expected output.'),
      trigger: tr('发版前 / 重点变动', 'Pre-release / key edits'),
      cost: tr('维护：中等（控制数量）', 'Upkeep: Moderate (keep small)'),
    },
    {
      tier: 'L3',
      scope: tr('变更触发的边界核对', 'Change-routed assertions'),
      sub: tr('高风险参数、API 与关键界面', 'Key params, APIs & UI routes'),
      what: tr('代码 PR 修改参数默认值、错误码或关键界面路由时，触发正反例断言或界面文案比对。', 'Triggered when code PRs touch defaults, error codes or referenced UI routes.'),
      trigger: tr('按代码 PR 路径触发', 'Routed by code PR diff'),
      cost: tr('维护：按重点模块投入', 'Upkeep: Scoped to critical areas'),
    },
    {
      tier: 'L2',
      scope: tr('受测示例代码复用', 'Tested example files'),
      sub: tr('SDK 代码片段与完整配置', 'SDK samples & full configs'),
      what: tr('代码保存在 examples/ 目录随单测编译验证，文档按区间引用，避免手抄两份。', 'Snippets live in compiled/tested examples/ files and are pulled into docs.'),
      trigger: tr('每次代码或文档 CI', 'Every CI build'),
      cost: tr('维护：低（与单测合一）', 'Upkeep: Low (shared with tests)'),
    },
    {
      tier: 'L1',
      scope: tr('全站静态语法与内链解析', 'Static syntax & link checks'),
      sub: tr('覆盖全部 Markdown 页面', 'All documentation pages'),
      what: tr('校验构建产物内链与锚点、解析 JSON/YAML 代码块语法、运行规则与本地术语审校。', 'Checks built HTML links/anchors, parses JSON/YAML blocks and runs prose rules.'),
      trigger: tr('每次文档 PR 必跑', 'Every docs PR'),
      cost: tr('维护：极低', 'Upkeep: Minimal'),
    },
  ]

  return (
    <figure className={styles.widget} aria-label={tr('面向产品文档的四层验证用例结构', 'Four-layer documentation verification suite')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('分层验证结构', 'Layered verification')}</span>
          <h3 className={styles.title}>{tr('文档团队维护的验证集：从全量静态检查到重点路径回归', 'What a sustainable documentation test suite covers')}</h3>
          <p className={styles.subtitle}>
            {tr('越往下覆盖面越广、维护成本越低；越往上越接近真实运行环境，只覆盖主要路径与高风险变更。', 'Lower layers cover every page cheaply; upper layers run real environments only for primary paths and high-risk changes.')}
          </p>
        </div>
      </div>

      <div className={styles.harnessStack}>
        {layers.map(layer => (
          <div key={layer.scope} className={styles.harnessCard}>
            <div>
              <div className={styles.harnessScope}>
                <span className={styles.tierCode}>{layer.tier}</span>
                {layer.scope}
              </div>
              <span className={styles.harnessSub}>{layer.sub}</span>
            </div>
            <p className={styles.flowStepDesc}>{layer.what}</p>
            <div className={styles.harnessMeta}>
              <span className={styles.chip}>{layer.trigger}</span>
              <span style={{ fontSize: '0.72rem', color: 'var(--dw-muted)' }}>{layer.cost}</span>
            </div>
          </div>
        ))}
      </div>

      <figcaption className={styles.caption}>
        {tr(
          '产品 QA 测试验证的是“新代码符合新需求”；文档验证集核对的是“写给读者的命令、默认值和界面路径在当前版本依然成立”。',
          'Product QA verifies that new code matches new specs; documentation verification checks that published commands, defaults and UI paths still hold true.',
        )}
      </figcaption>
    </figure>
  )
}
