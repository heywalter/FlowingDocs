---
slug: docs-screenshot-redaction-security
title: "We Thought Blurring Screenshots Was Safe. Then Both the API Token and Password Leaked"
homepage_title: "Blurred Screenshots: Both the API Token and Password Leaked"
homepage_description: "We ran zero-dictionary recovery tests against 4×4 mosaic, 8×8 mosaic, and heavy Gaussian blur on a bilingual mock SaaS form—and built a practical redaction checklist for docs teams."
description: "A hands-on security test of 4×4 light mosaic, 8×8 coarse mosaic, and heavy Gaussian blur (σ ≈ 11 px) on realistic SaaS documentation screenshots, showing why monospace API tokens leak faster than short passwords and how to redact docs safely."
authors: [Walter]
date: 2026-12-22
image: /blog-images/docs-screenshot-redaction-en.png
tags: [Technical Writing, Documentation Security, Information Design, Practice Notes, Style Guide]
---

If you write product documentation for a living, you probably capture dozens of UI screens, database connection forms, and terminal outputs every week. Whenever a staging IP, database password, or API token shows up on screen, the muscle memory is almost automatic: drag a quick mosaic or Gaussian blur box over it, squint at the image for a second, confirm you can no longer read it, and merge the PR.

With recent discussions around pixelated text being recovered from screenshots, I decided to audit my own workflow. Unreadable to the human eye does not mean the underlying information is gone. Rather than guessing which blur slider is strong enough, I built a clean local mock page and ran a controlled test across three common redaction levels to see what actually leaks.

This post does not publish recovery scripts or exploit code. Instead, it walks through the test setup, the most counterintuitive finding from the results, and a practical redaction playbook for documentation teams.

<!--truncate-->

<video
  controls
  playsInline
  preload="metadata"
  poster="https://img.flowingdocs.com/videos/docs-screenshot-redaction-en-poster.jpg"
  aria-label="66-second video walkthrough of the screenshot redaction test"
  style={{ width: '100%', aspectRatio: '16 / 9', borderRadius: '10px', backgroundColor: '#0b0f14', display: 'block', margin: '0 auto 0.5rem' }}
>
  <source src="https://img.flowingdocs.com/videos/docs-screenshot-redaction-en.mp4" type="video/mp4" />
  Your browser does not support embedded HTML5 video. You can <a href="https://img.flowingdocs.com/videos/docs-screenshot-redaction-en.mp4">open the MP4 directly</a>.
</video>

<p className="article-banner-caption">66-second walkthrough covering the key findings from all three redaction tests and safer defaults.</p>

## Setting up the mock page and screenshots

To avoid touching any real customer or staging credentials—while still mirroring how bilingual documentation teams actually work—I built a local mock SaaS database configuration page with an English/Chinese UI toggle and filled in three fields writers redact every day:

- **Host (IPv4)**: `10.24.138.75`, rendered in the default proportional system sans-serif font (12 characters).
- **Password**: `Pg#2026Sync`, mixing uppercase, lowercase, a symbol, and digits in a proportional font (11 characters).
- **Agent API Token**: `cb_live_9f4K2m7XpQ8vN3rW6tY1`, an 8-character human-readable prefix plus 20 random mixed-case letters and digits in a monospace font (28 characters).

Everything a writer would normally leave unredacted stayed visible: the connection name (`prod-orders-pg`), port (`5432`), and username (`sync_admin`). Real documentation screenshots never exist in a vacuum—those surrounding plain-text fields quietly reveal the exact font family, font size, text baseline, and rendering contrast of the page.

Next, I used an everyday screenshot tool to capture English and Chinese versions of the exact same form across three redaction levels, from light to heavy. Each level was then tested blind: no password dictionaries, no length hints, and no peeking at the unredacted ground truth until final verification.

![Local mock SaaS configuration form compared against 4×4 light mosaic, 8×8 coarse mosaic, and heavy Gaussian blur](./images/redaction-testbed-tiers-en.png)

<p className="article-banner-caption">Top left: unredacted local mock form (held out strictly for final verification). The remaining three panels show 4×4 light mosaic, 8×8 coarse mosaic, and heavy Gaussian blur.</p>

At a glance, all three versions look completely illegible—the kind of redaction most doc reviews would approve without a second thought.

## Light 4×4 mosaic barely holds up

Tier 1 represents the light-to-moderate mosaic setting most screenshot apps default to (roughly `4 × 4 px` per block). Staring at the screen, you cannot read any of the three values. Yet far more low-frequency stroke geometry survives than your eyes register.

The blind test used only two standard image-processing and matching steps—no password wordlists and no vision LLMs guessing from context:

1. **Dual-screenshot alignment and classic deconvolution**: Unredacted anchors (`5432` and `sync_admin`) aligned the English and Chinese captures and calibrated font size and ink intensity. Running standard Richardson-Lucy deconvolution (without any font or dictionary prior) was already enough to lift recognizable outlines out of the gray blur—most strokes in `10.24.138.75` and `Pg#2026Sync` became visibly readable.
2. **Known-font forward matching**: Web application UIs almost always rely on standard, publicly known fonts (such as macOS system sans-serif, `Menlo`, or `SF Mono`). Rendering candidate characters in the matching font, applying the same blur model, and comparing pixel error against the screenshot lets you rank candidates directly.

Checked character by character against the ground truth, all three fields collapsed:

![Tier 1 4×4 light mosaic blind recovery pipeline and ground truth verification](./images/redaction-tier1-4x4-breach-en.png)

<p className="article-banner-caption">Tier 1 pipeline from left to right: redacted input, classic RL deconvolution, forward-matching candidates, and ground truth. In the bottom token grid, green marks Top-1 hits and yellow marks Top-2.</p>

- **Host (IPv4)**: Searching the full `2^32` IPv4 address space (including reserved ranges), **rank #1 was `10.24.138.75`** (12/12 exact).
- **Password**: Searching a 78-character alphabet (uppercase, lowercase, digits, and 16 common password symbols) with no dictionary and no length supplied as input—inferring the candidate length range from total pixel width and running a heuristic beam search rather than an exhaustive enumeration—**rank #1 among evaluated candidates was `Pg#2026Sync`** (11/11 exact; rank #2, `Pg#2028Sync`, was off by a single digit).
- **Agent API Token**: The real entropy comes from the 20-character random body (`62^20 ≈ 7.0 × 10^35`, roughly 119 bits). Without assuming the `cb_live_` prefix format, running blind 63-way matching on all 28 slots returned `cb_live_9f4K2m7XpQ8vN3rW6tYI` as the top candidate—27 of 28 characters exact (96.4%, including 19/20 on the random body). The only miss was the final character, where the true `1` ranked second behind `I` (putting Top-2 coverage at 28/28). In a monospace font, visually similar candidates for that thin vertical stroke narrow down to just a handful of characters (`I`, `1`, `l`, `t`). Enumerating those few options takes two or three tries, making the practical exposure virtually identical to a plaintext leak.

The quick default mosaic most of us drag across screenshots looks safe, but it offers almost no protection against straightforward pixel matching.

## Why the API token broke before the password at 8×8

When light pixelation fails, the obvious instinct is to crank up the block size. Tier 2 doubled each mosaic cell to roughly `8 × 8 px`—more than half the `12–15 px` text height, leaving only 2 to 3 vertical blocks per character.

That produced the most counterintuitive result of the entire test: **the 11-character password held up against direct plaintext recovery, while the far longer, randomly generated 28-character API token was still heavily exposed.**

![Tier 2 8×8 coarse mosaic results showing bilingual vertical offset, IPv4 octet valleys, and monospace token recovery](./images/redaction-tier2-8x8-mosaic-en.png)

<p className="article-banner-caption">Tier 2 breakdown: top panels show the vertical grid shift and IPv4 dot valleys; the middle strip maps per-slot token rankings (green Top-1, yellow Top-2/3, red outside Top-3); bottom panels contrast the proportional password.</p>

- **Bilingual half-block shift**: Because English and Chinese form labels sit at slightly different line heights, the 8×8 mosaic grids in the two captures naturally shifted by roughly half a block vertically (`~3.5 px`). On the API token, 3 grid rows in English plus 3 shifted rows in Chinese combined into **6 vertical sample rows**—an extra set of offset measurements from publishing bilingual docs.
- **Host (IPv4)**: Plotting column ink sums revealed 3 sharp valleys at the decimal points, exposing the `2.2.3.2` octet layout immediately. That narrowed the full `2^32` IPv4 space down to **Top 4**: `#1 10.24.108.75` matched 8 of 9 digits, and the true address `10.24.138.75` ranked `#4`.
- **Password (proportional, 11 chars)**: The blind pass still extracted a leading vertical-stem capital (`P`), descenders (`g` and `y`), and total rendered width (`~97 px` vs actual `99 px`), but could not reconstruct the full string—and wide glyphs threw off the length estimate to 13–14 characters.
- **Agent API Token (monospace, 28 chars)**: Under the exact same 8×8 coarse mosaic, zero-dictionary matching still hit **20/28 exact at Top-1 (71.4%)**, including 14/20 on the random body (recovering `K2m7`, `Q8vN3rW`, and `tY1` intact). **Per-slot Top-3 coverage reached 27/28 (96.4%)**, with only slot 9 (`9`) falling outside the top three.

Why did a short password survive while a high-entropy 28-character token fell apart? It comes down to typography:

| Dimension | Agent API Token (28 chars, breached) | Password (11 chars, held) |
| --- | --- | --- |
| **Typography** | Monospace (fixed `8.8 px` advance per glyph) | Proportional (glyph widths vary from `3.5–14 px`) |
| **Error propagation** | **Zero phase drift**: one wrong guess never shifts the other 27 slots | **Cumulative drift**: a `2 px` error early on misaligns the rest of the string |
| **Search structure** | Splits into 28 independent 63-way choices (`28 × 63` comparisons) | Tightly coupled variable-length string, hard to decouple without a wordlist |
| **Glyph width vs block width** | `8.8 px > 7.8 px`, so neighboring characters rarely bleed into the same cell | Narrow glyphs (`3.5–5 px < 7.8 px`) easily merge two characters into one cell |

:::warning

This is a major blind spot for technical documentation. The most sensitive material in developer docs—**API keys, access/secret keys, and Bearer tokens, plus the database connection strings, CLI commands, and YAML/JSON config blocks that carry them**—is almost universally rendered in **monospace fonts**. The long random secrets writers assume are hardest to guess are actually the most vulnerable to block pixelation.

:::

One boundary note on single vs bilingual screenshots: all three rounds used an English/Chinese screenshot pair, and we did not run a separate single-image benchmark. On a single capture, Tier 1 (`4 × 4`) still retains far too much stroke detail to be safe. Tier 2 (`8 × 8`) loses the offset sample rows from the second capture—which typically makes recovery harder, so the paired Top-K numbers should not be carried over directly to a single image—yet IP dot valleys, string width, and monospace token slot positions still leak.

## What still leaks under heavy Gaussian blur

For Tier 3, I pushed Gaussian blur all the way to `σ ≈ 11 px`, flattening the entire redacted strip down to just `22–27` gray levels out of 255. Visually, it is little more than a faint gray cloud.

To keep the risk assessment grounded: within the tested `15 px` font, rendering model, and no-extra-prior pipeline, swapping two adjacent digits (such as `24` and `42`) produces a pixel delta below the uniform 8-bit PNG rounding RMS reference (roughly `0.29` gray levels). **For this pipeline, local single-character swaps become too weak to separate reliably.** That marks an identifiability limit for this method—not an information-theoretic proof that recovery is impossible, and not a license to treat `σ ≈ 11 px` as a safe threshold.

Even at this heavy blur level, the audit surfaced two practical leaks that show up all the time in real documentation workflows.

### Dragging the box a few pixels off

When maintaining localized docs, writers typically draw blur boxes by hand on the English and Chinese screenshots separately. Every extra hand-drawn box doubles the chance of a slight miss—starting the cursor just 2 to 3 pixels too far right leaves the edge of the first character exposed outside the blur zone:

![Tier 3 heavy blur showing 2–3 px manual drag slips exposing leading character edges](./images/redaction-tier3-edge-leaks-en.png)

<p className="article-banner-caption">Under heavy blur, the English screenshot cleanly covers Host and Password, while a 2–3 px slip on the Chinese screenshot leaves the top flag of the digit 1 and a capital's vertical stem visible. Both versions expose the leading arc of the token.</p>

You do not even need both captures to piece those clues together—the 2–3 px slip in the Chinese screenshot alone exposes the leading `1` of the host IP and a capital vertical stem (`P/B/D/E/H/K/R`) on the password, while both versions leave a curved leading stroke consistent with `c`, `o`, or `e` on the token. Publishing two hand-redacted versions of the same real credentials doubles the odds of a slip, and if the two boxes drift in opposite directions, exposed fragments can also complement each other.

### Length and structure still show through

Even with zero edge slips, Gaussian blur preserves low-frequency ink distribution faithfully:

![Tier 3 heavy blur macro ink profiles showing divergence from a 192.168.1.10 control, 8+20 token split, and pipeline identifiability limit](./images/redaction-tier3-boundary-en.png)

<p className="article-banner-caption">A/B: Horizontal ink profiles still reveal total host width, show a clear mismatch against a typical 192.168.1.10 control template, and split the token into its 8-character prefix and 20-character random body. C: Identifiability limit of this pipeline at σ = 11 px compared with 8-bit rounding noise.</p>

- **String width and profile mismatch**: Aligning against plain-text fields on the same form yields a host width of roughly `91 px` (consistent with a 12-character IPv4; actual width `88 px`). Because ink density leans heavier on the right than the left, it diverges sharply from a typical left-heavy `192.168.1.10` control template, pushing that kind of hypothesis down in rank. A single control curve does not rule out an entire `/16` range on its own, but it shows how much macro structure still leaks through heavy blur.
- **Token prefix vs random body**: The horizontal ink curve shows a distinct density step around `x ≈ 74 px`. Without recovering a single character, you can tell the token consists of an ~8-character low-density prefix followed by a ~20-character high-density random body—and dividing total width by the monospace pitch nails the exact 28-character length.

## Summary of the three rounds

| Method | Visual profile | Zero-dictionary recovery | Main risk | Verdict |
| --- | --- | --- | --- | --- |
| **4×4 mosaic** | Default quick pixelation | IP #1, Password #1, Token 27/28 | Near-complete plaintext recovery | Never use |
| **8×8 mosaic** | Block > half text height | Password held; IP Top 4, Token 20/28 | Zero drift on monospace secrets; offset bilingual rows | Avoid |
| **Heavy Gaussian blur** | `σ ≈ 11 px` faint gray strip | Pipeline struggles to separate single chars | Manual drag slips; leaks width, profile, and prefix split | Avoid if possible |
| **Placeholders / solid fill** | Synthetic values or oversized flattened box | Nothing recoverable in that bitmap region | Still audit source files and publishing history | Recommended |

## Practical habits for doc screenshots

After running these tests, I updated my own checklist for capturing and reviewing documentation screenshots, ranked from cleanest to fallback:

![Comparison of screenshot redaction methods from high-risk traps to safe defaults](./images/redaction-best-practices-en.png)

<p className="article-banner-caption">Common redaction methods ranked by safety. Note the second row: a semi-transparent black marker looks solid on the left, yet boosting exposure and contrast brings the underlying text straight back on the right.</p>

### Use fake values before you capture

The safest—and best-looking—fix is never letting real credentials appear on screen in the first place:

- **IPs and hostnames**: Default to RFC 5737 documentation IP blocks (`192.0.2.x`, `198.51.100.x`, `203.0.113.x`) and reserved `example.com` domains (such as `db.example.com`). When a diagram or UI needs to illustrate private networking, use clearly generic RFC 1918 addresses (`10.0.0.10` or `192.168.1.100`) instead of your real internal subnet layout.
- **Usernames and passwords**: Type obvious stand-ins like `demo_user`, `Your@passwd123`, or `Example@Pass2026`. No real credentials appear in the exported image, and readers immediately see the expected password format.
- **API keys and tokens**: Prefer clear placeholders such as `<YOUR_API_TOKEN>` or `demo_token_placeholder`. Realistic-looking dummy prefixes (like `cb_live_xxxxxxxx...`) can trip repository secret scanners or get copy-pasted by readers.

If you only need to rescue a screenshot on a staging page that already has live settings loaded, you can press `F12`, temporarily edit the visible DOM text in DevTools, and capture immediately—just verify the real value does not reappear in a tooltip, URL bar, or sidebar. Treat DOM editing as a quick capture workaround, not data hygiene; starting from a clean sandbox or synthetic configuration is always safer.

### Cover existing screenshots with a solid box, not a black marker

When an engineer or customer hands you an existing screenshot that you cannot recapture, cover the sensitive area with a solid rectangle—and watch out for one notorious trap:

**Never scribble over secrets with a black highlighter, marker, or brush tool.** Many built-in markup tools (including iOS Markup, macOS Preview, and several screenshot editors) default to semi-transparent ink even on black brushes. Two strokes look pitch black to the eye, yet faint luminance differences remain encoded in the shadows—cranking exposure and contrast reveals the original text, just like row 2 above.

To redact an existing image safely, hit all three checks: use a **`100%` opaque solid rectangle** (soft neutral gray or slate blends into UI cards far better than harsh black); **intentionally stretch the box across the full field width** so string length disappears too; and **export a flattened bitmap (PNG or WebP)** so no readable pixels remain in that region—never share layered PDFs or editable project files.

### Reference numbers if you have to use blur

If a brand or compliance template insists on blur or mosaic, do not eyeball the slider. The table below is an **unvalidated conservative starting point, not a guaranteed safe threshold**—we only tested `σ ≈ 11 px` on roughly `15 px` text under one font and export pipeline, and it still leaked edge and macro clues. All values refer to **physical pixels in the final exported bitmap**, not CSS pixels (on a 2x Retina capture, `15 CSS px` text spans `30` bitmap pixels). Retest against your own typeface, size, and DPR before adopting any rule:

| Method | Exported 1x bitmap (~14–16 bitmap px text) | Exported 2x / large text (~24–32 bitmap px text) | Required safeguard |
| --- | --- | --- | --- |
| **Gaussian blur** | `σ ≥ 12 px` (starting point) | `σ ≥ 24 px` (starting point) | Extend the selection `10–15 px` past every edge |
| **Block mosaic** | Avoid; if forced, cell width `≥` text height | Same (scale proportionally with bitmap text height) | Avoid on monospace fields (tokens, keys, CLI blocks) |
| **Bilingual pairs** | Never hand-draw separate boxes over the same real secret | Same as left | Prevents offset sampling and doubled slip risk |

### Check the edges and source files before publishing

Before merging a screenshot PR, scan beyond the password box. Account emails and avatars in the top-right nav bar, tenant or workspace IDs in the browser URL bar, and hostnames or local paths in terminal prompts (like `/Users/<your-name>/...`) can tie a public guide right back to real people and internal infrastructure. Check the pipeline outside the bitmap too: make sure unredacted originals or layered source files did not land in PR attachments or git history, and review image filenames, `alt` text, and stale CDN caches for lingering real values.

## Closing thoughts

The biggest takeaway from running these three rounds wasn't a formula for the perfect blur radius—it was breaking my own habit of dragging a quick mosaic box over live staging screens. Once documentation ships to the public web, every screenshot stays indexed, mirrored, and inspectable indefinitely. Instead of debating whether an 8-pixel or 16-pixel mosaic is safe enough, move redaction upstream before you hit capture: type `198.51.100.10` and `Your@passwd123`, keep real secrets off screen, and end up with cleaner docs in the process.

How does your team handle screenshot redaction in docs—and have you ever caught a surprising leak during review? Let me know in the comments.
