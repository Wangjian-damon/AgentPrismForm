# AgentPrismForm v2.10.0 Launch Kit

> **Language**: **English** | [简体中文](./LAUNCH_KIT.zh-CN.md)

## Live Links
- **GitHub Repository**: https://github.com/Wangjian-damon/AgentPrismForm
- **✨ Interactive AI Intake & 6-Skin Sandbox (EN, Zero Backend)**: https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en
- **✨ Interactive AI Intake & 6-Skin Sandbox (中文, Zero Backend)**: https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh
- **Multi-Platform Render Showcase (EN / 中文)**: https://wangjian-damon.github.io/AgentPrismForm/playground/render.html?lang=en
- **Release v2.10.0**: https://github.com/Wangjian-damon/AgentPrismForm/releases/tag/v2.10.0

---

## 1. GitHub Release Notes

**Title**: `AgentPrismForm v2.10.0 — Drop-In Cognitive Form Runtime for JSON Schema / Zod v4 + 28-Tool Agent MCP (MIT)`

- **Bring Any Standard JSON Schema or Zod v4 Schema (`fromJsonSchema`)**: Compile Draft-07 / 2020-12 JSON Schema, OpenAPI, or `z.toJSONSchema()` (with `$defs/$ref`, `oneOf`, nested object sections, repeatable arrays, and `if/then` conditional reveal) straight into eval-free deterministic `FormCore`.
- **Interactive Zero-Backend AI Intake & 6-Skin Sandbox**: Try multi-field natural-language extraction (Wave 0 <1ms instant Fast-Path + Hybrid LLM extraction), toggle all **6 built-in skins** (`warm-paper`, `tdesign`, `bank-navy`, `fin-minimal`, `clean-outline`, `dark-obsidian`), or go **100% Headless** with `createIntakeController()` (zero built-in DOM/CSS).
- **Sovereign Red Lines & PII Masking**: Agreements and handwritten signatures are strictly human-only (**0 / 192** violations across 24 adversarial prompt-injection cases); phone/ID fields mask automatically during review and post-finalization persistence.
- **28 Zero-Dep MCP Tools + SEP-1865 Live Preview**: Author, patch, and self-test inside Antigravity, Claude Code, Claude Desktop, Cursor, or VS Code with a built-in `402 x 874` mobile & desktop preview, plus optional companion `AgentPrismForm-Renderers` (Vue 3 / React 18+ Beta, WeChat Miniapp WIP).

---

## 2. X / Twitter Thread (English)

1/ Everyone hates tapping through 15-field mobile forms. Yet asking LLMs to generate JSX breaks validation, and most AI chat-forms hallucinate unchecked legal boxes. Meet **AgentPrismForm v2.10.0** (MIT): drop in any **Standard JSON Schema or Zod v4 schema** and get a mobile-first AI Intake runtime with **6 skins or 100% headless UI**.

2/ Wave 0 Fast-Path responds in <1ms, Hybrid LLM extraction reaches 92.8% recall with 2.8% false-fill on clean English JSON Schema forms, unlocks conditional `if/then` fields dynamically, masks PII (`141****0192`), and refuses to touch agreements/signatures (**0 / 192 Sovereign Redline violations**).

3/ Never locked into our UI: switch between 6 scoped CSS-token skins (`warm-paper`, `dark-obsidian`, `tdesign`...), override individual field slots, or go 100% headless with `createIntakeController()` — paired with 28 AI Agent MCP tools and optional companion renderers.

Try it right in your browser (zero install): https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en
Star on GitHub: https://github.com/Wangjian-damon/AgentPrismForm
(Attach `docs/assets/intake-sandbox-en.png` + `docs/assets/intake-mobile-dark-en.png`)

---

## 3. Hacker News / Reddit / Dev.to Blurb

**Title**: Show HN: AgentPrismForm – Drop-in AI Intake runtime for JSON Schema / Zod v4 (100% headless or 6 skins, eval-free kernel, MIT)

We built AgentPrismForm (MIT) around a deterministic, eval-free form kernel (`FormCore`) so teams don't have to choose between brittle LLM-generated JSX and tedious multi-step mobile forms.

With v2.10.0, you can pass any Standard JSON Schema (Draft 7 / 2020-12 / Zod v4 `z.toJSONSchema()`) — including `$ref`, `oneOf`, and `if/then` conditionals — directly into `mountCognitiveIntake()` or the 100% headless `createIntakeController()`. End users speak, paste text, or upload a business card/photo to populate fields via a <1ms deterministic Wave 0 Fast-Path + BYO / local SLM or private ASR SPI, while legal agreements and handwritten signatures remain strictly human-only ("Sovereign Red Lines", 0/192 violations across 24 prompt-injection tests).

You can edit JSON Schemas live, test extraction, and flip between 6 skins and a 100% headless HUD directly in the zero-backend browser sandbox:
Live Sandbox: https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en
Repo: https://github.com/Wangjian-damon/AgentPrismForm
