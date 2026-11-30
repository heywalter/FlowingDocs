---
slug: /
title: Technical Documentation Practices
sidebar_label: Overview
sidebar_position: 1
hide_table_of_contents: true
hide_title: true
description: "Practical approaches and limits across information architecture, markup, information design, Git workflows, multi-channel publishing and upkeep."
image: /img/flowingdocs.png
tags:
  - technical-writing
  - information-design
  - documentation-engineering
  - docs-as-code
---

import DocsJourney from '@site/src/components/DocsJourney';

<DocsJourney locale="en" />

These notes cover practical problems, trade-offs, and patterns for writing and maintaining plain-text documentation (Markdown, AsciiDoc or DITA)—aimed at writers and engineers working on product guides, API references, and procedures. Traditional Word-as-source publishing sits outside this guide; Word appears only when migrating legacy manuals into Git or exporting editable `.docx` deliverables. Jump straight to the problem you are facing—there is no required reading order.

## Planning and architecture {#planning}

How do navigation and URLs stay clear once documentation grows? Where should technical details be verified when early specs are out of date?

- [Site structure and URLs](./planning/index.mdx): group navigation around reader tasks (instead of mirroring product menus or internal modules), decide when to split or merge pages, and keep public URLs working with `slug` and 301 redirects.
- [Research and verification](./planning/research.mdx): rank live builds, source code and specs by reliability, and confirm edge cases with targeted engineering checks.

## Writing and markup {#start-here}

Merged table cells, a notice shared by two guides, or architecture diagrams that need regular updates affect both your format and your authoring tools.

- [Compare common notation](./markup/index.mdx?exercise=intro): headings, lists, code, images and notices.
- [Ordinary and merged tables](./markup/index.mdx?syntax=asciidoc&exercise=table-spans): embedded HTML in Markdown versus native AsciiDoc notation.
- [Change once, reuse in several places](./markup/index.mdx?syntax=asciidoc&view=reuse): includes, variables and tool-specific limitations.
- [Organize guides with DITA](./markup/index.mdx?syntax=dita&exercise=intro): topics, maps and reuse, with an exportable project.
- [Writing environments and editors](./markup/editors.mdx): compare VS Code / Cursor / Trae, JetBrains IDEs, Typora, Obsidian and Web IDEs by role and format, and see why previews diverge from builds.
- [Diagrams, screenshots and terminal demos](./markup/visual-assets.mdx): compare Mermaid, editable `.drawio.svg` files, screenshot conventions and asciinema / VHS CLI demos across dark mode and offline exports.

Exercises use MySQL scenarios to compare document structure. They are not complete database installation or production-change procedures.

## Information design {#information-design}

What is missing from “Timeout, default 30”? When are tabs helpful, and when should readers see both options together?

Start with [making documentation clear and useful](./information-design/index.mdx). For a specific document type, see:

- [Concepts](./information-design/concept.md): what something is, why it works and where the explanation applies.
- [Procedures](./information-design/task.md): prerequisites, actions and a way to confirm success.
- [Reference](./information-design/reference.md): units, ranges, special values and when changes take effect.
- [Troubleshooting](./information-design/troubleshooting.mdx): anchor on exact error strings, separate read-only checks from fixes, and note restart or data risks before commands.
- [Release notes and migration](./information-design/release-notes.mdx): filter internal commits, place breaking changes and config diffs first, and state rollback limits.

## Workflow and versioning {#workflow}

How do multi-author reviews, automated checks and bilingual updates fit together?

- [Maintaining Markdown in Git](./workflow/index.mdx): repository layout trade-offs, PR preview reviews, semantic line breaks, Git history versus published product versions, and managing screenshots and binary files.
- [Reviews and automated checks](./workflow/review-and-ci.mdx): separate merge blockers from warnings, protect code blocks during local review with Vale and DocSifter, and maintain a layered documentation verification suite.
- [AI-assisted authoring and review](./workflow/ai-collaboration.mdx): set clear boundaries between AI drafting/review and human verification, encode repository rules with layered `AGENTS.md` files, and prevent UI doc drift with source diffs and Playwright.
- [Multilingual documentation and sync](./workflow/localization.mdx): define a single source locale, pin explicit heading anchors across languages, verify product UI labels, and catch translation drift.

## Publishing and delivery {#publishing}

- [Web publishing: static site generators](./publishing/index.md): compare Docusaurus, VitePress, MkDocs and Antora using this site’s bilingual setup, blog and interactive components, with a build simulation and minimal starter template.
- [Offline delivery: PDF and Word export](./publishing/offline-export.mdx): compare Pandoc, Typst/Quarto, HTML + `@page` CSS and native publishing toolchains, see how interactive elements convert, and keep templates separate from source text.
- [Code-generated docs: syncing APIs, CLIs and configs](./publishing/generated-docs.mdx): separate schema-generated field tables from authored workflow guides, and keep regeneration from overwriting manual notes.
- [Search, SEO, and AI-readable delivery](./publishing/search-and-ai.mdx): compare hosted and local search indexes, prevent archived versions from outranking current docs, and structure sections and `llms.txt` exports for clean retrieval.
- [Hosting, private deployment, and access control](./publishing/access-and-hosting.mdx): compare public static hosts, reverse-proxy SSO, audience-split builds and air-gapped bundles without leaking restricted text in client bundles.

## Maintenance and evolution {#maintenance}

- [Feedback, upkeep, and deprecation](./operations/index.mdx): turn zero-result search queries and recurring tickets into edits, audit pages by decay rate, and retire deprecated features in two stages.
- [Migrating legacy docs to Git](./operations/migration.mdx): triage existing manuals before converting formats, localize images, clean tables, and freeze old wiki pages to avoid dual edits.

## When does this workflow help? {#paradigm-shift}

Docs-as-Code applies version control, CI checks, and peer reviews to documentation. Content is written in plain text and compiled into static websites or styled offline PDF and Word packages, either alongside product code or in a dedicated repository.

This workflow helps when documentation follows product versions, needs automated link checks, or involves several reviewers. The team also needs to maintain build dependencies and deployment configuration, and handle branch merges.

Word and online collaboration tools also offer version history, tracked changes, and templates. Whether contributors are comfortable with Git—and whether existing workflows already solve the team’s problems—often matters more than the format itself. If current tools meet the team’s needs, keeping them is also a reasonable choice. AI can draft and proofread, but technical claims still need verification against product behavior, source code, or test results.

<span id="optional-topics"></span>
<span id="lifecycle"></span>

## Corrections and discussion {#feedback}

[Open an issue or PR](https://github.com/heywalter/flowingdocs), or [leave a message on the About page](/en/about). Include the page URL, specific text, environment and expected result to help reproduce the problem.
