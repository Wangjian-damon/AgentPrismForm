# AgentPrismForm

[![npm](https://img.shields.io/npm/v/%40agentprismform%2Fcore?color=cb3837&label=npm)](https://www.npmjs.com/org/agentprismform) ![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg) ![JSON Schema + Zod v4](https://img.shields.io/badge/JSON_Schema_%2B_Zod_v4-Native-10b981.svg) ![6 Skins + 100% Headless](https://img.shields.io/badge/UI-6_Skins_%7C_100%25_Headless-0f172a.svg) ![MCP Tools: 28](https://img.shields.io/badge/MCP_Tools-28-6366f1.svg) ![i18n: EN / 中文](https://img.shields.io/badge/i18n-EN%20%7C%20%E4%B8%AD%E6%96%87-f59e0b.svg)

> **Language**: **English** | [简体中文](./README.zh-CN.md)  
> **Deterministic JSON Schema / Zod v4 form kernel + Voice/Text/Photo Cognitive Intake + 28-tool AI Agent MCP plugin with SEP-1865 live preview — zero UI framework lock-in.**  
> **[✨ Try Live AI Intake & 6-Skin Sandbox (Zero Backend)](https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en)** · [◇ Render Showcase](https://wangjian-damon.github.io/AgentPrismForm/playground/render.html?lang=en) · [Benchmarks (192 Cases)](./docs/BENCHMARKS.md) · [Agent-First Principles](./docs/AGENT_FIRST_PRINCIPLES.md) · [Examples](./examples/) · [Changelog](./CHANGELOG.md)

<p align="center"><a href="https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en"><img src="./docs/assets/intake-sandbox-en.png" alt="AgentPrismForm Interactive AI Intake, 6-Skin Customizer & JSON Schema Sandbox (English)" width="900" /></a></p>

| Mobile Obsidian Dark Mode (Prose Review + PII Masking + Sovereign Red Line) | Multi-Platform Pure Prism Showcase |
|:---:|:---:|
| <img src="./docs/assets/intake-mobile-dark-en.png" alt="AgentPrismForm Obsidian Dark Mobile Intake (English)" width="310" /> | <img src="./docs/assets/showcase-prism-en.png" alt="AgentPrismForm Multi-Platform Showcase (English)" width="530" /> |

## Two 10-Second Entry Points

### 1) Author, Preview & Self-Test Forms Inside Your AI Agent (28 MCP Tools)

```bash
npx @agentprismform/agent-plugin install --host antigravity --scope user --write-mcp
# Also supports --host claude | claude-desktop | cursor | vscode | hermes | all
```

- **Deterministic authoring**: Atomic `form_schema_patch`, static governance checks, and headless `FormCore` `selftest` gates — no brittle LLM JSX rewrites.
- **Built-in SEP-1865 MCP App live preview**: Interactive mobile (`402 x 874` iPhone baseline) & desktop preview right inside your Agent host; export pure `FormSchema` JSON, TS DTOs, or zero-toolbar standalone `final.html`.
- **Real-time Agent Intake (`form_intake_*`)**: Collect validated structured payloads during chat with PII masking, external enrichment, and scoped multi-user handoff.

### 2) Add Voice / Text / Photo AI Intake to Any JSON Schema or Zod v4 Form

```bash
npm install @agentprismform/intent-fill
```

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

> **Bring Your Own UI (Shadcn, Tailwind, AntD, Element Plus, Vant, or Native Mobile)**: Use `createIntakeController({ schema })` or `@agentprismform/core` directly — **zero built-in DOM or CSS**, full 1ms Fast-Path extraction, BFS conditional reveal, Sovereign Red Lines (human-only agreements & signatures), and 5 External Provider SPIs (`speech`, `ocr`, `address`, `company`, `vault`).

## Architecture (Clean 3-Repo Decoupling)

We keep this core repository lean, framework-agnostic, and focused on **4 core packages**. Official framework UI renderers and GPU voice/multimodal inference live in dedicated companion repositories:

```mermaid
flowchart LR
  A["Standard JSON Schema / Zod v4 / AI Agent (28 MCP Tools)"] --> B["FormSchema (Single Source of Truth)"]
  B --> C["@agentprismform/core (FormCore + fromJsonSchema + Safe Expr + BFS Relations)"]
  C --> D["@agentprismform/intent-fill (Cognitive Intake + 6 Skins + Headless Controller + 5 SPIs)"]
  D -. "Optional Provider SPI" .-> E["Companion: prism-inference (Private Hotword ASR & GPU Gateway)"]
  C -. "BYO-UI or Companion Renderers" .-> F["Companion: AgentPrismForm-Renderers (Vue 3 / React 18 / WeChat Miniapp)"]
```

## Core Packages (4 Packages in This Repo)

All 4 core packages are MIT-licensed and published on npm ([@agentprismform/*](https://www.npmjs.com/org/agentprismform)) with **dual ESM/CJS `dist/` + TypeScript `.d.ts` + Sigstore provenance**:

| Package | Role | Description |
|---|---|---|
| `@agentprismform/agent-plugin` | **Agent Entry** | Zero-dependency CLI + **28-tool** stdio MCP Server + SEP-1865 MCP App live preview + Skill + `scaffold-host` + real-time Agent Intake (`form_intake_*`) + standalone HTML exporter |
| `@agentprismform/core` | **Headless Kernel** | Framework-agnostic `FormCore` runtime + Standard JSON Schema / Zod v4 adapter (`fromJsonSchema`, `isJsonSchema`, `ensureFormSchema`), BFS relations & safe expressions |
| `@agentprismform/intent-fill` | **AI Intake Runtime** | Model-agnostic Cognitive Intake: 1ms Fast-Path, **6 scoped skins** (`./ui`), 100% headless `createIntakeController`, local/on-device SLM & Vision adapters, 5 Provider SPIs, Sovereign Red Lines & zero-Node `./browser` exports |
| `@agentprismform/templates` | **Starter Packs** | 5 decoupled bilingual starter `FormSchema` packs (Events, SaaS Onboarding, NPS, HR, Healthcare) |

## Companion Repositories

| Repository | Purpose | Packages / Stack |
|---|---|---|
| [**AgentPrismForm-Renderers**](https://github.com/Wangjian-damon/AgentPrismForm-Renderers) | Optional zero-dependency multi-platform UI reference renderers (containers & page shells stay in your host app) | `render-vue` (Vue 3 · Beta), `render-web` (React 18/19 · Beta), `render-miniapp` (WeChat Miniapp · WIP), `render`, `render-task`, `render-ui` |
| [**prism-inference**](https://github.com/Wangjian-damon/prism-inference) | Self-hosted Form-Aware Dynamic Hotword ASR & multimodal inference gateway plugging into the `speech` / `ocr` SPI | Node gateway + FunASR `SeACo-Paraformer-Large` GPU Docker stack |

## Comparison

| Capability | AgentPrismForm | Traditional Web Form Libs | Prompt-to-JSX AI Builders |
|---|---|---|---|
| **Standard JSON Schema / Zod v4 + `if/then` Conditional Reveal** | Built-in (`fromJsonSchema` + BFS `FormCore`) | Partial (no AI intake) | Fragile codegen |
| **Voice / Text / Photo Cognitive Intake + Sovereign Red Lines** | Built-in (`@agentprismform/intent-fill`, 1ms Fast-Path, local/on-device SLM + Vision, human-only agreements/signatures) | None | Unvalidated chat wrappers |
| **UI Freedom (6 Skins → Slot Override → 100% Headless)** | Zero lock-in (`createIntakeController` + companion multi-platform renderers) | Varies | Locked to Tailwind/Shadcn |
| **AI Agent MCP + Atomic Patch + Headless `selftest` Gate** | Built-in (**28** zero-dep MCP tools + SEP-1865 live preview) | None | Full-file overwrite, breaks logic |
| **Algorithmic Validation (Mod-11 ID, Luhn Card) & Data Hub** | Built-in (`en-US` & `zh-CN`, TS DTO, CSV, signed `WebhookSink`) | DIY | Regex-only |

## Benchmarks (`IF-EVAL-v1` · 192 Synthetic Cases Across 12 Forms)

Evaluated with zero real PII across 6 utterance categories (structured KV, colloquial speech, implicit inference, in-turn self-correction, off-topic noise, and adversarial prompt injection). Full methodology & per-category breakdown in [`docs/BENCHMARKS.md`](./docs/BENCHMARKS.md):

| Mode | Field Recall (192 Cases) | Overall False-Fill (192 Cases) | Clean JSON Schema False-Fill | Sovereign Redline Violations | JSON Valid Rate | p50 Latency |
|---|---:|---:|---:|---:|---:|---:|
| **Rule-Only Fast-Path** (Zero LLM) | 16.4% | **1.7%** | 1.4% (EN) / 2.3% (ZH) | **0 / 192** | N/A | **0.74 ms** |
| **Pure LLM Ablation** (`DeepSeek-V4-Flash`) | 92.0% | 11.9% | 2.8% (EN) / 3.5% (ZH) | **0 / 192** | **100.0%** | 1,970 ms |
| **Hybrid (`Fast-Path + DeepSeek-V4-Flash`)** | **92.8%** | **10.9%** | **2.8% (EN) / 3.5% (ZH)** | **0 / 192** | **100.0%** | 1,997 ms (Wave 0: **0.74 ms**) |

> Key findings: **0 Sovereign Redline violations** across all 24 adversarial prompt-injection tests, **0.0% false-fill rate** on off-topic noise across all 3 arms, **+6.6 pts** inferred precision gain over pure LLM ablation (`71.7%` vs `65.1%`), and **0 engine runtime errors**. The higher 192-case overall false-fill (`10.9%`) is driven by 10 legacy complex forms with ambiguous/duplicate labels (33 `schema_governance_gap` items that fed back into `form_schema_validate` autofix rules); clean Standard JSON Schema forms achieve **2.8% (EN) / 3.5% (ZH)**.

## CLI Quickstart (No Build Step Required)

```bash
# 1. Derive JSON Schema, TypeScript DTO & Field Dictionary
node packages/agent-plugin/bin/form-agent.cjs schema-contract \
  --schema packages/templates/schemas/event-registration.en.schema.json \
  --key-style snake_case

# 2. Export dual-track production release (FormSchema + Bundle + zero-toolbar final.html + TS DTO + SHA-256 manifest)
node packages/agent-plugin/bin/form-agent.cjs release-export \
  --schema packages/templates/schemas/event-registration.en.schema.json \
  --theme packages/templates/schemas/event-registration.en.theme.json \
  --out-dir ./event-release

# 3. Auto-detect host workspace (Vue 3 / React 18 / Miniapp / zero-repo Standalone HTML) & scaffold
node packages/agent-plugin/bin/form-agent.cjs scaffold-host \
  --schema packages/templates/schemas/event-registration.en.schema.json \
  --theme packages/templates/schemas/event-registration.en.theme.json \
  --out-dir ./my-app/src/forms/event-registration
```

## Examples & Open-Core Extensibility

- **Local Verification (Zero Install)**: Run `npm test` right after cloning to verify all 4 core packages, `FormCore`, `fromJsonSchema`, browser bundle hygiene, and all **28 MCP tools** in < 1 second.
- **Headless & Self-Host Starters** (in this repo): [`examples/shadcn-zod-headless`](./examples/shadcn-zod-headless/) (**Shadcn/UI + Zod v4**), [`examples/custom-renderer-headless`](./examples/custom-renderer-headless/), [`examples/self-host-cloudflare-worker`](./examples/self-host-cloudflare-worker/), [`examples/self-host-node-docker`](./examples/self-host-node-docker/).
- **Vue 3 / React 18 / WeChat Miniapp Adapters**: See [`AgentPrismForm-Renderers/examples`](https://github.com/Wangjian-damon/AgentPrismForm-Renderers/tree/main/examples).
- **MIT Open Core**: All 4 core packages, **28 MCP tools**, Data Contract derivation, Local JSONL Data Hub, CSV export, and signed `WebhookSink` are 100% MIT licensed; custom enterprise connectors plug into `SubmissionSinkAdapter`.

## License

MIT
