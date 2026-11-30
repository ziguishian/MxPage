# MxPage · AI e-commerce image workspace

Product recognition, identity rendering and page planning show the active stage while you wait. Image-model workflows align returned storyboard indexes and fill missing pages from the saved plan and product information. Resume a run stopped by the former batch count or index error to recover its planning locally.

Unknown specifications can be left blank in the single-product workflow. New sets plan different shots for gallery and detail pages and use concise shopper-facing headlines.

Research keeps each observed buyer question, conclusion and visual together. Identity constraints preserve the product; customer copy follows each page's opening, evidence, scene or usage duty instead of repeating an appearance inventory.

Insufficient provider balance is reported explicitly. Completed results remain saved, and paid requests are never retried automatically.

New V5.4.4 tasks receive the observed reference narrative before planning, without the legacy per-page fallback assignments hidden in research. Page modules are retrieved after the actual plan exists. Copy distinguishes sourced facts, designed life contexts and evidenced performance claims, instead of turning appearance inventories into headlines. V5.4.3 and older tasks keep their original inputs and confirmed prompts; no model stage is added.

Completed image previews link to the existing single-image editor with versions and downloads preserved, without replanning the set.

Style samples also expose an optional full-prompt editor. Exact edits regenerate only the sample without a planning rewrite, retaining history; natural-language feedback remains available.

V5.4.3 gives each new page a buying stage, new information, transition and content form using H1–H10 / D1–D20. Diagrams, close-ups, comparisons, steps, specifications and scenes use different content contracts instead of a universal three-panel layout. Later batches see earlier designs; sample approval shares visual language, not composition. See [editorial narrative](docs/detail-experience/editorial-narrative.md).

New V5.4.2 prompt snapshots introduce the product in its brand's voice. Missing information stays internal; customer copy uses sourced affirmative facts and viable page topics instead of verification checklists. Actual per-page art direction from previous demonstrations supplements the research library. Original references, factual qualifiers and historical tasks remain protected. See [brand copy and example prompts](docs/detail-experience/brand-product-introduction.md).

The single-product workspace shows five stages, from upload to export. Revisit completed stages, edit prompts page by page and compare the first proof with the original. Results open in the generic phone preview with controls for editing one image and exporting the set.

Final results default to the phone simulator with Taobao and generic skins, a hero carousel, scrolling details, image enlargement/download and an image-list toggle. A full snapshot of the current Chinese prompts is available in `docs/detail-experience/当前系统提示词.txt`.

V5.4 compilation uses actual display copy, allowing planning summaries to paraphrase it without false validation failures. Missing copy, duplication, fact sources, parameter qualifiers and step order remain checked. Complete saved directions can resume locally; approved prompts are preserved.

Generated-image downloads retry transient connection or server failures up to three times within one 45-second deadline. Only the existing image GET is retried. Persistent failures preserve the original task and result URL for download-only recovery without another generation charge.

New commerce projects use **V5.4 with five pages**: upload, recognize/supplement facts, multi-view and full prompt preview, one detail style image, then final generation/results. Originals have highest authority; single-view inputs require an approved identity card. Background planning retains the complete 86-case rules, industry paths, explanations and supporting visuals. See [five-step workflow](docs/detail-experience/five-step-workflow.md).

Image models generate complete photography, diagrams and text together without fixed font sizes, text coordinates or local overlays. AI supplements are source-based drafts for human adoption; missing facts remain unknown. Direction batches stay at most four, remaining images at concurrency two. There is no post-generation QA or automatic paid retry. Historical prompts, approvals and render modes remain intact. Automated checks do not establish visual acceptance.

V5.2 binds per-page explanations and supporting visuals to rendered text, supports four illustrated steps and selects samples by actual information. The first sparse-input rice-cooker samples were rejected. See [findings and fixes](docs/detail-experience/content-density-correction.md); visual acceptance remains open.

The two complete rice-demo samples received an authorized revision that preserves controls and shows the unplugged condition. V5.2.2 keeps research images in planning and uses product/approved-sample references for generation. Local photo panels and typography controls prevent text covering photos; panel coordinates in this test were manually reviewed. Visual acceptance still awaits the user. See [evidence](docs/detail-experience/acceptance.md).

The [86-case coverage ledger](docs/detail-experience/coverage.md) maps observations to 2,797 source files. Contact-sheet review covers composition and page roles, not fine-print transcription or claim verification. The original 66 records remain separately attributed and [deduplicated by source](docs/detail-experience/source-deduplication.md). See [V5 implementation](docs/detail-experience/v5-workflow.md), [full templates](docs/detail-experience/source-templates/) and [acceptance status](docs/detail-experience/acceptance.md). Passing mocked tests does not establish visual quality. Earlier research and V4 notes below are historical.

Eight saved cases now include scoped copywriting studies. Retrieved records carry writing methods and applicability conditions into planning and storyboarding; see [research notes](docs/commerce-reference-study.md).

The reference library now covers 63 JD products across 32 category labels, plus three design previews. The 200-product research target still needs 137 products: see the [progress ledger](docs/commerce-research-200.md). Sources, rules, eligibility gates and reconstructed prompt patterns are persisted in a local SQLite sparse-vector index. New commerce runs retrieve up to three candidates and freeze the snapshot for planning and storyboarding. Retrieval uses TF-IDF/cosine, not neural embeddings, with no API cost. See the [research and indexing instructions](docs/commerce-reference-study.md); no new generated-image validation yet.

Commerce planning and storyboarding now use a [curated long-detail reference library](docs/commerce-reference-study.md), selecting transferable methods before specifying framing, text placement and reading rhythm. Sources are design references, never product evidence; serif type is not mandatory. This adds no runtime web search or paid calls, and new-image quality is not yet verified.

Detail framing follows the source image's available detail: use a contextual close-up when macro detail is unsupported, without inventing pores or grains. Pages with a headline and one short fact prefer continuous product photography with directly placed text instead of default cards; concise copy and necessary specifications remain.

Planning and storyboarding share a compose-then-audit copy guide. Scene and appearance pages may use a headline alone, with scenes, actions and close-ups carrying the message. Subtitles and body copy are optional; necessary specifications and usage qualifications remain on their dedicated information pages. Component-specific material boundaries remain, without extra model stages or automatic retries.

Copy guidance references [Humanizer-zh](https://github.com/op7418/Humanizer-zh/blob/main/SKILL.md), removes expansion targets, and addresses vague or repetitive wording in context. Each page owns a distinct buying question without a redundant closing page. Material claims stay tied to the supported component; visible texture is not composition evidence. Planning and storyboarding preserve facts, qualifications and brand voice; approved copy is not rewritten automatically.

V4 no longer sends image or set quality-review requests. Saved images determine completion, and resume fills missing pages only. Image edits retain the user's verbatim instruction in the final prompt. Translation instructions cover table cells, small captions and replacement without bilingual leftovers; visual review is still required. Stopped batch status and duplicate language labels are corrected. See [unreleased changes](docs/releases/unreleased.md).

Commerce planning connects product facts, buyer benefits, visual proof and each page's new decision value, checking every pair of pages for duplicate purchase reasons. Missing-data, provenance and production notes stay in internal records rather than consumer copy. Planning and art direction distinguish product evidence from style references, translating lighting, composition and product color DNA without copying reference-brand assets. Requested counts, image dimensions, complete specifications, missing-information handling and prompt approval remain in place. Saved plans and prompts are reused without automatic regeneration.

Source update: storyboards enforce the requested hero/detail total and unique, complete page indices. Explicitly consenting to a potentially billed storyboard retry preserves the completed plan and retries only art direction. The recovered run waits for page-prompt approval before generating images.

Prompt review has its own `/projects/[id]/prompts` page before the final image preview. Saving stays on the review page; explicit generation approval opens the image preview. Pending prompt reviews automatically redirect there from the existing editor entry.

Workflow errors distinguish model requests, result queries and image downloads. Ambiguous model retries require explicit billing consent. Recovering existing images only queries saved task IDs or downloads saved result URLs, then completes if all images are saved or remains partial if pages are missing, without new generation requests.

[简体中文](README.md) · **English** · [Desktop downloads](https://github.com/ziguishian/MxPage/releases/latest) · [Release notes](docs/releases/v0.4.1.md) · [AI documentation](llms.txt)

MxPage is an MIT-licensed, locally deployable workspace for product hero images, complete e-commerce detail pages, batch image translation and Xiaohongshu / RED posts. Maintained by **Lingju Huijing (灵矩绘境 / MatrixInspire)**.

Built for e-commerce operators, cross-border sellers, designers and self-hosting teams. Start with product reference photos and known facts, generate or edit images, translate existing visuals, then download a ZIP or a stitched detail image. The source is MIT-licensed; model calls use your own API account and are billed separately.

[Download for Windows / macOS](https://github.com/ziguishian/MxPage/releases/latest) · [Real output gallery](docs/examples/README.md) · [Source setup](#source-setup) · [FAQ](#frequently-asked-questions) · [中文说明](README.md)

| Task | Entry point | Output |
| --- | --- | --- |
| Product hero images and detail pages | One-click detail page | Images, per-image ZIP and stitched detail image |
| Multiple product sets | Batch mode, grouped by folder | Separate projects and progress per product |
| Translate existing product images | Image translation | Translated images and original/result comparison |
| Xiaohongshu / RED content | Xiaohongshu workspace | 1–8 portrait images, title, caption and hashtags |

New product detail generation uses the **bounded V5 workflow**; existing V4 tasks keep their recovery behavior. The separate Agent workspace has been removed. Source changes may not be included in published desktop archives; check the matching release notes.

Historical V4 runs retain `detail-page-patterns-v1` and approved prompts. V5 freezes its own industry rules, research modules, prompt versions and local layouts in the existing JSON checkpoints without a database migration.

## Features

Reliability improvements separate failures, uncertain outcomes and pending upstream queries. New single-image/edit/RED operations retain query-only recovery information; documented capabilities constrain UI options while unknown providers retain compatibility.  Recent logs use bounded tail reads and idle pages poll less often. See [scope and acceptance](docs/optimization-acceptance.md). Automated regression uses mocks. Separately authorized CloseAI and EvoLink live checks cover single-product and batch detail images, editing, whole-set and standalone translation, RED posts and Agent file exports; exact models and limits are documented in the [live acceptance record](docs/provider-live-acceptance.md).

Text/vision automatically support Responses, Chat Completions, Anthropic Messages and native Gemini. Images retain standard Images and existing Gemini routes, with documented EvoLink parameter contracts for GPT Image, Seedream, Nano Banana, Qwen Image and other families. Successful routes take priority; per-model protocols and contracts survive task snapshots and catalog refreshes. Detail/translation checkpoints retain upstream task IDs; resuming pending jobs only queries existing results. Business failures never trigger protocol switching or resubmission. Specialized operations and undocumented private APIs have explicit limits; see [compatibility](docs/provider-compatibility.md). Automated verification uses mock providers; separate live checks cover only the models and operations in the [acceptance record](docs/provider-live-acceptance.md).



Desktop drivers are integrated but control defaults to off. Windows input/save acceptance is blocked by strict focus checks; macOS ARM64/x64 have not been tested on real machines. None is marked GUI-accepted. See the linked acceptance record.

- Evidence-based product planning, buyer needs, selling points, scenarios, confirmed specifications and complete visual storyboards.
- Category/platform prompts, 0–10 hero images and 0–20 detail images per detail task; the combined count must be at least one.
- Sequential confirmation dialogs: concrete suggested answers plus custom input. Suggestions require selection; unknown dimensions are not silently treated as measured facts.
- First hero image precedes the rest; image concurrency is capped at two.
- Phone mockup preview, per-image editing/version history, ZIP and stitched detail-page exports.
- Independent fixed-prompt translation: single images, multiple images, folders, multiple languages and source/result comparison. Submission opens a dedicated progress and preview page; each image set saves one result project per language, without an extra source-only project. IndexedDB upload checkpoints survive refresh; stable request IDs prevent duplicate projects and uploads after lost responses. Legacy duplicate source-only uploads are hidden from work lists while their files and comparison sources remain intact. No product-planning Agent.
- Shared task queue, stage/per-image timing, API cost and stability charts, CNY estimates with editable conversion.
- Local avatar/profile, rolling 12-month usage heatmap, model settings and appearance.

Presets do not publish to marketplaces. This is an image-production workspace, not a storefront builder.

## Current screenshots

Captured from the running **v0.3.0 application on October 17, 2026**. Only the homepage and result editor are shown. The editor uses the latest local candle project, including phone preview, image editing and per-stage/image timing.

![MxPage v0.3.0 homepage](docs/screenshots/v0.3.0/home.jpg)

<details>
<summary>Result editor — phone preview, editing and task timing</summary>

![MxPage v0.3.0 candle result editor](docs/screenshots/v0.3.0/editor-phone.jpg)

</details>

[Full screenshots and capture notes](docs/screenshots/README.md)

## Real generated examples

These are actual local outputs, resized/compressed for documentation without retouching their content. Every case includes the source photo, all hero images, individual detail panels and the complete stitched page.

### Latest local projects

| Gradient candle | Aroma burner | Wood-look desktop diffuser |
| --- | --- | --- |
| [![Candle hero](docs/examples/gradient-candle/hero-1.jpg)](docs/examples/gradient-candle/README.md) | [![Burner hero](docs/examples/aroma-burner/hero-1.jpg)](docs/examples/aroma-burner/README.md) | [![Diffuser hero](docs/examples/wood-diffuser/hero-1.jpg)](docs/examples/wood-diffuser/README.md) |
| 4 heroes + 6 detail panels | 4 heroes + 6 detail panels | 3 heroes + 4 detail panels |
| [Full page · 1080 × 8640](docs/examples/gradient-candle/detail-long.jpg) | [Full page · 1080 × 8640](docs/examples/aroma-burner/detail-long.jpg) | [Full page · 1080 × 5760](docs/examples/wood-diffuser/detail-long.jpg) |

**Gradient candle — all six detail panels**

[![Candle detail overview](docs/examples/gradient-candle/detail-overview.jpg)](docs/examples/gradient-candle/detail-long.jpg)

**Aroma burner — all six detail panels**

[![Burner detail overview](docs/examples/aroma-burner/detail-overview.jpg)](docs/examples/aroma-burner/detail-long.jpg)

**Desktop diffuser — all four detail panels**

[![Diffuser detail overview](docs/examples/wood-diffuser/detail-overview.jpg)](docs/examples/wood-diffuser/detail-long.jpg)

These three projects used `gpt-6-luna` and `gpt-image-2.5-flare`, with requested quality `auto`. Their recorded review status is `PARTIAL`. Some specifications came from user-selected model estimates; they are demonstration inputs, not measured product facts. Individual case pages preserve provenance and review limitations.

### Tea set and mug studies

| Lidded tea vessel | Mug — complete-content retest | Mug — Round 2 |
| --- | --- | --- |
| [![Tea hero](docs/examples/tea-set/hero-1.jpg)](docs/examples/tea-set/README.md) | [![Complete mug hero](docs/examples/mug-complete/hero-1.jpg)](docs/examples/mug-complete/README.md) | [![Round 2 mug hero](docs/examples/mug-round2/hero-1.jpg)](docs/examples/mug-round2/README.md) |
| 3 heroes + 8 detail panels | 3 heroes + 8 detail panels | 3 heroes + 4 detail panels |
| [Full page · 1080 × 11520](docs/examples/tea-set/detail-long.jpg) | [Full page · 1080 × 11520](docs/examples/mug-complete/detail-long.jpg) | [Full page · 1080 × 5760](docs/examples/mug-round2/detail-long.jpg) |

<details>
<summary>Expand tea and mug detail-page overviews</summary>

[![Tea eight-panel overview](docs/examples/tea-set/detail-overview.jpg)](docs/examples/tea-set/detail-long.jpg)

[![Complete mug eight-panel overview](docs/examples/mug-complete/detail-overview.jpg)](docs/examples/mug-complete/detail-long.jpg)

[![Round 2 mug four-panel overview](docs/examples/mug-round2/detail-overview.jpg)](docs/examples/mug-round2/detail-long.jpg)

</details>

These three studies used `gpt-6-luna` and `gpt-image-2.5-flare` at `low` quality. Outputs retain review warnings or incomplete reviews; they are not certified listing-ready assets. [All cases, source photos and notes](docs/examples/README.md).

## Desktop downloads

Download from [Releases](https://github.com/ziguishian/MxPage/releases/latest):

| Platform | v0.4.1 asset |
| --- | --- |
| Windows x64 installer | `MxPage-0.4.1-windows-x64.exe` |
| macOS Apple Silicon disk image | `MxPage-0.4.1-macos-arm64.dmg` |
| Windows x64 | `MxPage-0.4.1-windows-x64.zip` |
| macOS Apple Silicon | `MxPage-0.4.1-macos-arm64.zip` |
| macOS Intel | `MxPage-0.3.2-macos-x64.zip` |

Extract the entire ZIP and open `MxPage.exe` or `MxPage.app`. No separate Node.js installation is needed. The Mac app can be moved to Applications. These are installation-free archives; user data stays in the OS data directory rather than beside the executable:

- Windows: `%APPDATA%/MxPage/`
- macOS: `~/Library/Application Support/MxPage/`

Quit and back up that directory before replacing application files. Packages have no commercial signing certificate or Apple notarization; macOS uses ad-hoc signing. The OS may require confirmation of the trusted source. Verify downloads with `SHA256SUMS.txt`.

## First run

CloseAI's root and `/v1` endpoints offer GPT Image 2.6, 2.5, 2, 1.5, 1 mini and DALL·E in model settings. Marketplace entries missing from the key's catalog are labeled for manual selection. CloseAI determines access when a request is submitted. GPT Image uses standard Images endpoints. Native Claude and Gemini requests use the documented `/anthropic` and `/google` prefixes.

Catalog HTTP 401 means the provider did not accept the key; 403 means access was denied. Missing local credentials have a separate error and never reach the upstream. Failed refreshes/saves preserve browser credentials, and changing services does not reuse the previous service's key. Catalog-only refresh checks access without invoking models.

Business operations such as product recognition also report missing browser credentials as a configuration error (400), rather than a generic 500. The product configuration page links to credential settings. Browser storage is separate across browsers, devices, and `localhost` / `127.0.0.1` origins.

Catalog-listed Gemini Image / Nano Banana models support editing with images and instructions, making them available for editing and translation. This does not imply mask support. Detection preserves original provider IDs and never invents missing catalog entries.

Xiaohongshu tasks resolve 1–8 portrait cards independently (five by default). Chinese briefs accept counts using either “张” or “页”; references to the first or last page do not change the total. Start errors remain visible so the same project can continue after correction. Captions, titles and hashtags survive checkpoints.

New Xiaohongshu tasks include five layout prompt presets: editorial infographics, dark system magazines, photographic lifestyle magazines, whitespace handbooks and warm line-art stories. The planner selects by topic while respecting explicit user preferences. Planning controls content density; art direction sets a shared palette, typography and margins with distinct cover, process and comparison layouts, without extra model calls. Rules are saved with each task; existing tasks retain their original prompts. Results use a thumbnail overview and a full-image gallery with arrow-key navigation, thumbnail jumps, original-size viewing, individual downloads and ZIP export.

1. Bottom-left avatar menu → API configuration: enter your own compatible endpoint/key.
2. Discover models and check the connection. Use “仅刷新模型列表” (refresh catalog only) to update the catalog without text, vision or image calls. CloseAI also offers labeled marketplace image models for manual selection.
3. Model choices save automatically. New operations use the selected role defaults; queued and resumed tasks keep their saved settings. Only discovered model IDs are listed. Lightweight text/vision checks automatically resolve protocols and output formats, without manual compatibility controls. Official native origins use their native formats; general gateways prefer Responses. Business requests never switch protocol or resend on failure. Responses image tools and specialized image operations are not supported. See [provider compatibility](docs/provider-compatibility.md).
4. Upload references and known facts, then confirm supplemental answers. Specification tables may declare a shared unit in the question; invalid candidates show the validation reason, and existing valid choices need no regeneration.
5. Start with a small set at low quality and review cost/output before scaling up.

Model credits and fees are separate. Discovering a model does not verify every image parameter supported by a gateway.

Either hero or detail image counts can be zero to generate only the other type; they cannot both be zero. Single-product and batch tasks share this validation, and saving, reopening or regenerating preserves zero.

## Workflow and recovery

```text
PREPARE → PLAN → WAITING_INPUT (if needed) → ART_DIRECTION
        → WAITING_PROMPTS (preview, edit and approve each page's prompt)
        → GENERATE (missing images only)
        → COMPLETED / PARTIAL / FAILED
```

New single-product and batch detail tasks pause after storyboarding. All complete image prompts are expanded on one page for editing, with a shared save and approval action to begin generation. Saved edits survive refresh and resume; duplicate approvals do not dispatch images again. Older tasks and XHS keep their existing flow. Approved prompts override the original visual direction and visible copy during generation.

Resume reuses completed plans, storyboards and assets. Request IDs are persisted before dispatch; heartbeat leases guard writes. Stop prevents new dispatches while issued requests drain and retain results.

Product planning allows up to 180 seconds for a complete response. HTTP 200 or an opened stream does not imply completion. A local deadline reports the wait limit and pauses with an uncertain request; retry still requires explicit authorization.

**Uncertain paid requests are not automatically resent.** Timeouts, disconnects and invalid responses require explicit retry authorization. Quality review is disabled; existing images remain unchanged on resume. Canonical text comes from `textBlocks[].text`; local code wraps text and preserves known parameters, units and table cells while allowing natural rephrasing.

All images saved means generation is complete. Historical review failures no longer block completion, and no new review result is fabricated. Supplemental requests, manual edits and authorized retries may add calls. Earlier workflow versions remain viewable/exportable and do not enter V4 automatically. [Recovery details](docs/workflow-v4-reliability.md).

## Source setup

Requires Git, **Node.js 24** and npm.

```bash
git clone https://github.com/ziguishian/MxPage.git
cd MxPage
npm ci
```

Copy `.env.example` to `.env` (`Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` on macOS/Linux), set your own `APP_SECRET`, then:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run docs:sync
npm run dev
```

Open `http://localhost:3000`. Source defaults: `prisma/dev.db` and `storage/`. Production uses `npm run build` then `npm start`; first stop any dev server sharing `.next`. Desktop output uses `.next-desktop` separately.

Repeated startup reuses the workspace service. Unrelated port conflicts fail without changing ports or clearing caches. The default binding is `127.0.0.1:3000`; explicit `--hostname` / `--port` overrides are supported. Clearing browser site data removes unfinished IndexedDB upload drafts.

`DATABASE_URL` and `STORAGE_ROOT` configure data paths. `LOCK_BASE_URL` optionally fixes a private gateway. `NEXT_PUBLIC_SITE_URL` supplies an optional public origin for brand metadata; leave unset locally. It does not publish a marketing website: all workspace routes, including `/`, remain `noindex` and outside the sitemap. Only the static `/llms.txt` is crawlable when a public origin is configured. Robots directives are not access control: add authentication, TLS and isolation before publicly exposing this personal workspace.

## Frequently asked questions

### Is MxPage a free AI e-commerce image generator?

The source is MIT-licensed and can be self-hosted. Model credits are not included. Recognition, planning, image generation, editing and translation may incur provider charges. Start with one image and review your provider's bill before scaling up. [Billing details](docs/api-billing.md).

### Can I generate only hero images or only detail images?

Yes. Detail tasks accept 0–10 hero images and 0–20 detail images, with at least one image in total. Xiaohongshu tasks independently accept 1–8 portrait cards, defaulting to five.

### Which providers and protocols work?

Configure an endpoint and your existing API key, discover models, then save role defaults. Text/vision support automatic Responses, Chat Completions, Anthropic Messages and Gemini compatibility. Images use standard Images, Gemini or documented EvoLink async contracts. A provider's pricing catalog does not prove access for your key. See [compatibility limits](docs/provider-compatibility.md) and the separate [live acceptance scope](docs/provider-live-acceptance.md).

### Does image translation rerun product planning?

No. Translation has its own fixed-prompt workflow and retains original/result comparison. Review generated wording and visual fidelity before publishing; pixel-perfect preservation is not guaranteed. [Translation workflow](docs/translation-workflow.md).

### Will resuming after a timeout repeat paid requests?

Completed steps reuse checkpoints. Saved upstream task IDs are queried instead of reposted. Uncertain requests are not automatically resent; they require explicit handling. The provider's bill remains authoritative. [Recovery rules](docs/workflow-v4-reliability.md).

### Does local deployment keep all images offline?

No. Projects and the database can stay local, but model requests send the needed images and descriptions to your configured provider. API keys stay in the current browser and are supplied to the local server per request. Browsers, devices and `localhost` / `127.0.0.1` have separate storage.

### Does it publish to marketplaces or control my desktop?

Platform presets produce images and copy; they do not publish to seller accounts. The separate Agent workspace and desktop control have been removed.

## Develop and package

```bash
npm test
npm run test:detail
npm run typecheck
npm run build:desktop
npm run dist:green       # Windows x64 ZIP on Windows
npm run dist:mac         # Current native architecture ZIP on macOS
npm run smoke:desktop   # Packaged SQLite/Prisma/sharp and local HTTP routes
```

Future runs of the [release pipeline](.github/workflows/desktop-release.yml) build and smoke-test on native Windows x64 and macOS Apple Silicon runners, publishing the EXE, DMG, both ZIPs and SHA256 sums only after all checks pass. The already-started v0.3.2 Intel Mac build follows the original pipeline; subsequent releases no longer produce Intel Mac packages. Developer data, keys and local test reports are excluded.

Stack: Next.js 14, React 18, TypeScript, Prisma/SQLite, OpenAI SDK and Electron. V4 is in `lib/detail-runs/`, translation in `lib/translation/`, usage/billing in `lib/monitor/`, desktop startup in `desktop/`.

Read [AGENTS.md](AGENTS.md) before code changes. [llms.txt](llms.txt) is the editable product/AI index; `npm run docs:sync` copies it to the app's `/llms.txt`. Older design documents remain historical; current code, tests and V4 documentation take precedence.

## Costs and data

Upload checkpoints update small records while original Files are stored once, with legacy draft recovery. Work cards use cached WebP thumbnails without replacing original/result images. `npm run test:all` runs isolated service tests, type checks and browser regression. See [Browser regression](docs/browser-regression.md).

Settings → Data management shows storage paths, creates local database/asset backups, previews verified recovery of missing projects, and restores recycled works. Recovery preserves existing project IDs and edits. Uploads validate actual format, size and pixel limits without rewriting original bytes. See [Data management](docs/data-management.md).

Completed translation results stop polling and sync once when the page regains focus. The idle global queue checks every 30 seconds and pauses while hidden. Work covers prefer the current selected result in section order, falling back to the source image. Original comparison images and existing assets remain available.

- MIT software does not include model credits. Generation, edits, translation and authorized retries may cost money.
- Monitoring distinguishes returned amounts, usage-based estimates, rough estimates and unpriced records. CNY conversion is configurable, not a live settled bill. [Billing](docs/api-billing.md).
- API keys stay in the current browser's local storage and request context, not the project database. Desktop and ordinary browser settings are separate.
- Files can remain local, but inference images/text go to the configured provider. Generation is not fully offline.
- Review product identity, translations, parameters and claims before publication. Selected simulated suggestions retain provenance and must not be represented as measured/certified facts.

[Translation](docs/translation-workflow.md) · [Task queue](docs/global-task-queue.md) · [Issues](https://github.com/ziguishian/MxPage/issues) · [MIT license](LICENSE)

Copyright © 2026 灵矩绘境 · MxPage / MatrixInspire.
