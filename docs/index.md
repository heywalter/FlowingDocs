---
slug: /
title: 技术文档实践
sidebar_label: 文档总览
sidebar_position: 1
hide_table_of_contents: true
hide_title: true
description: "围绕信息架构与调研、标记与视觉资产、信息表达、Git 版本协作、多渠道发布与长期维护，记录具体问题、处理方式与适用边界。"
image: /img/flowingdocs.png
tags:
  - technical-writing
  - information-design
  - documentation-engineering
  - docs-as-code
---

import DocsJourney from '@site/src/components/DocsJourney';

<DocsJourney />

这里记录用纯文本（Markdown、AsciiDoc 或 DITA）编写和维护技术文档时遇到的具体问题、处理办法和取舍，面向需要写产品说明、接口文档或操作手册的写作者与研发人员。本站不展开以 Word 为主源文件的传统排版流程，只在存量迁移与离线 `.docx` 导出时涉及 Word。按手头遇到的问题直接挑着看就行，不必从头顺着读。

## 规划与信息架构 {#planning}

文档增多后，目录和链接怎样保持清晰？设计稿过时时，技术细节从哪里核实？

- [整站目录与 URL 规划](./planning/index.mdx)：按读者任务组织目录（不照搬功能菜单或内部模块）、判断拆页与合页边界，以及用固定 `slug` 和 301 重定向保持已有链接有效。
- [资料调研与事实核实](./planning/research.mdx)：按可靠程度选择实测、源码和 PRD，并用具体边界问题向研发确认细节。

## 写作与标记语言 {#start-here}

表格需要合并单元格，同一条提醒要放进两份说明，或者架构图要随版本维护——这些需求会影响格式与工具选择。

- [对照常用写法](./markup/index.mdx?exercise=intro)：标题、列表、代码、图片与提示。
- [普通表格与合并单元格](./markup/index.mdx?syntax=asciidoc&exercise=table-spans)：Markdown 内嵌 HTML 与 AsciiDoc 原生写法。
- [一处修改，多处使用](./markup/index.mdx?syntax=asciidoc&view=reuse)：包含文件、变量，以及不同工具的限制。
- [用 DITA 组织多份说明](./markup/index.mdx?syntax=dita&exercise=intro)：Topic、Map 和复用，附可导出的项目。
- [写作环境与编辑器](./markup/editors.mdx)：按角色与格式对比 VS Code / Cursor / Trae、JetBrains IDE、Typora、Obsidian 与 Web IDE，说明预览与构建差异。
- [图表、截图与终端演示](./markup/visual-assets.mdx)：对比 Mermaid、可二次编辑的 `.drawio.svg`、截图规范与 asciinema / VHS 终端演示，兼顾暗黑模式与离线导出。

练习借用 MySQL 场景来比较写法，重点是文档结构。它们不构成完整的数据库安装或生产变更流程。

## 信息表达 {#information-design}

“超时时间，默认 30”缺了什么？什么时候该用标签页，什么时候应该让两种方案同时可见？

从[把内容写清楚，让读者用得上](./information-design/index.mdx)开始。需要整理具体文档时，按类型查阅：

- [概念说明](./information-design/concept.md)：解释是什么、为什么，以及适用边界。
- [操作步骤](./information-design/task.md)：写清准备条件、执行动作和成功的判断方法。
- [参数参考](./information-design/reference.md)：交代单位、范围、特殊值和生效方式。
- [故障排查](./information-design/troubleshooting.mdx)：以真实报错原文作为检索入口，先做只读定位，再给出标明风险的处理步骤。
- [发版与迁移说明](./information-design/release-notes.mdx)：过滤内部提交记录，把破坏性变更、配置对照和回退条件放在前面。

## 协作与版本管理 {#workflow}

多人改稿、自动检查与双语维护怎样配合？

- [用 Git 维护 Markdown 文档](./workflow/index.mdx)：从文档维护视角讨论同仓与独立仓取舍、PR 预览评审、语义换行 Diff、Git 历史与产品多版本快照的区别，以及图片等二进制文件的管理。
- [评审与自动化检查](./workflow/review-and-ci.mdx)：划分 CI 阻塞与提醒等级，结合 Vale 与 DocSifter 做代码保护审校，并分层维护面向产品文档的验证用例集。
- [AI 辅助写作与审校](./workflow/ai-collaboration.mdx)：划分起草、翻译与 PR 审查中的人机边界，用分层 `AGENTS.md` 写入仓库规则，并结合前端源码与 Playwright 防止 UI 文档过期。
- [多语言文档与同步](./workflow/localization.mdx)：结合本站中英文维护方式，说明源语言约定、标题锚点对齐、界面术语核对与译文过期检测。

## 发布与交付 {#publishing}

- [网页发布：静态站点生成器](./publishing/index.md)：对比 Docusaurus、VitePress、MkDocs 和 Antora，结合本站的双语、博客与交互组件，说明维护成本，附原理演示与最小站点模板。
- [离线交付：PDF 与 Word 导出](./publishing/offline-export.mdx)：对比 Pandoc、Typst/Quarto、HTML + `@page` CSS 与原生出版工具链，说明交互组件转换和样式模板维护。
- [代码生成：同步接口、命令与配置](./publishing/generated-docs.mdx)：区分适合从 OpenAPI / JSON Schema 自动生成的字段表与需要人工编写的场景说明，防止重生成覆盖手写内容。
- [搜索、SEO 与面向 AI 的交付](./publishing/search-and-ai.mdx)：对比托管与本地搜索索引，控制历史版本搜索收录，并结合 `llms.txt` 与小节自包含写法优化检索体验。
- [托管、内网部署与访问控制](./publishing/access-and-hosting.mdx)：对比公网托管、网关 SSO、按受众分包构建与断网机房随产品交付，避免前端隐藏敏感文字的误区。

## 维护与演进 {#maintenance}

- [反馈、内容巡检与废弃下线](./operations/index.mdx)：从零结果搜索词和重复工单中找修改线索，按变化频率巡检旧内容，并用两阶段方式下线废弃功能文档。
- [存量文档迁移](./operations/migration.mdx)：先做盘点分流，再将需要随版本维护的 Word、飞书或 Confluence 手册平滑迁入代码仓库。

## 这种工作方式适合哪些情况？ {#paradigm-shift}

Docs-as-Code 把版本控制、CI 检查和代码评审搬到了文档维护中。通常以纯文本写作，通过生成器发布为静态网页，或按模板导出为离线 PDF 与 Word；文档可以与代码同仓，也可以单独维护。

当文档需要随产品版本维护、批量检查链接或多人评审时，这套方式比较方便。相应地，团队也需要维护构建依赖、发布配置，并处理分支合并。

Word 和在线协同文档同样拥有版本记录与模板能力。参与者是否习惯 Git、现有工具链是否够用，往往比格式本身更影响选择。如果现有协作方式已经够用，也可以继续使用。AI 可以辅助起草和校验，但技术事实仍要回到产品行为、源码或测试结果核实。

<span id="optional-topics"></span>
<span id="lifecycle"></span>

## 勘误与交流 {#feedback}

发现错误时，可以[提交 Issue 或 PR](https://github.com/heywalter/flowingdocs)，也可以[到关于页面留言](/about)。带上页面地址、具体句子、使用环境和预期结果，会更容易定位问题。
