# Changelog

> **Language**: **English** | [简体中文](./CHANGELOG.zh-CN.md)

## v2.10.0 (2026-12-25)

### Compact 8-Tool MCP Default, Agent-Native Quickstart & Demo, Public `OSS-EVAL-v1` Benchmark, Governance & 11 Verified Starters
- **5-Minute Agent-Native Entry & Cohesive 8-Tool Default MCP Profile (`@agentprismform/agent-plugin`)**:
  - Consolidated the default `tools/list` surface to **8 cohesive action-routed tools** (`form_schema`, `form_verify`, `form_theme_set`, `form_preview_app`, `form_preview`, `form_deliver`, `form_hub`, `form_intake`), cutting tool-schema prompt payload by **>45%** while keeping `--profile full` (all 28 granular tools) and 100% legacy tool-name call compatibility.
  - Added brand-neutral 5-minute Agent-Native quickstart ([`docs/quickstart-agent-native.md`](./docs/quickstart-agent-native.md)) covering Antigravity, Claude Code, and Cursor setup paths plus a self-contained zero-key stdio MCP demo ([`examples/agent-native-intake-demo.mjs`](./examples/agent-native-intake-demo.mjs)) demonstrating 1ms Fast-Path extraction, CRITICAL PII holds, `FORBIDDEN_FIELD` sovereign redlines, and fail-closed finalization.
- **Public Zero-PII Benchmark `OSS-EVAL-v1` & Grounding Hardening (`@agentprismform/intent-fill`)**:
  - Published [`benchmarks/oss-eval-v1/`](./benchmarks/oss-eval-v1/) (6 public domains × 12 cases = **72 synthetic zero-PII cases**, 0 redline violations, standalone offline runner + optional `--live` multi-model runner with `multiModelPass: passedModels >= 2`).
  - Hardened `evaluateTextGrounding`, Wave 0 self-correction / unverified hypothesis preservation, oversized-option demotion, numeric-keyboard prose guards, sibling mention deduplication, and `mention_only` isolation. On clean `OSS-EVAL-v1`, live dual-model evaluation (`DeepSeek-V4-Flash` & `DeepSeek-V4.1-Flash`) achieved **99.56% field recall** (225/226), **0.00% false-fill**, **100.0% verified & inferred precision**, and **0 / 72 redline violations** (`2/2` models passing all 6 frozen gates). Legacy enterprise schemas with duplicate/ambiguous labels or unmodeled remote dictionaries should run `schema-governance` readiness checks before rollout.
- **Lightweight `schema-governance`, Zero-PII `diagnoseFormConversion` & Design Partner Playbook**:
  - Added declarative `RuleMacro` compiler (`safe-v1`), `ControlRecommender` morphology hints, `auditAiIntakeReadiness` (0–100 score/grade), zero-PII `TelemetryAdvisor` (`diagnoseFormConversion`) conversion patch recommendations, and [`docs/design-partner-playbook.md`](./docs/design-partner-playbook.md) documenting L0 Core vs L2 Domain Adapter rollout.
- **Cross-Platform Compound Presentations, Miniapp Parity & 11 Verified Clone-and-Run Starters (`examples/` & `AgentPrismForm-Renderers`)**:
  - Added `GroupPresentationConfig` (`credential-ocr-card` & `loan-quote-card` with reference calculator + optional host `calculateLoanQuote`) across Vue Modern, React Web, and WeChat Miniapp with zero changes to flat submission keys.
  - Shipped WeChat Miniapp `list-control`, in-page `<canvas type="2d">` `signature-pad`, PII-masked `review-summary`, default field-level incremental `setData`, and zero-PII `telemetry.js`.
  - Added & smoke-verified **11 clone-and-run framework starters** (7 in core incl. **React Hook Form + Shadcn/UI**, **Vue 3 + Element Plus / Vant**, **Ant Design v5**, **Shadcn + Zod v4**, **Custom Headless**, **Cloudflare Worker**, **Node/Docker**; 4 in `AgentPrismForm-Renderers` with self-contained `./sample.schema.json` for Vue 3 / React 18 host adapters).

## v2.9.1 (2026-12-18)

### Runtime & Cognitive Intake Hardening (`@agentprismform/core` & `@agentprismform/intent-fill`)
- **Hidden-Field Async Validation Parity (`@agentprismform/core`)**:
  - Updated `FormCore.collectFormDataAsync()` so hidden fields (`visible === false`) skip validation even when `collectWhenHidden: true`, matching `validateAll()` and `collectFormData()` while preserving hidden-value submission; cleared `field.errMsg` when `serverValidate` succeeds on retry.
- **EntityResolver, Structured Select & Retry Recovery Fixes (`@agentprismform/intent-fill`)**:
  - Fixed `CognitiveIntakeSession` `mention_only` ingestion so short search queries reach configured `EntityResolver` plugins instead of being prematurely dropped by the target field's final-value regex rules (while strictly preserving `forbidden`, anti-fabrication, and PII-stripper guards).
  - Fixed `finalizeAsync()` retry deadlock after a transient `serverValidate` rejection by tracking and clearing only prior server-validation error keys before re-running synchronous & asynchronous gates.
  - Fixed `coerceValueForItem` on `select`/`radioGroup` controls to extract `.code` from structured `{ code, name }` option values instead of coercing them to `"[object Object]"`.

## v2.9.0 (2026-12-18)

### Pluggable Domain Adapter SPI, Remote Data Extensions & Headless Co-pilot Bridge (`@agentprismform/intent-fill`)
- **Unified Domain Plugin Contract (`IntakeDomainPlugin`)**:
  - Added `plugins?: IntakeDomainPlugin[]` on `CognitiveIntakeSessionOptions` so independent vertical/enterprise adapter packages can plug into the L0 kernel via pure composition (`normalizeSchema`, `classifyFieldPolicy`, `classifyFieldRisk`, `optionsProvider`, `entityResolvers`, `derivationProviders`, `inferSemanticSlot`) with zero business coupling inside the core packages.
  - Enabled namespaced custom semantic slots (`<domain>.<slot>`) in `SemanticProfileVault` while strictly preserving high-sensitivity PII redlines.
- **Remote Options, Entity Resolution & Async Server Validation**:
  - Wired `resolveSliceFieldOptions`, `CognitiveIntakeSession`, `derivations.ts`, and `enrichment.ts` to read live `FormCore` runtime `fields[key].options` first, immediately unlocking remotely fetched dictionaries.
  - Added `RemoteOptionsProvider` SPI (TTL cache, timeout fail-open, `dependsOn` cascading refresh via `refreshRemoteOptions()`) and `EntityResolver` SPI (PII-stripped query guard, structured object/array `alternatives`, and atomic multi-field `sideEffects` writeback via `confirmHypothesisAlternative()`).
  - Extended `FormCoreLike` with optional `fetchApi`, `setControlOptions`, and `collectFormDataAsync`, and added fail-closed `finalizeAsync()` to enforce remote `serverValidate` checks.
- **Sovereign Action Receipts & Headless In-Place Co-pilot Bridge**:
  - Added `completeSovereignAction(key, value, { receiptId, displayValue, sideEffects })` to record external host receipts (biometrics, e-sign, OAuth, maps) into `EvidenceGraph` & `ProvenanceLedger` and unblock `sovereignActions`; hardened `applyVerifiedFact` so LLM/OCR extraction can never write to `forbidden` fields.
  - Exported `createFormCoreIntakeBridge()` to attach `CognitiveIntakeSession` headlessly onto any existing `FormCore` + host renderer with bidirectional manual-edit sync and per-field `FieldOverlayState` projections.

## v2.8.0 (2026-12-17)

### Security, Global MCP DX & Headless Hardening
- **Global MCP DX & Zero-Filesystem Inline JSON (`@agentprismform/agent-plugin`)**:
  - Upgraded all **28 MCP tools** with concise English-first bilingual descriptions and added an English Quick Reference to OSS `SKILL.md`.
  - Enabled **inline JSON object inputs** (`schema`, `ops`, `before`, `after`, `scenario`, `target`, `data`, `mapping`, `themeConfig`) across 12 authoring, contract, hub, preview, and intake tools so Claude Desktop and sandboxed MCP hosts work with zero temp files; added JSON-RPC `-32700` parse-error handling.
  - Added `claude-desktop` and `vscode` targets to `npx @agentprismform/agent-plugin install`.
- **Eval-Free Sandbox & JSON Schema Alignment (`@agentprismform/core`)**:
  - Fixed `FormCore._applyRelations` to forward `expressionOptions` into `resolveRelations`, closing a sandbox bypass when `{ trust: 'untrusted', dialect: 'safe-v1' }` is configured, and added safe `value = <expr>` prefix handling in `safe-v1`.
  - Updated `fromJsonSchema()` to emit `safe-v1` compatible expressions (`num(value)`, `len(str(value))`, `bool(value)`), added `initRelationsAtStart: true` on `if/then` triggers, and made `safe-v1` helpers available as non-shadowing defaults in legacy mode.
- **MCP Gate, Security & Privacy Hardening (`@agentprismform/agent-plugin` & `@agentprismform/intent-fill`)**:
  - Aligned `form_schema_selftest` execution with documented `validateAll`, `expect.errMsg`, and `expect.relationApplied` assertions (fixing silent false-passes).
  - Wired `publishedKeys` enforcement into `validateFormSchemaGovernance`, rejected unknown/malformed patch operations fail-closed in `applyFormSchemaPatch`, gated China-only mobile regex enrichment behind schema locale detection, and made `writeJsonAtomic` truly atomic via temp-file rename.
  - Added SSRF protection (blocking loopback, RFC1918, cloud metadata `169.254.169.254`, IPv6 local/mapped ranges, DNS private lookups, and redirects) to `form_hub_webhook`, and hardened local `form_intake_*` sessions with `0700/0600` permissions, 24h TTL auto-purge, and post-finalization on-disk PII scrubbing.
- **Bundle Slimming, Self-Host Hardening & Hygiene**:
  - Removed prebuilt `mountCognitiveIntake` DOM UI from `@agentprismform/intent-fill/browser`, cutting the headless browser bundle by **44% gzip** (`176 KB → 98.7 KB gz`).
  - Removed 1.32 MB of dead V1 studio preview assets from `@agentprismform/agent-plugin` (`3.1 MB → 1.8 MB`), synced `SERVER_INFO.version` & `SKILL.md`, shipped bilingual npm READMEs for all 4 core packages, added CORS / `OPTIONS` preflight / optional Bearer auth / 10s webhook timeouts to self-host Docker & Cloudflare Worker examples, added runnable `package.json` + `tsconfig.json` to `examples/shadcn-zod-headless`, and tightened `auditOssRelease` hygiene gates.

## v2.7.0 (2026-12-16)

### Changed & Added (3-Repo Architecture Decoupling + iPhone 18 Fixed Mobile Preview + Benchmarks + Shadcn/Zod Headless Example)
- **Clean 3-Repo Open-Source Decoupling**:
  - Focused `AgentPrismForm` strictly on **4 framework-agnostic core packages** (`@agentprismform/core`, `@agentprismform/intent-fill`, `@agentprismform/agent-plugin`, `@agentprismform/templates`).
  - Split official zero-dependency multi-platform UI reference renderers (6 packages: `render-vue`, `render-web`, `render-miniapp`, `render`, `render-task`, `render-ui`) into dedicated companion repository `AgentPrismForm-Renderers`.
  - Removed duplicated `packages/prism-inference` copy from the core repo (maintained exclusively in companion repository `prism-inference`).
- **Fixed iPhone 18 Mobile Preview Viewport (`@agentprismform/agent-plugin`)**:
  - Upgraded the SEP-1865 MCP App & standalone offline preview mobile frame to an iPhone 18 6.3" logical baseline (`402 x 874 px`, dynamically clamped to `min(874px, calc(100dvh - 84px))` to prevent double scrollbars) with pinned header/footer, smooth internal scrolling, in-device cascader/address bottom sheet, and automatic native full-bleed unwrapping on real phones (`@media (max-width: 520px)`).
- **Developer Experience, Examples & Transparent Benchmarks**:
  - Added zero-install root `npm test` (`scripts/smoke-test.mjs`) verifying all 4 core packages, `FormCore` + `fromJsonSchema`, zero-Node browser bundle hygiene, and all **28 MCP tools**.
  - Added `examples/shadcn-zod-headless/` demonstrating 100% headless Shadcn/UI + Zod v4 Cognitive Intake in ~60 lines.
  - Published sanitized 192-case `IF-EVAL-v1` 3-arm ablation benchmark reports (`docs/BENCHMARKS.md` & `docs/BENCHMARKS.zh-CN.md`).
  - Unified metadata counts across manifests and docs (**28 MCP tools**, **6 unified skins**, **4 core packages**).

## v2.6.0 (2026-12-08)

### Added (Speech/OCR Gateway SPI Hardening + Zero-Dependency BFF Proxy + Subpath Exports)
- **Resilient Speech & OCR Provider SPI (`@agentprismform/intent-fill/providers`)**:
  - Added `PrismGatewayError` (preserving `status`, `code`, `reqId`, `retryAfterSec`, and `retryable`), bounded `429 Retry-After` & `503` backoff retries on final requests, and fail-open busy degradation on `partial: true` live previews without blocking finalization.
  - Added `checkReady()` (`GET /v1/ready`) and `fetchHotwordsFromSchema()` (`POST /v1/asr/hotwords/from-schema`) on `PrismSpeechProvider`, plus WeChat Miniapp `wx.request` response header adaptation and automatic hotword refresh on scene switch in `createLocalCognitiveTransport`.
- **Zero-Dependency BFF Proxy Helper (`@agentprismform/intent-fill/server`)**:
  - Exported `createPrismBffProxy` (`forward` and `handleNodeRequest` compatible with Node `http` / Express) with route allowlisting, server-side `Authorization: Bearer` injection, 16MB body limit, 50s timeout, and `Retry-After` forwarding.
- **Complete Subpath Exports & Legacy TypeScript Compatibility**:
  - Added `./ui/bundle`, `./providers`, `./server`, `"browser"` conditional root entry, and `typesVersions` so both modern `bundler`/`node16` and legacy `moduleResolution: "node"` consumers resolve cleanly.

## v2.5.0 (2026-12-06)

### Added & Hardened (FormSchema AI-Intake Governance Autofix + Intake Precision & Anti-Fabrication Redlines)
- **AI-Intake `FormSchema` Static Diagnostics & Non-Destructive Autofix (`schema-governance` & `@agentprismform/agent-plugin`)**:
  - Added 5 static AI-intake governance warnings in `validateFormSchemaGovernance`: `DUPLICATE_FIELD_LABEL`, `EMPTY_OR_PLACEHOLDER_LABEL`, `REMOTE_DICT_NO_STATIC_OPTIONS`, `SEMANTIC_TYPE_MISMATCH`, and `OVERSIZED_STATIC_OPTIONS`.
  - Added `suggestAiIntakeGovernancePatches` and `applyAiIntakeGovernanceAutofix` to generate and immutably apply atomic `PATCH_FIELD` fixes without touching any published `fieldKey`; surfaced `autofixSuggestions` directly in `schemaValidate`.
- **Cognitive Intake Engine Precision & Redline Hardening (`@agentprismform/intent-fill`)**:
  - **Duplicate-Label Disambiguation & Compact Options (`slicer.ts`)**: Qualified duplicate labels with `[groupTitle]` prefixes, compacted oversized static option lists (>30 items) via utterance-aware matching, enabled extraction for static-option `cascader` fields, and blocked auth/empty-label `slider` controls as `forbidden`.
  - **Wave 0 Self-Correction & Mention Isolation (`cognitive/derivations.ts`, `cognitive/session.ts`)**: Guarded Wave 0 against locking initial pre-correction values or broadcasting across duplicate slots, passed `dictionaryBundle` consistently across all `buildActiveContextSlice` & grounding paths, and strictly isolated `mention_only` values from `VERIFIED_FACT`.
  - **Clause-Level Anti-Fabrication Redlines & Reasoning Budget (`cognitive/session.ts`, `adapters.ts`)**: Blocked clauses requesting fabricated/fake/placeholder values while preserving legitimate clauses in the same utterance (`0` redline violations and `100%` JSON validity across 192 multi-domain eval cases, `92.8%` field recall, `~1.9s` p50 latency with `reasoningEffort: 'low'`).

## v2.4.0 (2026-12-04)

### Added (Progressive Wave Streaming + 4-Tier Confidence UI + BYO Streaming LLM)
- **Progressive Wave Streaming on Local Transport & Headless Controller (`@agentprismform/intent-fill/ui`)**:
  - Implemented `ingestStream(args, onFrame)` on `createLocalCognitiveTransport` emitting live `wave0` → `llm_field` → `wave1` → `wave2` frames directly from `CognitiveIntakeSession`.
  - Upgraded `createIntakeController` snapshot with `progressStage`, `lastStreamFieldKey`, and `waveTimings` so Headless & Chat UIs stream field updates progressively.
  - Added `onProgressFrame` callback to `MountCognitiveIntakeOptions` and upgraded `createOpenAICompatibleIntentAdapter` with true SSE `stream: true` field-by-field streaming + `confidenceTiering` (`{ patch, inferred, quotes }`) support; re-exported all model adapters from `@agentprismform/intent-fill/ui` and `ui.browser.js`.
- **Full 4-Tier Confidence UI Across All Embedded Views**:
  - Surfaced **Verified** (`✓`), **Inferred High/Medium Hypotheses** (`✦` with human reason + 1-tap Confirm/Edit/Reject), **Optional Low-Confidence Weak Suggestions** (`○` dashed non-blocking pills), **Conflicts** (`⚠` 2-choice resolver), and **Sovereign Red Lines** across Focus Flow, Living Prose, Classic Form, and Chat Intake.
- **Playground BYO Model Engine**:
  - Upgraded Playground defaults to realistic freeform natural speech demonstrating all 4 confidence tiers immediately with zero backend, plus a clean **BYO LLM** panel supporting OpenAI-compatible APIs (OpenAI / DeepSeek / Qwen / Gemini / `prism-inference`) and local Ollama with browser-only `sessionStorage` keys and live Wave 0 → Wave 1 streaming telemetry.

## v2.3.0 (2026-12-04)

### Added & Fixed (Mobile Ergonomics + All 5 Selectable Interaction Paradigms)
- **Bottom-Pinned Mobile Input Dock (`输入框吸底`)**:
  - Pinned `.apf-emb-action-bar`, `.chat-dock`, and `.hl-dock` cleanly to the bottom of the mobile viewport (`position: fixed; bottom: var(--vv-kb, 0px)`) with `env(safe-area-inset-bottom)` clearance and live `visualViewport` keyboard tracking (both `resize` and `scroll`), plus bottom-anchored dock layout on the desktop 390px canvas.
- **Zero Mobile Viewport Zoom / Scale on Input Focus (`移动端聚焦零缩放`)**:
  - Enforced computed `font-size: 16px` and `transform: none` on all mobile inputs, textareas, and selects inside both `@agentprismform/intent-fill` SDK styles and Playground 2.1, preventing iOS Safari auto-zoom on focus; replaced native mobile topbar `<select>` with a non-zooming sheet trigger pill.
- **All 5 Interaction Paradigms Selectable & Live-Experienceable (Mobile + Desktop)**:
  - Added a first-class 5-paradigm mode bar across both Mobile (sticky horizontal strip) and Desktop: **Focus Flow** (`flow`), **Living Prose** (`prose`), **Classic Form** (`classic`, newly implemented inside embedded SDK shell), **Chat Intake** (`chat`, conversational assistant with quick-reply chips & inline Sovereign Red Line card driven by `createIntakeController()`), and **Headless HUD** (`headless`).
  - Added `setView(view)`, `getView()`, `editField(key, value)`, and `onViewChange` on `MountedCognitiveIntake` so switching across paradigms preserves live filled form state seamlessly.

## v2.2.0 (2026-12-04)

### Added & Polished (Playground 2.0: Separate Native Mobile vs. Dark Obsidian 3-Act Desktop Architecture)
- **Unified Flagship Playground 2.0 (`docs/playground/index.html`)**:
  - **Dedicated Native Mobile Experience (`<= 820px`)**: Full-bleed `100dvh` live intake directly on the phone screen — zero desktop control clutter stacked above, zero fake phone bezel or fake notch, 1-line guided try bar, and a native spring Bottom Sheet (`Tune`) housing 6-skin customization, live JSON Schema editing, and JSON/Code inspection.
  - **Restrained Dark Obsidian 3-Act Desktop Stage**: Act 1 (*Cognitive Intake* — clean hero + editable 1ms utterance composer + 6 quick theme dots + frameless studio stage + collapsible payload drawer), Act 2 (*Skins & Headless* — full 3-tier customizer + live synchronized 5-line SDK code), Act 3 (*JSON Schema & Platforms* — live Draft 2020-12 compiler + embedded Multi-Platform Vue/React/Miniapp showcase at `render.html`).
  - Preserved backwards compatibility for `intake.html` via instant query-preserving redirect.
- **Full Dark Obsidian Token Parity & English FocusDeck Localization (`@agentprismform/intent-fill/ui`)**:
  - Completed `.theme-dark` contrast coverage for empty/active inputs, option pills, chapter tabs, focus cards, embedded assist bars, and bottom sheets; localized `focusDeck` chapter labels and inline `Save` action for English schemas.

## v2.1.0 (2026-12-04)

### Added (Standard JSON Schema / Zod v4 Native + 6-Skin Mobile Cognitive Intake & Zero-Backend Live Sandbox)
- **Standard JSON Schema Adapter (`fromJsonSchema` / `isJsonSchema` / `ensureFormSchema` in `@agentprismform/core` & `@agentprismform/intent-fill`)**:
  - Deterministically compiles Draft-07 / 2019-09 / 2020-12 JSON Schema, OpenAPI schemas, and Zod v4 `z.toJSONSchema()` outputs into native `FormSchema` with full `$defs/$ref` resolution, nullable unions, `oneOf`/`enum` radio & select controls, integer steppers, multi-select `checkboxGroup`, repeatable object `list` sub-forms, nested object section groups, `x-prism-type` overrides, and reactive `if/then` conditional visibility relations.
  - Both `mountCognitiveIntake({ schema })`, `createLocalCognitiveTransport({ schema })`, and `createIntakeController({ schema })` now seamlessly accept either native `FormSchema` or Standard JSON Schema.
- **Universal 3-Level UI Customization & Mobile Ergonomics (`@agentprismform/intent-fill/ui`)**:
  - Added 6 scoped CSS-token skins (`warm-paper`, `tdesign`, `bank-navy`, `fin-minimal`, `clean-outline`, `dark-obsidian`) compatible with `ThemeConfigJson`, fixed Dark Obsidian contrast tokens, auto-localized English Living Prose & sign-off flows, added declarative interaction capability toggles + `renderers.renderFieldControl` slot overrides + 100% framework-agnostic `createIntakeController()`, and exposed `ingestText()` on mounted instances.
  - Added prebuilt zero-Node browser IIFE bundle (`packages/intent-fill/dist/ui.browser.js`) plus bilingual deterministic in-browser extraction for zero-backend deployments.
- **Interactive Zero-Backend GitHub Pages Sandbox (`docs/playground/intake.html`)**:
  - Try 1-click simulated voice/text extraction, switch all 6 skins + brand colors + Mobile 390px vs Desktop + 100% Headless HUD, and edit/compile any Standard JSON Schema live in the browser with zero setup.

## v2.0.0 (2026-11-30)

### Added (Dual-Track Conversational & Multimodal Intent-Fill + Agent Real-Time Intake)
- **New 10th Package — `@agentprismform/intent-fill` (Model-Agnostic Intent-to-Form Runtime)**:
  - **Shared Deterministic Core**: Wraps real `FormCore` without modifying its semantics, adding Revision-Ticket concurrency race protection, two-pass same-sentence BFS conditional reveal, deterministic `FillPlanner` (auto-detecting `micro` / `branching` / `multi-beat` + pruned field counts + quick chips), versioned `DictionaryMatcher` (verbatim mention capture, multi-candidate disambiguation & stale token rejection), and **sovereign red lines** (`agreement`, `signature`, `imageUpload`, `verifyCode` are strictly non-extractable).
  - **1ms Deterministic Fast-Path**: Intercepts unambiguous short answers (single option labels, switches, Chinese/Arabic numerals, pure phone/email) in ~1ms with zero LLM calls while routing rich multi-clause sentences to the configured SLM/LLM adapter.
  - **Local / On-Device & Multimodal Vision Adapters**: Built-in `createOllamaIntentAdapter`, `createOpenAICompatibleIntentAdapter`, `createHttpIntentAdapter`, and 1-function `createOnDeviceBridgeAdapter` (`invoke` + `invokeVision` for iOS MLX Swift / Android MNN / WebGPU WebLLM), plus `buildSliceJsonSchema` for constrained decoding and `extractFromImage` for direct business-card / chat-screenshot-to-card extraction.
  - **100% Zero-Node `@agentprismform/intent-fill/browser` Export**: Ships dual ESM/CJS + `.d.ts` for both Node (`.`) and browser/mobile WebView/React Native (`./browser`) with a static zero-`node:*` import gate.
- **25 MCP Tools in `@agentprismform/agent-plugin` (+5 Real-Time Agent Intake Tools)**:
  - Added `form_intake_start`, `form_intake_turn` (supporting direct 0ms Agent `patch`/`mentions`, raw speech/text via Fast-Path or local SLM, AND `imagePath`/`imageBase64` multimodal vision extraction), `form_intake_confirm`, `form_intake_status` (PII-masked summary + `handoffRecommended`), and `form_intake_finalize` (fail-closed `FormCore` gate emitting a standard `SubmissionEnvelope`).
  - Shared persisted session store enables seamless **Agent → Human Handoff** (Agent collects conversational fields in chat, human reviews the live Pass Card and completes sovereign agreement + handwritten signature).

## v1.4.0 (2026-11-30)

### Added (Agent-First Closed-Loop Delivery)
- **Auto-Detecting `form_scaffold_host` / `scaffold-host` (`platform: "auto"` default)**:
  - Agents no longer need to guess or ask humans for the target stack. Calling `scaffold-host` (CLI or MCP) without `--platform` automatically scans the workspace (`package.json`, `project.config.json`, `app.json`) and delivers:
    - Vue 3 / Nuxt repo → `<CompName>.vue` + 1-package `@agentprismform/render-vue`;
    - React 18 / Next.js repo → `<CompName>.tsx` + 1-package `@agentprismform/render-web`;
    - WeChat Miniapp repo → native WXML/WXSS/JS page + 1-package `@agentprismform/render-miniapp` (now a true 1-package install with internal deps bundled in `dependencies`);
    - No frontend repo (Ops / PM / Backend / empty dir) → `standalone` zero-dependency `index.html` deliverable ready for static hosting.
- **Optional `submitUrl` Delivery Exit (Zero-Data Default Preserved)**:
  - `preview-html`, `release-export`, and `scaffold-host` (both CLI `--submit-url` and MCP `submitUrl`) now accept an explicit `http://` or `https://` submission endpoint without mutating source `FormSchema`. When omitted, standalone HTML remains 100% offline with zero outbound calls; when provided, final submissions POST a standard JSON envelope with `Idempotency-Key`, ready for user webhooks or future hosted collection & analytics.
- **Agent-First Principles & npm Org Noise Reduction**:
  - Published bilingual [Agent-First Principles](./docs/AGENT_FIRST_PRINCIPLES.md), upgraded the OSS `SKILL.md` with reverse-authoring (PRD / OpenAPI / SQL / TS → FormSchema) and auto-delivery guidance, and clearly tagged npm package descriptions as `[PRIMARY ENTRY]` (`@agentprismform/agent-plugin`), `[Agent-Managed Runtime]` (3 platform renderers), and `[Internal Runtime]` (auto-installed engine layers).

## v1.3.1 (2026-11-30)

### Fixed (End-to-End Dogfooding Bugfixes)
- **Dynamic Conditional Visibility Fixed Across All 3 Runtimes**:
  - **React 18 (`@agentprismform/render-web`)**: Fixed `FormItem`, `FormGroup`, and `computeWebFormProgress` so fields starting with `item.visible: false` now dynamically appear when a BFS relation flips `field.visible = true`.
  - **Vue 3 (`@agentprismform/render-ui`)**: Unified `select`, multi-select, `radioGroup`, `checkboxGroup`, and list sub-select default value output to scalar string codes (matching React 18, `FormCore` relation `logic: "value === '...'"`, `schema-selftest`, and `schema-contract`; opt in to legacy `{ code, name }` objects via `valueType: 'object'`).
- **Required `agreement` Guard on `<PrismForm>` (Vue 3 & React 18)**: Both `<PrismForm>` facades now enforce required unchecked `agreement` checkboxes on submit with non-duplicating EN/ZH error messages.
- **Clean Agent Authoring DX**: Stripped dead internal V1 instructions from the OSS `SKILL.md`, embedded copy-pasteable JSON contracts for `schema-patch`, `relations`, and `schema-selftest`, enriched MCP tool descriptions, and hardened `applyFormSchemaPatch` against malformed `SET_FORM_META` / `ADD_GROUP` inputs.
- **UI & i18n Polish**: Auto-hid empty runtime groups in React 18, stacked React header title/description vertically, unified EN error badge copy (`1 issue` / `4 issues`), translated default `字段不能为空` errors in EN mode, prevented mixed EN/ZH select placeholders, moved Final HTML toast to the bottom so it never overlaps the progress bar, and increased mobile footer clearance.

## v1.3.0 (2026-11-30)

### Developer Experience (DX) Polish
- **One-Package, 5-Line `<PrismForm>` Facade (Vue 3 & React 18)**:
  - Install just **1 package** per platform (`npm install @agentprismform/render-vue` or `npm install @agentprismform/render-web`) — internal runtime dependencies are now pulled automatically.
  - Built-in `<PrismForm>` automatically manages `FormCore` lifecycle, single-field blur validation, BFS conditional relations, progress bar, step navigation, auto-scroll on submit error, and `validate() / getValues() / setValue() / reset() / getCore()` imperative handles.
  - Vue 3 now needs only **1 CSS import** (`import '@agentprismform/render-vue/style.css'`, which chains `render-ui/style.css` automatically).
- **Full React 18 Bilingual Parity (`en-US` / `zh-CN`)**: Added `FormWebLocaleContext`, `useWebLocale`, `useWebMessages`, and localized all React 18 controls, pickers, progress bar, step navigation, review mode, and algorithmic validators (`Mod-11`, `Luhn`, mobile, numeric range, date range, upload guards).
- **`createFetchHostHandlers` Factory**: Zero-dependency standard `fetch` adapter (exported from `render`, `render-vue`, and `render-web`) wiring `smsUrl`, `uploadUrl`, `searchUrl`, `addressUrl`, `selectOptionsUrl`, and dynamic auth headers in 3 lines.
- **Dual ESM + CJS Across All Headless Packages**: `@agentprismform/core`, `@agentprismform/render-task`, and `@agentprismform/render` now ship both `dist/index.mjs` (ESM) and `dist/index.js` (CJS) with conditional `exports`.
- **One-Command `npx @agentprismform/agent-plugin install`**: Supports direct `npx` installation without global install, automatically persisting the self-contained plugin into `~/.agentprismform/agent-plugin` when invoked from an ephemeral `_npx` cache.

## v1.2.0 (2026-11-30)

### Added & Fixed (Last-Mile Host Integration)
- **Precompiled `dist/` Across All Renderers**: `@agentprismform/render-ui`, `@agentprismform/render-vue`, and `@agentprismform/render-web` now ship prebuilt ESM (`dist/index.mjs`), CJS (`dist/index.cjs`), TypeScript declarations (`dist/index.d.ts`), standalone CSS (`./style.css`), proper `exports` maps, and npm registry metadata (`repository`, `homepage`, `bugs`).
- **20th MCP Tool — `form_scaffold_host` / `scaffold-host` CLI**: Drop a ready-to-mount form component + `form.bundle.json` + `types.d.ts` + `INTEGRATION.md` directly into your Vue 3, React 18, WeChat Miniapp, or Headless BYO-UI project right after editing in your AI Agent.
- **Zero-Broken-Import Hygiene Gate**: Fixed missing `resolve-control.ts` & brand-neutral `sampleData.ts` in `render-ui`, removed internal TDesign-only contract files, and added automated `auditRelativeImports` validation into `auditOssRelease`.
- **Automated npm Publishing Workflow & Zero-404 Install Guides**: Added `.github/workflows/publish-npm.yml` (with npm `--provenance` attestation support) plus immediate local-clone installation paths that work before npm publication.

## v1.1.0 (2026-11-30)

### Added
- **Full Bilingual Support (`en-US` / `zh-CN`)**: Zero-dependency i18n dictionary (`MODERN_LOCALE_KEY`) across Modern UI 24 controls, algorithmic validators, keypad, Retina signature pad, Agent Preview Shell, CLI/MCP `--locale`, 5 cross-industry bilingual starter packs, Pure Prism Showcase (`EN / 中文` live switch + root redirect), dual-language screenshots, and 100% parity bilingual repository docs & examples.
- **Custom Renderer & Bring-Your-Own-UI (BYO-UI) Seams**:
  - **Vue 3 (`@agentprismform/render-ui`)**: Unified `customControls` override/extension seam (`MODERN_CUSTOM_CONTROLS_KEY` + `<FormRender :custom-controls>`) resolving by `item.key → item.type → item.render → item.props.customControl`, preserving single-field blur validation, BFS relations, and error localization.
  - **React 18 (`@agentprismform/render-web`)**: Added `customControls` map and `renderControl` render-prop hook on `<FormRender>` plus `data-has-error="1"` / `data-custom-control="1"` DOM markers.
  - **Headless Starter**: Added [`examples/custom-renderer-headless/`](./examples/custom-renderer-headless/) demonstrating ~65-line BYO-UI integration with `@agentprismform/core` + `@agentprismform/render`.

## v1.0.0 (2026-11-30)

### Highlights
- **Framework-Agnostic Core (`@agentprismform/core`)**: Reactive `FormCore`, BFS relation graph, eval-free safe expression engine, and validation runtime.
- **3-Platform Parity (24 Controls)**: Vue 3 Modern H5, React 18 Web/WebView, and native WeChat Miniapp WXML/WXSS with built-in GB 11643-1999 Mod-11 ID validation, Luhn Mod-10 bank card validation, adaptive mobile/PC keypad, Retina signature pad, Review Mode masking, `dateRange` long-term shortcut, and repeatable `list` sub-tables.
- **Parasitic AI Agent Plugin (`@agentprismform/agent-plugin`)**: Zero-dependency CLI + 19-tool stdio MCP Server (supporting both LSP `Content-Length` framing and NDJSON), one-command installer for Antigravity / DeepSeek-Harness / Claude Code / Cursor, SSE 1-second side-pane live reload, dual-track `release-export`, and offline single-file Final HTML exporter.
- **Data Contract & Local Data Hub (P1–P3)**: Deterministic JSON Schema (Draft 2020-12), TypeScript DTO, Chinese-English Field Dictionary (`snake_case` / `camelCase`), Contract-First alignment verification, declarative `OutputMapping`, idempotent local JSONL inbox, field breakdown analytics, UTF-8 BOM CSV export (PII masked), HMAC-SHA256 signed `WebhookSink`, and pluggable `SubmissionSinkAdapter` contract.
- **5 Decoupled Cross-Industry Starter Packs (`@agentprismform/templates`)**: Events, SaaS Onboarding, NPS Survey, HR Recruitment, and Healthcare Booking.
