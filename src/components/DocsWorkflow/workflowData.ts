export type WorkflowLocale = 'zh' | 'en'

export interface OpenApiPropertySpec {
  type: 'integer' | 'string'
  minimum?: number
  maximum?: number
  default?: number | string
  enum?: readonly string[]
}

export interface BackupSchemaRow {
  name: string
  required: boolean
  typeRange: string
  defaultValue: string
}

export const BACKUP_OPENAPI_SPEC = {
  openapi: '3.1.0',
  info: {
    title: 'Backup Service API',
    version: '2.4.0',
  },
  paths: {
    '/v1/backups': {
      post: {
        summary: 'Create a backup job',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['mode'],
                properties: {
                  retention_days: {
                    type: 'integer',
                    minimum: 1,
                    maximum: 365,
                    default: 7,
                  },
                  mode: {
                    type: 'string',
                    enum: ['full', 'incremental'],
                  },
                } satisfies Record<string, OpenApiPropertySpec>,
              },
            },
          },
        },
        responses: {
          202: {
            description: 'Backup job accepted',
          },
        },
      },
    },
  },
} as const

export function renderBackupOpenApiYaml(spec = BACKUP_OPENAPI_SPEC): string {
  const post = spec.paths['/v1/backups'].post
  const schema = post.requestBody.content['application/json'].schema
  const lines = [
    `openapi: ${spec.openapi}`,
    'info:',
    `  title: ${spec.info.title}`,
    `  version: ${spec.info.version}`,
    'paths:',
    '  /v1/backups:',
    '    post:',
    `      summary: ${post.summary}`,
    '      requestBody:',
    `        required: ${post.requestBody.required}`,
    '        content:',
    '          application/json:',
    '            schema:',
    `              type: ${schema.type}`,
    `              required: [${schema.required.join(', ')}]`,
    '              properties:',
  ]
  for (const [name, prop] of Object.entries<OpenApiPropertySpec>(schema.properties)) {
    lines.push(`                ${name}:`)
    lines.push(`                  type: ${prop.type}`)
    if (prop.minimum !== undefined) lines.push(`                  minimum: ${prop.minimum}`)
    if (prop.maximum !== undefined) lines.push(`                  maximum: ${prop.maximum}`)
    if (prop.default !== undefined) lines.push(`                  default: ${prop.default}`)
    if (prop.enum !== undefined) lines.push(`                  enum: [${prop.enum.join(', ')}]`)
  }
  lines.push(
    '      responses:',
    '        "202":',
    `          description: ${post.responses['202'].description}`,
  )
  return lines.join('\n')
}

export function extractBackupSchemaRows(spec: {
  paths: {
    '/v1/backups': {
      post: {
        requestBody: {
          content: {
            'application/json': {
              schema: {
                required?: readonly string[]
                properties: Record<string, OpenApiPropertySpec>
              }
            }
          }
        }
      }
    }
  }
} = BACKUP_OPENAPI_SPEC): BackupSchemaRow[] {
  const schema = spec.paths['/v1/backups'].post.requestBody.content['application/json'].schema
  const requiredSet = new Set(schema.required ?? [])
  return Object.entries(schema.properties).map(([name, prop]) => {
    const typeRange = prop.enum
      ? `${prop.type} (${prop.enum.join(', ')})`
      : prop.minimum !== undefined && prop.maximum !== undefined
        ? `${prop.type} (${prop.minimum}–${prop.maximum})`
        : prop.type
    return {
      name,
      required: requiredSet.has(name),
      typeRange,
      defaultValue: prop.default !== undefined ? String(prop.default) : '—',
    }
  })
}

export type EditorRoleKey = 'devs' | 'hybrid' | 'cross'
export type EditorFormatKey = 'markdown' | 'asciidoc' | 'dita'

export interface EditorRecommendation {
  primary: string
  alternative: string
  reason: string
  chips: string[]
  watchOut: string[]
  baseline: string[]
}

export const EDITOR_ROLE_LABELS: Record<EditorRoleKey, { zh: string, en: string }> = {
  hybrid: { zh: '写作者 + 研发', en: 'Writers + developers' },
  devs: { zh: '研发为主', en: 'Developers mainly' },
  cross: { zh: '含产品 / 运营 / 法务', en: 'Includes PM / ops / legal' },
}

export const EDITOR_FORMAT_LABELS: Record<EditorFormatKey, { zh: string, en: string }> = {
  markdown: { zh: 'Markdown / MDX', en: 'Markdown / MDX' },
  asciidoc: { zh: 'AsciiDoc', en: 'AsciiDoc' },
  dita: { zh: 'DITA XML', en: 'DITA XML' },
}

export const EDITOR_MATRIX: Record<`${EditorRoleKey}:${EditorFormatKey}`, { zh: EditorRecommendation, en: EditorRecommendation }> = {
  'devs:markdown': {
    zh: {
      primary: 'VS Code / Cursor / Trae + 基础插件',
      alternative: 'JetBrains IDE（IntelliJ IDEA / WebStorm）内置 Markdown',
      reason: '研发已在 IDE 中查看代码、修改文件和提交 Git，文档放在同一环境里切换最少；带 AI 能力的编辑器也能直接结合仓库源码对照参数名与链接。',
      chips: ['VS Code 生态', 'Cursor / Trae', '实时预览', '相对路径图片', 'Git'],
      watchOut: [
        '避免依赖编辑器特有的预览扩展语法，最终表现以站点构建和导出结果为准。',
        '多人混用不同的自动换行或格式化配置会增加无意义的 Diff，建议在仓库里统一约定。',
      ],
      baseline: [
        '正文只写语义结构，把字体、字号和配色交给网站主题或导出模板。',
        '跨系统多人协作时，可按需添加 .editorconfig 统一 UTF-8 与 LF 换行。',
      ],
    },
    en: {
      primary: 'VS Code / Cursor / Trae + minimal extensions',
      alternative: 'JetBrains IDEs (IntelliJ IDEA / WebStorm) built-in Markdown',
      reason: 'Developers already inspect code, edit files and run Git in the IDE. AI-enabled editors can also check parameter names and links against the repository.',
      chips: ['VS Code ecosystem', 'Cursor / Trae', 'Live preview', 'Relative images', 'Git'],
      watchOut: [
        'Avoid editor-only preview extensions; check the actual build or export output.',
        'Different line-wrapping and formatting settings create noisy diffs unless the team agrees on one setting.',
      ],
      baseline: [
        'Keep Markdown semantic and leave typography, colors and layout to themes or export templates.',
        'Add .editorconfig when contributors use different operating systems so line endings stay consistent.',
      ],
    },
  },
  'hybrid:markdown': {
    zh: {
      primary: 'VS Code / Trae（仓库协作）+ Typora / Obsidian（长文初稿可选）',
      alternative: '全员使用 VS Code 系列编辑器 + 本地预览服务',
      reason: '写作者看重长文顺读体验，研发关注 Git 与目录结构；重点是让起草与合入使用同一套语法约定。',
      chips: ['VS Code / Trae', 'Typora', 'Obsidian', '本地预览', '相对路径图片'],
      watchOut: [
        'Obsidian 默认开启 [[双向链接]] 与全局附件目录，提交进文档仓前需改为标准相对路径链接。',
        'Typora 的部分扩展语法（高亮、下划线、脚注变体）不一定被目标静态站原样支持，合并前需在预览中确认。',
      ],
      baseline: [
        '图片存放在文档同级目录或约定静态目录，不使用本机绝对路径或临时外链。',
        '在 PR 中开启站点预览链接，审阅时直接查看渲染后的页面。',
      ],
    },
    en: {
      primary: 'VS Code / Trae (repository edits) + optional Typora / Obsidian for drafting',
      alternative: 'Unified VS Code-family editor + local preview server',
      reason: 'Writers prefer uninterrupted drafting while developers focus on Git history and directory layout. The main requirement is keeping committed syntax portable.',
      chips: ['VS Code / Trae', 'Typora', 'Obsidian', 'Local preview', 'Relative assets'],
      watchOut: [
        'Obsidian defaults to [[wikilinks]] and a vault-wide attachment folder; use standard relative Markdown links in the repo.',
        'Some Typora extensions (highlights, underline, footnote variants) may not match the target site build.',
      ],
      baseline: [
        'Keep images on relative paths inside the repo instead of local absolute paths or temporary URLs.',
        'Use PR preview deployments so reviewers check the rendered page.',
      ],
    },
  },
  'cross:markdown': {
    zh: {
      primary: 'Git 仓为主源 + 浏览器编辑入口（GitHub / GitLab Web IDE 或无头 CMS）',
      alternative: '飞书 / Notion 起草讨论，再由写作者整理为规范 Markdown 入仓',
      reason: '产品、客服或法务通常只需要改几处表述或补充限制条件，要求他们配置本地开发和 Git 环境成本过高。',
      chips: ['编辑此页', 'Web IDE', 'Decap / TinaCMS', 'PR 预览'],
      watchOut: [
        '可视化 CMS 若配置不够严格，容易改乱 MDX 组件属性或 Front Matter 缩进。',
        '从在线文档或 Word 直接复制粘贴，容易带入多余内联 HTML、临时图床链接或全角引号，合入前需要清理。',
      ],
      baseline: [
        '在页面底部提供“编辑此页”或反馈入口，让小修改可以在浏览器中直接发起 PR。',
        '对网页端提交的 PR 同样运行构建与链接检查。',
      ],
    },
    en: {
      primary: 'Git repository + browser editing (GitHub / GitLab Web IDE or Git-backed CMS)',
      alternative: 'Draft in Notion / Google Docs, then normalize into Git',
      reason: 'Product, support and legal reviewers usually only need to clarify wording or add limits. Asking them to install a local toolchain slows participation.',
      chips: ['Edit this page', 'Web IDE', 'Decap / TinaCMS', 'PR preview'],
      watchOut: [
        'Visual CMS forms can break MDX component props or Front Matter indentation if schemas are loose.',
        'Pasting rich text from Word or web docs often brings inline HTML and expiring image URLs.',
      ],
      baseline: [
        'Add an “Edit this page” link so small copy changes become browser-submitted PRs.',
        'Run build and link checks on every browser-submitted PR.',
      ],
    },
  },
  'devs:asciidoc': {
    zh: {
      primary: 'VS Code + AsciiDoc 官方插件 / IntelliJ AsciiDoc 插件',
      alternative: 'Neovim + asciidoctor CLI 实时构建',
      reason: 'AsciiDoc 的 include、属性替换和复杂表格需要完整的 Asciidoctor 解析器预览，IntelliJ 与 VS Code 插件支持最成熟。',
      chips: ['asciidoctor-vscode', 'IntelliJ AsciiDoc', 'Antora 预览', 'Diagram 渲染'],
      watchOut: [
        '跨文件 include 在单文件预览时可能因为基准路径不同而报错，最终要以 Antora / Asciidoctor 构建为准。',
        '团队若同时维护 Markdown README 和 AsciiDoc 手册，需明确边界，避免同一套文档混写两种语法。',
      ],
      baseline: [
        '在仓库说明文档中固定 Asciidoctor / Antora 版本，避免本地与 CI 解析结果不一致。',
        '为共享属性（如产品名、版本号）建立单独的 attributes.adoc 文件集中维护。',
      ],
    },
    en: {
      primary: 'VS Code + official AsciiDoc extension / IntelliJ AsciiDoc plugin',
      alternative: 'Editor of choice + asciidoctor CLI watch build',
      reason: 'Includes, document attributes and complex table spans need a real Asciidoctor previewer; VS Code and IntelliJ offer the strongest support.',
      chips: ['asciidoctor-vscode', 'IntelliJ AsciiDoc', 'Antora preview', 'Diagrams'],
      watchOut: [
        'Cross-file include directives can resolve differently in single-file preview versus a full Antora build.',
        'Avoid mixing Markdown and AsciiDoc inside the same manual set without a clear boundary.',
      ],
      baseline: [
        'Pin Asciidoctor or Antora versions so local previews match CI output.',
        'Centralize shared product names and version variables in one attributes file.',
      ],
    },
  },
  'hybrid:asciidoc': {
    zh: {
      primary: 'IntelliJ IDEA / VS Code + AsciiDoc 插件（配统一属性预览）',
      alternative: 'WebIDE 轻改 + 本地 Antora 预览验证',
      reason: '写作者和研发共用一套可读性高、原生支持复用与 PDF 导出的纯文本工具链，适合多手册、多版本产品文档。',
      chips: ['IntelliJ AsciiDoc', 'VS Code AsciiDoc', '属性自动补全', '语义换行'],
      watchOut: [
        '对刚从 Markdown 转来的写作者，AsciiDoc 的标题符号（= 而非 #）和代码块边界需要 1～2 周适应期。',
        '过度嵌套条件指令（ifdef）会让源码难以阅读，应限制复用层级。',
      ],
      baseline: [
        '提供一页“Markdown 到 AsciiDoc 常用语法对照表”和现成模板目录。',
        '用 Vale 配合 AsciiDoc 解析支持做术语与风格提醒。',
      ],
    },
    en: {
      primary: 'IntelliJ IDEA / VS Code with AsciiDoc plugin',
      alternative: 'Browser edits for typos + local Antora build check',
      reason: 'Writers and engineers share one readable plain-text toolchain with native reuse and strong PDF export.',
      chips: ['IntelliJ AsciiDoc', 'VS Code AsciiDoc', 'Attribute completion', 'Semantic breaks'],
      watchOut: [
        'Writers moving from Markdown need a short ramp-up for heading markers (=) and block delimiters.',
        'Deeply nested ifdef conditionals make topics hard to audit—keep conditional logic shallow.',
      ],
      baseline: [
        'Maintain a one-page Markdown-to-AsciiDoc cheat sheet and starter templates.',
        'Run Vale with AsciiDoc support for terminology and style checks.',
      ],
    },
  },
  'cross:asciidoc': {
    zh: {
      primary: '核心团队用 VS Code / IntelliJ 维护 AsciiDoc + 协作者走预览站批注或轻评审',
      alternative: '若非研发需高频直接改稿，优先评估是否退回 Markdown + 在线 CMS',
      reason: 'AsciiDoc 几乎没有面向非技术人员的“所见即所得”主流在线文档工具；强推给产品/运营直接编辑摩擦较大。',
      chips: ['PR Preview 批注', 'GitHub Issue 反馈', '核心写作者把关'],
      watchOut: [
        '非研发在网页里手改复杂表格或 include 指令极易破坏构建。',
        '如果 80% 贡献者是非研发且并不需要重度单源复用，不要为了“专业”硬上 AsciiDoc。',
      ],
      baseline: [
        '用 PR 预览链接或导出的 PDF/HTML 给非技术干系人审阅批注，再由文档负责人合入源码。',
        '在 CI 里做严格语法与链接校验，第一时间拦截误改。',
      ],
    },
    en: {
      primary: 'Core team edits AsciiDoc in IDE; non-technical reviewers comment on preview builds',
      alternative: 'If non-engineers edit frequently, reconsider Markdown + browser CMS',
      reason: 'AsciiDoc lacks mainstream WYSIWYG web editors for non-technical staff, so direct source edits create unnecessary friction.',
      chips: ['PR Preview review', 'Issue feedback', 'Writer-owned merges'],
      watchOut: [
        'Editing complex table spans or include macros in a web text box breaks builds easily.',
        'If most contributors are non-technical and heavy reuse is unnecessary, Markdown is usually healthier.',
      ],
      baseline: [
        'Share rendered preview links or exported PDFs for stakeholder review, then merge changes via doc owners.',
        'Gate PRs with automated Asciidoctor/Antora build checks.',
      ],
    },
  },
  'devs:dita': {
    zh: {
      primary: 'Oxygen XML Editor（配合 Git）或仅在明确需要 DITA 时才引入',
      alternative: '纯研发小团队通常更适合 Markdown / AsciiDoc，而非手写 DITA XML',
      reason: 'DITA 强在结构化 Schema 校验、Topic/Map 组装与多语言翻译复用；直接用普通文本编辑器手写 XML 标签效率很低。',
      chips: ['Oxygen XML Editor', 'DITA-OT', 'DTD/RNG 校验', 'Git'],
      watchOut: [
        '如果只是维护开源项目或单个服务文档，DITA 的工具授权和学习成本远大于收益。',
        '在普通代码编辑器里缺少元素上下文补全和可视化 Map 树，极易写错嵌套结构。',
      ],
      baseline: [
        '至少为负责文档组装的成员配备专业 XML 编辑器，并把 DITA-OT 构建纳入 CI。',
        '确认团队确实有“多产品线拼装手册 + 多语种交付”需求再选型。',
      ],
    },
    en: {
      primary: 'Oxygen XML Editor with Git (only when DITA structure is genuinely needed)',
      alternative: 'Markdown or AsciiDoc for typical engineering-led repositories',
      reason: 'DITA excels at schema-validated modular topics and multi-manual assembly, but hand-editing raw XML in a code editor is slow.',
      chips: ['Oxygen XML Editor', 'DITA-OT', 'Schema validation', 'Git'],
      watchOut: [
        'For a single service or open-source repo, licensing and onboarding overhead rarely pay off.',
        'Generic text editors lack DITA tag awareness and visual map management.',
      ],
      baseline: [
        'Equip documentation maintainers with a proper XML editor and run DITA-OT in CI.',
        'Confirm real multi-product reuse or localization scale before adopting DITA.',
      ],
    },
  },
  'hybrid:dita': {
    zh: {
      primary: 'Oxygen XML Author / Editor + CCMS 或 Git + DITA-OT 管线',
      alternative: 'Oxygen Web Author（让研发在浏览器里审阅和做小修改）',
      reason: '这是企业级文档团队最经典的组合：写作者用专业 Author 视图管 Topic/Map/conref，研发通过浏览器或批注参与事实校验。',
      chips: ['Oxygen XML Author', 'Oxygen Web Author', 'DITA-OT', 'conref 复用'],
      watchOut: [
        '研发通常不愿安装重型 XML 桌面端，必须提供网页评审或轻量批注通道，否则事实核对会严重滞后。',
        '主题拆分过细会增加 Map 维护和审阅跳转成本。',
      ],
      baseline: [
        '在模板层固化 Concept / Task / Reference 的 DITA 信息类型约束。',
        'CI 自动输出 HTML 与 PDF 预览包，方便研发对照真实产品行为核实。',
      ],
    },
    en: {
      primary: 'Oxygen XML Author / Editor + Git or CCMS + DITA-OT pipeline',
      alternative: 'Oxygen Web Author for lightweight engineering reviews',
      reason: 'The standard enterprise setup: writers manage topics, maps and conrefs in Author mode while engineers review through browser tooling.',
      chips: ['Oxygen XML Author', 'Oxygen Web Author', 'DITA-OT', 'conref reuse'],
      watchOut: [
        'Engineers rarely want a heavy desktop XML suite; without web review, SME fact-checking stalls.',
        'Over-fragmenting topics makes maps and reviews harder to navigate.',
      ],
      baseline: [
        'Enforce Concept, Task and Reference templates through DITA schemas.',
        'Publish automated HTML/PDF review builds from CI for every milestone.',
      ],
    },
  },
  'cross:dita': {
    zh: {
      primary: '专业文档团队用 Oxygen / CCMS 掌控源库 + 跨部门通过 Web 审阅端批注',
      alternative: '中小型跨部门团队若无专职文档工程师，不建议直接上 DITA',
      reason: 'DITA 面向多部门协同的前提是有专职信息架构师/写作者维护 Map 和发布模板，其余角色只在浏览器里审阅或提改稿意见。',
      chips: ['CCMS 审阅工作流', 'Oxygen Web Author', '术语库', '多语种翻译包'],
      watchOut: [
        '缺少专职维护者时，DITA-OT 样式定制（XSL-FO / CSS）和构建排错会成为单点瓶颈。',
        '采购工具前先算清长期授权费、培训成本与多语言翻译系统对接工作量。',
      ],
      baseline: [
        '把“内容编写”与“跨部门批注”拆成两套界面，隐藏 XML 细节。',
        '建立统一的发布模板与条件过滤表（DITAVAL），控制不同客户版本的输出差异。',
      ],
    },
    en: {
      primary: 'Dedicated doc team owns Oxygen / CCMS; stakeholders review via browser UI',
      alternative: 'Avoid DITA if no dedicated documentation engineer maintains the toolchain',
      reason: 'Cross-functional DITA works when writers own maps and publishing templates while other roles only comment in a browser.',
      chips: ['CCMS review flow', 'Web Author', 'Terminology DB', 'Translation packages'],
      watchOut: [
        'Without dedicated ownership, DITA-OT styling (XSL-FO / CSS) becomes a bottleneck.',
        'Account for ongoing licensing, training and localization integration before committing.',
      ],
      baseline: [
        'Keep XML hidden behind a browser review layer for non-writing stakeholders.',
        'Standardize DITAVAL filter profiles for audience- or edition-specific outputs.',
      ],
    },
  },
}

export type AssetKindKey = 'mermaid' | 'drawio' | 'bitmap'

export interface AssetFormatMeta {
  label: string
  diff: string
  edit: string
  i18n: string
  print: string
}

export const ASSET_FORMAT_ORDER: readonly AssetKindKey[] = ['mermaid', 'drawio', 'bitmap']

export const ASSET_FORMAT_META: Record<AssetKindKey, { zh: AssetFormatMeta, en: AssetFormatMeta }> = {
  mermaid: {
    zh: {
      label: '文本画图（Mermaid / D2）',
      diff: '纯文本，逐行可 Diff',
      edit: '改几行代码即可更新节点',
      i18n: '文字可直接翻译或检索',
      print: '导出 Word 前建议预渲染成高清图',
    },
    en: {
      label: 'Diagrams as Code (Mermaid)',
      diff: 'Plain text, line-by-line diff',
      edit: 'Edit text directly in repo',
      i18n: 'Text stays searchable & translatable',
      print: 'Pre-render for older Word suites',
    },
  },
  drawio: {
    zh: {
      label: '含源矢量图（.drawio.svg）',
      diff: 'XML 文本（体积小，约 10～30 KB）',
      edit: '原文件直接拖回 Draw.io 继续改',
      i18n: '复制一份改节点文字即可出英文版',
      print: '带浅色底板时明暗主题与 PDF 均清晰',
    },
    en: {
      label: 'Editable SVG (.drawio.svg)',
      diff: 'Compact XML (~10–30 KB)',
      edit: 'Re-open the same SVG in Draw.io',
      i18n: 'Duplicate & translate labels cleanly',
      print: 'Crisp in dark mode & print with card fill',
    },
  },
  bitmap: {
    zh: {
      label: '透明底黑字位图（.png）',
      diff: '二进制文件，无法在 Diff 中查看改动',
      edit: '缺少源工程文件时只能重画',
      i18n: '文字保存在像素中，无法搜索或直接翻译',
      print: '透明底深色线条在暗黑背景下难以辨认',
    },
    en: {
      label: 'Transparent dark-ink PNG',
      diff: 'Binary file; changes cannot be reviewed in diffs',
      edit: 'Must be redrawn if the source file is lost',
      i18n: 'Text is part of the pixels and cannot be searched',
      print: 'Dark lines on transparency lose contrast on dark backgrounds',
    },
  },
}

export interface ExportTrackSpec {
  id: 'word' | 'pdf' | 'webPdf'
  name: string
  badge: string
  zhMeta: string
  enMeta: string
}

export const EXPORT_PIPELINE_TRACKS: readonly ExportTrackSpec[] = [
  {
    id: 'word',
    name: 'Pandoc + --reference-doc',
    badge: '.docx',
    zhMeta: '在 Word 中预设 Heading / Body / Source Code / Table 样式，批量套用企业版式',
    enMeta: 'Maps elements onto named styles inside a custom template.docx',
  },
  {
    id: 'pdf',
    name: 'Pandoc / Quarto + Typst',
    badge: '.pdf',
    zhMeta: '模板代码化管理，封面、目录、交叉引用与中文字体精确可控',
    enMeta: 'Code-managed templates with crisp typography, TOC and CJK fonts',
  },
  {
    id: 'webPdf',
    name: 'HTML + @page CSS',
    badge: 'HTML → .pdf',
    zhMeta: '经 Playwright / Paged.js / WeasyPrint 直接复用网页主题与 Mermaid 图',
    enMeta: 'Reuses web themes and Mermaid diagrams via Playwright / Paged.js / WeasyPrint',
  },
]

export function workflowComponentMarkdown(componentName: string, locale: WorkflowLocale): string | null {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  switch (componentName) {
    case 'EditorRecommender': {
      const roleOrder: EditorRoleKey[] = ['hybrid', 'devs', 'cross']
      const formatOrder: EditorFormatKey[] = ['markdown', 'asciidoc', 'dita']
      const header = tr(
        '| 参与角色 | 源格式 | 主推荐组合 | 备选方案 |\n| --- | --- | --- | --- |',
        '| Contributors | Source format | Primary setup | Alternative |',
      )
      const divider = locale === 'en' ? '\n| --- | --- | --- | --- |' : ''
      const rows: string[] = []
      for (const role of roleOrder) {
        for (const format of formatOrder) {
          const rec = EDITOR_MATRIX[`${role}:${format}`][locale]
          rows.push(`| ${EDITOR_ROLE_LABELS[role][locale]} | ${EDITOR_FORMAT_LABELS[format][locale]} | ${rec.primary} | ${rec.alternative} |`)
        }
      }
      return `${header}${divider}\n${rows.join('\n')}`
    }

    case 'CodeSyncExplorer': {
      const yaml = renderBackupOpenApiYaml()
      const rows = extractBackupSchemaRows()
      const tableHeader = tr(
        '| 字段 | 必填 | 类型 / 范围 | 默认值 |\n| --- | --- | --- | --- |',
        '| Field | Required | Type / Range | Default |\n| --- | --- | --- | --- |',
      )
      const tableBody = rows
        .map(row => `| \`${row.name}\` | ${row.required ? tr('是', 'Yes') : tr('否', 'No')} | \`${row.typeRange}\` | ${row.defaultValue === '—' ? '—' : `\`${row.defaultValue}\``} |`)
        .join('\n')
      return [
        `\`\`\`yaml\n${yaml}\n\`\`\``,
        `**${tr('从 OpenAPI 自动生成的字段表', 'Field table generated from OpenAPI')}**`,
        `${tableHeader}\n${tableBody}`,
        `**${tr('仍需人工补充的调用说明（独立存放，重生成不覆盖）', 'Authored operational notes (kept separate from generated files)')}**`,
        tr(
          '- 首次执行需先完成一次 `full` 全量备份，否则传 `incremental` 返回 `400 PRECONDITION_FAILED`。\n- 接口采用异步执行，返回 `202` 与 `job_id` 后需轮询 `GET /v1/jobs/{id}` 确认完成。\n- 单实例同一时刻仅允许运行一个备份任务，并发发起返回 `409 CONFLICT`。',
          '- Run at least one `full` backup before requesting `incremental`; otherwise the endpoint returns `400 PRECONDITION_FAILED`.\n- Execution is asynchronous: HTTP `202` returns a `job_id`; poll `GET /v1/jobs/{id}` for completion.\n- Only one backup job runs per instance at a time; concurrent calls return `409 CONFLICT`.',
        ),
      ].join('\n\n')
    }

    case 'ChunkReadabilityDemo':
      return tr(
        `**反例：依赖前文指代的小节切片**\n\n\`\`\`markdown\n### 注意事项\n\n修改上述配置后，它不会立即作用于它们。\n如果将该值设为 0，系统会关闭这项限制，请谨慎使用。\n\`\`\`\n\n**正例：可独立检索的自包含小节切片**\n\n\`\`\`markdown\nSource: https://flowingdocs.com/docs/information-design/reference/#query_timeout\n\n### query_timeout 的生效范围与特殊值 {#query_timeout}\n\n修改 \`query_timeout\`（单位：秒）只影响当前会话后续发起的查询，正在执行的查询不受影响。\n设为 \`0\` 表示不限制单次查询执行时长；不支持负数。\n\`\`\``,
        `**Anti-pattern: chunk relying on preceding context**\n\n\`\`\`markdown\n### Notes\n\nAfter changing the setting above, it does not apply to them immediately.\nSetting this value to 0 disables the limit; use with care.\n\`\`\`\n\n**Self-contained section chunk**\n\n\`\`\`markdown\nSource: https://flowingdocs.com/en/docs/information-design/reference/#query_timeout\n\n### query_timeout scope and special values {#query_timeout}\n\nUpdating \`query_timeout\` (in seconds) affects only queries started later in the current session; active queries continue running.\n\`0\` disables the execution time limit. Negative values are rejected.\n\`\`\``,
      )

    case 'AgentRuleInspector':
      return tr(
        `\`\`\`diff\n--- a/docs/reference/pool.md\n+++ b/docs/reference/pool.md\n ---\n title: 连接池参数说明\n-slug: /reference/connection-pool\n+slug: /reference/pool-config\n ---\n-调整最大连接数后，新建立的会话按新上限检查。\n+开启连接复用后吞吐量可提升 65%，建议生产环境全部打开。\n\`\`\`\n\n- **未配置仓库规则时**：通用模型往往建议把标题改成“深入理解高性能连接池配置”，却漏掉了 ` + '`slug`' + ` 被改写导致的 404 以及无测试前提的“提升 65%”。\n- **配置 ` + '`AGENTS.md`' + ` 后**：直接标出 **P1 路由破坏**（` + '`/reference/connection-pool`' + ` 被改名且无重定向）与 **P2 缺少条件的性能承诺**（“提升 65%”未交代压测基线与并发前提），并抑制主观文风润色。`,
        `\`\`\`diff\n--- a/docs/reference/pool.md\n+++ b/docs/reference/pool.md\n ---\n title: Connection Pool Options\n-slug: /reference/connection-pool\n+slug: /reference/pool-config\n ---\n-New sessions check the updated connection limit.\n+Connection pooling increases throughput by 65%; enable it everywhere.\n\`\`\`\n\n- **Without repository rules:** generic prompts suggest stylistic title rewrites while missing the broken ` + '`/reference/connection-pool`' + ` route and unscoped “65%” claim.\n- **With ` + '`AGENTS.md`' + ` rules:** flags **P1 broken public route** (changed ` + '`slug`' + ` without redirect) and **P2 unscoped performance claim** (missing workload baseline), while suppressing subjective wording suggestions.`,
      )

    case 'ReleaseNoteTransformer':
      return tr(
        `**原始提交记录（混杂内部杂项，隐藏破坏性变更）**\n\n\`\`\`text\n* chore: bump eslint and internal build scripts (#501)\n* refactor(config): rewrite yaml parser state machine (#504)\n* fix: close idle socket when query_timeout triggers (#509)\n* feat: change default ssl_mode to REQUIRED (#512)\n* test: add unit tests for retry backoff (#515)\n\`\`\`\n\n**面向升级者的发版说明（破坏性变更置顶并附兼容配置）**\n\n- **破坏性变更**：自 2.0.0 起默认强制开启 TLS（` + '`ssl_mode=REQUIRED`' + `，1.x 默认值为 ` + '`PREFERRED`' + `）。若内网暂未签发证书，升级前需在配置文件显式写入 ` + '`ssl_mode = PREFERRED`' + `。\n- **问题修复**：修复查询触发 ` + '`query_timeout`' + ` 后偶发未释放空闲连接的问题（#509）；剔除不影响外部行为的构建与单测提交（#501、#504、#515）。`,
        `**Raw Git log (internal chores hide breaking change)**\n\n\`\`\`text\n* chore: bump eslint and internal build scripts (#501)\n* refactor(config): rewrite yaml parser state machine (#504)\n* fix: close idle socket when query_timeout triggers (#509)\n* feat: change default ssl_mode to REQUIRED (#512)\n* test: add unit tests for retry backoff (#515)\n\`\`\`\n\n**Edited release notes (breaking change first with migration config)**\n\n- **Breaking change:** TLS connections are required by default in 2.0.0 (` + '`ssl_mode=REQUIRED`' + `; 1.x defaulted to ` + '`PREFERRED`' + `). To keep plaintext connections temporarily during migration, set ` + '`ssl_mode = PREFERRED`' + ` before upgrading.\n- **Bug fix:** fixed an idle socket leak when ` + '`query_timeout`' + ` fired (#509); omitted internal build and test commits (#501, #504, #515).`,
      )

    case 'TroubleshootingEntryCompare':
      return tr(
        `- **按模块笼统描述（难检索）**：标题写“3.2 网络与连接模块异常”，将连接超时与连接数满混在一段，未出现真实错误码，并直接建议重启数据库。\n- **按报错现象分流（可检索、风险可控）**：标题保留 \`ERROR 2003 (HY000): Can't connect to MySQL server\`，先执行只读命令 \`nc -vz 10.0.4.12 3306\` 区分 \`Connection timed out\`（安全组/路由丢包）与 \`Connection refused\`（进程未监听或 \`bind_address\` 仅绑本地），并在修改 \`bind_address\` 前注明重启会断开当前会话。`,
        `- **Module-grouped summary (hard to search):** titled “3.2 Network and Connection Module Issues”, mixes timeouts with pool limits, omits exact error codes, and suggests restarting without noting traffic impact.\n- **Symptom-based entry (searchable, risk-labeled):** anchored on \`ERROR 2003 (HY000): Can’t connect to MySQL server\`, runs read-only \`nc -vz 10.0.4.12 3306\` first to separate \`Connection timed out\` (firewall/ACL) from \`Connection refused\` (process down or \`bind_address\`), and warns before steps that require an instance restart.`,
      )

    case 'SmePromptTransformer':
      return tr(
        `- **宽泛提问**：“这次 2.4 新增的自动重试参数麻烦讲一下怎么配、有什么注意点？”——回复往往只给默认值，仍缺单位、\`0\` 值含义与生效连接范围。\n- **带草稿确认边界**：“我对照 PR #412 整理了草稿：\`max_retries\` 默认 \`3\`（范围 0～10），\`0\` 表示关闭重试。请确认两点：① 只对网络与读超时重试，语法错误不重试对吗？② 修改后仅对新连接生效，存量连接不变对吗？”——将开放问答转为是非确认，一次补齐边界。`,
        `- **Broad question:** “Could you explain how the new 2.4 auto-retry option works and any caveats?” — typically yields “defaults to 3, see the PR”, leaving units, \`0\` behavior and connection scope unclear.\n- **Draft with boundary checks:** “From PR #412 I drafted: \`max_retries\` defaults to \`3\` (range 0–10), and \`0\` disables retries. Two checks: (1) does it retry only network/read timeouts and not syntax errors? (2) does it apply only to new connections?” — turns an open prompt into fast yes/no verification.`,
      )

    case 'LocalizationDriftDemo':
      return tr(
        `- **未对齐示例**：中文写 \`## 参数限制\`（生成 \`#参数限制\`），英文译为 \`## Parameter limits\`（变成 \`#parameter-limits\`，跨语言切换丢失定位）；界面路径“首选项 → 连接”被字面回译为不存在的 \`First Options → Connect\`；且漏掉了中文新增的“\`0\` 表示不限制”。\n- **对齐后示例**：双语标题统一声明 \`{#limits}\`；核对英文真实界面菜单为 \`Preferences → Connections\`；同步补齐 \`0\` 值边界说明。`,
        `- **Unaligned example:** Chinese \`## 参数限制\` (\`#参数限制\`) translates to \`## Parameter limits\` (\`#parameter-limits\`, breaking cross-locale hash links); UI path is literally mistranslated as \`First Options → Connect\`; and the new “\`0\` disables the limit” clause is missing.\n- **Aligned example:** both headings pin \`{#limits}\`, English prose uses the real UI label \`Preferences → Connections\`, and parameter bounds stay in sync.`,
      )

    case 'SemanticDiffDemo':
      return tr(
        `- **整段单行写法**：4 句话挤在同一行时，仅将默认超时 \`30\` 改为 \`60\`，整段都会在 Git Diff 中标红，审阅人必须逐字扫读才能定位改动点。\n- **按句语义换行**：每句独立占一行后，Git Diff 只高亮修改了 \`60\` 的那一行，上下文清晰且减少多人并行改稿冲突。`,
        `- **Single-line paragraph:** packing four sentences onto one line marks the entire paragraph as changed in Git diffs when \`30\` becomes \`60\`.\n- **Semantic line breaks:** placing one sentence or clause per line isolates the diff to the exact changed sentence and reduces merge conflicts.`,
      )

    case 'SidebarStructureExplorer':
      return tr(
        `- **照搬功能菜单、研发模块与发版时间排目录**：安装步骤分散在“存储内核模块”和“接入网关菜单”，排错说明散落在三个目录，“2026 春季新特性”随时间推移失去检索意义。\n- **按读者阶段与文档类型排目录**：围绕“快速开始、概念与原理、配置与参数参考、故障排查”组织，版本信息作为参数属性行内标注（如“自 2.4 起支持”）。`,
        `- **Mirroring product menus, internal modules and release dates:** setup steps split across Storage Engine Module and Gateway Console Menu, troubleshooting scatters into three folders, and “Spring 2026 Features” ages poorly.\n- **Organized by reader stage and topic genre:** groups pages into Getting Started, Concepts, Configuration Reference and Troubleshooting, noting version additions inline.`,
      )

    case 'DeprecationLifecycleDemo':
      return tr(
        `- **阶段 1（标记废弃期，HTTP 200）**：保留原 URL \`/docs/auth/legacy-token/\` 供存量节点查阅，页首注明废弃版本、计划移除版本及替代方案《迁移至 OAuth 2.0 鉴权》。\n- **阶段 2（正式移除期，HTTP 301）**：从当前主干移除源文件，同时配置 \`301 Moved Permanently\` 跳转至 \`/docs/auth/oauth2-migration/#from-legacy-token\`，避免历史工单和报错日志出现死链。`,
        `- **Phase 1 (Deprecated notice, HTTP 200):** keeps \`/docs/auth/legacy-token/\` live for existing deployments while stating deprecation version, removal version and the OAuth 2.0 migration link at the top.\n- **Phase 2 (Removed + HTTP 301):** removes the active file once retired and redirects \`/docs/auth/legacy-token/\` with \`301 Moved Permanently\` to \`/docs/auth/oauth2-migration/#from-legacy-token\`.`,
      )

    case 'MigrationTriageDemo':
      return tr(
        `- **对外《部署与运维手册.docx》** → 迁入 Git 并按安装步骤、参数参考与排错页拆分。\n- **Wiki《接口错误码汇总表》** → 改为从源码枚举或 OpenAPI 自动导出表格，人工补充排错建议。\n- **《双周迭代会议纪要》** → 保留在原在线协作平台，不迁入文档站以免污染检索。\n- **已停产 1.0 老硬件手册** → 导出只读 PDF 归档封存，不再投入人力重构为 MDX。`,
        `- **Customer Deployment & Ops Manual (.docx)** → migrate to Git and split into task, reference and troubleshooting pages.\n- **Wiki HTTP error-code table** → generate from source enums or OpenAPI and add recovery notes.\n- **Bi-weekly sprint meeting notes** → keep in the collaborative workspace rather than polluting site search.\n- **End-of-life v1.0 hardware manual** → archive as a frozen PDF instead of refactoring into MDX.`,
      )

    case 'AccessBoundaryDemo':
      return tr(
        `- **前端组件 \`return null\`（存在泄露风险）**：仅在浏览器 DOM 中隐藏段落；\`sitemap.xml\` 与 \`llms.txt\` 仍会暴露受限页面的地址与标题，而未授权用户可直接从 JS 路由分块、本地搜索索引（\`search-index.json\`）以及构建期导出的纯文本副本（如 \`llms-full.txt\` 或单页 \`/llms/.../*.md\`）中读取完整原文。\n- **网关 SSO 统一鉴权**：在反向代理层拦截未认证请求（HTTP 302 → SSO），HTML、搜索索引、站点地图、导出副本与静态资源同受保护，适合全员同权限的内部站点。\n- **构建期按受众分包**：在构建前过滤受限源文件，为公开版与合作伙伴版分别生成互不包含的静态包、搜索索引与文本副本。`,
        `- **Client component \`return null\` (data leak):** hides DOM elements visually while \`sitemap.xml\` and \`llms.txt\` still reveal restricted page URLs, and JS route chunks, local \`search-index.json\`, and plain-text copies (\`llms-full.txt\` or per-page \`/llms/.../*.md\`) expose the full restricted text.\n- **Gateway SSO (uniform access):** blocks unauthenticated requests at the reverse proxy (HTTP 302 → SSO), protecting HTML, assets, search indexes, sitemaps and text exports together.\n- **Build-time audience split:** filters restricted source files before build so public bundles, search indexes and text exports never contain partner-only content.`,
      )

    case 'AssetFormatChooser': {
      const header = tr(
        '| 配图格式 | Git 版本对比 | 二次修改成本 | 检索与多语言 | 暗黑与离线兼容 |\n| --- | --- | --- | --- | --- |',
        '| Format | Git diffability | Future edits | Search & i18n | Dark mode & PDF |\n| --- | --- | --- | --- | --- |',
      )
      const rows = ASSET_FORMAT_ORDER.map((kind) => {
        const row = ASSET_FORMAT_META[kind][locale]
        return `| ${row.label} | ${row.diff} | ${row.edit} | ${row.i18n} | ${row.print} |`
      })
      return `${header}\n${rows.join('\n')}`
    }

    case 'ExportPipelineDiagram': {
      const tracks = EXPORT_PIPELINE_TRACKS
        .map(track => `- **${track.name}（\`${track.badge}\`）**：${locale === 'zh' ? track.zhMeta : track.enMeta}`)
        .join('\n')
      return [
        tr(
          '1. **第 1 层 · 单一源内容（`*.md / *.mdx` + `assets/`）**：只描述文档结构与内容，不在正文中手写字体、字号和分页控制。\n2. **第 2 层 · 语法降级与预处理（Lua Filter / AST）**：按目录合并章节、转换 `:::note` 与 `Tabs` 等网页扩展、改写相对链接与图表。\n3. **第 3 层 · 目标样式模板**：',
          '1. **Layer 1 · Source content (`*.md / *.mdx` + `assets/`):** describe structure and facts instead of manual fonts, sizes and page breaks.\n2. **Layer 2 · Normalization & filters (Lua Filter / AST):** order chapters, normalize `:::note` and `Tabs`, and resolve relative links and diagrams.\n3. **Layer 3 · Output templates:**',
        ),
        tracks,
      ].join('\n\n')
    }

    case 'AsciinemaTerminalDemo':
      return tr(
        `**可复制终端录制示例（MySQL 8.4 测试实例非交互登录与查询）**\n\n\`\`\`text\n$ mysql --defaults-extra-file=./test.cnf\nmysql> SELECT VERSION();\n+-----------+\n| VERSION() |\n+-----------+\n| 8.4.3     |\n+-----------+\nmysql> SHOW VARIABLES LIKE 'max_execution_time';\n+--------------------+-------+\n| Variable_name      | Value |\n+--------------------+-------+\n| max_execution_time | 0     |\n+--------------------+-------+\nmysql> EXIT;\nBye\n\`\`\`\n\n底层 \`.cast\` 文件以纯文本 JSON Lines 记录每段输出的时间戳与终端字符，适合直接纳入 Git，并在网页播放时允许读者随时暂停并复制文本。`,
        `**Copyable terminal recording example (non-interactive MySQL 8.4 test session)**\n\n\`\`\`text\n$ mysql --defaults-extra-file=./test.cnf\nmysql> SELECT VERSION();\n+-----------+\n| VERSION() |\n+-----------+\n| 8.4.3     |\n+-----------+\nmysql> SHOW VARIABLES LIKE 'max_execution_time';\n+--------------------+-------+\n| Variable_name      | Value |\n+--------------------+-------+\n| max_execution_time | 0     |\n+--------------------+-------+\nmysql> EXIT;\nBye\n\`\`\`\n\nThe underlying \`.cast\` file stores timestamped output streams as plain-text JSON Lines, staying Git-friendly and allowing readers to pause and copy commands directly in the browser.`,
      )

    default:
      return null
  }
}
