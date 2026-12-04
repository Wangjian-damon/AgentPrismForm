# AgentPrismForm

[![npm](https://img.shields.io/npm/v/%40agentprismform%2Fcore?color=cb3837&label=npm)](https://www.npmjs.com/org/agentprismform) ![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg) ![JSON Schema + Zod v4](https://img.shields.io/badge/JSON_Schema_%2B_Zod_v4-Native-10b981.svg) ![6 Skins + Headless](https://img.shields.io/badge/UI-6_Skins_%7C_100%25_Headless-0f172a.svg) ![MCP Tools: 27](https://img.shields.io/badge/MCP_Tools-27-6366f1.svg) ![i18n: EN / 中文](https://img.shields.io/badge/i18n-EN%20%7C%20%E4%B8%AD%E6%96%87-f59e0b.svg) ![Platforms: Vue 3 · React 18 · Miniapp · Mobile WebView](https://img.shields.io/badge/Platforms-Vue%20%7C%20React%20%7C%20Miniapp%20%7C%20WebView-0ea5e9.svg)

> **Language**: **English** | [简体中文](./README.zh-CN.md)  
> **Drop in any Standard JSON Schema or Zod v4 schema — let users fill 10+ mobile fields in seconds by voice, text, or photo with 6 built-in skins or 100% headless UI.**  
> **[✨ Try Live AI Intake & 6-Skin Sandbox (Zero Backend)](https://wangjian-damon.github.io/AgentPrismForm/playground/intake.html?lang=en)** · [◇ Multi-Platform Render Showcase](https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en) · [Agent-First Principles](./docs/AGENT_FIRST_PRINCIPLES.md) · [Examples](./examples/) · [Changelog](./CHANGELOG.md) · [Launch Kit](./docs/LAUNCH_KIT.md)

<p align="center"><a href="https://wangjian-damon.github.io/AgentPrismForm/playground/intake.html?lang=en"><img src="./docs/assets/intake-sandbox-en.png" alt="AgentPrismForm Interactive AI Intake, 6-Skin Customizer & JSON Schema Sandbox (English)" width="900" /></a></p>

| Mobile Obsidian Dark Mode (Prose Review + PII Masking + Sovereign Red Line) | Multi-Platform Pure Prism Showcase (Vue 3 · React 18 · Miniapp · Final HTML) |
|:---:|:---:|
| <img src="./docs/assets/intake-mobile-dark-en.png" alt="AgentPrismForm Obsidian Dark Mobile Intake (English)" width="310" /> | <img src="./docs/assets/showcase-prism-en.png" alt="AgentPrismForm Multi-Platform Showcase (English)" width="530" /> |

**AgentPrismForm v2.1.0** is an **AI-native, JSON-Schema-compatible form engine and Cognitive Intake runtime** built on a single deterministic `FormCore`:
1. **Standard JSON Schema & Zod v4 Native (`fromJsonSchema`)**: Bring any JSON Schema (Draft 7 / 2019-09 / 2020-12, OpenAPI, or Zod v4 `z.toJSONSchema()`) — including `$defs/$ref`, `oneOf`, nested section objects, repeatable arrays, and `if/then` conditional visibility — and compile it into a live multi-platform form in 1 line.
2. **Mobile-First Cognitive Intake & 3-Level UI Customization (`@agentprismform/intent-fill`)**: Turn one natural-language sentence, voice clip, or business-card photo into schema-validated fields with a **1ms deterministic Fast-Path**, two-pass BFS conditional reveal, **Sovereign Red Lines** (agreements & handwritten signatures are strictly human-only), **6 scoped skins** (`warm-paper`, `tdesign`, `bank-navy`, `fin-minimal`, `clean-outline`, `dark-obsidian`), slot renderers, and a **100% headless `createIntakeController()`**.
3. **Symbiotic AI Agent Authoring & Delivery (27 MCP Tools)**: Live directly inside Antigravity, Claude Code, Cursor, or DeepSeek-Harness — clarify fields & data keys, atomic `schema-patch`, headless `selftest`, 1-second SSE live preview, and refract across **Vue 3**, **React 18**, **WeChat Miniapp**, and **zero-toolbar standalone HTML**.

## Works with Standard JSON Schema & Zod v4 in 5 Lines

```ts
import { z } from 'zod'
import { mountCognitiveIntake } from '@agentprismform/intent-fill/ui'

// Pass any Standard JSON Schema (Draft 7 / 2020-12 / OpenAPI) or Zod v4 z.toJSONSchema()
mountCognitiveIntake(document.getElementById('app')!, {
  schema: z.toJSONSchema(MyOnboardingSchema), // compiles $ref, oneOf & if/then -> FormCore
  theme: { skin: 'dark-obsidian', primaryColor: '#0F52BA' }, // 6 scoped skins or swap tokens
  onComplete: (res) => console.log('Validated payload:', res.data),
})
```

> Want **100% custom UI** (Shadcn, Tailwind, AntD, TDesign, Vant, or native Mobile)? Use `createIntakeController({ schema })` — zero built-in DOM or CSS, full Cognitive Intake state machine, PII masking, and 5 External Provider SPIs (`speech`, `ocr`, `address`, `company`, `vault`).

## Why AgentPrismForm?

We don't rebuild a heavy drag-and-drop studio, and we don't ask LLMs to hallucinate brittle JSX on every edit. **AgentPrismForm** pairs Standard JSON Schema + real-time Cognitive Intake + 27 Agent MCP tools on one deterministic multi-platform form kernel:

```mermaid
flowchart LR
  S["Standard JSON Schema / Zod v4 / AI Agent (27 MCP Tools)"] --> B["FormSchema + ThemeConfig (EN/ZH)"]
  B --> C["@agentprismform/core (FormCore + fromJsonSchema + Safe Expr + BFS Relations)"]
  C --> D0["@agentprismform/intent-fill (Cognitive Intake + 6 Skins + Headless Controller + Provider SPIs)"]
  C --> D1["Vue 3 Modern H5 (0 UI deps)"]
  C --> D2["React 18 Web / WebView (0 UI deps)"]
  C --> D3["WeChat Miniapp Native WXML"]
  C --> D4["Standalone Final HTML & SSE Live Reload"]
```

## Comparison

| Capability | AgentPrismForm | Traditional Web Form Libs | Prompt-to-JSX AI Builders |
|---|---|---|---|
| **Standard JSON Schema / Zod v4 + `if/then` Conditional Reveal** | Built-in (`fromJsonSchema` + BFS `FormCore`) | Partial (no AI intake) | Fragile codegen |
| **Voice / Text / Photo Cognitive Intake + Sovereign Red Lines** | Built-in (`@agentprismform/intent-fill`, 1ms Fast-Path, local/on-device SLM + Vision, human-only agreements/signatures) | None | Unvalidated chat wrappers |
| **3-Level UI Customization (6 Skins → Slot Override → 100% Headless)** | Built-in (`ThemeConfigJson` + `createIntakeController`) | Varies | Locked to Tailwind/Shadcn |
| **AI Agent MCP + Atomic Patch + Headless `selftest` Gate** | Built-in (27 zero-dep MCP tools) | None | Full-file overwrite, breaks logic |
| **True 3-Platform Parity (Vue / React / Miniapp / Offline HTML)** | Native WXML + WebView + H5 + Final HTML | Web-only | Web-only |
| **Algorithmic Validation (Mod-11 ID, Luhn Card) & Data Hub** | Built-in (`en-US` & `zh-CN`, TS DTO, CSV, signed `WebhookSink`) | DIY | Regex-only |

## Self-Hosted High-Accuracy Voice & Multimodal Provider SPI

`@agentprismform/intent-fill` never locks you into a single cloud AI vendor. Plug any private or cloud engine into the 5 clean SPIs (`providers: { speech, ocr, address, company, vault }`):
- **Form-Aware Dynamic Hotword ASR**: Pair with a private FunASR `SeACo-Paraformer-Large` + 0ms ITN inference gateway — automatically extract enum options & domain terms from the active `FormSchema` into acoustic hotword biasing for near-cloud accuracy on mobile recordings.
- **Local / On-Device SLM & Vision**: Built-in `createOllamaIntentAdapter`, `createOpenAICompatibleIntentAdapter`, and 1-function `createOnDeviceBridgeAdapter` for iOS MLX Swift / Android MNN / WebGPU.

## Packages — 1 Entry for Your Agent, Everything Else Auto-Managed

> **Agent-First Principle**: You only install **1 package** into your AI Agent (`npx @agentprismform/agent-plugin install`). Your Agent automatically detects your workspace (Vue 3, React 18, WeChat Miniapp, or no frontend repo → zero-dependency standalone HTML) and pulls the right runtime on demand. See [Agent-First Principles](./docs/AGENT_FIRST_PRINCIPLES.md).

### Primary Entry (Install This)

| Package | Description |
|---|---|
| `@agentprismform/agent-plugin` | **[PRIMARY ENTRY]** Zero-dependency AI Agent CLI + 27-tool stdio MCP Server + Skill + SSE live reload + auto-detecting `scaffold-host` + CIP 2.0 real-time Agent Intake (`form_intake_*` incl. enrichment & scoped handoff) + standalone HTML exporter |

### Agent-Managed Platform & Intent Runtimes (Auto-Selected — 1 Package per Target)

| Package | Description |
|---|---|
| `@agentprismform/intent-fill` | Model-agnostic Cognitive Intake runtime: 1ms Fast-Path, 6 scoped skins (`./ui`), 100% headless `createIntakeController`, local/on-device SLM & Vision adapters, 5 Provider SPIs, Sovereign Red Lines & zero-Node `./browser` / `ui.browser.js` exports |
| `@agentprismform/render-vue` | Vue 3 one-package `<PrismForm>` renderer & `createFetchHostHandlers` (pulls internal deps automatically) |
| `@agentprismform/render-web` | React 18 one-package `<PrismForm>` renderer with full `en-US` / `zh-CN` i18n (pulls internal deps automatically) |
| `@agentprismform/render-miniapp` | WeChat Miniapp one-package native WXML/WXSS renderer (24 controls, incremental `setData` diffing) |

### Internal Engine & Starter Layers (Installed Automatically — No Manual Install Needed)

| Package | Description |
|---|---|
| `@agentprismform/core` | `[Internal Headless Engine]` Framework-agnostic `FormCore` runtime + Standard JSON Schema adapter (`fromJsonSchema`, `isJsonSchema`, `ensureFormSchema`), BFS relations & safe expressions |
| `@agentprismform/render` | `[Internal Runtime]` Headless render state, dynamic visibility, layout, theme token bridge & `createFetchHostHandlers` |
| `@agentprismform/render-task` | `[Internal Runtime]` External task routing contract (signature, map picker, verification, custom tasks) |
| `@agentprismform/render-ui` | `[Internal Runtime]` Zero-dependency Vue 3 Modern UI kit (3 skins, EN/ZH i18n, X-keypad, Retina signature, 24 controls) |
| `@agentprismform/templates` | `[Starter Templates]` 5 decoupled cross-industry bilingual starter packs (Events, SaaS Onboarding, NPS, HR, Healthcare) |

## 10-Second Quickstart (AI Agent MCP + Skill)

```bash
# 1. Install Skill & merge MCP config for Antigravity, DeepSeek-Harness, Claude Code, or Cursor
node packages/agent-plugin/bin/install-host.cjs --host antigravity --scope user --write-mcp
# or --host deepseek-harness | claude | cursor | all

# 2. Derive JSON Schema, TypeScript DTO & Field Dictionary (snake_case or camelCase)
node packages/agent-plugin/bin/form-agent.cjs schema-contract \
  --schema packages/templates/schemas/event-registration.en.schema.json \
  --key-style snake_case

# 3. Export dual-track production release (Mobile Schema Bundle + zero-toolbar Final HTML + TS DTO + SHA-256 manifest)
node packages/agent-plugin/bin/form-agent.cjs release-export \
  --schema packages/templates/schemas/event-registration.en.schema.json \
  --theme packages/templates/schemas/event-registration.en.theme.json \
  --out-dir ./event-release

# 4. Let the Agent auto-detect your repo (Vue 3 / React 18 / Miniapp / zero-repo Standalone HTML) & deliver
node packages/agent-plugin/bin/form-agent.cjs scaffold-host \
  --schema packages/templates/schemas/event-registration.en.schema.json \
  --theme packages/templates/schemas/event-registration.en.theme.json \
  --out-dir ./my-app/src/forms/event-registration
# Optional: add --submit-url https://hooks.example.com/forms for zero-backend live submission on standalone HTML
```

### 5-Line Drop-In Integration (1 Package per Platform)

All 10 packages are live on npm ([@agentprismform/*](https://www.npmjs.com/org/agentprismform)) with **dual ESM/CJS `dist/` + TypeScript `.d.ts` + Sigstore provenance**:

```bash
# 1. Install AI Agent Plugin in ONE command (no global install needed):
npx @agentprismform/agent-plugin install --host antigravity --scope user --write-mcp
#    (also supports --host deepseek-harness | claude | cursor | all)

# 2. Cognitive Intake + 6 Skins + Headless Controller + Standard JSON Schema (Node / Browser / Mobile WebView):
npm install @agentprismform/intent-fill

# 3. Vue 3 app — 1 package, 1 CSS import, 5 lines (<PrismForm>):
npm install @agentprismform/render-vue

# 4. React 18 app — 1 package, 0 CSS imports, 5 lines (<PrismForm> with full EN/ZH i18n):
npm install @agentprismform/render-web

# 5. Headless / BYO-UI app (AntD, Element Plus, Shadcn, Tailwind):
npm install @agentprismform/core @agentprismform/render
```

```tsx
// React 18 (or identical <PrismForm> in Vue 3 with @agentprismform/render-vue)
import { PrismForm, createFetchHostHandlers } from '@agentprismform/render-web'
import bundle from './form.bundle.json'

const handlers = createFetchHostHandlers({ smsUrl: '/api/sms', uploadUrl: '/api/upload' })
export default () => <PrismForm bundle={bundle} locale="en-US" hostHandlers={handlers} onSubmit={(data) => console.log(data)} />
```

## Integration Tiers — Bring Your Own UI (`examples/`)

You are never locked into our built-in UI kit. Pick the integration tier that matches your app:

1. **Tier 1 · Standalone Zero-Code**: Ship exported `final.html` directly, or self-host via [`examples/self-host-cloudflare-worker`](./examples/self-host-cloudflare-worker/) / [`examples/self-host-node-docker`](./examples/self-host-node-docker/).
2. **Tier 2 · Built-in Modern UI + `customControls` / Slot Override**: Keep 24 built-in controls or 6 Cognitive Intake skins and swap any widget by `item.key` or `item.type` (`customControls` / `renderers.renderFieldControl`). See [`examples/vue3-host-adapter`](./examples/vue3-host-adapter/), [`examples/react18-host-adapter`](./examples/react18-host-adapter/), and [`examples/miniapp-host-adapter`](./examples/miniapp-host-adapter/).
3. **Tier 3 · 100% Headless BYO-UI**: Consume `createIntakeController()` or `@agentprismform/core` + `@agentprismform/render` to drive Ant Design, Element Plus, Vant, Shadcn/UI, Tailwind, or your internal design system in ~65 lines — see [`examples/custom-renderer-headless`](./examples/custom-renderer-headless/).

## Open-Core Extensibility (`SubmissionSinkAdapter`)

All core runtime, Cognitive Intake engine, Standard JSON Schema adapter, multi-platform renderers, 27 MCP tools, bilingual i18n, Data Contract derivation, `OutputMapping`, Local JSONL Data Hub, CSV export, and signed `WebhookSink` are **100% MIT licensed**. Custom enterprise connectors (CRM/ERP/OA/SaaS) plug cleanly into the zero-dependency `SubmissionSinkAdapter` interface without modifying the open core.

## License

MIT
