# AgentPrismForm（与 Agent 共生的跨端表单引擎）

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg) ![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-339933.svg) ![MCP Tools: 19](https://img.shields.io/badge/MCP_Tools-19-6366f1.svg) ![三端齐平: Vue 3 · React 18 · 微信小程序](https://img.shields.io/badge/%E4%B8%89%E7%AB%AF%E9%BD%90%E5%B9%B3-Vue%20%7C%20React%20%7C%20Miniapp-0ea5e9.svg)

> **不另起低代码拖拉拽炉灶，与 AI Agent 原生共生：自然语言描述 → 串联澄清（含字段键规范） → 确定性生成与无头自测 → 折射至全端渲染与数据中心。**  
> [English README](./README.md) · [多端渲染折射展台](./docs/playground/index.html) · [接入与自部署示例](./examples/) · [开源首发指南](./docs/LAUNCH_KIT.md)

<p align="center"><img src="./docs/assets/showcase-prism.png" alt="AgentPrismForm 纯渲染折射展台" width="880" /></p>

| 调试预览态（SSE 1 秒热刷新 · 挑样式键盘视口 · 一键定稿） | 定稿成品态（零调试栏 · 断点续填防丢 · 正式提交回执） |
|:---:|:---:|
| <img src="./docs/assets/preview-live-sse.png" alt="AgentPrismForm 调试预览态" width="360" /> | <img src="./docs/assets/preview-final-mode.png" alt="AgentPrismForm 定稿成品态" width="360" /> |

**AgentPrismForm** 是一套面向 AI Agent 时代的框架无关表单内核与三端渲染引擎：宿主 Agent（Antigravity / DeepSeek-Harness / Claude Code / Cursor）负责理解需求、串联澄清与增量追改，本引擎通过零外部依赖的 **19 个 MCP 工具 + CLI + 无头 `FormCore` 自测门禁** 确定性产出 `FormSchema`，自动派生数据契约并一键折射至 **Vue 3 Modern H5 / React 18 WebView / 微信小程序原生 / 零调试栏定稿单文件 HTML**。

## 核心亮点

- **真·AI-Native 确定性创作闭环**：支持对话澄清与 **PRD 需求文档直入多表拆解**；拒绝大模型盲目重写 JSX，提供 `schema-init` / `schema-patch` 原子修改、破坏性变更 `diff` 守卫、无头 `FormCore` `selftest` 门禁与 SSE 侧边栏热刷新。
- **24 种通用与复杂交互控件三端齐平**：覆盖 `input`（前后缀/单位槽）、`phone`、`idcard`、`bankCard`、`verifyCode`、`radioGroup`、`checkboxGroup`、`switch`、`stepper`、`rate`、`slider`、`date`、`dateRange`（支持「长期」）、`select`、`cascader`、`address`、`search`、`imageUpload`（大图预览）、`fileUpload`、`agreement`、`list`（可重复子表）、`signature`、`task`；支持单字段失焦校验、晚报错早消错、统一提交自动定位聚焦与 PC/移动端自适应键盘。
- **生产级算法校验与防呆体验**：GB 11643-1999 18 位身份证 Mod-11 真实校验位与日历检查、银行卡 Luhn 校验、验证码发码前手机号守卫、上传体积/扩展名前置拦截、展示态分段、审阅态脱敏与定稿态 `localStorage` 断点续填防丢。
- **双轨最终交付（移动端 Schema + 定稿 HTML）+ 数据契约 + 本地 Data Hub**：一键 `release-export` 同时输出面向移动端/小程序 SDK 的 `form.schema.json` / `form.bundle.json`、零调试栏 `final.html`、JSON Schema / TS DTO / 中英文字段表（可选 `snake_case` / `camelCase`），以及 `OutputMapping`、本机 JSONL 幂等收件箱、中文表头 CSV、HMAC-SHA256 签名 `WebhookSink` 与 `SubmissionSinkAdapter` 扩展接口。
- **开箱即用接入与自部署样板（[`examples/`](./examples/)）**：提供 Vue 3 / React 18 / 微信小程序三端宿主适配示例，以及零成本 **Cloudflare Workers** 与零依赖 **Node 20 / Docker** 自部署接收服务。

## 一键接入 AI 宿主（Antigravity / DeepSeek-Harness / Claude Code / Cursor）

```bash
node packages/agent-plugin/bin/install-host.cjs --host antigravity --scope user --write-mcp
# 也支持 --host deepseek-harness | claude | cursor | all
```

## 开源协议

MIT
