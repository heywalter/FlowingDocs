---
slug: ai-crawler-monitoring-netlify-posthog
title: 不迁平台、不动 DNS：用 1 个 Netlify Edge Function + PostHog 搭出 AI 爬虫看板
homepage_title: 不迁平台、不动 DNS：用 Netlify Edge + PostHog 搭出 AI 爬虫看板
homepage_description: GA4 看不到 AI 爬虫，手头又不方便迁离 Netlify 或改动 DNS。记录怎么用 1 个 Netlify Edge Function 和 PostHog 免费版把爬虫访问看清楚。
description: 文档站托管在 Netlify 非企业版、又不方便改动 DNS 时，如何用 1 个单文件 Netlify Edge Function 和 PostHog 免费版 $http_log 搭出 AI 爬虫看板与周报：只记录命中规则的 UA、路径与状态，不读 Cookie 或认证头，剥离查询串，配合 PostHog 设置不存 IP。
authors: [Walter]
date: 2026-12-20
image: /blog-images/ai-crawler-monitoring-netlify-posthog-zh.png
tags: [GEO, AI, Netlify, PostHog, 文档工程化, 建站经验]
---

前阵子维护产品文档站，陆续有人反映在 ChatGPT 和 Perplexity 里搜不到我们的文档。站内的 `robots.txt`、`sitemap.xml` 和 `/llms.txt` 请求过去都是 `200`，页面也早就预渲染成了完整 HTML；但打开平时看流量的 GA4，里面只有常规浏览器访问，一条 AI 爬虫记录都没有。检索和问答爬虫只拉取原始文本，不执行网页里的 `gtag.js`，GA4 服务端默认也会把已知公开 Bot 过滤掉。

在决定要不要改文档结构、投入 GEO（Generative Engine Optimization，生成式引擎优化）之前，我需要先从服务端确认几件事：各家 AI 爬虫到底来没来过？如果来过，读的是哪几页，有没有撞上 403 或 404？

因为正式站绑在 Netlify 非企业版上，域名 DNS 归 IT 统一维护，迁站或改解析都不现实。最后落地的办法比较克制：不动平台和 DNS，只在仓库里加一个单文件 Netlify Edge Function，把命中的爬虫请求按 `$http_log` 异步发进 PostHog 免费版。我先在同样托管在 Netlify 的个人博客 `flowingdocs.com` 上跑了几天，确认不影响正常读者访问后，再把同一个文件搬到了基于 Next.js 静态导出的产品文档站。

<!--truncate-->

## 为什么没用现成日志，而选了 Edge + PostHog

想看到爬虫请求，日志必须在 CDN 或边缘层记。Netlify 其实自带可观测能力：原始日志流 Log Drains 仅限企业版；不过 **Netlify Observability** 在 Free 套餐也已可用，支持按 `User-Agent` 搜索和基于 `Netlify-Agent-Category`（如 `ai-agent`、`crawler`、`browser`）自动分类。它的短板在于免费版只保留最近 24 小时请求数据，没法做两周以上的留存查询、页面交叉分析或定时邮件周报。

切去 Cloudflare 同样走不通：正式站无法迁移 DNS，Netlify 官方也不建议在前面硬套一层 Cloudflare 代理，双层 CDN 容易影响 Let's Encrypt 证书自动续期。而且就算是我自己域名挂在 Cloudflare 下的 `flowingdocs.com`，**Cloudflare AI Crawl Control 的 Metrics 免费版**同样只有 24 小时窗口。直接在 Netlify 自带的 Edge Functions 里做一层 UA 匹配更省事，Docusaurus 博客和 Next.js 文档站还能共用同一份代码。

日志接收端我主要看两点：两个文档仓都是公开仓库，不想为了记爬虫日志专门维护数据库、再往构建环境塞写库私钥；同时需要直接写 SQL 拉交叉表和每周邮件订阅。**PostHog 免费版**符合这两点：它的 `phc_` Project API Key 本身就是公开只写权限，和网页源码里的 GA4 Measurement ID 同一级别，只能写入事件，查不到历史数据也改不了项目配置；就算极端情况下被人刷请求，免费版在每月 100 万事件处会自动封顶，不会产生超额账单。

翻 PostHog 文档时注意区分两个容易混淆的入口：官方向导里的 `@posthog/wizard ai-observability` 监控的是自家后端调大模型耗了多少 Token，前端 `posthog-js` 又抓不到不跑脚本的爬虫。不需要装任何 SDK，直接从边缘函数往 `/i/v0/e/` 发自定义 `$http_log` 事件即可。

## 分流逻辑与代码实现

无需改动 `netlify.toml`，直接在仓库里新建 `netlify/edge-functions/ai-crawler-monitor.mjs` 就能生效。请求的分流与上报路径如下：

![请求在 Netlify Edge 的分流与旁路上报](./images/ai-crawler-edge-architecture-zh.png)

<p className="article-banner-caption">静态资源在路由层跳过，普通读者访问在首行放行；只有命中规则的请求会在透传源站响应的同时，通过 <code>waitUntil</code> 异步发一条脱敏日志。</p>

路由配置 `config.excludedPath` 排除了 `.js`、`.css`、图片、字体和 `/_next/*`，避免页面加载子资源时白白消耗边缘函数调用次数；同时保留 `.txt`、`.md` 和 `.xml`，确保 `/llms.txt`、Markdown 路由和 `sitemap.xml` 的抓取都能记下来。不要给这个函数开启 `cache: 'manual'`，否则命中边缘缓存的请求不会再触发计数。

进入函数后，未命中爬虫规则的浏览器请求在第一行直接 `return`，不往 PostHog 发任何数据。命中规则的请求会先执行 `await context.next()` 原样透传源站响应（不做针对爬虫的内容改写），同时把 PostHog 上报放进 `context.waitUntil()` 并设 3 秒超时在后台发出。

关于实际采集与丢弃的字段边界：

- **实际写入**：`$raw_user_agent`（截断至 512 字符）、`$host`、`$pathname`、`$current_url`（无参数）、`status_code`、`method`，以及 `bot_name`、`bot_vendor`、`bot_category`；同时校验 `phc_` 前缀，防止误填 `phx_` 个人管理密钥。
- **主动丢弃**：URL 的 `?query` 参数与 `#hash` 锚点，且不读取 `Cookie` 或 `Authorization` 头；客户端 IP 则需要另外在 PostHog 项目设置中开启关闭开关，单靠函数代码本身无法阻止 PostHog 读取请求出口 IP。

为了在看板里把“检索和实时抓页”与“批量抓取”尽量分开，我把 37 条规则分成了四组：

- **`ai_search`（AI 搜索索引）**：如 `OAI-SearchBot`、`Claude-SearchBot`、`PerplexityBot`、`GrokBot`、`Kimi-SearchBot` 等；
- **`ai_user_fetch`（用户提问触发的实时抓页与编程 Agent）**：如 `ChatGPT-User`、`Claude-User`、`Claude-Code`、`Gemini-Deep-Research`、`Meta-ExternalFetcher` 等；
- **`ai_training`（模型训练与通用 AI 抓取）**：如 `GPTBot`、`ClaudeBot`、`GoogleOther`、`DeepSeekBot`、`Bytespider`、`Meta-ExternalAgent` 等；
- **`search_engine`（传统搜索基线）**：如 `Googlebot`、`Bingbot`，不少联网回答底层仍依赖传统搜索索引，留作基线对照。

其中有三条分类边界需要说明：`Google-CloudVertexBot` 在代码里暂归 `ai_search`，但按 [Google 官方说明](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers) 它只在站主请求构建 Vertex AI Agent 时抓取，不影响 Google Search，更偏按需 Agent 抓取；`GoogleOther` 官方定义为通用产品抓取与研发分析，归入 `ai_training` 属于启发式划分，不一定全是模型训练；`Google-Extended` 和 `Applebot-Extended` 只是 `robots.txt` 控制标识，本身不会作为真实 HTTP `User-Agent` 发起请求，留在规则里仅作兜底。

核心处理函数不到四十行：

```javascript
export default async function aiCrawlerMonitor(request, context) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return;

  const ua = (request.headers.get('user-agent') || '').slice(0, 512);
  const bot = BOT_RULES.find((rule) => rule.re.test(ua));
  if (!bot) return; // 普通读者直通跳过

  const apiKey = globalThis.Netlify?.env?.get('POSTHOG_KEY')?.trim();
  if (!apiKey || !apiKey.startsWith('phc_')) return;

  const response = await context.next();
  const url = new URL(request.url);

  const ingestPromise = fetch(`${resolvePosthogHost()}/i/v0/e/`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(3000),
    body: JSON.stringify({
      api_key: apiKey,
      event: '$http_log',
      distinct_id: `http_log_${bot.name.toLowerCase()}`,
      properties: {
        $process_person_profile: false,
        $raw_user_agent: ua,
        $current_url: `${url.origin}${url.pathname}`, // 剥离 query 与 hash
        $host: url.hostname,
        $pathname: url.pathname,
        status_code: response.status,
        method: request.method,
        bot_name: bot.name,
        bot_vendor: bot.vendor,
        bot_category: bot.category,
      },
    }),
  }).catch(() => {});

  context.waitUntil?.(ingestPromise);
  return response;
}
```

需要直接复制到项目里用时，可以展开下方包含 37 条规则与域名白名单校验的完整文件。本站线上运行版本见仓库里的 [`ai-crawler-monitor.mjs`](https://github.com/heywalter/FlowingDocs/blob/main/netlify/edge-functions/ai-crawler-monitor.mjs)，下方完整版额外保留了 Next.js 静态导出站常用的 `/__next.*` 与 `/og/*` 排除项：

<details>
<summary>展开查看完整可复制代码：netlify/edge-functions/ai-crawler-monitor.mjs</summary>

```javascript
const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';
const ALLOWED_POSTHOG_HOSTS = new Set([
  'https://us.i.posthog.com',
  'https://eu.i.posthog.com',
]);

const MAX_UA_LENGTH = 512;
const INGEST_TIMEOUT_MS = 3000;

const BOT_RULES = [
  // 1. AI search indexing crawlers
  { name: 'OAI-SearchBot', vendor: 'OpenAI', category: 'ai_search', re: /OAI-SearchBot/i },
  { name: 'Claude-SearchBot', vendor: 'Anthropic', category: 'ai_search', re: /Claude-SearchBot/i },
  { name: 'PerplexityBot', vendor: 'Perplexity', category: 'ai_search', re: /PerplexityBot/i },
  { name: 'Google-CloudVertexBot', vendor: 'Google', category: 'ai_search', re: /Google-CloudVertexBot/i },
  { name: 'GrokBot', vendor: 'xAI', category: 'ai_search', re: /xAI-Bot|GrokBot|Grok-DeepSearch/i },
  { name: 'Kimi-SearchBot', vendor: 'Moonshot', category: 'ai_search', re: /Kimi-SearchBot/i },
  { name: 'DuckAssistBot', vendor: 'DuckDuckGo', category: 'ai_search', re: /DuckAssistBot/i },
  { name: 'YouBot', vendor: 'You.com', category: 'ai_search', re: /YouBot/i },
  { name: 'ExaBot', vendor: 'Exa', category: 'ai_search', re: /ExaBot|ExaSearchBot/i },

  // 2. AI real-time user-triggered fetchers & coding agents
  { name: 'ChatGPT-User', vendor: 'OpenAI', category: 'ai_user_fetch', re: /ChatGPT-User/i },
  { name: 'Claude-User', vendor: 'Anthropic', category: 'ai_user_fetch', re: /Claude-User/i },
  { name: 'Claude-Code', vendor: 'Anthropic', category: 'ai_user_fetch', re: /Claude-Code/i },
  { name: 'Perplexity-User', vendor: 'Perplexity', category: 'ai_user_fetch', re: /Perplexity-User/i },
  { name: 'Gemini-Deep-Research', vendor: 'Google', category: 'ai_user_fetch', re: /Gemini-Deep-Research/i },
  { name: 'GrokAgent', vendor: 'xAI', category: 'ai_user_fetch', re: /GrokAgent/i },
  { name: 'MistralAI-User', vendor: 'Mistral', category: 'ai_user_fetch', re: /MistralAI-User/i },
  { name: 'Meta-ExternalFetcher', vendor: 'Meta', category: 'ai_user_fetch', re: /Meta-ExternalFetcher/i },
  { name: 'FirecrawlAgent', vendor: 'Firecrawl', category: 'ai_user_fetch', re: /FirecrawlAgent/i },

  // 3. AI training & general AI crawlers
  { name: 'GPTBot', vendor: 'OpenAI', category: 'ai_training', re: /GPTBot/i },
  { name: 'ClaudeBot', vendor: 'Anthropic', category: 'ai_training', re: /ClaudeBot|Claude-Web/i },
  { name: 'Google-Extended', vendor: 'Google', category: 'ai_training', re: /Google-Extended/i },
  { name: 'GoogleOther', vendor: 'Google', category: 'ai_training', re: /GoogleOther/i },
  { name: 'Applebot-Extended', vendor: 'Apple', category: 'ai_training', re: /Applebot-Extended/i },
  { name: 'DeepSeekBot', vendor: 'DeepSeek', category: 'ai_training', re: /DeepSeekBot/i },
  { name: 'KimiBot', vendor: 'Moonshot', category: 'ai_training', re: /KimiBot/i },
  { name: 'MiniMaxBot', vendor: 'MiniMax', category: 'ai_training', re: /MiniMaxBot/i },
  { name: 'QwenBot', vendor: 'Alibaba', category: 'ai_training', re: /QwenBot|TongyiBot/i },
  { name: 'Bytespider', vendor: 'ByteDance', category: 'ai_training', re: /Bytespider|DoubaoBot/i },
  { name: 'Meta-ExternalAgent', vendor: 'Meta', category: 'ai_training', re: /Meta-ExternalAgent/i },
  { name: 'Amazonbot', vendor: 'Amazon', category: 'ai_training', re: /Amazonbot/i },
  { name: 'CohereBot', vendor: 'Cohere', category: 'ai_training', re: /cohere-ai|cohere-training-data-crawler/i },
  { name: 'CCBot', vendor: 'CommonCrawl', category: 'ai_training', re: /CCBot/i },

  // 4. Traditional search crawlers (baseline control group)
  { name: 'Googlebot', vendor: 'Google', category: 'search_engine', re: /Googlebot/i },
  { name: 'Bingbot', vendor: 'Microsoft', category: 'search_engine', re: /bingbot/i },
  { name: 'Applebot', vendor: 'Apple', category: 'search_engine', re: /Applebot/i },
  { name: 'Baiduspider', vendor: 'Baidu', category: 'search_engine', re: /Baiduspider/i },
  { name: 'Sogou', vendor: 'Sogou', category: 'search_engine', re: /Sogou/i },
];

function getEnv(name) {
  return globalThis.Netlify?.env?.get(name);
}

function resolvePosthogHost() {
  const rawHost = (getEnv('POSTHOG_HOST') || DEFAULT_POSTHOG_HOST).trim().replace(/\/+$/, '');
  return ALLOWED_POSTHOG_HOSTS.has(rawHost) ? rawHost : DEFAULT_POSTHOG_HOST;
}

export default async function aiCrawlerMonitor(request, context) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return;

  const ua = (request.headers.get('user-agent') || '').slice(0, MAX_UA_LENGTH);
  const bot = BOT_RULES.find((rule) => rule.re.test(ua));
  if (!bot) return;

  const apiKey = getEnv('POSTHOG_KEY')?.trim();
  if (!apiKey || !apiKey.startsWith('phc_')) return;

  const response = await context.next();

  try {
    const posthogHost = resolvePosthogHost();
    const url = new URL(request.url);
    const cleanUrl = `${url.origin}${url.pathname}`;

    const payload = {
      api_key: apiKey,
      event: '$http_log',
      distinct_id: `http_log_${bot.name.toLowerCase()}`,
      timestamp: new Date().toISOString(),
      properties: {
        $process_person_profile: false,
        $raw_user_agent: ua,
        $current_url: cleanUrl,
        $host: url.hostname,
        $pathname: url.pathname,
        status_code: response.status,
        method: request.method,
        bot_name: bot.name,
        bot_vendor: bot.vendor,
        bot_category: bot.category,
      },
    };

    const ingestPromise = fetch(`${posthogHost}/i/v0/e/`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(INGEST_TIMEOUT_MS),
    }).catch(() => {});

    if (typeof context.waitUntil === 'function') {
      context.waitUntil(ingestPromise);
    }
  } catch {
    // Monitoring failures must never affect site responses.
  }

  return response;
}

export const config = {
  path: '/*',
  // Includes optional Next.js static-export exclusions (/__next.*, /og/*) alongside Docusaurus paths
  excludedPath: [
    '/assets/*', '/en/assets/*', '/img/*', '/en/img/*', '/blog-images/*', '/svg/*',
    '/_next/*', '/__next.*', '/images/*', '/og/*', '/api/*',
    '/*.css', '/*.js', '/*.mjs', '/*.map', '/*.png', '/*.jpg', '/*.jpeg',
    '/*.webp', '/*.gif', '/*.svg', '/*.ico', '/*.woff', '/*.woff2', '/*.ttf',
    '/*.mp4', '/*.webm', '/*.zip',
  ],
};
```

</details>

## 部署配置与上线踩到的两个坑

代码合入前后，需要在 Netlify 和 PostHog 后台各配一项设置：

1. **在 Netlify 填入 `POSTHOG_KEY`**：把项目的 `phc_` Key 配进环境变量（欧盟区项目额外加一条 `POSTHOG_HOST=https://eu.i.posthog.com`）。勾上 `Contains secret values` 做掩码隐藏时，Netlify 表单会切换成按环境分别填写，记得把 `Production` 和 `Deploy Previews` 两个框都填上。按 [Netlify Edge Functions 环境变量文档](https://docs.netlify.com/build/edge-functions/environment-variables/)，变量值会在部署时固化，后续若想停用采集，删除或修改 `POSTHOG_KEY` 后需要触发一次**新部署**（无需改代码）才会生效。
2. **在 PostHog 关闭客户端 IP 记录**：从服务端调接口上报时，PostHog 默认会把发请求的客户端地址（即 Netlify 边缘节点的出口 IP）记进 `$ip` 字段。去 `Settings → Project → IP data capture configuration` 打开 **Discard client IP data**，入库事件就不再保存 IP。

从 `flowingdocs.com` 灰度到第二个 Next.js 文档站时，在构建和预览环节撞上了两个容易忽略的问题。

一个是 `config.method` 不接受 `HEAD`。第一版我在 `config` 里写了 `method: ['GET', 'HEAD']`，本机旧版打包器没报错，推到线上构建却挂在边缘函数打包阶段，因为远端 manifest 校验只接受 `GET`、`POST`、`PUT`、`PATCH`、`DELETE`、`OPTIONS` 六个值；删掉 `config.method`、改在函数首行判断 `request.method` 就通过了。

另一个出在外部 Fork PR 的预览环境。同仓库分支提 PR 时，Deploy Preview 马上就能收到上报；但另一个采用 Fork 工作流的公开仓库提 PR 时，预览环境一直没数据。查下来是 Netlify 的 `Untrusted Deploys` 策略：目前新项目的默认策略是 **Require approval**（需要人工批准才构建），只有像我们当时那样设成 **Build without sensitive variables** 的项目，才会自动构建并跳过通过名称/值启发式或 `Contains secret values` 标记为敏感的变量。合入主仓 `main` 正式部署后数据立刻就进来了。

:::tip

**上线后可以用 `curl` 正反各测一条**：发一条带 `?secret_check=1` 的模拟 `OAI-SearchBot/1.0` 请求，确认 PostHog `Activity` 里的记录已剥离参数且没有 `$ip`；再发一条普通 Chrome 请求和一条图片请求（如 `/img/favicon.ico`），确认这两条不会出现在 `Activity` 里，分流就算跑通了。

:::

## 在 PostHog 搭看板与邮件周报

PostHog 免费版限 1 个 Project，但不限制域名数，两个站共用同一个 `POSTHOG_KEY`，各自建看板按 `$host` 过滤即可。由于 `$http_log` 不是浏览器 `$pageview`，`Web Analytics` 的人类访问总览仍会显示 `0`；不过 PostHog 现在也提供独立的 **Web Analytics → Bots** 标签页，可直接读取带 `$raw_user_agent` 的 `$http_log` 事件并配合 `$virt_*` 虚拟属性做识别分类，不想自己维护全套规则时可以对照查看。如果已经在 `Activity` 看到新事件、切回自定义 `Dashboard` 却还是空的，点一下右上角的 **Refresh** 刷新缓存即可。

普通柱状图只能分开看厂商汇总或热门路径。日常排查最实用的是用 **SQL（HogQL）** 建一张“厂商 × 抓取页面”的交叉明细表（`+ Add → New insight → SQL`）：

```sql
SELECT
  properties.bot_vendor AS vendor,
  properties.bot_name AS bot,
  properties.bot_category AS category,
  properties['$pathname'] AS page,
  count() AS hits,
  max(timestamp) AS last_seen
FROM events
WHERE event = '$http_log'
  AND properties['$host'] = 'flowingdocs.com' -- 改成 LIKE '%flowingdocs%' 可同时看 PR 预览域名
  AND timestamp >= now() - INTERVAL 14 DAY
GROUP BY vendor, bot, category, page
ORDER BY hits DESC, last_seen DESC
LIMIT 50
```

把它置顶放在看板最上方，哪家爬虫最近读了哪篇文档一眼就能对上（若只想排除传统搜索基线、单看 AI 爬虫，再加一行 `AND properties.bot_category != 'search_engine'`）：

![PostHog 看板顶部实景：爬虫厂商与抓取页面明细表，顶栏包含 Subscribe 订阅与 Refresh 缓存刷新](./images/posthog-vendor-pages-table.png)

<p className="article-banner-caption">早期截图里表格标题仍沿用了 <code>AI Vendor × Crawled Pages</code>，但实际查询未排除 <code>Bingbot</code> 等传统搜索基线；顶栏的 Subscribe 可配置每周邮件快照。</p>

明细表下方再放四张拆开的卡片，覆盖趋势、域名拆分与异常路径：

![FlowingDocs PostHog 看板下半部分实景：AI 搜索与实时抓取页、按厂商分布、正式与预览域名拆分、4xx/5xx 报错路径](./images/posthog-dashboard-overview.png)

<p className="article-banner-caption">左上把搜索与实时抓页从批量抓取里拆出，右下角的 4xx/5xx 报错卡片上线当天就抓出了一条失效标签路径。</p>

- **`AI Search & Live Fetch Pages`**：只过滤 `ai_search` 和 `ai_user_fetch` 两类请求，排除批量抓取干扰，专门盯 `/llms.txt` 和核心文档有没有被读到。
- **`Crawlers by AI Vendor`（按 `bot_vendor` 统计）**：截图中这张卡片标题虽然写了 `AI Vendor`，实际未过滤 `search_engine`（Microsoft 12 次与 Amazon 6 次计入了全体 28 次访问，正好对应左下角 Host 卡片的 23 + 5）；实际复用时建议要么改名为 `Crawlers by Vendor`，要么加上 `bot_category IN ('ai_search', 'ai_user_fetch', 'ai_training')`。
- **`Crawls by Host (Prod vs Preview)`**：按 `$host` 拆分正式域名与 Netlify Deploy Preview，方便排查测试流量是否混进了主看板。
- **`Crawler Error Paths (4xx / 5xx)`**：过滤 `status_code >= 400`。健康时为空，爬虫撞上死链就会立刻露出来，比如截图右下角当天抓出的 `/blog/tags/user-experience/` 404 路径，顺手就能补上重定向。

配好卡片后点顶栏的 **Subscribe**，设一条每周一定时发送的邮件订阅，两个站的看板可分别填不同维护者的邮箱。发送时间按 PostHog 项目时区计算，默认 `UTC`，需要按北京时间早上收信可在项目设置里切到 `Asia/Shanghai`。

## 看板之外：为什么“抓得到”不等于“AI 搜得到”

除了基于 `User-Agent` 的规则无法识别伪装成普通 Chrome 请求头的采集器之外，两个站跑下来最明显的限制是：**爬虫能抓到，不代表 AI 问答就能搜到。**

新产品文档站排查时就遇到过两种典型情况：一是站内 HTML、`/llms.txt` 和 `robots.txt` 全都正常返回 `200`，但因为新域名在传统搜索引擎里还没建立收录和外部链接，AI 联网问答在检索阶段根本捞不到站点；二是在另一个多周观察窗口里，我们下游测多引擎问答发现 Anthropic 某模型在产品细节题上总是答偏，回头看同一产品文档站的看板时发现，它的训练爬虫 `ClaudeBot` 来探过几十次 `robots.txt` 和 `sitemap.xml`，而同一统计窗口内负责联网搜索索引的 `Claude-SearchBot` 事件数是 `0`（注：这组数据来自第二个 Next.js 产品文档站的多周观测，并非上方 `flowingdocs.com` 首日截图里的 Anthropic 1 次），排查方向很快就缩窄到了该引擎的搜索索引覆盖。

![排查“AI 搜不到文档”的三层顺序](./images/ai-crawler-geo-closed-loop-zh.png)

<p className="article-banner-caption">遇到“AI 搜不到文档”时的排查顺序：先看边缘看板确认路通不通，再查搜索收录，最后抽检问答引用质量。</p>

确认站点没有拦截和 404 死链之后，接下来的精力就要放到搜索收录与问答验证上：先在 Google Search Console 和 Bing Webmaster Tools 提交 Sitemap，针对 Bing 及参与协议的搜索引擎开启 IndexNow，顺带看一眼 Bing 免费的 **AI Performance** 引用报表，并在 GitHub README 和技术社区补齐首批外部链接；等收录跑通，再定期拿 30–50 个真实产品问题在各家问答引擎里做抽检，核对回答有没有引对文档页。关于机器可读文档交付与站点托管的更多细节，可以参考本站的[搜索、SEO 与面向 AI 的交付](/docs/publishing/search-and-ai/)与[托管、内网部署与访问控制](/docs/publishing/access-and-hosting/)。

以前维护[静态博客和文档站](/blog/building-a-docusaurus-blog/)，发版后看一眼构建绿灯、盯一下搜索收录基本就够了。这套看板只回答爬虫请求有没有到达和报没报错，不回答站点是否被收录或被引用；但在托管平台与 DNS 权限受限时，用一个小而边界清楚的边缘函数把这层数据补齐，后面排查收录和改写文档就不必只靠猜了。

至于拿到爬虫日志之后怎么接着验证收录与引用效果，后面打算再单独整理一篇，记录用真实产品问题做多引擎抽检、再对照真实爬取数据排查优化的实践。
