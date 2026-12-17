# @agentprismform/intent-fill

> **Language**: **English** | [简体中文](./README.zh-CN.md)

Model-agnostic Cognitive Intake runtime for any Standard JSON Schema / Zod v4 or `FormSchema` form: 1ms deterministic Fast-Path, local/on-device SLM & Vision adapters, Sovereign Red Lines (human-only agreements & signatures), 5 Provider SPIs, 6 scoped skins (`./ui`), and a slim 100% headless browser controller (`./browser`, zero DOM/CSS).

## Install

```bash
npm install @agentprismform/intent-fill
```

## Subpath Exports
- `@agentprismform/intent-fill/browser` — **100% Headless** (`createIntakeController`, `CognitiveIntakeSession`, `fromJsonSchema`, adapters & providers; zero built-in DOM/CSS, zero `node:*`)
- `@agentprismform/intent-fill/ui` — Drop-in 6-skin interactive intake UI (`mountCognitiveIntake`)
- `@agentprismform/intent-fill/providers` — Resilient `speech` / `ocr` / `address` / `company` / `vault` SPIs
- `@agentprismform/intent-fill/server` — Zero-dependency BFF proxy helper (`createPrismBffProxy`)

## Links
- [Live Sandbox](https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en)
- [Shadcn + Zod v4 Headless Example](https://github.com/Wangjian-damon/AgentPrismForm/tree/main/examples/shadcn-zod-headless)
- [Benchmarks (192 Cases)](https://github.com/Wangjian-damon/AgentPrismForm/blob/main/docs/BENCHMARKS.md)
