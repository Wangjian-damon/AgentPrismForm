# AgentPrismForm v1.0.0 开源首发工具包（GitHub Launch Kit）

## 1. 一键初始化并推送到 GitHub（直接复制执行）

```bash
cd output/oss-release/agentprismform-1.0.0
git init -b main
git add .
git commit -m "feat: release AgentPrismForm v1.0.0 (MIT Open Core)"
git remote add origin git@github.com:<your-org-or-user>/AgentPrismForm.git
git push -u origin main
git tag v1.0.0
git push origin v1.0.0
```

推送后在 GitHub 仓库进入 **Settings → Pages → Source: GitHub Actions**，`.github/workflows/pages.yml` 会自动把 `docs/playground/index.html` 部署为在线展台（`https://<your-user>.github.io/AgentPrismForm/playground/`）。

---

## 2. GitHub Release Notes（可直接粘贴）

**Title**: `AgentPrismForm v1.0.0 — Agent-Native Multi-Platform Form Engine (MIT)`

- **Symbiotic with AI Agents (Zero-Canvas)**: Built-in **18-tool stdio MCP Server + Skill** for Antigravity, DeepSeek-Harness, Claude Code, and Cursor. Clarify requirements & backend data keys in chat → atomic `schema-patch` → headless `FormCore` `selftest` gate → 1-second SSE live reload in the side pane.
- **Write Once, Refract Everywhere**: Vue 3 Modern H5, React 18 Web/WebView, Native WeChat Miniapp, and ~318 KB zero-dependency offline single-file HTML.
- **Production Controls & Algorithmic Validators**: 24 controls including repeatable `list`, Retina `signature`, `dateRange` long-term shortcut, `fileUpload`, GB 11643-1999 Mod-11 ID checksum, Luhn Mod-10 bank card checksum, and self-switching mobile/PC keypad.
- **Contract-First Data Hub**: Deterministic JSON Schema + TypeScript DTO + Field Dictionary (`snake_case` / `camelCase`), `contract-verify`, declarative `OutputMapping`, local JSONL inbox, UTF-8 BOM Chinese CSV export (PII-masked), and HMAC-SHA256 signed `WebhookSink`.

---

## 3. 中文社区首发帖模板（掘金 / V2EX / Linux.do / 知乎）

**标题建议**：
> 开源了一个“寄生在 AI Agent 里”的跨端表单引擎 **AgentPrismForm**：不搞低代码拖拉拽，对话 30 秒生成 Vue/React/小程序三端表单 + 数据契约 + 本地收件箱（MIT）

**正文骨架**：
1. **痛点**：传统低代码表单平台重、配置繁琐；让大模型直接写 JSX 表单又经常改一处坏一片、没校验、跨不了小程序、也不知道前后端字段 Key 怎么对齐。
2. **解法（与 Agent 共生）**：我们没有再造一个网页聊天框或画布，而是做了 18 个零依赖 **MCP 工具 + 无头 `FormCore` 自测门禁**：
   - 你在 Antigravity / DeepSeek-Harness / Claude Code / Cursor 里直接聊需求；
   - Agent 先做 1 轮极简澄清（包括后端字段 `key` 规范）；
   - 原子 `schema-patch` 自动补齐身份证 Mod-11 / 银行卡 Luhn / 手机号正则与键盘；
   - 侧边栏 SSE **1 秒实时热更新**，还能导出 318KB 离线单文件 HTML 或同步微信小程序；
   - 自动派生 JSON Schema / TS 接口 / 中英文字段表，支持 `OutputMapping` 嵌套映射、本机收件箱、一键导中文脱敏 Excel CSV 与 HMAC-SHA256 签名 Webhook 回传。
3. **在线展台 & 仓库链接**：贴 GitHub 地址 + GitHub Pages 展台地址 + 顶部的预览截图（`docs/assets/preview-live-sse.png`）。

---

## 4. X / Twitter Thread (English)

1/ Traditional low-code form builders feel heavy in the AI era, yet asking LLMs to write raw JSX forms breaks validation and never reaches Miniapp/WebView parity. Meet **AgentPrismForm** (MIT): an Agent-native form engine that lives directly inside your AI coding agent via 18 zero-dep MCP tools.

2/ How it works: Chat in Antigravity / Claude Code / Cursor / DeepSeek-Harness → Clarify requirements & API keys → Atomic `schema-patch` + real headless `FormCore` `selftest` gate → 1-second SSE live preview across Vue 3, React 18, WeChat Miniapp, or a 318KB offline HTML file.

3/ Beyond UI: Every form deterministically derives JSON Schema, TypeScript DTOs, a Chinese-English field dictionary, Contract-First alignment checks, declarative `OutputMapping`, PII-masked CSV export, and HMAC-SHA256 signed `WebhookSink`. Star & try it here: <GitHub URL>
