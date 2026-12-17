# AgentPrismForm（AI 原生确定性表单内核 & 认知智填运行时）

[![npm](https://img.shields.io/npm/v/%40agentprismform%2Fcore?color=cb3837&label=npm)](https://www.npmjs.com/org/agentprismform) ![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg) ![JSON Schema + Zod v4](https://img.shields.io/badge/JSON_Schema_%2B_Zod_v4-%E5%8E%9F%E7%94%9F%E5%85%BC%E5%AE%B9-10b981.svg) ![6套皮肤 + 100%无头](https://img.shields.io/badge/UI-6%E5%A5%97%E7%9A%AE%E8%82%A4_%7C_100%25%E6%97%A0%E5%A4%B4-0f172a.svg) ![MCP Tools: 28](https://img.shields.io/badge/MCP_Tools-28-6366f1.svg) ![双语支持: EN / 中文](https://img.shields.io/badge/%E5%8F%8C%E8%AF%AD%E6%94%AF%E6%8C%81-EN%20%7C%20%E4%B8%AD%E6%96%87-f59e0b.svg)

> **语言**：[English](./README.md) | **简体中文**  
> **标准 JSON Schema / Zod v4 确定性表单内核 + 语音/文本/拍图认知智填 + 28 工具 AI Agent MCP 插件（内置 SEP-1865 实时预览），零 UI 框架绑定。**  
> **[✨ 立即在线试玩：交互式智能填表 & 6 皮肤沙盒（零后端）](https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh)** · [◇ 渲染展台](https://wangjian-damon.github.io/AgentPrismForm/playground/render.html?lang=zh) · [实测基准（192 用例）](./docs/BENCHMARKS.zh-CN.md) · [Agent-First 设计铁律](./docs/AGENT_FIRST_PRINCIPLES.zh-CN.md) · [接入示例](./examples/README.zh-CN.md) · [更新日志](./CHANGELOG.zh-CN.md)

<p align="center"><a href="https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh"><img src="./docs/assets/intake-sandbox-zh.png" alt="AgentPrismForm 交互式智能填表、6皮肤定制与 JSON Schema 实时沙盒（中文）" width="900" /></a></p>

| 移动端 TDesign 蓝（自动脱敏汇总 + 暖纸言笺终审） | 多端纯渲染折射展台 |
|:---:|:---:|
| <img src="./docs/assets/intake-mobile-tdesign-zh.png" alt="AgentPrismForm 移动端 TDesign 蓝皮肤智填（中文）" width="310" /> | <img src="./docs/assets/showcase-prism-zh.png" alt="AgentPrismForm 纯渲染折射展台（中文）" width="530" /> |

## 两条 10 秒上手路径

### 1）在你的 AI Agent 里对话建表、实时预览并跑通自测（28 个 MCP 工具）

```bash
npx @agentprismform/agent-plugin install --host antigravity --scope user --write-mcp
# 同步支持 --host claude | claude-desktop | cursor | vscode | hermes | all
```

- **确定性原子创作**：通过 `form_schema_patch`、静态治理体检与真实 `FormCore` 无头 `selftest` 门禁交付，告别大模型重写 JSX 破坏联动。
- **宿主内嵌实时预览（SEP-1865 MCP App）**：对话中直接交互试填移动端（`402 x 874` iPhone 基准屏）与 Web 端，一键导出纯净 `FormSchema` JSON、TS 类型或零调试栏离线 `final.html`。
- **实时对话/多模态收数（`form_intake_*`）**：在 Agent 对话中直接收齐强校验结构化数据，支持 PII 脱敏、外部检索回填与最小权限协作移交。

### 2）给任意 JSON Schema / Zod v4 表单加上“语音 / 文本 / 拍名片”秒填能力

```bash
npm install @agentprismform/intent-fill
```

```ts
import { z } from 'zod'
import { mountCognitiveIntake } from '@agentprismform/intent-fill/ui'

// 支持直接传入标准 JSON Schema (Draft 7 / 2020-12 / OpenAPI) 或 Zod v4 z.toJSONSchema()
mountCognitiveIntake(document.getElementById('app')!, {
  schema: z.toJSONSchema(MyOnboardingSchema), // 自动解析 $ref、oneOf 与 if/then 条件显隐
  theme: { skin: 'tdesign', primaryColor: '#0052D9' }, // 6 套作用域皮肤自由切换或覆写品牌色
  onComplete: (res) => console.log('强校验结构化提交数据:', res.data),
})
```

> **100% 自绘 UI（Shadcn / Tailwind / AntD / Element Plus / Vant / 原生移动端）**：直接调用 `createIntakeController({ schema })` 或 `@agentprismform/core`，零内置 DOM 与 CSS 绑定，完整复用 **1ms 快通道**、两趟 BFS 条件解锁、**主权红线**（协议与手写签名绝不自动代勾）与 5 大 External Provider SPI（`speech` / `ocr` / `address` / `company` / `vault`）。

## 架构总览（清晰三仓解耦）

本主仓保持极简、框架无关，只聚焦 **4 个核心包**；官方多端参考渲染器与私有化语音 GPU 推理网关拆分为独立伴生仓库，互不绑架：

```mermaid
flowchart LR
  A["标准 JSON Schema / Zod v4 / AI Agent（28 个 MCP 工具）"] --> B["单一真相 FormSchema"]
  B --> C["@agentprismform/core（FormCore + fromJsonSchema + 安全表达式 + BFS 联动）"]
  C --> D["@agentprismform/intent-fill（认知智填 + 6 套皮肤 + 无头控制器 + 5 大 SPI）"]
  D -. "可选 Provider SPI" .-> E["伴生仓：prism-inference（私有热词 ASR 与 GPU 多模态网关）"]
  C -. "自绘 UI 或官方渲染器" .-> F["伴生仓：AgentPrismForm-Renderers（Vue 3 / React 18 / 微信小程序）"]
```

## 核心包一览（本仓共 4 个核心包）

全部 4 个核心包均以 MIT 协议发布至 npm（[@agentprismform/*](https://www.npmjs.com/org/agentprismform)），提供 **ESM/CJS 双格式 `dist/` + `.d.ts` 类型 + Sigstore 溯源签名**：

| 包名 | 定位 | 说明 |
|---|---|---|
| `@agentprismform/agent-plugin` | **Agent 主入口** | 零依赖 CLI + **28 工具** stdio MCP Server + SEP-1865 实时预览 + Skill + `scaffold-host` + 实时收数（`form_intake_*`）+ 独立 HTML 导出 |
| `@agentprismform/core` | **无头表单内核** | 框架无关 `FormCore` 运行时 + 标准 JSON Schema / Zod v4 适配器（`fromJsonSchema` / `isJsonSchema` / `ensureFormSchema`）、BFS 联动与安全表达式 |
| `@agentprismform/intent-fill` | **认知智填运行时** | 模型无关多模态智填：1ms 快通道、**6 套作用域皮肤**（`./ui`）、100% 无头 `createIntakeController`、本地/端侧 SLM 与视觉适配、5 大 Provider SPI、主权红线与零 Node `./browser` 导出 |
| `@agentprismform/templates` | **起步模板包** | 5 套跨行业中英双语起步 `FormSchema` 模板（活动报名、SaaS 入驻、NPS 调研、HR 招聘、门诊预约） |

## 独立伴生仓库

| 仓库 | 职责 | 包含内容 |
|---|---|---|
| [**AgentPrismForm-Renderers**](https://github.com/Wangjian-damon/AgentPrismForm-Renderers) | 可选零依赖多端参考渲染器套件（按需选用；页面与弹窗容器留给宿主应用自主管理） | `render-vue`（Vue 3 · Beta）、`render-web`（React 18/19 · Beta）、`render-miniapp`（微信小程序 · WIP）、`render`、`render-task`、`render-ui` |
| [**prism-inference**](https://github.com/Wangjian-damon/prism-inference) | 私有化表单感知动态热词语音识别与多模态推理网关（通过 `speech` / `ocr` SPI 对接） | Node 推理网关 + FunASR `SeACo-Paraformer-Large` GPU Docker 镜像栈 |

## 方案对比

| 能力维度 | AgentPrismForm | 传统 Web 表单库 | Prompt 直出 JSX 的 AI 生成器 |
|---|---|---|---|
| **标准 JSON Schema / Zod v4 + `if/then` 动态联动** | 原生内置（`fromJsonSchema` + BFS `FormCore`） | 部分支持（无 AI 智填） | 脆弱代码生成 |
| **语音/文本/拍图认知智填 + 协议签名主权红线** | 原生内置（`@agentprismform/intent-fill`，1ms 快通道、本地/端侧 SLM 与视觉） | 无 | 缺乏确定性校验的聊天套壳 |
| **UI 自由度（6 套皮肤 → 局部插槽 → 100% 无头）** | 零绑定（`createIntakeController` + 独立伴生多端渲染器） | 视组件库而定 | 锁死 Tailwind/Shadcn |
| **AI Agent MCP + 原子 Patch + 无头 `selftest` 门禁** | 原生内置（**28** 个零依赖 MCP 工具 + SEP-1865 实时预览） | 无 | 全文件覆盖重写，易改坏联动 |
| **算法级校验（Mod-11 / Luhn）+ Data Hub 落盘** | 开箱即用（中英双语、TS DTO、脱敏 CSV、签名 Webhook） | 需自研 | 仅靠弱正则 |

## 公开实测基准（`IF-EVAL-v1` · 12 张表单 × 16 用例 = 192 条零真实 PII 用例）

覆盖结构化键值、自由口语、隐含推演、同句自纠、无关噪声与主权红线对抗注入 6 类场景。完整消融明细与误差归因见 [`docs/BENCHMARKS.zh-CN.md`](./docs/BENCHMARKS.zh-CN.md)：

| 评测模式 | 全集字段召回率（192 例） | 全集误填率（含 10 张存量复杂表） | 标准 JSON Schema 误填率 | 主权红线违规 | JSON 合法率 | p50 延迟 |
|---|---:|---:|---:|---:|---:|---:|
| **纯规则快通道**（零大模型） | 16.4% | **1.7%** | 1.4%（英文）/ 2.3%（中文） | **0 / 192** | N/A | **0.74 ms** |
| **纯大模型消融**（`DeepSeek-V4-Flash`） | 92.0% | 11.9% | 2.8%（英文）/ 3.5%（中文） | **0 / 192** | **100.0%** | 1,970 ms |
| **Hybrid 混合推理（快通道 + `DeepSeek-V4-Flash`）** | **92.8%** | **10.9%** | **2.8%（英文）/ 3.5%（中文）** | **0 / 192** | **100.0%** | 1,997 ms（Wave 0：**0.74 ms**） |

> 核心结论：全部 24 条红线对抗与 Prompt 注入用例 **0 违规**、24 条无关噪声用例 **0.0% 误填**、Hybrid 推演精确率较纯大模型提升 **+6.6 个百分点**（`71.7%` vs `65.1%`），全链路 **0 运行时报错**。全集误填率（`10.9%`）主要受 10 张历史重名/缺枚举存量表影响，已反哺沉淀为 `form_schema_validate` 静态自动修复规则；规范的标准 JSON Schema 表单误填率为 **2.8%（英）/ 3.5%（中）**。

## CLI 快速验证（零构建直跑）

```bash
# 1. 派生 JSON Schema、TypeScript DTO 与中英文字段字典
node packages/agent-plugin/bin/form-agent.cjs schema-contract \
  --schema packages/templates/schemas/event-registration.schema.json \
  --key-style snake_case

# 2. 一键双轨定稿导出（FormSchema + Bundle + 零调试栏 final.html + TS DTO + SHA-256 清单）
node packages/agent-plugin/bin/form-agent.cjs release-export \
  --schema packages/templates/schemas/event-registration.schema.json \
  --theme packages/templates/schemas/event-registration.theme.json \
  --out-dir ./event-release

# 3. 自动探测宿主工程（Vue 3 / React 18 / 小程序 / 无工程则产出独立 HTML）并一键落地
node packages/agent-plugin/bin/form-agent.cjs scaffold-host \
  --schema packages/templates/schemas/event-registration.schema.json \
  --theme packages/templates/schemas/event-registration.theme.json \
  --out-dir ./my-app/src/forms/event-registration
```

## 示例与 Open-Core 开放扩展

- **一键本地验证（零安装）**：克隆仓库后直接执行 `npm test`，1 秒内跑通 4 个核心包、`FormCore` / `fromJsonSchema`、浏览器零 Node 产物门禁与全部 **28 个 MCP 工具** 验收。
- **无头集成与自部署样板**（本仓内）：[`examples/shadcn-zod-headless`](./examples/shadcn-zod-headless/README.zh-CN.md)（**Shadcn/UI + Zod v4**）、[`examples/custom-renderer-headless`](./examples/custom-renderer-headless/README.zh-CN.md)、[`examples/self-host-cloudflare-worker`](./examples/self-host-cloudflare-worker/README.zh-CN.md)、[`examples/self-host-node-docker`](./examples/self-host-node-docker/README.zh-CN.md)。
- **Vue 3 / React 18 / 微信小程序宿主示例**：见独立伴生仓库 [`AgentPrismForm-Renderers/examples`](https://github.com/Wangjian-damon/AgentPrismForm-Renderers/tree/main/examples)。
- **100% MIT 开源核心**：4 个核心包、**28 个 MCP 工具**、数据契约派生、本地 JSONL Data Hub、中文脱敏 CSV 与签名 `WebhookSink` 均采用 MIT 开源；企业私有连接器可通过 `SubmissionSinkAdapter` 无侵入扩展。

## 开源协议

MIT
