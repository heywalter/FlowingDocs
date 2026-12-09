---
slug: rag-content-governance
title: "Everyone Said AI Would Kill Docs. Instead, RAG Knowledge Bases Stall on Content Governance"
homepage_title: "AI Didn't Kill Docs: RAG Stalls on Content Governance"
homepage_description: "Retrieval keeps getting better, yet whether a RAG knowledge base stays trustworthy still comes down to governed, maintained source content."
description: "Many teams assumed AI chat would make documentation obsolete. Once a RAG knowledge base runs for a few months, source content governance turns out to be the real bottleneck."
authors: [Walter]
date: 2026-12-09
image: /blog-images/rag-content-governance-en.png
tags: [Technical Writing, RAG, AI, Documentation Workflow, Documentation Engineering, Docs-as-Code]
---

Since large language models went mainstream, a common prediction has made the rounds: users will just ask AI for answers, traditional documentation will become obsolete, and teams will no longer need to spend real effort maintaining manuals.

With similar expectations in mind, plenty of teams have been building internal or customer-facing RAG knowledge bases. The practical trigger is straightforward: documentation is scattered across too many tools. On a typical software product, official guides sit on the docs site, early design specs live in Confluence or Feishu, troubleshooting workarounds stay buried in support tickets and chat threads, and recent minor changes only appear in repository release notes. You remember seeing an option mentioned somewhere, yet piecing the answer together means jumping across four tabs. I had the exact same impulse when putting together my [self-hosted Nextcloud RAG setup](/en/blog/nextcloud-self-hosted-cloud-storage/): wire every source into one search box and just ask.

The first month usually goes smoothly. Retrieval engineering has matured a lot over the past two years: Contextual Retrieval repairs missing chunk context, multimodal parsers extract complex PDF tables and diagrams, hybrid search with query rewriting and reranking bridges vocabulary gaps, and agentic search can walk a table of contents to read full pages on demand.

Yet two or three months after connecting every repository and tuning the retrieval pipeline, many teams run into the same quiet problem: people stop trusting the answers enough to act on them.

When we trace the bad answers back, the problem is usually in the content that was retrieved.

<!--truncate-->

![Modular RAG content governance architecture: multi-source intake gate, source content governance, and verified retrieval loop](/blog-images/rag-content-governance-en.png)

<p className="article-banner-caption">Retrieval engineers make lookup fast and accurate; documentation engineers own the source content.</p>

## Once everything is in one index, the judgment people applied is gone

When files live in separate tools, searching across them is annoying, but that separation provides an implicit layer of human filtering.

When an engineer opens an old RFC in an internal wiki, they read it with built-in skepticism: they know it was written six months ago to pass design review and changed twice before launch. When a support engineer pulls a command from an archived ticket, they know it was a one-off emergency workaround for a customer running an older build. People constantly judge where a file lives, who wrote it, and why it existed before trusting a line of text.

Once you pipe wikis, design docs, support tickets, and public manuals into a single retrieval index to solve discoverability, none of that judgment survives.

![Comparing human context filtering across separate tools with a flattened shared RAG index](./images/rag-context-loss-en.png)

To a retriever and language model, an unshipped proposal, a customer-specific hotfix, and today's production guide are all clean paragraphs competing in the same pool. Metadata weights and timestamps rarely settle the tie cleanly. Last year's draft spec might carry a fresher `updated_at` timestamp than the official manual simply because someone fixed a typo last Tuesday. Or two valid guides (one for cloud SaaS, one for self-hosted deployments) omit their environment assumptions in the body text, prompting an agent to combine both into a configuration that works on neither.

Connecting every repository also exposes something dispersion used to hide: teams often assumed questions went unanswered because the right doc was buried somewhere hard to find. Once search sweeps every corner, it turns out four separate files mentioned the feature in passing, and none of them ever wrote down the exact operational boundary.

## Official files and rough drafts sit in the same folders

From an indexing perspective, thousands of files in shared drives and Confluence look like ready-made corpus material. Shared drives certainly hold legitimate official assets such as compliance certificates, whitepapers, training slide decks, and customer manuals. The trouble is that they sit side by side with everyday process artifacts, and even formal presentation decks or archive PDFs were rarely written to hold up when sliced into standalone Q&A snippets:

- Early PRDs written to clear milestone reviews, left untouched after implementation shifted mid-sprint;
- Training decks and presentation slides where critical context lives in visuals or spoken commentary, making isolated slides easy to misread out of context;
- Configuration tables exported straight from code comments where `query_timeout` says "Query timeout," leaving units, `0` behavior, negative bounds, and active-session impact entirely to guesswork;
- Postmortem notes mixing three disproved hypotheses alongside the single root cause.

Under traditional keyword search, rough internal artifacts caused limited harm. If a search returned a messy two-year-old meeting note, readers spotted the rough edges right away and pinged the owning engineer to double-check. When search came up short, it simply looked unhelpful.

Teams that built enterprise data lakes a decade ago ran into the exact same trap. Raw operational tables from every business unit were piped straight into a central lake, with the expectation that faster query engines and BI charts would automatically yield clean metrics. Without master data management, shared definitions, or ingestion hygiene, the data lake decayed into a data swamp: one table counted anonymous visitors as active users while another counted only paid seats, so faster query engines just produced conflicting dashboards faster.

Software engineering has a classic phrase for this: **Garbage In, Garbage Out**. With language models and RAG, the failure mode grows subtler. Dirty numbers in a warehouse usually produce visibly absurd totals that make analysts pause, whereas language models smooth rough, outdated fragments into fluent prose:

![How an incomplete parameter table and a 1.x support ticket turn into a confident wrong RAG answer compared with actual 2.0 production behavior](./images/rag-timeout-case-en.png)

Half-finished notes go in (an exported table without units or versions, plus a 1.x hotfix ticket), and confident, step-by-step instructions come out. In 2.0+, however, the unit changed from seconds to milliseconds, `query_timeout = 0` aborts immediately instead of disabling the limit, and session changes apply only to new queries rather than the entire pool, so running the command breaks every subsequent query in the session. The rough visual cues that used to warn readers disappear, shifting the cost of trial and error onto whoever runs the command.

We saw this firsthand while building an internal multi-source knowledge base recently. Facing thousands of historical troubleshooting reports and shared-drive files, blind bulk ingestion would have poisoned the index, yet reviewing every single file by hand would never scale. We ended up using a three-stage workflow: small-batch calibration, codifying the criteria into a reusable Skill, and then scaling across the full archive:

- **Calibrate standards on a small sample**: We started by running automated redaction and AI pre-screening on a pilot batch to drop inconclusive log dumps and keep candidates with clear root causes, version prerequisites, and reusable fixes, followed by full human review. Fewer than 20% of that first batch qualified for indexing. In a subsequent batch of roughly 150 reports that passed automated AI screening without warnings, human reviewers still rejected more than twenty. The issue was never spelling or grammar; those notes lacked environment prerequisites or described one-off workarounds for a single legacy customer.
- **Codify overrides into a review Skill and verify across rounds**: Rather than treating those rejections as one-off fixes, we distilled every failure mode into explicit rules inside a reusable review Skill, paired with a hard guardrail: **extract redacted original text only, and never allow model-expanded facts** that could later be retrieved as official truth. We then ran multiple blind calibration rounds against human reviewers until screening accuracy passed **95%**.
- **Batch-process thousands of remaining files**: Once the review Skill cleared that bar consistently, the remaining thousands of legacy reports ran through the same automated pipeline, leaving humans to spot-check edge cases and periodic samples.

![Workflow for scaling intake across thousands of historical reports: pilot calibration, codifying a review Skill to 95%+ accuracy, and batch processing](./images/rag-intake-triage-en.png)

Unwritten boundaries are just as common. Operational sharp edges, such as a parameter change restarting the service or direct upgrades from 1.x to 3.0 being unsupported, often live only in senior engineers' heads or a buried `if` branch. When a document stays silent on constraints, even feeding the entire unchunked file into a million-token context window invites the model to extrapolate optimistically when a user asks whether a shortcut works.

Parsing, retrieval, and reranking determine how accurately written text is located and read. None of them can invent [engineering facts that were never verified and written down](/en/docs/planning/research/).

## Retrieval is easy to tune; docs are hard to fix

If source documentation carries this much weight, why do most RAG budgets and engineering sprints go almost entirely into downstream pipelines?

It comes down to how differently the two types of work reward effort.

Tuning a retrieval pipeline offers tight, measurable feedback loops. Raw ingestion across mixed sources usually starts around 50% to 70% effective resolution. Swap chunking strategies, add BM25 hybrid search and a reranker, and that number quickly climbs to 75% to 85%. The architecture diagram looks crisp, and sprint demos show concrete gains. Offline scores look even more flattering when test questions are drafted from the handful of pages that were already complete, or generated from AI-summarized wiki digests that end up testing the model against its own wording, only to stumble once real users ask messy cross-module questions. When we built a multi-dimensional regression benchmark of a few hundred questions, we enforced strict decoupling: no derived summaries as question sources, only raw source files, sealed real user queries, and manual verification.

Governing the existing documentation corpus feels very different. Even after a calibrated review Skill filters out thousands of noisy legacy logs, the hundreds to thousands of core product pages and multi-version manuals that actually matter still require digging through version history to reconcile conflicting defaults, catching busy engineers between bug fixes to confirm which code path is still active, splitting bloated tables into focused topics, and archiving stale pages nobody wants to own. Beyond the sheer volume and cross-functional friction, the work demands a rare combination of product fluency and structured writing, and it cannot be finished by running a batch script over the weekend.

After launch, the problem gets harder to see.

When an API endpoint breaks, monitoring throws HTTP 500 alerts within seconds. Stale knowledge never triggers an alert. Two product releases ship, console menus move, a legacy auth token is deprecated, and if nobody updates the underlying docs and refreshes the index, the Q&A bot keeps returning well-formatted, source-cited instructions that stopped working months ago. Even automated sync pipelines can quietly poison an index: during nightly incremental syncs of multi-version online docs, transient network drops or unexpected homepage redirects can overwrite valid entries with site navigation text or truncated pages unless the connector enforces retry and integrity checks. Two wasted debugging sessions are usually enough for users to stop opening the assistant.

Daily bug fixes also tend to drift downstream. When someone reports a wrong answer and the trace shows the retrieved paragraph itself is outdated, tracking down the document owner takes effort. Appending a quick override to the System Prompt (`Note: if asked about request_timeout, answer 60s instead of the 30s in older docs`) takes five minutes. Repeat that shortcut fifty times, and the prompt turns into a fragile black box nobody dares edit.

## Why this work suits technical writers

Even after a team recognizes that content quality is holding RAG back, cleanup initiatives often stall. At its core, content governance sits across two disciplines: understanding the product and business logic on one side, and structuring clear expression on the other. Most teams simply lack a role built to bridge both over the long run.

Retrieval and backend engineers excel at indexing infrastructure, embedding pipelines, reranking, and latency tuning, yet they cannot reasonably track historical quirks across dozens of product modules or verify subtle config changes on every minor release. Product managers and feature developers know their own slices well, but shipping new features leaves little bandwidth for cross-product terminology alignment or retiring stale pages. Support teams see user pain firsthand, yet rarely own the canonical docs repository or release gates.

Keeping a RAG knowledge base trustworthy over time requires someone who connects four disciplines at the source:

- **Product and user-workflow fluency**: understanding both how the system actually behaves in code and where real users get tripped up by unstated assumptions;
- **Structured content organization**: turning scattered specs, code branches, and troubleshooting threads into clear concepts, procedures, parameter references, and symptom-based guides;
- **Editorial review and quality gates**: enforcing terminology consistency, structural rules, and automated checks before ambiguous or risky claims ever reach the index;
- **Ongoing content operations**: updating pages alongside product releases, running deprecation lifecycles, and routing support blind spots back into canonical docs.

Those four things are what technical writers already do day to day. The practices built to keep human readers from hitting dead ends turn out to cover the weakest link in enterprise RAG.

Across repeated regressions on our internal knowledge base, running real-scenario evaluations alongside that multi-dimensional, decoupled benchmark of several hundred questions drew a clear boundary. Starting from that initial 50% to 70% baseline, tuning full-text search, reranking, multi-turn query rewriting, and reasoning modes reliably lifts effective resolution to 75% to 85%, proving retrieval engineering pulls real weight. Pushing past that ceiling to 95%+, while driving high-risk wrong answers near zero and keeping quality from sliding back to 60% or 70% two releases later, stopped responding to vector threshold tweaks. What actually moved the needle was intake gating, wiring up Langfuse to inspect retrieved evidence per session, attaching clickable source citations to every reply, tracing whether failures came from cross-version index bleed or unwritten limits, and shipping doc fixes alongside each product release. Retrieval engineers make lookup fast and accurate; documentation engineers own the source content and lifecycle. Only together does a knowledge base stay useful past the demo.

![Three-stage RAG progression from 50-70% baseline to sustained 95%+ accuracy and two bad-case repair paths](./images/rag-two-track-ops-en.png)

## Before you rework retrieval

Before committing a month to reworking your retrieval pipeline, run a quick zero-cost check:

**Turn off the AI, pull twenty real questions that recently stumped users in tickets or chat, and ask an engineer who joined two weeks ago (without internal tribal knowledge) to answer them using only your existing documentation.**

If a capable engineer reading full pages cannot find a straight answer, or uncovers two conflicting pages with no way to tell which one applies today, adjusting vector thresholds or reranker weights will not fix the failure. A retrieval pipeline cannot surface clarity that does not exist on the page.

Coming back to the data-lake lesson earlier, across our own [documentation engineering workflows](/en/blog/ai-docs-engineering-practice/) and the recent overhaul of this site's guides, documentation engineering plays the same role **data governance** plays in analytics:

| Data engineering practice | Documentation engineering equivalent | RAG failure mode prevented |
| --- | --- | --- |
| **Ingestion hygiene at the raw layer** | Triage legacy files before indexing; isolate drafts and ticket notes | Keeps unshipped PRDs and one-off hotfixes from competing with official guides |
| **Shared metric definitions & schemas** | Document units, ranges, activation timing, and explicit non-support | Stops models from extrapolating optimistic answers across unwritten bounds |
| **Master data & lineage tracking** | Git single-sourcing, two-stage deprecation, and clickable source citations | Prevents split-brain versions, silent rot, and System Prompt patch pile-ups |

In day-to-day maintenance, keeping downstream search and AI answers reliable comes down to turning those three rows into routine habits:

1. **Gate what enters the index, and require clear ownership**
   Avoid treating shared drives like vacuum cleaners. Borrow the triage discipline from [legacy documentation migrations](/en/docs/operations/migration/): keep meeting notes, early RFCs, and one-off ticket workarounds out of the primary knowledge pool. Every indexed guide should represent the single active source of truth, while older versions are either isolated behind explicit version filters or retired cleanly through a two-stage [deprecation workflow](/en/docs/operations/).
2. **Write prose with the precision of an interface contract**
   Replace context-dependent pronouns (such as "the setting above" or "it") with self-contained sections that name the option or error directly in the heading. State units, valid ranges, when changes take effect, and explicit negative bounds and side effects (see concrete before-and-after examples in [Search, SEO, and AI-readable delivery](/en/docs/publishing/search-and-ai/)). Clear facts on the page help human readers, keyword search, chunked retrieval, and full-page agents alike.
3. **Fix bad answers by editing source docs and rebuilding downstream**
   Maintain core documentation in Git as a single source of truth. Whenever a wrong answer traces back to a missing prerequisite or stale default, the fix belongs in a pull request against the source Markdown, letting CI regenerate both the website and clean plain-text mirrors (such as `llms.txt` and per-page Markdown exports) so downstream indexes refresh automatically instead of accumulating prompt patches.

AI has not made documentation obsolete; it has simply introduced a stricter test of how solid your source content really is. If your RAG answers have stopped improving, you do not need to rewrite your entire archive on day one: start with the twenty or thirty documents people ask about most, verify the facts, write down the boundaries, and wire them into the build. Retrieval still deserves tuning, but without governing the content first, every round of tuning ends up in the same place.
