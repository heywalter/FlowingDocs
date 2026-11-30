import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import http from 'node:http'
import { homedir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const buildDir = resolve(process.argv[2] || 'build')

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
}

function findChromeExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean)

  for (const path of candidates) {
    if (existsSync(path)) return path
  }

  const cacheRoots = [
    join(homedir(), 'Library/Caches/ms-playwright'),
    join(homedir(), '.cache/ms-playwright'),
  ]
  for (const root of cacheRoots) {
    if (!existsSync(root)) continue
    const dirs = readdirSync(root).filter(name => name.startsWith('chromium')).sort().reverse()
    for (const dir of dirs) {
      const probes = [
        join(root, dir, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
        join(root, dir, 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'),
        join(root, dir, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'),
        join(root, dir, 'chrome-linux/chrome'),
        join(root, dir, 'chrome-headless-shell-linux64/chrome-headless-shell'),
      ]
      for (const probe of probes) {
        if (existsSync(probe)) return probe
      }
    }
  }

  return null
}

async function resolveStaticFile(urlPathname) {
  const cleanPath = decodeURIComponent(urlPathname.split('?')[0]).replace(/^\/+/, '')
  const target = resolve(buildDir, cleanPath)
  if (!target.startsWith(buildDir)) return null

  try {
    const info = await stat(target)
    if (info.isFile()) return target
    if (info.isDirectory()) {
      const indexFile = join(target, 'index.html')
      if (existsSync(indexFile)) return indexFile
    }
  }
  catch {
    const htmlFallback = `${target}.html`
    if (existsSync(htmlFallback)) return htmlFallback
  }
  return null
}

async function startStaticServer() {
  const server = http.createServer(async (req, res) => {
    const filePath = await resolveStaticFile(req.url || '/')
    if (!filePath) {
      res.writeHead(404)
      res.end('Not found')
      return
    }
    const body = await readFile(filePath)
    const contentType = MIME_TYPES[extname(filePath).toLowerCase()] || 'application/octet-stream'
    res.writeHead(200, { 'Content-Type': contentType })
    res.end(body)
  })

  await new Promise((resolveReady, rejectReady) => {
    server.once('error', rejectReady)
    server.listen(0, '127.0.0.1', resolveReady)
  })
  const address = server.address()
  assert(address && typeof address === 'object', 'Expected TCP server address')
  return { server, baseUrl: `http://127.0.0.1:${address.port}` }
}

const DESKTOP_PAGES = [
  '/',
  '/en/',
  '/docs/',
  '/en/docs/',
  '/docs/planning/',
  '/en/docs/planning/',
  '/docs/markup/visual-assets/',
  '/en/docs/markup/visual-assets/',
  '/docs/information-design/reference/',
  '/docs/information-design/troubleshooting/',
  '/en/docs/information-design/troubleshooting/',
  '/docs/information-design/release-notes/',
  '/en/docs/information-design/release-notes/',
  '/docs/workflow/',
  '/docs/workflow/review-and-ci/',
  '/docs/workflow/ai-collaboration/',
  '/docs/workflow/localization/',
  '/en/docs/workflow/localization/',
  '/docs/publishing/',
  '/en/docs/publishing/',
  '/docs/publishing/generated-docs/',
  '/docs/publishing/offline-export/',
  '/docs/publishing/search-and-ai/',
  '/en/docs/publishing/search-and-ai/',
  '/docs/operations/',
  '/docs/operations/migration/',
]

const MOBILE_PAGES = [
  '/',
  '/en/',
  '/docs/',
  '/docs/planning/',
  '/docs/planning/research/',
  '/docs/markup/',
  '/docs/markup/editors/',
  '/docs/markup/visual-assets/',
  '/docs/information-design/',
  '/docs/information-design/concept/',
  '/docs/information-design/task/',
  '/docs/information-design/reference/',
  '/docs/information-design/troubleshooting/',
  '/docs/information-design/release-notes/',
  '/en/docs/information-design/release-notes/',
  '/docs/workflow/',
  '/docs/workflow/review-and-ci/',
  '/docs/workflow/ai-collaboration/',
  '/docs/workflow/localization/',
  '/docs/publishing/',
  '/docs/publishing/offline-export/',
  '/docs/publishing/generated-docs/',
  '/docs/publishing/search-and-ai/',
  '/en/docs/publishing/search-and-ai/',
  '/docs/publishing/access-and-hosting/',
  '/docs/operations/',
  '/docs/operations/migration/',
]

const DARK_MODE_PAGES = [
  '/docs/markup/visual-assets/',
  '/docs/information-design/troubleshooting/',
  '/docs/publishing/',
]

let checks = 0
function verify(condition, message) {
  assert.ok(condition, message)
  checks += 1
}

async function runPageInvariants(page, baseUrl, routePath, label, { expectTheme } = {}) {
  const pageErrors = []
  const failedLocalRequests = []
  const onPageError = err => pageErrors.push(err.message)
  const onResponse = (res) => {
    const url = res.url()
    if (url.startsWith(baseUrl) && res.status() >= 400) {
      failedLocalRequests.push(`${res.status()} ${url}`)
    }
  }

  page.on('pageerror', onPageError)
  page.on('response', onResponse)
  try {
    await page.goto(`${baseUrl}${routePath}`, { waitUntil: 'networkidle' })

    const metrics = await page.evaluate(async () => {
      const targetImgs = [...document.querySelectorAll('img')].filter((img) => {
        const rect = img.getBoundingClientRect()
        const inViewport = rect.top < window.innerHeight && rect.bottom > 0
        return (img.loading !== 'lazy' || inViewport) && rect.width > 0 && rect.height > 0
      })

      await Promise.all(targetImgs.map((img) => {
        if (img.complete) return img.decode().catch(() => {})
        return new Promise((done) => {
          const timer = window.setTimeout(done, 2000)
          const finish = () => {
            window.clearTimeout(timer)
            img.decode().catch(() => {}).finally(done)
          }
          img.addEventListener('load', finish, { once: true })
          img.addEventListener('error', finish, { once: true })
        })
      }))

      const overflowPx = document.documentElement.scrollWidth - window.innerWidth
      const theme = document.documentElement.getAttribute('data-theme')

      const badPrismTokens = [...document.querySelectorAll('.prism-code .token')]
        .filter(el => !(el.style.display === 'inline-block' && (el.textContent || '') === ''))
        .map(el => ({
          cls: el.className,
          display: getComputedStyle(el).display,
          text: (el.textContent || '').slice(0, 40),
        }))
        .filter(item => item.display !== 'inline')

      const rawBacktickProse = [...document.querySelectorAll(
        '[class*="widget_"] [class*="bulletList_"] li, '
        + '[class*="widget_"] [class*="chatReply_"], '
        + '[class*="widget_"] [class*="subtitle_"], '
        + '[class*="widget_"] [class*="takeaway_"], '
        + '[class*="widget_"] [class*="noteItemText_"]',
      )]
        .map(el => (el.textContent || '').trim())
        .filter(text => /`[^`]+`/.test(text))

      const brokenImages = targetImgs
        .filter(img => !img.complete || img.naturalWidth === 0)
        .map(img => img.getAttribute('src'))

      const clippedWidgets = [...document.querySelectorAll('[class*="widget_"]')]
        .filter(el => el.scrollWidth - el.clientWidth > 2 && getComputedStyle(el).overflowX === 'visible')
        .map(el => ({
          title: (el.querySelector('h3')?.textContent || '').trim().slice(0, 48),
          overflowPx: Math.round(el.scrollWidth - el.clientWidth),
        }))

      return { overflowPx, theme, badPrismTokens, rawBacktickProse, brokenImages, clippedWidgets }
    })

    verify(pageErrors.length === 0, `${label} ${routePath}: uncaught page errors: ${pageErrors.join('; ')}`)
    verify(failedLocalRequests.length === 0, `${label} ${routePath}: failed local requests: ${failedLocalRequests.join('; ')}`)
    if (expectTheme) {
      verify(metrics.theme === expectTheme, `${label} ${routePath}: expected data-theme="${expectTheme}", got "${metrics.theme}"`)
    }
    verify(metrics.overflowPx <= 1, `${label} ${routePath}: horizontal overflow of ${metrics.overflowPx}px`)
    verify(
      metrics.clippedWidgets.length === 0,
      `${label} ${routePath}: widgets overflowing horizontally without scroll wrapper: ${JSON.stringify(metrics.clippedWidgets)}`,
    )
    verify(
      metrics.badPrismTokens.length === 0,
      `${label} ${routePath}: Prism tokens overridden to non-inline display: ${JSON.stringify(metrics.badPrismTokens.slice(0, 3))}`,
    )
    verify(
      metrics.rawBacktickProse.length === 0,
      `${label} ${routePath}: raw unrendered backticks in widget prose: ${metrics.rawBacktickProse[0]}`,
    )
    verify(
      metrics.brokenImages.length === 0,
      `${label} ${routePath}: broken images: ${metrics.brokenImages.join(', ')}`,
    )
  }
  finally {
    page.off('pageerror', onPageError)
    page.off('response', onResponse)
  }
}

assert.ok(existsSync(join(buildDir, 'index.html')), `Build output missing at ${buildDir}; run pnpm build first.`)
const executablePath = findChromeExecutable()
assert.ok(
  executablePath,
  'No Chrome/Chromium executable found. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH or run: pnpm exec playwright-core install chromium',
)

const { server, baseUrl } = await startStaticServer()
const browser = await chromium.launch({ executablePath, headless: true })

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith(baseUrl) || url.startsWith('data:') || url.startsWith('blob:')) {
      return route.continue()
    }
    return route.abort()
  })

  // 1. Desktop light invariants across all core bilingual pages
  for (const routePath of DESKTOP_PAGES) {
    await runPageInvariants(page, baseUrl, routePath, 'desktop-light')
  }

  // 2. Targeted layout guard: DocsJourney workbench geometry (2+1 at 1440px, 3-col at 1920px) & layered view
  const rectsOverlap = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1
  const measureWorkbench = () => page.evaluate(() => {
    const lab = document.querySelector('#pipeline-lab')
    const nodes = ['source', 'engine', 'result'].map((name) => {
      const el = lab?.querySelector(`[data-pipeline-node="${name}"]`)
      const r = el?.getBoundingClientRect()
      return r ? { name, left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null
    })
    const titleEl = lab?.querySelector('[class*="previewSidebarTitle_"]')
    const titleHeight = titleEl ? titleEl.getBoundingClientRect().height : 999
    const svgPaths = lab ? lab.querySelectorAll('svg[class*="pipelineSvg_"] path').length : 0
    return { nodes, titleHeight, svgPaths }
  })

  await page.goto(`${baseUrl}/docs/publishing/`, { waitUntil: 'load' })
  await page.waitForTimeout(150)
  const workbench1440 = await measureWorkbench()
  verify(workbench1440.nodes.every(Boolean), 'DocsJourney workbench must render source, engine, and result nodes')
  verify(
    !rectsOverlap(workbench1440.nodes[0], workbench1440.nodes[1])
    && !rectsOverlap(workbench1440.nodes[0], workbench1440.nodes[2])
    && !rectsOverlap(workbench1440.nodes[1], workbench1440.nodes[2]),
    `DocsJourney workbench cards overlap at 1440px: ${JSON.stringify(workbench1440.nodes)}`,
  )
  verify(workbench1440.titleHeight <= 26, `DocsJourney preview sidebar title wrapped at 1440px (${workbench1440.titleHeight}px)`)

  await page.setViewportSize({ width: 1920, height: 900 })
  await page.waitForTimeout(150)
  const workbench1920 = await measureWorkbench()
  verify(
    workbench1920.nodes[0].right < workbench1920.nodes[1].left && workbench1920.nodes[1].right < workbench1920.nodes[2].left,
    `DocsJourney workbench 3-column cards must not overlap horizontally at 1920px: ${JSON.stringify(workbench1920.nodes)}`,
  )
  verify(workbench1920.svgPaths >= 6, `DocsJourney 3-column SVG connectors missing at 1920px (paths=${workbench1920.svgPaths})`)
  verify(workbench1920.titleHeight <= 26, `DocsJourney preview sidebar title wrapped at 1920px (${workbench1920.titleHeight}px)`)

  await page.locator('#pipeline-lab details summary').click()
  await page.locator('#pipeline-lab [class*="btn3D_"]').click()
  await page.waitForTimeout(100)
  const layers = await page.evaluate(() =>
    [...document.querySelectorAll('#pipeline-lab [class*="explodedLayer_"]')].map((el) => {
      const r = el.getBoundingClientRect()
      return { top: r.top, bottom: r.bottom, height: r.height }
    }),
  )
  verify(layers.length === 3, `DocsJourney layered view must render 3 layers, got ${layers.length}`)
  verify(
    layers[0].bottom <= layers[1].top + 1 && layers[1].bottom <= layers[2].top + 1,
    `DocsJourney layered cards must not overlap vertically: ${JSON.stringify(layers)}`,
  )
  await page.setViewportSize({ width: 1440, height: 900 })

  // 3. Side-by-side comparison guard: ReleaseNoteTransformer shows raw commits and edited notes simultaneously
  await page.goto(`${baseUrl}/docs/information-design/release-notes/`, { waitUntil: 'load' })
  const releaseText = await page.locator('[class*="widget_"]').first().innerText()
  verify(
    releaseText.includes('#501') && releaseText.includes('#512') && releaseText.includes('ssl_mode=REQUIRED'),
    'ReleaseNoteTransformer must display raw commits and edited release notes simultaneously on initial paint',
  )

  // 4. Interactive dark-mode transparent bitmap preview & copyable Asciinema terminal
  await page.goto(`${baseUrl}/docs/markup/visual-assets/`, { waitUntil: 'load' })
  await page.locator('label', { hasText: /透明底黑字位图/ }).click()
  const lightRadio = page.getByRole('radio', { name: '浅色底' })
  await lightRadio.focus()
  await page.keyboard.press('ArrowRight')
  verify(await page.getByRole('radio', { name: '暗黑底' }).isChecked(), 'RadioChoices must switch to dark background via ArrowRight key')
  const alertText = await page.locator('[class*="canvasAlert_"]').innerText()
  verify(alertText.includes('暗黑背景') && alertText.includes('透明底'), `AssetFormatChooser dark bitmap hint missing: ${alertText}`)
  const termText = await page.locator('[class*="termScreen_"]').innerText()
  verify(termText.includes('mysql') && termText.includes('max_execution_time'), 'AsciinemaTerminalDemo must render copyable MySQL session text')
  await page.locator('[class*="castDetails_"] summary').click()
  const rawCast = await page.locator('[class*="castDetails_"] pre code').innerText()
  const castLines = rawCast.trim().split('\n')
  verify(castLines.length >= 10, `Asciinema .cast preview must include full header + 9 events, got ${castLines.length} lines`)
  for (const [idx, line] of castLines.entries()) {
    verify(Boolean(JSON.parse(line)), `Asciinema .cast line ${idx + 1} must be valid JSON`)
  }

  // 5. Cross-locale hash anchor check in live browser
  await page.goto(`${baseUrl}/en/docs/workflow/localization/#anchor-drift`, { waitUntil: 'load' })
  verify(await page.locator('#anchor-drift').count() === 1, 'English localization page must expose #anchor-drift')
  const zhLink = await page.locator('link[rel="alternate"][hreflang="zh-Hans"]').getAttribute('href')
  assert.ok(zhLink, 'Missing zh-Hans alternate link on English localization page')
  const zhPath = new URL(zhLink).pathname
  await page.goto(`${baseUrl}${zhPath}#anchor-drift`, { waitUntil: 'load' })
  verify(await page.locator('#anchor-drift').count() === 1, 'Chinese localization page must preserve matching #anchor-drift')

  // 5b. Homepage exposes all 6 documentation topic cards in both locales
  for (const homeRoute of ['/', '/en/']) {
    await page.goto(`${baseUrl}${homeRoute}`, { waitUntil: 'networkidle' })
    const docCards = await page.locator('[class*="docGrid_"] article').count()
    verify(docCards === 6, `${homeRoute}: expected 6 documentation topic cards on homepage, got ${docCards}`)
  }

  await context.close()

  // 6. Desktop dark-mode invariants (isolated context with persisted dark theme before first paint)
  const darkContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
  })
  await darkContext.addInitScript(() => {
    window.localStorage.setItem('theme', 'dark')
  })
  const darkPage = await darkContext.newPage()
  await darkPage.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith(baseUrl) || url.startsWith('data:') || url.startsWith('blob:')) {
      return route.continue()
    }
    return route.abort()
  })
  for (const routePath of DARK_MODE_PAGES) {
    await runPageInvariants(darkPage, baseUrl, routePath, 'desktop-dark', { expectTheme: 'dark' })
  }
  await darkContext.close()

  // 7. Mobile viewport (390x844) overflow and layout invariants
  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const mobilePage = await mobileContext.newPage()
  await mobilePage.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith(baseUrl) || url.startsWith('data:') || url.startsWith('blob:')) {
      return route.continue()
    }
    return route.abort()
  })
  for (const routePath of MOBILE_PAGES) {
    await runPageInvariants(mobilePage, baseUrl, routePath, 'mobile-390')
  }
  await mobileContext.close()

  console.log(`${checks} real-browser layout and interaction checks passed (${DESKTOP_PAGES.length} desktop, ${DARK_MODE_PAGES.length} dark, ${MOBILE_PAGES.length} mobile routes).`)
}
finally {
  await browser.close()
  server.close()
}
