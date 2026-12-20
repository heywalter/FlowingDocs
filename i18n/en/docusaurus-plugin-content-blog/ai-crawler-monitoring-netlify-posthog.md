---
slug: ai-crawler-monitoring-netlify-posthog
title: "Tracking AI Crawlers on Netlify Without Moving DNS: One Edge Function + PostHog"
homepage_title: "Track AI Crawlers on Netlify Without Moving DNS"
homepage_description: "GA4 misses AI crawlers, and migrating off Netlify or changing IT-managed DNS is rarely practical. How one Netlify Edge Function and PostHog's free tier make bot traffic visible."
description: "Monitor AI crawlers and get weekly digests on non-Enterprise Netlify sites without moving DNS, using one Edge Function and PostHog $http_log: logs matched UA, path, and status while omitting cookies, auth headers, query strings, and IPs (with Discard client IP data enabled)."
authors: [Walter]
date: 2026-12-20
image: /blog-images/ai-crawler-monitoring-netlify-posthog-en.png
tags: [GEO, AI, Netlify, PostHog, Documentation Engineering, Developer Tools]
---

Not long ago, people started telling us that ChatGPT and Perplexity couldn't find our product documentation. Our `robots.txt`, `sitemap.xml`, and `/llms.txt` all returned `200`, and pages were already pre-rendered to full HTML, yet opening Google Analytics 4 (GA4) showed nothing beyond ordinary browser visits. Search and Q&A crawlers fetch raw text without running browser scripts like `gtag.js`, and GA4 filters recognized public bots server-side anyway.

Before rewriting pages or putting effort into GEO (Generative Engine Optimization), I wanted to check a few basic server-side facts first: which AI crawlers were visiting the site, which routes they read, and whether any requests hit 403 or 404.

Because our production docs run on a non-Enterprise Netlify plan with DNS managed centrally by IT, migrating hosting or changing nameservers wasn't practical. Instead, we left hosting and DNS untouched, added a single-file Netlify Edge Function to the repository, and sent matched crawler visits asynchronously to PostHog's free tier as `$http_log` events. I ran it on this blog (`flowingdocs.com`) for a few days first, confirmed regular reader traffic stayed untouched, and then copied the same file into our static Next.js product documentation site.

<!--truncate-->

## Why Netlify Edge + PostHog instead of built-in logs

Seeing crawler requests requires logging at the CDN or edge layer. Netlify does include built-in observability options: raw Log Drains require an Enterprise plan, while **Netlify Observability** is available on Free plans and supports `User-Agent` filtering plus `Netlify-Agent-Category` classification (`ai-agent`, `crawler`, `browser`, etc.). The catch is that Free plans retain only 24 hours of request data, with no multi-week history, page cross-tables, or scheduled email digests.

Switching to Cloudflare wasn't workable either: production DNS couldn't be moved, and Netlify advises against stacking Cloudflare's proxy in front of its CDN because dual CDNs often interfere with Let's Encrypt certificate renewals. Even on `flowingdocs.com` (whose DNS routes through Cloudflare), **Cloudflare AI Crawl Control's Metrics tab on the Free plan** is capped at 24 hours. Matching User-Agents directly inside Netlify Edge Functions turned out to be simpler and let our Docusaurus blog and Next.js docs share one file.

On the receiving end, two constraints stood out: both documentation repositories are public, so we didn't want to maintain a separate database or keep a database write secret in CI, and we wanted SQL cross-tables plus scheduled weekly email digests. **PostHog's free tier** met both. Its `phc_` Project API Key is public and write-only by design, with the same exposure model as a GA4 Measurement ID in page source: it can ingest events, cannot read historical data or change settings, and hard-caps at 1 million events per month without overage charges.

Two PostHog features are easy to mix up when reading the docs: `@posthog/wizard ai-observability` tracks your own backend's outgoing LLM token usage, while browser `posthog-js` misses non-JS crawlers. No SDK is needed here; posting custom `$http_log` events directly from the edge function to `/i/v0/e/` is enough.

## Request routing and single-file implementation

No `netlify.toml` changes are required; adding `netlify/edge-functions/ai-crawler-monitor.mjs` to the repository registers the handler automatically:

![Request routing and async logging at Netlify Edge](./images/ai-crawler-edge-architecture-en.png)

<p className="article-banner-caption">Static assets skip the route and regular browsers exit on line 1; only matched crawler requests trigger an asynchronous, sanitized log via <code>waitUntil</code> alongside the unmodified origin response.</p>

In `config.excludedPath`, we exclude `.js`, `.css`, images, fonts, and `/_next/*` so asset loads don't burn edge invocations, while keeping `.txt`, `.md`, and `.xml` open so `/llms.txt`, Markdown routes, and `sitemap.xml` fetches are counted. Leave `cache: 'manual'` disabled on this function so edge cache hits don't skip logging.

Inside the handler, browsers that miss the opening User-Agent check `return` immediately without sending anything to PostHog. Matched requests run `await context.next()` to pass through the unmodified origin response (no crawler-specific content swapping), while the PostHog request fires in the background via `context.waitUntil()` with a 3-second timeout.

Here is the exact field boundary:

- **Logged**: `$raw_user_agent` (truncated to 512 chars), `$host`, `$pathname`, `$current_url` (no query/hash), `status_code`, `method`, plus `bot_name`, `bot_vendor`, and `bot_category`; the handler also checks the `phc_` prefix to avoid accidentally pasting a `phx_` personal admin key.
- **Omitted**: `?query` parameters, `#hash` fragments, `Cookie`, and `Authorization` headers. Client IP omission depends on PostHog's project setting (`Discard client IP data`), since the edge function alone cannot stop PostHog from recording the caller's egress IP.

To separate live search and Q&A fetches from bulk crawls, the 37 rules fall into four groups:

- **`ai_search` (AI search indexers)**: `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `GrokBot`, `Kimi-SearchBot`, etc.
- **`ai_user_fetch` (user-triggered live fetchers and coding agents)**: `ChatGPT-User`, `Claude-User`, `Claude-Code`, `Gemini-Deep-Research`, `Meta-ExternalFetcher`, etc.
- **`ai_training` (model training and general AI crawlers)**: `GPTBot`, `ClaudeBot`, `GoogleOther`, `DeepSeekBot`, `Bytespider`, `Meta-ExternalAgent`, etc.
- **`search_engine` (traditional search baseline)**: `Googlebot`, `Bingbot`, etc., which still underpin retrieval for several AI assistants.

Three classification caveats are worth calling out: `Google-CloudVertexBot` sits under `ai_search` in our current file, though [Google's documentation](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers) describes it as site-owner-requested crawling for Vertex AI Agents (no effect on Google Search), making it closer to an on-demand agent fetch; `GoogleOther` covers generic product crawls and analysis, so tagging it `ai_training` is heuristic rather than guaranteed training traffic; and `Google-Extended` and `Applebot-Extended` are `robots.txt` control tokens rather than active HTTP User-Agents, kept here only as fallbacks.

The core handler is under forty lines:

```javascript
export default async function aiCrawlerMonitor(request, context) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return;

  const ua = (request.headers.get('user-agent') || '').slice(0, 512);
  const bot = BOT_RULES.find((rule) => rule.re.test(ua));
  if (!bot) return; // Fast-path bypass for human readers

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
        $current_url: `${url.origin}${url.pathname}`, // Strip query & hash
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

Expand the block below for the complete drop-in file with all 37 crawler rules and host allowlist checks. The live version running on this site is in [`ai-crawler-monitor.mjs`](https://github.com/heywalter/FlowingDocs/blob/main/netlify/edge-functions/ai-crawler-monitor.mjs); the full snippet below also retains `/__next.*` and `/og/*` exclusions common on static Next.js exports:

<details>
<summary>View complete copy-pasteable file: netlify/edge-functions/ai-crawler-monitor.mjs</summary>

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

## Configuration and two rollout snags

Before or right after merging, configure one setting each in Netlify and PostHog:

1. **Add `POSTHOG_KEY` in Netlify**: Save your project's `phc_` key as an environment variable (EU projects should also set `POSTHOG_HOST=https://eu.i.posthog.com`). When checking `Contains secret values` to mask it in the UI and build logs, Netlify switches the form to per-context inputs, so fill in both `Production` and `Deploy Previews`. Per [Netlify's Edge Functions environment variables docs](https://docs.netlify.com/build/edge-functions/environment-variables/), changes are locked in at deploy time, so pausing collection requires deleting or changing `POSTHOG_KEY` and triggering a **new deploy** (no code edits needed).
2. **Disable client IP storage in PostHog**: On server-side ingestion, PostHog records the caller's IP address (here, Netlify's edge node egress IP) into `$ip` by default. Open `Settings → Project → IP data capture configuration` and enable **Discard client IP data** so ingested events no longer store an IP field.

Rolling this out from `flowingdocs.com` to our second Next.js docs site also turned up two build and preview quirks.

One was `config.method` rejecting `HEAD`. My initial draft listed `method: ['GET', 'HEAD']` in `config`, which passed an older local bundler and then failed Netlify's remote build because edge manifest validation only accepts `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, and `OPTIONS`. Removing `config.method` and checking `request.method` on line 1 of the handler resolved it.

The other appeared on external fork PR previews. Same-repo branch PRs sent Deploy Preview events right away, whereas fork-based PRs on our public Next.js repository reported nothing. That came down to Netlify's `Untrusted Deploys` policy: the current default is **Require approval** (manual review before building), and only projects set to **Build without sensitive variables** build automatically while withholding variables detected via name/value heuristics or marked with `Contains secret values`. Once merged into `main`, production events arrived right away.

:::tip

**Verify both paths with `curl` after launch**: Send a simulated `OAI-SearchBot/1.0` request carrying `?secret_check=1` and check PostHog `Activity` to confirm query stripping and no `$ip` field; then send a normal Chrome request and an image request (such as `/img/favicon.ico`) and confirm neither appears in `Activity`.

:::

## Setting up the PostHog dashboard and weekly digest

PostHog's free tier limits you to one Project while supporting unlimited domains, so both sites share one `POSTHOG_KEY` and filter their boards by `$host`. Because `$http_log` is not a browser `$pageview`, **Web Analytics**'s human overview stays at `0`. PostHog now also offers a dedicated **Web Analytics → Bots** tab that reads `$http_log` events carrying `$raw_user_agent` and exposes `$virt_*` virtual properties, so you can cross-check against PostHog's built-in classification if you don't want to maintain every rule mapping yourself. If **Activity** lists new events while a custom **Dashboard** still appears blank, click **Refresh** in the top-right corner.

Standard bar charts only show either vendors or routes separately. For routine checks, the most useful insight is a **SQL (HogQL)** cross-table (`+ Add → New insight → SQL`) pairing vendors against exact page paths:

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
  AND properties['$host'] = 'flowingdocs.com' -- Change to LIKE '%flowingdocs%' to include PR Deploy Previews
  AND timestamp >= now() - INTERVAL 14 DAY
GROUP BY vendor, bot, category, page
ORDER BY hits DESC, last_seen DESC
LIMIT 50
```

Pinned to the top of the dashboard, it shows which bot read which page at a glance (add `AND properties.bot_category != 'search_engine'` if you want to exclude traditional search baselines):

![Top of the FlowingDocs PostHog dashboard showing the bot vendor × crawled pages SQL table, Subscribe badge, and Refresh controls](./images/posthog-vendor-pages-table.png)

<p className="article-banner-caption">The earlier screenshot title still reads <code>AI Vendor × Crawled Pages</code> even though the query did not filter out <code>Bingbot</code>; Subscribe in the top toolbar sends weekly email snapshots.</p>

Below that table, four focused cards cover traffic breakdown, host isolation, and broken links:

![Lower grid of the FlowingDocs PostHog dashboard showing AI Search & Live Fetch Pages, Crawlers by AI Vendor, Host split, and 4xx/5xx error paths](./images/posthog-dashboard-overview.png)

<p className="article-banner-caption">The top-left card separates live search and user fetches from bulk scrapes, while the bottom-right 4xx/5xx card caught a broken tag URL on day one.</p>

- **`AI Search & Live Fetch Pages`**: Filters to `ai_search` and `ai_user_fetch` so bulk crawls don't drown out `/llms.txt` and core guide reads.
- **`Crawlers by AI Vendor` (grouped by `bot_vendor`)**: Although the screenshot title says `AI Vendor`, the card did not filter out `search_engine` rows (Microsoft's 12 and Amazon's 6 sum with the rest to 28, matching the Host card's 23 + 5). When recreating it, either rename it `Crawlers by Vendor` or filter `bot_category IN ('ai_search', 'ai_user_fetch', 'ai_training')`.
- **`Crawls by Host (Prod vs Preview)`**: Splits production traffic from Netlify Deploy Previews so PR test hits don't skew primary counts.
- **`Crawler Error Paths (4xx / 5xx)`**: Filters `status_code >= 400`. Healthy sites stay empty, while dead links surface right away, such as `/blog/tags/user-experience/` returning 404 in the bottom-right card above.

Once the cards are saved, **Subscribe** in the top toolbar sets up a scheduled Monday email digest for each site's maintainer. Delivery times follow PostHog's Project Timezone, which defaults to `UTC` unless changed in Project Settings.

## Beyond crawl logs: why crawlable doesn't mean cited

Aside from User-Agent rules not catching scrapers that spoof generic Chrome headers, the clearest limit across both sites is that **being crawlable does not guarantee AI answers will find you**.

Two cases stood out while checking our newer product docs site. First, HTML pages, `/llms.txt`, and `robots.txt` all returned `200`, yet web-connected assistants still missed the site because a young domain with weak traditional search indexing and sparse backlinks never enters initial search results. Conversely, across a multi-week window on that same Next.js product docs site, downstream Q&A tests showed one Anthropic model missing technical details; checking its PostHog board showed `ClaudeBot` had requested `robots.txt` and `sitemap.xml` dozens of times while `Claude-SearchBot` had `0` events in that same observation window (note: that count comes from our second Next.js docs site rather than the `flowingdocs.com` launch-day screenshot above, where Anthropic had `1` hit), pointing the investigation directly at search-index coverage.

![Three layers to check when AI search misses your docs](./images/ai-crawler-geo-closed-loop-en.png)

<p className="article-banner-caption">Diagnostic order when AI search misses your docs: check edge crawl logs first, verify search indexing next, then test answer citations.</p>

Once edge logs confirm bots aren't hitting blocks or 404s, effort shifts to search indexing and answer checks: submit sitemaps in Google Search Console and Bing Webmaster Tools, then enable IndexNow for Bing and participating search engines, check Bing's free **AI Performance** citation report, add initial external links from GitHub READMEs and developer communities, and periodically test 30–50 real product questions across AI engines to verify cited pages. For more on machine-readable documentation outputs and hosting setups, see [Search, SEO, and AI-readable delivery](/en/docs/publishing/search-and-ai/) and [Hosting and access control](/en/docs/publishing/access-and-hosting/).

Maintaining [static blogs and documentation sites](/en/blog/building-a-docusaurus-blog/) used to stop at a green build and healthy search indexing. This dashboard only answers whether crawler requests arrived and returned errors, not whether pages are indexed or cited. Still, when hosting and DNS rules keep you on Netlify, adding one small, clearly bounded Edge Function fills that visibility gap without replatforming.

As for what comes after crawl logs (verifying indexing and citation accuracy), I plan to follow up with a separate note on benchmarking real product questions across AI engines and cross-checking the results against live crawler data.
