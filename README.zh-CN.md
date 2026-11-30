# AgentPrismForm（与 Agent 共生的跨端表单引擎）

[![npm](https://img.shields.io/npm/v/%40agentprismform%2Fcore?color=cb3837&label=npm)](https://www.npmjs.com/org/agentprismform) ![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg) ![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-339933.svg) ![MCP Tools: 25](https://img.shields.io/badge/MCP_Tools-25-6366f1.svg) ![双语支持: EN / 中文](https://img.shields.io/badge/%E5%8F%8C%E8%AF%AD%E6%94%AF%E6%8C%81-EN%20%7C%20%E4%B8%AD%E6%96%87-f59e0b.svg) ![三端齐平+端侧智填: Vue 3 · React 18 · 小程序 · SLM](https://img.shields.io/badge/%E4%B8%89%E7%AB%AF%E9%BD%90%E5%B9%B3%2B%E7%AB%AF%E4%BE%A7%E6%99%BA%E5%A1%AB-Vue%20%7C%20React%20%7C%20Miniapp%20%7C%20SLM-0ea5e9.svg)

> **语言**：[English](./README.md) | **简体中文**  
> **与 AI Agent 共生 · 零画布 · 实时对话/多模态拍照智填 · 一处定义，全端折射。**  
> [在线折射展台（中/英切换）](https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh) · [Agent-First 设计铁律](./docs/AGENT_FIRST_PRINCIPLES.zh-CN.md) · [接入与自部署示例](./examples/README.zh-CN.md) · [贡献指南](./CONTRIBUTING.zh-CN.md) · [更新日志](./CHANGELOG.zh-CN.md) · [开源首发指南](./docs/LAUNCH_KIT.zh-CN.md)

<p align="center"><img src="./docs/assets/showcase-prism-zh.png" alt="AgentPrismForm 纯渲染折射展台（中文）" width="880" /></p>

| 调试预览态（SSE 1 秒热刷新 · 中/英切换 · 一键定稿） | 定稿成品态（零调试栏 · 断点续填防丢 · 正式提交回执） |
|:---:|:---:|
| <img src="./docs/assets/preview-live-sse-zh.png" alt="AgentPrismForm 调试预览态（中文）" width="360" /> | <img src="./docs/assets/preview-final-mode-zh.png" alt="AgentPrismForm 定稿成品态（中文）" width="360" /> |

**AgentPrismForm v2.0** 并非又一个重型拖拉拽低代码表单平台，而是专为 AI Agent 时代设计的**框架无关表单内核与双轨智填引擎**——在同一套确定性 `FormCore` 之上同时承接：
1. **Agent-First 造表与交付闭环（20 工具）**：宿主 Agent 理解需求、串联澄清、原子增量编辑 `FormSchema` 与无头自测，一键折射至 **Vue 3 / React 18 / 微信小程序原生 / 零调试栏定稿单文件 HTML** 并通过 Data Hub 流转数据；
2. **实时对话与多模态拍照智填闭环（`@agentprismform/intent-fill` + 5 个 `form_intake_*` MCP 工具）**：既支持 AI Agent 在实时对话中替用户收齐强约束数据，也支持终端用户一句话/语音/拍名片与聊天截图直出卡片，内置 **1ms 确定性快通道**、两趟 BFS 同句联动、**协议/签名主权红线**、版本号防并发覆写、无缝 **Agent → 人类签收接棒** 与 **100% 零 Node 依赖的 `./browser` 端侧导出**（直通手机 WebView / React Native / WebGPU 端侧小模型）。

## 为什么选择 AgentPrismForm？

我们不重造沉重的网页低代码画布，也不让大模型每次修改都盲目重写脆弱的 JSX。**AgentPrismForm** 将对话式 Agent 澄清、实时智填收数与确定性跨端表单内核合二为一：

```mermaid
flowchart LR
  U["语音 / 拍名片截图 / PRD 文档"] --> A["AI Agent（先澄清 Skill + 25 个 MCP 工具）"]
  A -->|"schema-patch / selftest / intake-turn"| B["单一真相 FormSchema + ThemeConfig（中/英双语）"]
  B --> C["@agentprismform/core（FormCore + 安全表达式 + BFS 联动）"]
  C --> D0["@agentprismform/intent-fill（1ms 快通道 + 本地/端侧 SLM 与多模态视觉）"]
  C --> D1["Vue 3 Modern H5（零第三方 UI 依赖）"]
  C --> D2["React 18 Web / WebView（零第三方 UI 依赖）"]
  C --> D3["微信小程序原生 WXML"]
  C --> D4["零调试栏定稿单文件 HTML & SSE 热刷新"]
```

## 方案对比

| 能力维度 | AgentPrismForm | 传统 Web 表单库 | Prompt 直出 JSX 的 AI 生成器 |
|---|---|---|---|
| **AI Agent MCP + 原子 Patch + Diff 守卫** | 原生内置（25 个零依赖工具） | 无 | 全文件覆盖重写，易改坏联动 |
| **实时 Agent 收数与多模态拍照/语音智填** | 原生内置（`@agentprismform/intent-fill`，1ms 快通道、本地/端侧 SLM 与视觉、主权红线） | 无 | 缺乏确定性校验的聊天套壳 |
| **无头运行时自测门禁（`selftest`）** | 真实 `FormCore` 断言验收 | 需手写单测 | 无 |
| **真正三端齐平（Vue / React / 小程序）** | 原生 WXML + WebView + H5 | 仅限 Web | 仅限 Web |
| **零重型 UI 库绑定** | 0 第三方 UI 依赖 | 常绑定 AntD / MUI | 常绑定 Tailwind / Shadcn |
| **算法级校验（Mod-11 身份证 / Luhn 银行卡）** | 开箱即用（支持 `zh-CN` & `en-US`） | 需自行开发插件 | 仅靠弱正则 |
| **数据契约 + `OutputMapping` + 本地 Data Hub** | JSON Schema、TS DTO、脱敏 CSV、签名 `WebhookSink` | 需自研 | 无 |
| **移动端防呆体验（自适应软键盘 / Retina 签名 / 审阅脱敏 / 断点续填）** | 开箱即用 | 需自研 | 需自研 |

## 模块包一览 — 给 Agent 只装 1 个入口，底层按需自动决策

> **Agent-First 第一性原理**：用户只需给自己的 AI Agent 安装 **1 个入口包**（`npx @agentprismform/agent-plugin install`）。无论你是运营、后端还是前端，Agent 会自动探测当前环境（Vue 3 / React 18 / 微信小程序，或无前端工程时直接产出零依赖独立 HTML）并按需拉取对应运行时。详见 [Agent-First 设计铁律](./docs/AGENT_FIRST_PRINCIPLES.zh-CN.md)。

### 核心唯一入口（直接安装此包）

| 包名 | 说明 |
|---|---|
| `@agentprismform/agent-plugin` | **【主入口】** 零依赖 AI Agent 插件（CLI + 25 工具 MCP Server + Skill + SSE 热刷新 + 自动探测宿主 `scaffold-host` + 实时收数 `form_intake_*` + 独立 HTML 导出） |

### Agent 自动选用的三端与智填运行时（按目标仅装 1 个包）

| 包名 | 说明 |
|---|---|
| `@agentprismform/intent-fill` | 模型无关实时对话与多模态拍照智填引擎：1ms 快通道、本地 Ollama / OpenAI-compat / 端侧 1 函数原生桥接、两趟 BFS 联动、协议签名主权红线、零 Node `./browser` 导出 |
| `@agentprismform/render-vue` | Vue 3 单包开箱 `<PrismForm>` 渲染器与 `createFetchHostHandlers`（Agent 识别到 Vue 3 工程时自动选用） |
| `@agentprismform/render-web` | React 18 单包开箱 `<PrismForm>` 渲染器，完整中英双语（Agent 识别到 React 工程时自动选用） |
| `@agentprismform/render-miniapp` | 微信小程序单包原生 WXML/WXSS 渲染器（24 控件、增量 `setData` diff，Agent 识别到小程序工程时自动选用） |

### 内部内核与模板底座（自动作为依赖安装，无需手动安装）

| 包名 | 说明 |
|---|---|
| `@agentprismform/core` | `[内部无头内核]` 框架无关 `FormCore` 运行时（状态、校验、BFS 联动图、免 `eval` 安全表达式引擎） |
| `@agentprismform/render` | `[内部运行时]` 无头渲染状态层、动态显隐分组、主题 Token 桥接与 `createFetchHostHandlers` |
| `@agentprismform/render-task` | `[内部运行时]` 跨端外跳任务路由契约（电子签名、地图选点、实名认证、自定义任务） |
| `@agentprismform/render-ui` | `[内部运行时]` 零依赖 Vue 3 Modern UI 套件（3 套皮肤、双语、带 X 软键盘、Retina 签名板、24 种控件） |
| `@agentprismform/templates` | `[起步模板包]` 5 套跨行业中英双语起步模板（活动报名、SaaS 商家入驻、NPS 调研、HR 招聘、门诊预约） |

## 10 秒快速开始（接入 AI Agent MCP + Skill）

```bash
# 1. 一键安装 Skill 并安全合并 MCP 配置（支持 Antigravity / DeepSeek-Harness / Claude Code / Cursor）
node packages/agent-plugin/bin/install-host.cjs --host antigravity --scope user --write-mcp
# 也支持 --host deepseek-harness | claude | cursor | all

# 2. 确定性派生 JSON Schema、TypeScript DTO 与中英文字段字典（可选 snake_case 或 camelCase）
node packages/agent-plugin/bin/form-agent.cjs schema-contract \
  --schema packages/templates/schemas/event-registration.schema.json \
  --key-style snake_case

# 3. 一键双轨定稿导出（移动端合一包 + 零调试栏 final.html + TS DTO + SHA-256 清单）
node packages/agent-plugin/bin/form-agent.cjs release-export \
  --schema packages/templates/schemas/event-registration.schema.json \
  --theme packages/templates/schemas/event-registration.theme.json \
  --out-dir ./event-release

# 4. 让 Agent 自动探测宿主环境（Vue 3 / React 18 / 小程序 / 无工程则自动降级为零依赖独立 HTML）并一键落地
node packages/agent-plugin/bin/form-agent.cjs scaffold-host \
  --schema packages/templates/schemas/event-registration.schema.json \
  --theme packages/templates/schemas/event-registration.theme.json \
  --out-dir ./my-app/src/forms/event-registration
# 可选：追加 --submit-url https://hooks.example.com/forms，让独立 HTML 直接 POST JSON 上线收数据
```

### 5 行代码开箱接入（每端只需安装 1 个包）

全部 10 个包均已正式上架 npm（[@agentprismform/*](https://www.npmjs.com/org/agentprismform)），提供 **ESM/CJS 双格式 `dist/` + `.d.ts` 类型 + Sigstore 溯源签名**：

```bash
# 1. 一条命令免全局安装 AI Agent 插件（自动持久化，不惧 npx 缓存清理）：
npx @agentprismform/agent-plugin install --host antigravity --scope user --write-mcp
#    （同时支持 --host deepseek-harness | claude | cursor | all）

# 2. 对话与多模态拍照智填引擎（Node / 浏览器 / 手机 WebView / 端侧小模型）：
npm install @agentprismform/intent-fill

# 3. Vue 3 业务工程 — 只装 1 个包 + 1 行样式引入 + <PrismForm> 开箱组件：
npm install @agentprismform/render-vue

# 4. React 18 业务工程 — 只装 1 个包 + 0 样式引入 + <PrismForm>（完整中英双语）：
npm install @agentprismform/render-web

# 5. 仅无头自绘 UI（Ant Design / Element Plus / Vant / Shadcn / Tailwind）：
npm install @agentprismform/core @agentprismform/render
```

```tsx
// React 18 示例（Vue 3 同样用 @agentprismform/render-vue 的 <PrismForm> + 1 行 style.css）
import { PrismForm, createFetchHostHandlers } from '@agentprismform/render-web'
import bundle from './form.bundle.json'

const handlers = createFetchHostHandlers({ smsUrl: '/api/sms', uploadUrl: '/api/upload' })
export default () => <PrismForm bundle={bundle} locale="zh-CN" hostHandlers={handlers} onSubmit={(data) => console.log(data)} />
```

## 三档集成梯度与自定义渲染（[`examples/`](./examples/README.zh-CN.md)）

完全不绑死内置 UI，按团队现状选择最轻的接入档位：

1. **档位 1 · 零代码独立交付**：直接分发导出的 `final.html`，或使用 [`examples/self-host-cloudflare-worker`](./examples/self-host-cloudflare-worker/README.zh-CN.md) / [`examples/self-host-node-docker`](./examples/self-host-node-docker/README.zh-CN.md) 一键自托管。
2. **档位 2 · 内置 Modern UI + `customControls` 局部换件与扩展**：保留 24 个内置控件与校验联动，在 Vue 3（`:custom-controls` / `MODERN_CUSTOM_CONTROLS_KEY`）或 React 18（`customControls` / `renderControl`）中按 `item.key` 或 `item.type` 3 行代码替换/新增业务控件。参考 [`examples/vue3-host-adapter`](./examples/vue3-host-adapter/README.zh-CN.md)、[`examples/react18-host-adapter`](./examples/react18-host-adapter/README.zh-CN.md) 与 [`examples/miniapp-host-adapter`](./examples/miniapp-host-adapter/README.zh-CN.md)。
3. **档位 3 · 100% 无头自定义渲染器（BYO-UI）**：只引入零 UI 依赖的 `@agentprismform/core` + `@agentprismform/render`，约 65 行代码即可驱动 Ant Design、Element Plus、Vant、Shadcn/UI、Tailwind 或公司内部组件库——详见 [`examples/custom-renderer-headless`](./examples/custom-renderer-headless/README.zh-CN.md)。

## Open-Core 开放扩展能力（`SubmissionSinkAdapter`）

所有核心运行时、智填引擎、三端渲染器、25 个 MCP 工具、中英双语 i18n、数据契约派生、`OutputMapping`、本地 JSONL Data Hub、中文脱敏 CSV 导出与签名 `WebhookSink` 均采用 **100% MIT 协议开源**。企业私有连接器（CRM / ERP / OA / SaaS）可直接基于零依赖的 `SubmissionSinkAdapter` 接口无侵入扩展。

## 开源协议

MIT
