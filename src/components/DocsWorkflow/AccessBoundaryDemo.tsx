import React, { useId, useState } from 'react'
import InlineText from './InlineText'
import SegmentedTabs from './SegmentedTabs'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'
type BoundaryMode = 'clientHide' | 'gatewaySso' | 'splitBuild'

interface SurfaceCheck {
  surface: string
  status: 'ok' | 'warn' | 'fail'
  badge: string
  detail: string
}

export default function AccessBoundaryDemo({ locale = 'zh' }: { locale?: Locale }) {
  const [mode, setMode] = useState<BoundaryMode>('gatewaySso')
  const panelId = useId()
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  const modes: readonly (readonly [BoundaryMode, string])[] = [
    ['gatewaySso', tr('网关 SSO 统一鉴权', 'Gateway SSO (uniform access)')],
    ['splitBuild', tr('构建期按受众分包', 'Build-time audience split')],
    ['clientHide', tr('反例：前端组件 return null', 'Anti-pattern: Client return null')],
  ]

  const scenarios: Record<BoundaryMode, {
    verdict: string
    tone: 'good' | 'bad'
    summary: string
    surfaces: SurfaceCheck[]
  }> = {
    clientHide: {
      verdict: tr('存在泄露风险：仅遮挡界面，静态产物仍含原文', 'Data leak: hides UI only; static assets still expose text'),
      tone: 'bad',
      summary: tr(
        '在 MDX 里写 `if (!user.isPartner) return null` 只阻止了浏览器最终挂载该段 DOM，编译产物里的文本已随公开站点一并下发。',
        'Writing `if (!user.isPartner) return null` inside MDX only skips DOM rendering; the compiled static bundle already shipped the private text to the browser.',
      ),
      surfaces: [
        {
          surface: tr('浏览器正文视图', 'Rendered page DOM'),
          status: 'warn',
          badge: tr('表面不可见', 'Visually hidden'),
          detail: tr('普通读者在页面上看不到内部接口段落，容易给维护者造成“已经隔离”的错觉。', 'Paragraph is omitted on screen, creating a false sense of security during UI testing.'),
        },
        {
          surface: tr('JS 路由分块与本地搜索索引', 'JS route chunks & search index'),
          status: 'fail',
          badge: tr('明文暴露', 'Plaintext exposed'),
          detail: tr('打开 DevTools Network 面板或搜索索引 JSON（如 `search-index.json`），可直接搜出未授权接口路径与参数。', 'Opening DevTools Network or `search-index.json` reveals restricted endpoints and parameters in full.'),
        },
        {
          surface: tr('站点地图与导出文本副本', 'Sitemap & plain-text exports'),
          status: 'fail',
          badge: tr('路径与副本暴露', 'URLs & copies exposed'),
          detail: tr('`sitemap.xml` 与 `llms.txt` 会暴露受限页面地址与目录；构建期生成的纯文本副本（如 `llms-full.txt` 或单页 `/llms/.../*.md`）更不会执行前端登录态判断，会直接导出受限原文。', '`sitemap.xml` and `llms.txt` expose restricted page URLs and titles; build-time plain-text copies (`llms-full.txt` or per-page `/llms/.../*.md`) bypass client auth checks and export the full text directly.'),
        },
      ],
    },
    gatewaySso: {
      verdict: tr('适合全员同权限：未登录请求在边缘层即被拦截', 'Safe for uniform internal portals: blocked at edge'),
      tone: 'good',
      summary: tr(
        '反向代理或 Zero-Trust 网关（如 Cloudflare Access、OAuth2 Proxy）挡在静态目录前，未通过认证时连 HTML、图片和索引请求都不会放行。',
        'A reverse proxy or Zero-Trust gateway sits in front of the static directory, blocking HTML, assets and search chunks until SSO succeeds.',
      ),
      surfaces: [
        {
          surface: tr('浏览器正文视图', 'Rendered page DOM'),
          status: 'ok',
          badge: 'HTTP 302 → SSO',
          detail: tr('未登录访问直接跳转企业登录页；通过鉴权后所有内部读者看到同一套完整站点。', 'Unauthenticated requests redirect to corporate login; signed-in readers see the full internal site.'),
        },
        {
          surface: tr('JS 路由分块与本地搜索索引', 'JS route chunks & search index'),
          status: 'ok',
          badge: tr('同受网关保护', 'Protected by gateway'),
          detail: tr('静态资源路径与搜索索引文件处于同一域名规则下，未携带有效会话 Cookie 返回 401/302。', 'Static chunks and local search JSON sit behind the same auth cookie policy.'),
        },
        {
          surface: tr('站点地图与导出文本副本', 'Sitemap & plain-text exports'),
          status: 'ok',
          badge: tr('外网不可抓取', 'Blocked to public'),
          detail: tr('外部爬虫无法绕过网关拉取 `sitemap.xml`、`llms.txt` 或单页纯文本副本，但所有已登录员工拥有同等读取权限，不能区分客户等级。', 'External crawlers cannot bypass SSO to fetch `sitemap.xml`, `llms.txt` or plain-text copies, though all signed-in users share identical visibility.'),
        },
      ],
    },
    splitBuild: {
      verdict: tr('适合多角色分级：公开构建包在源头已剔除专有文件', 'Safe for tiered audiences: private files excluded before build'),
      tone: 'good',
      summary: tr(
        '当标准版客户与合作伙伴可见范围不同时，在 CI 构建前按目录或标记过滤源文件，分别产出两套互不包含的静态包。',
        'When public users and enterprise partners have different visibility, CI filters source files prior to build and outputs separate static bundles.',
      ),
      surfaces: [
        {
          surface: tr('浏览器正文视图', 'Rendered page DOM'),
          status: 'ok',
          badge: tr('按产物物理隔离', 'Physically separated'),
          detail: tr('公开站产物根本未编译内部源文件；合作伙伴站部署在独立受控子域名下。', 'Public build never compiles partner-only sources; partner build deploys behind authenticated hosting.'),
        },
        {
          surface: tr('JS 路由分块与本地搜索索引', 'JS route chunks & search index'),
          status: 'ok',
          badge: tr('索引各自独立', 'Separate indexes'),
          detail: tr('公开版与专有版分别运行 Pagefind 或本地索引构建，标准版搜索框不会扫到专有接口词条。', 'Each bundle generates its own search index so public search never leaks private headings.'),
        },
        {
          surface: tr('站点地图与导出文本副本', 'Sitemap & plain-text exports'),
          status: 'ok',
          badge: tr('仅含对应受众内容', 'Scoped per bundle'),
          detail: tr('导出的 `sitemap.xml`、`llms.txt` 及对应纯文本副本只包含当前受众目录下的公开文档，无残留内部路径与正文。', 'Generated `sitemap.xml`, `llms.txt` and plain-text copies include only files in that audience’s source tree.'),
        },
      ],
    },
  }

  const active = scenarios[mode]

  return (
    <section className={styles.widget} aria-label={tr('静态文档站三种权限控制方式的暴露面对比', 'Exposure comparison across three static site access-control patterns')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('安全边界核查', 'Security boundary check')}</span>
          <h3 className={styles.title}>{tr('切换权限实现方式，查看未授权用户在三处入口实际能拿到什么', 'Compare what an unauthorized reader can access across three surfaces')}</h3>
        </div>

        <SegmentedTabs
          label={tr('权限控制方案', 'Access control approach')}
          panelId={panelId}
          options={modes}
          value={mode}
          onChange={setMode}
        />
      </div>

      <div role="tabpanel" id={panelId} aria-labelledby={`${panelId}-${mode}`} aria-live="polite">
        <div className={styles.diffToolbar}>
          <span className={styles.metricBadge} data-tone={active.tone}>
            {active.verdict}
          </span>
        </div>

        <div className={styles.checkList}>
          {active.surfaces.map((item, idx) => (
            <div key={item.surface} className={styles.checkRow}>
              <span className={styles.stepNode} aria-hidden="true">{`0${idx + 1}`}</span>
              <div className={styles.timelineBody}>
                <strong className={styles.flowStepTitle}>{item.surface}</strong>
                <p className={styles.flowStepDesc}><InlineText text={item.detail} /></p>
              </div>
              <span
                className={`${styles.gatePill} ${
                  item.status === 'ok'
                    ? styles.statusOk
                    : item.status === 'warn'
                      ? styles.gateWarn
                      : styles.gateBlock
                }`}
              >
                {item.badge}
              </span>
            </div>
          ))}
        </div>

        <p className={styles.takeaway}><InlineText text={active.summary} /></p>
      </div>
    </section>
  )
}
