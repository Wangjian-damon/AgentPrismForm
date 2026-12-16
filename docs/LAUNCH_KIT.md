# AgentPrismForm v2.6.0 Launch Kit

> **Language**: **English** | [简体中文](./LAUNCH_KIT.zh-CN.md)

## Live Links
- **GitHub Repository**: https://github.com/Wangjian-damon/AgentPrismForm
- **✨ Interactive AI Intake & 6-Skin Sandbox (EN, Zero Backend)**: https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en
- **✨ Interactive AI Intake & 6-Skin Sandbox (中文, Zero Backend)**: https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh
- **Multi-Platform Render Showcase (EN / 中文)**: https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en
- **Release v2.6.0**: https://github.com/Wangjian-damon/AgentPrismForm/releases/tag/v2.6.0

---

## 1. GitHub Release Notes

**Title**: `AgentPrismForm v2.6.0 — Standard JSON Schema / Zod v4 + Mobile AI Intake + 6 Skins & 100% Headless Core (MIT)`

- **Bring Any Standard JSON Schema or Zod v4 Schema (`fromJsonSchema`)**: Compile Draft-07 / 2020-12 JSON Schema, OpenAPI, or `z.toJSONSchema()` (with `$defs/$ref`, `oneOf`, nested object sections, repeatable arrays, and `if/then` conditional reveal) straight into deterministic `FormCore`.
- **Interactive Zero-Backend AI Intake & 6-Skin Sandbox**: Try 1-click multi-field natural-language extraction, toggle all **6 built-in skins** (Warm Paper, TDesign Blue, Bank Navy, Fin Minimal, Clean Outline, Obsidian Dark), switch between **Mobile 390px / Desktop / 100% Headless `createIntakeController()`**, and edit JSON Schemas live right on GitHub Pages.
- **Sovereign Red Lines & PII Masking**: Agreements and handwritten signatures are strictly human-only (never auto-filled by AI); phone/ID fields mask automatically during Living Prose review.
- **28 Zero-Dep MCP Tools + SEP-1865 Live Preview**: Author & self-test inside Antigravity, Claude Code, Cursor, or DeepSeek-Harness with a built-in `402 x 874` mobile & desktop preview, and pair with `AgentPrismForm-Renderers` for Vue 3, React 18, and WeChat Miniapp.

---

## 2. X / Twitter Thread (English)

1/ Everyone hates tapping through 15-field mobile forms. Yet asking LLMs to generate JSX breaks validation, and most AI chat-forms hallucinate unchecked legal boxes. Meet **AgentPrismForm v2.6.0** (MIT): drop in any **Standard JSON Schema or Zod v4 schema** and get a mobile-first AI Intake form with **6 skins or 100% headless UI**.

2/ In the live zero-backend sandbox, 1 natural-language sentence fills 10 fields in milliseconds, unlocks conditional `if/then` fields dynamically, masks PII (`141****0192`), and refuses to touch agreements/signatures (**Sovereign Red Lines**).

3/ Never locked into our UI: switch between 6 scoped CSS-token skins (`warm-paper`, `dark-obsidian`, `tdesign`...), override individual field slots, or go 100% headless with `createIntakeController()` — paired with 28 AI Agent MCP tools and optional companion Vue 3 / React 18 / WeChat Miniapp renderers.

Try it right in your browser (zero install): https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en
Star on GitHub: https://github.com/Wangjian-damon/AgentPrismForm
(Attach `docs/assets/intake-sandbox-en.png` + `docs/assets/intake-mobile-dark-en.png`)

---

## 3. Hacker News / Reddit / Dev.to Blurb

**Title**: Show HN: AgentPrismForm – Drop in any JSON Schema / Zod v4 to get a voice/photo AI Intake form (6 skins or 100% headless, Vue/React/Miniapp)

We built AgentPrismForm (MIT) around a deterministic form kernel (`FormCore`) so teams don't have to choose between brittle LLM-generated JSX and tedious multi-step mobile forms.

With v2.6.0, you can pass any Standard JSON Schema (Draft 7 / 2020-12 / Zod v4 `z.toJSONSchema()`) — including `$ref`, `oneOf`, and `if/then` conditionals — directly into `mountCognitiveIntake()` or the 100% headless `createIntakeController()`. End users speak, paste text, or upload a business card/photo to populate fields via a 1ms deterministic Fast-Path + local/on-device SLM or private ASR SPI, while legal agreements and handwritten signatures remain strictly human-only ("Sovereign Red Lines").

You can edit JSON Schemas live, test 1-click extraction, and flip between 6 skins and a 100% headless HUD directly in the zero-backend browser sandbox:
Live Sandbox: https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=en
Repo: https://github.com/Wangjian-damon/AgentPrismForm
