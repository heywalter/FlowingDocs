import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { resolve, join, relative } from 'node:path'
import matter from 'gray-matter'
import { parse } from 'parse5'
import { parseMarkdown, cleanMarkdownForLLM } from './lib/reading-export.mjs'
import { loadCourseReference, loadWorkflowReference } from './lib/pure-modules.mjs'

const root = resolve('.')
let checks = 0
function verify(value, message) {
  assert.ok(value, message)
  checks++
}
async function files(dir, suffix) {
  const result = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) result.push(...await files(path, suffix))
    else if (suffix.test(path)) result.push(path)
  }
  return result
}
function descendants(node) {
  return [node, ...(node.children || []).flatMap(descendants)]
}
const sample = 'import Widget from "./Widget"\n\n<Tabs>\n<TabItem label="Example">\n\n```mdx\nimport Widget from "./Widget";\n\n<Widget />\n:::note Keep this literal\n[Example](./example.md)\n```\n\n`<Widget />`\n\n[Continue](./example.md#next)\n\n</TabItem>\n</Tabs>'
const cleaned = cleanMarkdownForLLM(sample, () => 'https://example.org/guide/#next')
const nodes = descendants(parseMarkdown(cleaned))
verify(nodes.some(node => node.type === 'code' && node.value === 'import Widget from "./Widget";\n\n<Widget />\n:::note Keep this literal\n[Example](./example.md)'), 'Fenced source must survive exactly, including imports, JSX, directives and URLs')
verify(nodes.some(node => node.type === 'inlineCode' && node.value === '<Widget />'), 'Inline code is preserved')
verify(cleaned.includes('<strong>Example</strong>'), 'Tab labels are retained')
verify(nodes.some(node => node.type === 'link' && node.url === 'https://example.org/guide/#next'), 'Prose links are resolved')
for (const [sourceDir, locale, kind] of [
  ['docs', 'zh', 'docs'], ['blog', 'zh', 'blog'],
  ['i18n/en/docusaurus-plugin-content-docs/current', 'en', 'docs'],
  ['i18n/en/docusaurus-plugin-content-blog', 'en', 'blog'],
]) {
  for (const file of await files(sourceDir, /\.mdx?$/)) {
    const { data, content } = matter(await readFile(file, 'utf8'))
    if (data.draft || data.unlisted) continue
    const output = join('static/llms', locale, kind, relative(sourceDir, file).replace(/\.mdx?$/, '.md').replace(/\/index\.md$/, '.md'))
    const exported = await readFile(output, 'utf8')
    const expected = descendants(parseMarkdown(content)).filter(n => n.type === 'code')
    const actual = descendants(parseMarkdown(exported)).filter(n => n.type === 'code')
    for (const code of expected) verify(actual.some(n => n.value === code.value && n.lang === code.lang), `${file}: missing or modified ${code.lang || 'text'} code example`)
    verify(exported.includes('Source: https://flowingdocs.com/'), `${output}: original page provenance`)
  }
}
const { referenceSections } = await loadCourseReference(root)
const reuseCode = referenceSections('zh').find(section => section.id === 'reuse-markdown').examples.find(example => example.title === 'guide-production.mdx').code
verify(reuseCode.includes('import SafetyNotice from \'./snippets/SafetyNotice.mdx\';') && reuseCode.includes('from \'./shared.js\';'), 'Loading shared data must not rewrite imports inside example strings')
for (const locale of ['zh', 'en']) {
  const markdown = await readFile(`static/llms/${locale}/docs/markup.md`, 'utf8')
  for (const section of referenceSections(locale)) for (const example of section.examples) verify(markdown.includes(example.code), `${locale}/${section.id}: static reference must contain the shared example`)
}

const { renderBackupOpenApiYaml, extractBackupSchemaRows } = await loadWorkflowReference(root)
const parsedOpenApi = matter(`---\n${renderBackupOpenApiYaml()}\n---\n`).data
verify(parsedOpenApi.openapi === '3.1.0', 'CodeSyncExplorer OpenAPI YAML must parse as valid OpenAPI 3.1.0')
verify(JSON.stringify(extractBackupSchemaRows(parsedOpenApi)) === JSON.stringify(extractBackupSchemaRows()), 'CodeSyncExplorer table rows must derive directly from parsed OpenAPI schema')
for (const locale of ['zh', 'en']) {
  const generatedDocExport = await readFile(`static/llms/${locale}/docs/publishing/generated-docs.md`, 'utf8')
  for (const token of ['openapi: 3.1.0', 'retention_days', 'job_id', '409 CONFLICT']) {
    verify(generatedDocExport.includes(token), `${locale}/generated-docs.md must preserve shared example token: ${token}`)
  }
  const editorsExport = await readFile(`static/llms/${locale}/docs/markup/editors.md`, 'utf8')
  verify(editorsExport.includes('Oxygen XML') && editorsExport.includes('DITA XML'), `${locale}/editors.md must include exported EditorRecommender matrix`)
  const visualAssetsExport = await readFile(`static/llms/${locale}/docs/markup/visual-assets.md`, 'utf8')
  verify(visualAssetsExport.includes('.drawio.svg') && visualAssetsExport.includes('Mermaid'), `${locale}/visual-assets.md must include exported AssetFormatChooser matrix`)
  const offlineExport = await readFile(`static/llms/${locale}/docs/publishing/offline-export.md`, 'utf8')
  verify(offlineExport.includes('Pandoc + --reference-doc') && offlineExport.includes('HTML + @page CSS'), `${locale}/offline-export.md must include exported ExportPipelineDiagram layers`)
  const searchExport = await readFile(`static/llms/${locale}/docs/publishing/search-and-ai.md`, 'utf8')
  const expectedRefUrl = locale === 'en'
    ? 'https://flowingdocs.com/en/docs/information-design/reference/#query_timeout'
    : 'https://flowingdocs.com/docs/information-design/reference/#query_timeout'
  verify(searchExport.includes(expectedRefUrl), `${locale}/search-and-ai.md must include live reference source URL: ${expectedRefUrl}`)
}

for (const file of ['static/llms.txt', 'static/llms-full.txt', ...await files('static/llms', /\.md$/)]) {
  const rawExport = await readFile(file, 'utf8')
  verify(!/切换下方|点选下方/.test(rawExport), `${file}: exported plain text must not retain orphaned interactive UI prompts`)
  for (const node of descendants(parseMarkdown(rawExport))) {
    if (['link', 'image', 'definition'].includes(node.type)) verify(/^(?:https?:|mailto:)/.test(node.url), `${file}: unresolved source URL ${node.url}`)
  }
}

const build = process.argv[2] ? resolve(process.argv[2]) : undefined
if (build) {
  const html = new Map()
  for (const file of await files(build, /\.html$/)) {
    const nodes = []
    function visit(node) {
      nodes.push(node)
      for (const child of node.childNodes || []) visit(child)
    }
    visit(parse(await readFile(file, 'utf8')))
    html.set(file, nodes)
  }
  async function resolveTarget(url, message) {
    const targetUrl = new URL(url, 'https://flowingdocs.com')
    if (targetUrl.origin !== 'https://flowingdocs.com') return
    const path = join(build, decodeURIComponent(targetUrl.pathname))
    let target = path
    try {
      if ((await stat(path)).isDirectory()) target = join(path, 'index.html')
    }
    catch { assert.fail(`${message}: missing ${url}`) }
    verify((await stat(target)).isFile(), `${message}: ${url}`)
    if (targetUrl.hash && html.has(target)) verify(html.get(target).some(node => node.attrs?.some(attr => attr.name === 'id' && attr.value === decodeURIComponent(targetUrl.hash.slice(1)))), `${message}: missing anchor ${url}`)
    return target
  }
  let alternates = 0
  function htmlDescendants(root) {
    const out = []
    function walk(node) {
      out.push(node)
      for (const child of node.childNodes || []) walk(child)
    }
    walk(root)
    return out
  }
  function articleHeadingIds(nodes) {
    const articles = nodes.filter(node => node.tagName === 'article')
    const scope = articles.length ? articles.flatMap(htmlDescendants) : nodes
    return scope
      .filter(node => ['h2', 'h3', 'h4'].includes(node.tagName))
      .map(node => node.attrs?.find(attr => attr.name === 'id')?.value)
      .filter(Boolean)
  }
  // Self-test HTML heading traversal so empty-array false positives can never return
  {
    const sampleA = htmlDescendants(parse('<html><body><article><h2 id="alpha">A</h2><h3 id="beta">B</h3></article></body></html>'))
    const sampleB = htmlDescendants(parse('<html><body><article><h2 id="alpha">A</h2><h3 id="gamma">C</h3></article></body></html>'))
    const idsA = articleHeadingIds(sampleA)
    const idsB = articleHeadingIds(sampleB)
    verify(JSON.stringify(idsA) === JSON.stringify(['alpha', 'beta']), `articleHeadingIds self-test failed: ${JSON.stringify(idsA)}`)
    verify(JSON.stringify(idsA) !== JSON.stringify(idsB), 'articleHeadingIds self-test must detect mismatched locale IDs')
  }
  function proseHasLeakedBold(nodes) {
    const articles = nodes.filter(node => node.tagName === 'article')
    if (!articles.length) return []
    const leaks = []
    function walk(node) {
      if (['pre', 'code', 'script', 'style'].includes(node.tagName)) return
      const cls = node.attrs?.find(a => a.name === 'class')?.value || ''
      if (cls.includes('localeLine_')) return
      if (node.nodeName === '#text' && node.value.includes('**')) leaks.push(node.value.trim())
      for (const child of node.childNodes || []) walk(child)
    }
    for (const article of articles) walk(article)
    return leaks
  }
  for (const [file, nodes] of html) {
    const relFile = relative(build, file)
    const isDefaultLocaleDoc = relFile.startsWith('docs/') && !relFile.startsWith('docs/category/') && !relFile.startsWith('docs/tags/')
    const isAnyDoc = (relFile.startsWith('docs/') || relFile.startsWith('en/docs/'))
      && !relFile.includes('/category/') && !relFile.includes('/tags/')
      && !relFile.endsWith('docs/markup/index.html')
    if (isAnyDoc) {
      const leakedBold = proseHasLeakedBold(nodes)
      verify(leakedBold.length === 0, `Unrendered Markdown bold (**) leaked into rendered HTML (${relFile}): ${leakedBold.join(' | ')}`)
    }
    if (relFile.startsWith('en/docs/')) {
      const cjkPaginatorLabels = nodes
        .filter(node => node.attrs?.some(a => a.name === 'class' && a.value.includes('pagination-nav__label')))
        .map(node => htmlDescendants(node).filter(n => n.nodeName === '#text').map(n => n.value).join('').trim())
        .filter(text => /[\u4e00-\u9fff]/.test(text))
      verify(cjkPaginatorLabels.length === 0, `English doc pagination label contains untranslated Chinese (${relFile}): ${cjkPaginatorLabels.join(', ')}`)
    }
    for (const node of nodes.filter(node => node.tagName === 'link')) {
      const attrs = Object.fromEntries(node.attrs.map(attr => [attr.name, attr.value]))
      if (!['alternate', 'canonical', 'describedby'].includes(attrs.rel)) continue
      const target = await resolveTarget(attrs.href, relFile)
      if (attrs.hreflang && attrs.hreflang !== 'x-default' && target) {
        alternates++
        const current = 'https://flowingdocs.com/' + relFile.replace(/index\.html$/, '')
        verify(html.get(target)?.some(candidate => candidate.tagName === 'link' && candidate.attrs.some(a => a.name === 'hreflang') && candidate.attrs.some(a => a.name === 'href' && decodeURI(a.value) === decodeURI(current))), `Missing reciprocal hreflang: ${current} → ${attrs.href}`)
        if (isDefaultLocaleDoc && attrs.hreflang === 'en') {
          const zhIds = articleHeadingIds(nodes)
          const enIds = articleHeadingIds(html.get(target) || [])
          verify(zhIds.length > 0, `Doc heading anchor check found 0 headings in ${relFile}`)
          verify(JSON.stringify(zhIds) === JSON.stringify(enIds), `Doc heading anchor mismatch across locales (${relFile}): zh=${JSON.stringify(zhIds)} vs en=${JSON.stringify(enIds)}`)
        }
      }
    }
  }
  const texts = [join(build, 'llms.txt'), join(build, 'llms-full.txt'), ...await files(join(build, 'llms'), /\.md$/)]
  let links = 0
  for (const file of texts) {
    for (const node of descendants(parseMarkdown(await readFile(file, 'utf8')))) {
      if (['link', 'image', 'definition'].includes(node.type)) {
        verify(/^(?:https?:|mailto:)/.test(node.url), `${file}: unresolved source URL ${node.url}`)
        await resolveTarget(node.url, relative(build, file))
        links++
      }
      if (node.type === 'html') {
        for (const match of node.value.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
          await resolveTarget(match[1], relative(build, file))
          links++
        }
      }
    }
  }
  for (const locale of ['zh', 'en']) {
    const page = join(build, locale === 'en' ? 'en/docs/markup/index.html' : 'docs/markup/index.html')
    const nodes = html.get(page)
    verify(nodes.some(node => node.tagName === 'details' && node.attrs.some(a => a.name === 'id' && a.value === 'markup-reference')), 'No-JS reference is available in built HTML')
    const text = nodes.filter(node => node.nodeName === '#text').map(node => node.value).join('')
    for (const section of referenceSections(locale)) for (const example of section.examples) verify(text.includes(example.code), `${locale}/${section.id}: missing server-rendered example`)
  }
  console.log(`Verified ${html.size} HTML pages, ${alternates} reciprocal language links, and ${links} exported text references.`)
}
console.log(`${checks} AI-readable content checks passed${build ? '' : ' (source/export; pass a build directory to check published URLs and HTML)'}.`)
