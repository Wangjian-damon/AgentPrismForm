# AgentPrismForm（AI 原生跨端表单引擎 & 移动端认知智填内核）

[![npm](https://img.shields.io/npm/v/%40agentprismform%2Fcore?color=cb3837&label=npm)](https://www.npmjs.com/org/agentprismform) ![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg) ![JSON Schema + Zod v4](https://img.shields.io/badge/JSON_Schema_%2B_Zod_v4-%E5%8E%9F%E7%94%9F%E5%85%BC%E5%AE%B9-10b981.svg) ![6套皮肤 + 100%无头](https://img.shields.io/badge/UI-6%E5%A5%97%E7%9A%AE%E8%82%A4_%7C_100%25%E6%97%A0%E5%A4%B4-0f172a.svg) ![MCP Tools: 27](https://img.shields.io/badge/MCP_Tools-27-6366f1.svg) ![双语支持: EN / 中文](https://img.shields.io/badge/%E5%8F%8C%E8%AF%AD%E6%94%AF%E6%8C%81-EN%20%7C%20%E4%B8%AD%E6%96%87-f59e0b.svg) ![三端齐平+端侧智填: Vue 3 · React 18 · 小程序 · WebView](https://img.shields.io/badge/%E4%B8%89%E7%AB%AF%E9%BD%90%E5%B9%B3%2B%E7%AB%AF%E4%BE%A7%E6%99%BA%E5%A1%AB-Vue%20%7C%20React%20%7C%20Miniapp%20%7C%20WebView-0ea5e9.svg)

> **语言**：[English](./README.md) | **简体中文**  
> **丢入任意标准 JSON Schema 或 Zod v4 —— 手机端说一句话/拍一张名片秒填整张表，内置 6 套官方皮肤与 100% 无头自绘内核，并一键折射 Vue / React / 微信小程序。**  
> **[✨ 立即在线试玩：交互式智能填表 & 6 皮肤沙盒（零后端）](https://wangjian-damon.github.io/AgentPrismForm/playground/intake.html?lang=zh)** · [◇ 多端纯渲染折射展台](https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh) · [Agent-First 设计铁律](./docs/AGENT_FIRST_PRINCIPLES.zh-CN.md) · [接入示例](./examples/README.zh-CN.md) · [更新日志](./CHANGELOG.zh-CN.md) · [开源首发指南](./docs/LAUNCH_KIT.zh-CN.md)

<p align="center"><a href="https://wangjian-damon.github.io/AgentPrismForm/playground/intake.html?lang=zh"><img src="./docs/assets/intake-sandbox-zh.png" alt="AgentPrismForm 交互式智能填表、6皮肤定制与 JSON Schema 实时沙盒（中文）" width="900" /></a></p>

| 移动端 TDesign 蓝（自动脱敏汇总 + 暖纸言笺终审） | 多端纯渲染折射展台（Vue 3 · React 18 · 小程序 · 定稿 HTML） |
|:---:|:---:|
| <img src="./docs/assets/intake-mobile-tdesign-zh.png" alt="AgentPrismForm 移动端 TDesign 蓝皮肤智填（中文）" width="310" /> | <img src="./docs/assets/showcase-prism-zh.png" alt="AgentPrismForm 纯渲染折射展台（中文）" width="530" /> |

**AgentPrismForm v2.1.0** 并非又一个重型拖拉拽低代码表单平台，而是专为 AI 时代设计的**标准 JSON Schema 兼容表单内核与移动端认知智填运行时**——基于同一套确定性 `FormCore`：
1. **原生兼容标准 JSON Schema / Zod v4（`fromJsonSchema`）**：直接传入任意 Draft 7 / 2019-09 / 2020-12 JSON Schema、OpenAPI 或 Zod v4 `z.toJSONSchema()`（完整支持 `$defs/$ref`、`oneOf`、嵌套分区对象、可重复子表数组与 `if/then` 条件显隐），1 行代码编成可运行的跨端动态表单；
2. **移动端极致认知智填 & 三层可定制 UI（`@agentprismform/intent-fill`）**：一句话/语音/拍名片与截图经 **1ms 快通道** + 同句两趟 BFS 条件解锁瞬间入表；协议与手写签名严格守住**主权红线**（绝不自动代勾）；支持 **6 套作用域皮肤**（`warm-paper` / `tdesign` / `bank-navy` / `fin-minimal` / `clean-outline` / `dark-obsidian`）、局部控件插槽与 **100% 无头控制器 `createIntakeController()`**；
3. **与 AI Agent 共生造表与交付（27 个 MCP 工具）**：直接寄生于 Antigravity / DeepSeek-Harness / Claude Code / Cursor，原子增量编辑 `FormSchema`、无头 `selftest` 门禁、1 秒 SSE 实时预览，并一键折射至 **Vue 3 / React 18 / 微信小程序原生 / 零调试栏定稿单文件 HTML**。

## 5 行代码接入任意标准 JSON Schema / Zod v4

```ts
import { z } from 'zod'
import { mountCognitiveIntake } from '@agentprismform/intent-fill/ui'

// 支持直接传入标准 JSON Schema (Draft 7 / 2020-12 / OpenAPI) 或 Zod v4 z.toJSONSchema()
mountCognitiveIntake(document.getElementById('app')!, {
  schema: z.toJSONSchema(MyOnboardingSchema), // 自动解析 $ref、oneOf 与 if/then 条件显隐
  theme: { skin: 'tdesign', primaryColor: '#0052D9' }, // 6 套官方皮肤自由切换或覆写品牌色
  onComplete: (res) => console.log('强校验结构化提交数据:', res.data),
})
```

> 需要 **100% 自绘业务皮肤**（AntD / TDesign / Vant / Tailwind / 小程序原生）？直接调用无头控制器 `createIntakeController({ schema })`，零内置 DOM 与样式绑定，完整复用底层认知状态机、脱敏审阅与 5 大 External Provider SPI（`speech` / `ocr` / `address` / `company` / `vault`）。

## 为什么选择 AgentPrismForm？

我们不重造沉重的网页低代码画布，也不让大模型每次修改都盲目重写脆弱的 JSX。**AgentPrismForm** 将标准 JSON Schema、移动端实时智填与确定性跨端表单内核合二为一：

```mermaid
flowchart LR
  S["标准 JSON Schema / Zod v4 / AI Agent（27 MCP 工具）"] --> B["单一真相 FormSchema + ThemeConfig（中/英双语）"]
  B --> C["@agentprismform/core（FormCore + fromJsonSchema + 安全表达式 + BFS 联动）"]
  C --> D0["@agentprismform/intent-fill（认知智填 + 6套皮肤 + 无头控制器 + 5大 SPI）"]
  C --> D1["Vue 3 Modern H5（零第三方 UI 依赖）"]
  C --> D2["React 18 Web / WebView（零第三方 UI 依赖）"]
  C --> D3["微信小程序原生 WXML"]
  C --> D4["零调试栏定稿单文件 HTML & SSE 热刷新"]
```

## 方案对比

| 能力维度 | AgentPrismForm | 传统 Web 表单库 | Prompt 直出 JSX 的 AI 生成器 |
|---|---|---|---|
| **标准 JSON Schema / Zod v4 + `if/then` 动态联动** | 原生内置（`fromJsonSchema` + BFS `FormCore`） | 部分支持（无 AI 智填） | 脆弱代码生成 |
| **语音/文本/拍图认知智填 + 协议签名主权红线** | 原生内置（`@agentprismform/intent-fill`，1ms 快通道、本地/端侧 SLM 与视觉） | 无 | 缺乏确定性校验的聊天套壳 |
| **三层可定制 UI（6套皮肤 → 局部插槽 → 100%无头）** | 原生内置（`ThemeConfigJson` + `createIntakeController`） | 视组件库而定 | 锁死 Tailwind/Shadcn |
| **AI Agent MCP + 原子 Patch + 无头 `selftest` 门禁** | 原生内置（27 个零依赖 MCP 工具） | 无 | 全文件覆盖重写，易改坏联动 |
| **真正三端齐平（Vue / React / 小程序 / 离线 HTML）** | 原生 WXML + WebView + H5 + 定稿 HTML | 仅限 Web | 仅限 Web |
| **算法级校验（Mod-11 / Luhn）+ Data Hub 落盘** | 开箱即用（中英双语、TS DTO、脱敏 CSV、签名 Webhook） | 需自研 | 仅靠弱正则 |

## 私有高精度语音与多模态生态（External Provider SPI）

`@agentprismform/intent-fill` 绝不绑定任何单一云厂商，通过 5 个标准 SPI（`providers: { speech, ocr, address, company, vault }`）开放任意私有/云端引擎接入：
- **表单感知动态热词语音识别**：可搭配私有推理网关（FunASR `SeACo-Paraformer-Large` + 0ms 中文口语 ITN + 同音纠偏），自动提取当前 `FormSchema` 枚举选项与业务专词灌入声学解码器热词偏置，让移动端语音填表准确率逼近云端大模型。
- **本地/端侧小模型与视觉**：内置 `createOllamaIntentAdapter`、`createOpenAICompatibleIntentAdapter` 与 1 函数端侧原生桥接 `createOnDeviceBridgeAdapter`（适配 iOS MLX Swift / Android MNN / WebGPU）。

## 模块包一览 — 给 Agent 只装 1 个入口，底层按需自动决策

> **Agent-First 第一性原理**：用户只需给自己的 AI Agent 安装 **1 个入口包**（`npx @agentprismform/agent-plugin install`）。无论你是运营、后端还是前端，Agent 会自动探测当前环境（Vue 3 / React 18 / 微信小程序，或无前端工程时直接产出零依赖独立 HTML）并按需拉取对应运行时。详见 [Agent-First 设计铁律](./docs/AGENT_FIRST_PRINCIPLES.zh-CN.md)。

### 核心唯一入口（直接安装此包）

| 包名 | 说明 |
|---|---|
| `@agentprismform/agent-plugin` | **【主入口】** 零依赖 AI Agent 插件（CLI + 27 工具 MCP Server + Skill + SSE 热刷新 + 自动探测宿主 `scaffold-host` + CIP 2.0 实时收数/双向检索/协作移交 `form_intake_*` + 独立 HTML 导出） |

### Agent 自动选用的三端与智填运行时（按目标仅装 1 个包）

| 包名 | 说明 |
|---|---|
| `@agentprismform/intent-fill` | 模型无关认知智填运行时：1ms 快通道、6 套作用域皮肤（`./ui`）、100% 无头 `createIntakeController`、本地/端侧 SLM 与视觉、5 大 Provider SPI、主权红线与零 Node `./browser` / `ui.browser.js` 导出 |
| `@agentprismform/render-vue` | Vue 3 单包开箱 `<PrismForm>` 渲染器与 `createFetchHostHandlers`（Agent 识别到 Vue 3 工程时自动选用） |
| `@agentprismform/render-web` | React 18 单包开箱 `<PrismForm>` 渲染器，完整中英双语（Agent 识别到 React 工程时自动选用） |
| `@agentprismform/render-miniapp` | 微信小程序单包原生 WXML/WXSS 渲染器（24 控件、增量 `setData` diff，Agent 识别到小程序工程时自动选用） |

### 内部内核与模板底座（自动作为依赖安装，无需手动安装）

| 包名 | 说明 |
|---|---|
| `@agentprismform/core` | `[内部无头内核]` 框架无关 `FormCore` 运行时 + 标准 JSON Schema 适配器（`fromJsonSchema` / `isJsonSchema` / `ensureFormSchema`）、BFS 联动与安全表达式 |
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

# 2. 认知智填 + 6 套皮肤 + 无头控制器 + 标准 JSON Schema 适配（Node / 浏览器 / 手机 WebView）：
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
2. **档位 2 · 内置皮肤 + 局部控件插槽（`customControls` / `renderFieldControl`）**：保留 24 个内置控件或 6 套认知智填皮肤，按 `item.key` 或 `item.type` 3 行代码替换/新增业务控件。参考 [`examples/vue3-host-adapter`](./examples/vue3-host-adapter/README.zh-CN.md)、[`examples/react18-host-adapter`](./examples/react18-host-adapter/README.zh-CN.md) 与 [`examples/miniapp-host-adapter`](./examples/miniapp-host-adapter/README.zh-CN.md)。
3. **档位 3 · 100% 无头自定义渲染器（BYO-UI）**：直接调用 `createIntakeController()` 或 `@agentprismform/core` + `@agentprismform/render`，约 65 行代码即可驱动 Ant Design、Element Plus、Vant、Shadcn/UI、Tailwind 或公司内部组件库——详见 [`examples/custom-renderer-headless`](./examples/custom-renderer-headless/README.zh-CN.md)。

## Open-Core 开放扩展能力（`SubmissionSinkAdapter`）

所有核心运行时、认知智填引擎、标准 JSON Schema 适配器、三端渲染器、27 个 MCP 工具、中英双语 i18n、数据契约派生、`OutputMapping`、本地 JSONL Data Hub、中文脱敏 CSV 导出与签名 `WebhookSink` 均采用 **100% MIT 协议开源**。企业私有连接器（CRM / ERP / OA / SaaS）可直接基于零依赖的 `SubmissionSinkAdapter` 接口无侵入扩展。

## 开源协议

MIT
