# AgentPrismForm

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg) ![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-339933.svg) ![MCP Tools: 19](https://img.shields.io/badge/MCP_Tools-19-6366f1.svg) ![Platforms: Vue 3 · React 18 · Miniapp](https://img.shields.io/badge/Platforms-Vue%20%7C%20React%20%7C%20Miniapp-0ea5e9.svg)

> **Symbiotic with AI Agents · Zero-Canvas · Write Once, Refract Everywhere.**  
> [简体中文文档](./README.zh-CN.md) · [Pure Prism Render Showcase](./docs/playground/index.html) · [Examples](./examples/) · [Launch Kit](./docs/LAUNCH_KIT.md)

<p align="center"><img src="./docs/assets/showcase-prism.png" alt="AgentPrismForm Pure Prism Showcase" width="880" /></p>

| Draft Preview (Live SSE Tuning + One-Click Freeze) | Final Deliverable (Zero Debug Chrome + Draft Recovery) |
|:---:|:---:|
| <img src="./docs/assets/preview-live-sse.png" alt="AgentPrismForm Draft SSE Preview" width="360" /> | <img src="./docs/assets/preview-final-mode.png" alt="AgentPrismForm Final Deliverable" width="360" /> |

**AgentPrismForm** is not another drag-and-drop low-code form builder. It is designed to **coexist symbiotically with AI Agents** (Antigravity, DeepSeek-Harness, Claude Code, Cursor): you describe what you need in your Agent session, the Agent runs a lightweight clarification round (including backend `data key` style), deterministically authors & self-tests a single `FormSchema` via **18 MCP tools / CLI**, derives a full **Data Contract** (JSON Schema + TypeScript DTO + Field Dictionary + declarative `OutputMapping`), refracts it live across **Vue 3 Modern H5**, **React 18 Web/WebView**, **Native WeChat Miniapp**, and **standalone offline HTML**, and routes submissions via a **Local Data Hub** (JSONL inbox, Chinese-header CSV export, and HMAC-SHA256 signed `WebhookSink`).

## Why AgentPrismForm?

We don't rebuild a heavy drag-and-drop studio, and we don't ask LLMs to hallucinate brittle JSX on every edit. **AgentPrismForm** pairs conversational Agent clarification with a deterministic multi-platform form kernel:

```mermaid
flowchart LR
  U["User Natural Language"] --> A["AI Agent (Clarify-First Skill + MCP)"]
  A -->|"schema-init / schema-patch / selftest"| B["Single Source FormSchema + ThemeConfig"]
  B --> C["@agentprismform/core (FormCore + Safe Expr + BFS Relations)"]
  C --> D1["Vue 3 Modern H5 (0 UI deps)"]
  C --> D2["React 18 Web / WebView (0 UI deps)"]
  C --> D3["WeChat Miniapp Native WXML"]
  C --> D4["Standalone Offline HTML & SSE Live Reload"]
```

## Comparison

| Capability | AgentPrismForm | Traditional Web Form Libs | Prompt-to-JSX AI Builders |
|---|---|---|---|
| **AI Agent MCP + Atomic Patch + Diff Guard** | Built-in (zero external deps) | None | Full-file overwrite, breaks logic |
| **Headless Runtime Self-Test Gate (`selftest`)** | Real `FormCore` assertions | Manual unit tests | None |
| **True 3-Platform Parity (Vue / React / Miniapp)** | Native WXML + WebView + H5 | Web-only | Web-only |
| **Zero Heavy UI Library Lock-in** | 0 third-party UI deps | Often tied to AntD/MUI | Tied to Tailwind/Shadcn |
| **Algorithmic Validation (Mod-11 ID, Luhn Card)** | Built-in out of the box | Custom plugins required | Regex-only |
| **Data Contract + `OutputMapping` + Local Data Hub** | JSON Schema, TS DTO, Chinese CSV, signed `WebhookSink` | DIY | None |
| **Mobile UX (Self-Switching Keypad, Retina Signature, Review Masking)** | Built-in | DIY | DIY |

## Packages

| Package | Description |
|---|---|
| `@agentprismform/core` | Framework-agnostic `FormCore` runtime (state, validation, BFS relations, eval-free safe expression engine, AI questionnaire) |
| `@agentprismform/render` | Headless render state, dynamic visibility, layout & theme token bridge |
| `@agentprismform/render-task` | External task routing contract (signature, map picker, verification, custom tasks) |
| `@agentprismform/render-ui` | Zero-dependency Vue 3 Modern UI kit (3 skins, X-keypad, Retina signature, Review Mode, Mod-11/Luhn validators, 24 controls) |
| `@agentprismform/render-vue` | Vue 3 renderer adapter |
| `@agentprismform/render-web` | Zero-dependency React 18 Web / WebView renderer |
| `@agentprismform/render-miniapp` | Native WeChat Miniapp WXML/WXSS renderer (incremental `setData` diffing + 24 controls) |
| `@agentprismform/agent-plugin` | AI Agent CLI + stdio MCP Server + Skill + 309 KB standalone offline HTML previewer + SSE Live Reload |
| `@agentprismform/templates` | 5 decoupled cross-industry starter packs (Events, SaaS Onboarding, NPS Survey, HR Recruitment, Healthcare Booking) |

## 10-Second Quickstart (AI Agent MCP + Skill)

```bash
# 1. Install Skill & merge MCP config for Antigravity, DeepSeek-Harness, Claude Code, or Cursor
node packages/agent-plugin/bin/install-host.cjs --host antigravity --scope user --write-mcp
# or --host deepseek-harness | claude | cursor | all

# 2. Derive JSON Schema, TypeScript DTO & Field Dictionary (snake_case or camelCase)
node packages/agent-plugin/bin/form-agent.cjs schema-contract \
  --schema packages/templates/schemas/event-registration.schema.json \
  --key-style snake_case

# 3. Export dual-track production release (Mobile Schema Bundle + zero-toolbar Final HTML + TS DTO + SHA-256 manifest)
node packages/agent-plugin/bin/form-agent.cjs release-export \
  --schema packages/templates/schemas/event-registration.schema.json \
  --theme packages/templates/schemas/event-registration.theme.json \
  --out-dir ./event-release
```

## Integration Adapters & Zero-Ops Self-Hosting (`examples/`)

- [`examples/vue3-host-adapter`](./examples/vue3-host-adapter/): Wire `form.bundle.json` into an existing Vue 3 / WebView app (SMS, upload, map, submit API).
- [`examples/react18-host-adapter`](./examples/react18-host-adapter/): Embed `@agentprismform/render-web` into React 18 / Next.js.
- [`examples/miniapp-host-adapter`](./examples/miniapp-host-adapter/): Native WeChat Miniapp wiring (`wx.uploadFile`, `wx.chooseLocation`, `wx.request`).
- [`examples/self-host-cloudflare-worker`](./examples/self-host-cloudflare-worker/): Deploy `final.html` + HMAC-SHA256 signed `/api/submit` on Cloudflare Workers.
- [`examples/self-host-node-docker`](./examples/self-host-node-docker/): Zero-dependency Node 20 / Docker server with idempotent JSONL inbox + optional Webhook forwarding.

## Open-Core Extensibility (`SubmissionSinkAdapter`)

All core runtime, multi-platform renderers, 19 MCP tools, Data Contract derivation, `OutputMapping`, Local JSONL Data Hub, Chinese CSV export, and signed `WebhookSink` are **100% MIT licensed**. Custom enterprise connectors (CRM/ERP/OA/SaaS) plug cleanly into the zero-dependency `SubmissionSinkAdapter` interface without modifying the open core.

## License

MIT
