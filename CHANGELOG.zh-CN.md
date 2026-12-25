# 更新日志

> **语言**：[English](./CHANGELOG.md) | **简体中文**

## v2.10.0 (2026-12-25)

### 5 分钟 Agent-Native 入口、公开零 PII 基准 `OSS-EVAL-v1`、轻量治理与 11 套框架样板全检
- **5 分钟 Agent-Native 入口与默认 8 工具紧凑 MCP（`@agentprismform/agent-plugin`）**：
  - 默认 `tools/list` 收敛为 **8 个高内聚动作路由工具**（`form_schema`、`form_verify`、`form_theme_set`、`form_preview_app`、`form_preview`、`form_deliver`、`form_hub`、`form_intake`），工具 Schema Token 开销直降 **>45%**，同时保留 `--profile full`（28 个细粒度工具）与旧工具名 100% 兼容调用。
  - 新增品牌中立 5 分钟上手指南（[`docs/quickstart-agent-native.md`](./docs/quickstart-agent-native.md)，覆盖 Antigravity / Claude Code / Cursor 实测安装路径与主权红线确认流）以及零 API Key 可直接运行的端到端演示脚本（[`examples/agent-native-intake-demo.mjs`](./examples/agent-native-intake-demo.mjs)）。
- **公开零 PII 基准 `OSS-EVAL-v1` 与防误填底座加固（`@agentprismform/intent-fill`）**：
  - 公开 [`benchmarks/oss-eval-v1/`](./benchmarks/oss-eval-v1/)（6 大公开领域 × 12 例 = **72 条纯合成零 PII 用例**、0 红线违规、零安装离线运行器 + 可选 `--live` 多模型对比运行器）。
  - 全面加固 `evaluateTextGrounding`、Wave 0 自纠与假设保留、超大枚举降级、数字键盘防文本误写、同级检索去重与 `mention_only` 隔离。在结构规范的公开基准 `OSS-EVAL-v1` 上，双模型在线实测（`DeepSeek-V4-Flash` 与 `DeepSeek-V4.1-Flash`）达成 **99.56% 字段召回率**（225/226）、**0.00% 误填率**、**100.0% 确定事实与推演精确率**、**0 / 72 主权红线违规**（`2/2` 模型全项通过 6 项冻结门禁）。对于含重名/模糊标签或未建模远程字典的存量企业复杂表单，上线前请先执行 `schema-governance` 治理体检。
- **轻量 `schema-governance`、零 PII `diagnoseFormConversion` 与设计伙伴手册**：
  - 新增声明式 `RuleMacro`（`safe-v1`）、`ControlRecommender` 形态推荐、`auditAiIntakeReadiness`（0–100 评分分级）、零 PII 完件率顾问 `diagnoseFormConversion` 以及 [`docs/design-partner-playbook.md`](./docs/design-partner-playbook.md)（L0 内核与 L2 领域适配层落地规范）。
- **三端复合卡片、小程序能力齐平与 11 套克隆即跑框架样板（`examples/` & `AgentPrismForm-Renderers`）**：
  - 三端统一支持 `GroupPresentationConfig`（`credential-ocr-card` 与 `loan-quote-card`），提交扁平键值零变化。
  - 小程序新增 `list-control`、页内 `<canvas type="2d">` `signature-pad`、脱敏 `review-summary`、默认字段级增量 `setData` 与零 PII `telemetry.js`。
  - 新增并全量冒烟验证 **11 套主流框架样板**（主仓 7 套含 **React Hook Form + Shadcn/UI**、**Vue 3 + Element Plus / Vant**、**Ant Design v5**、**Shadcn + Zod v4**、**Custom Headless**、**Cloudflare Worker**、**Node/Docker**；渲染器伴生仓 4 套，Vue 3 / React 18 宿主样板已内置自包含 `./sample.schema.json`）。

## v2.9.1 (2026-12-18)

### 运行时与认知填表核心稳定性修复（`@agentprismform/core` & `@agentprismform/intent-fill`）
- **隐藏字段异步校验语义对齐（`@agentprismform/core`）**：
  - 修复 `FormCore.collectFormDataAsync()` 在字段 `visible === false` 且 `collectWhenHidden: true` 时仍执行必填与格式校验的问题，使其与 `validateAll()`、`collectFormData()` 行为严格一致，同时保留隐藏字段入参收集；并在 `serverValidate` 重试通过后主动清空 `field.errMsg`。
- **实体检索触发、结构化选项与服务端重试恢复修复（`@agentprismform/intent-fill`）**：
  - 修复 `CognitiveIntakeSession` 在处理 `mention_only` 检索线索时，被最终字段值正则提前拦杀导致无法触发 `EntityResolver` 远程联想的问题（同时继续严格执行 `forbidden`、抗编造与 PII 脱敏护栏）。
  - 修复 `finalizeAsync()` 在 `serverValidate` 首次拒绝后残留错误导致服务端恢复后二次提交永久死锁的问题。
  - 修复 `coerceValueForItem` 在 `select`/`radioGroup` 接收 `{ code, name }` 结构化选项值时被误转为 `"[object Object]"` 丢值的问题。

## v2.9.0 (2026-12-18)

### 可插拔领域适配包 SPI、远程数据拓展与无头原位桥接器（`@agentprismform/intent-fill`）
- **统一外部领域适配插件契约（`IntakeDomainPlugin`）**：
  - 在 `CognitiveIntakeSessionOptions` 新增 `plugins?: IntakeDomainPlugin[]`，支持独立于内核仓库之外的行业领域包与企业适配器通过纯组合挂载（`normalizeSchema`、`classifyFieldPolicy`、`classifyFieldRisk`、`optionsProvider`、`entityResolvers`、`derivationProviders`、`inferSemanticSlot`），基础内核保持零业务耦合。
  - `SemanticProfileVault` 支持 `<domain>.<slot>` 行业自定义语义槽跨表复用，并继续严格执行高敏字段物理拦截。
- **远程动态字典、结构化实体解析与服务端异步校验**：
  - 全面打通 `resolveSliceFieldOptions`、`CognitiveIntakeSession`、`derivations.ts` 与 `enrichment.ts` 对 `FormCore` 运行时 `fields[key].options` 的优先读取，远程初始化下发的字典即时解锁可抽取。
  - 新增 `RemoteOptionsProvider` SPI（支持 `dependsOn` 级联依赖刷新 `refreshRemoteOptions()`、TTL 缓存与超时 fail-open）与 `EntityResolver` SPI（强制经过 PII Stripper 脱敏护栏，支持结构化对象/数组多候选 `alternatives`，并可通过 `confirmHypothesisAlternative()` 原子回写主字段及非红线 `sideEffects` 关联字段）。
  - 扩展 `FormCoreLike` 可选接入 `fetchApi` / `setControlOptions` / `collectFormDataAsync`，新增 `finalizeAsync()` 以 fail-closed 方式执行远程 `serverValidate` 异步校验。
- **主权动作回执闭环与原位无头伴随式桥接器**：
  - 新增 `completeSovereignAction(key, value, { receiptId, displayValue, sideEffects })`，标准承接外部宿主动作（签章、核身、第三方授权、地图选点等）回执并完整记入证据图与 `ProvenanceLedger`；同时加固 `applyVerifiedFact`，彻底杜绝任何 LLM/OCR 抽取路径写入 `forbidden` 红线字段。
  - 导出 `createFormCoreIntakeBridge()`，将 `CognitiveIntakeSession` 无头挂载至任意已有 `FormCore` 与多端渲染壳，自动双向同步人工编辑并按字段输出 `FieldOverlayState` 原位叠加态。

## v2.8.0 (2026-12-17)

### 安全、全球化 MCP 体验与无头包瘦身加固
- **全球化 MCP 体验与零落盘内联 JSON 模式（`@agentprismform/agent-plugin`）**：
  - 全部 **28 个 MCP 工具**升级为英文优先双语描述，并在开源 `SKILL.md` 补充英文速查段。
  - 12 个创作、契约、Data Hub、预览与收数工具全面支持**内联 JSON 对象入参**（`schema` / `ops` / `before` / `after` / `scenario` / `target` / `data` / `mapping` / `themeConfig`），在 Claude Desktop 等无共享文件系统宿主中无需先写临时文件即可闭环运行；补齐 JSON-RPC `-32700` 解析报错。
  - `npx @agentprismform/agent-plugin install` 新增 `claude-desktop` 与 `vscode` 宿主支持。
- **安全沙盒与标准 JSON Schema 对齐（`@agentprismform/core`）**：
  - 修复 `FormCore._applyRelations` 漏传 `expressionOptions` 问题，闭合 `{ trust: 'untrusted', dialect: 'safe-v1' }` 模式下联动表达式沙盒逃逸漏洞，并在 `safe-v1` 中安全兼容 `value = <expr>` 写法。
  - `fromJsonSchema()` 统一输出兼容 `safe-v1` 的安全表达式（`num(value)` / `len(str(value))` / `bool(value)`），为 `if/then` 触发字段自动补齐 `initRelationsAtStart: true`，并在 legacy 模式下无阴影注入 `safe-v1` 辅助函数。
- **MCP 门禁、治理护栏与安全隐私加固（`@agentprismform/agent-plugin` & `@agentprismform/intent-fill`）**：
  - 对齐 `form_schema_selftest` 与 MCP 文档契约（完整支持 `validateAll`、`expect.errMsg`、`expect.relationApplied`，消除静默假通过）。
  - 真正接通 `form_schema_validate` 的 `publishedKeys` 保护键校验；为 `applyFormSchemaPatch` 补充未知操作 `UNKNOWN_PATCH_OP` 报错与空值保护；为手机号自动预设增加中英文 `locale` 门控；将 `writeJsonAtomic` 升级为临时文件 + `rename` 真原子写。
  - 为 `form_hub_webhook` 增加私网/回环/云元数据 IP、IPv6 映射地址、DNS 解析与重定向 SSRF 防护；将 `form_intake_*` 本地会话目录/文件权限收紧至 `0700/0600`，新增 24h TTL 自动过期清理与终局落盘 PII 脱敏。
- **无头瘦身、自部署加固与净度门禁**：
  - 从 `@agentprismform/intent-fill/browser` 剥离预制 DOM UI（`mountCognitiveIntake` 专走 `./ui`），无头包体积直降 **44% gzip**（`176 KB → 98.7 KB gz`）。
  - 从 `@agentprismform/agent-plugin` 移除 1.32 MB 废弃 V1 预览资源（`3.1 MB → 1.8 MB`），统一 MCP `SERVER_INFO` 与 `SKILL.md` 版本，补齐核心 4 包双语 npm `README.md`，为 Docker / Cloudflare Worker 自部署示例补齐 CORS / `OPTIONS` 预检 / 可选 Bearer 鉴权与 10 秒超时，为 `examples/shadcn-zod-headless` 补全 `package.json` / `tsconfig.json`，并加固 `auditOssRelease` 零私域泄漏门禁。

## v2.7.0 (2026-12-16)

### 架构升级与新增（三仓解耦 · iPhone 18 固定屏预览 · 公开实测基准 · Shadcn+Zod 无头示例）
- **彻底三仓解耦，主仓零框架 UI 包袱**：
  - 主仓 `AgentPrismForm` 聚焦 **4 个框架无关核心包**（`@agentprismform/core`、`@agentprismform/intent-fill`、`@agentprismform/agent-plugin`、`@agentprismform/templates`）。
  - 官方零依赖多端参考渲染器套件（6 个包：`render-vue` / `render-web` / `render-miniapp` / `render` / `render-task` / `render-ui`）拆分为独立伴生仓库 `AgentPrismForm-Renderers`。
  - 彻底移除主仓重复打包的 `packages/prism-inference`（回归已有独立仓库 `prism-inference`）。
- **移动端预览升级为 iPhone 18 固定逻辑屏（`@agentprismform/agent-plugin`）**：
  - SEP-1865 MCP App 与离线预览移动端锁定 **`402 x 874 px`**（按宿主窗口高度 `min(874px, calc(100dvh - 84px))` 自适应防双层滚动条），页头与提交栏固定吸顶/吸底，表单在手机屏内独立滚动，省市区级联抽屉收进手机屏内弹出，真机小屏（`<= 520px`）自动脱壳铺满。
- **开箱体验、无头示例与透明基准**：
  - 新增零安装根命令 `npm test`（`scripts/smoke-test.mjs`），一键验证 4 核心包、`FormCore` / `fromJsonSchema`、浏览器零 Node 产物门禁及全部 **28 个 MCP 工具**。
  - 新增 `examples/shadcn-zod-headless/`，约 60 行代码演示用 Zod v4 + `createIntakeController()` 驱动自有 Shadcn/Tailwind 组件。
  - 公开完全脱敏的 192 例 `IF-EVAL-v1` 三组消融评测报告（`docs/BENCHMARKS.md` 与 `docs/BENCHMARKS.zh-CN.md`）。
  - 全面统一文档与清单数字口径（**28 个 MCP 工具**、**6 套统一皮肤**、**4 核心包**）。

## v2.6.0 (2026-12-08)

### 新增与完善（语音/OCR 网关 SPI 容错 · 零依赖 BFF 代理 · 全子路径导出）
- **语音与证件识别 SPI 容错增强（`@agentprismform/intent-fill/providers`）**：
  - 新增 `PrismGatewayError`（保留 `status`、`code`、`reqId`、`retryAfterSec`、`retryable`），支持定稿请求 `429 Retry-After` 与 `503` 冷启动有限次退避重试；`partial: true` 实时预览遇到忙态直接降级跳过、绝不阻塞最终定稿。
  - 新增 `checkReady()`（`GET /v1/ready`）与 `fetchHotwordsFromSchema()`（`POST /v1/asr/hotwords/from-schema`），同步适配微信小程序 `wx.request` 响应头读取，并在 `createLocalCognitiveTransport.start()` 切换表单时自动刷新热词。
- **零依赖 Node BFF 代理 Helper（`@agentprismform/intent-fill/server`）**：
  - 导出 `createPrismBffProxy`（提供 `forward` 与兼容 Node `http` / Express 的 `handleNodeRequest`），在服务端统一注入 `Authorization: Bearer` 密钥、校验路由白名单、限制 16MB 请求体与 50s 超时，并透传 `Retry-After`。
- **全子路径导出与旧版 TypeScript 兼容**：
  - 补齐 `./ui/bundle`、`./providers`、`./server`、`exports["."].browser` 条件入口与 `typesVersions`，同时兼容 `bundler`/`node16` 与传统 `moduleResolution: "node"`。

## v2.5.0 (2026-12-06)

### 新增与加固（`FormSchema` AI 填表治理自动修复 · 智填引擎精确率与抗编造红线）
- **`FormSchema` AI 填表静态体检与非破坏性自动修复（`schema-governance` 与 `@agentprismform/agent-plugin`）**：
  - 在 `validateFormSchemaGovernance` 新增 5 项静态可治理性告警：`DUPLICATE_FIELD_LABEL`（同表重名标签）、`EMPTY_OR_PLACEHOLDER_LABEL`（必填空/占位标签）、`REMOTE_DICT_NO_STATIC_OPTIONS`（缺失内联枚举的远程字典）、`SEMANTIC_TYPE_MISMATCH`（语义控件错配）与 `OVERSIZED_STATIC_OPTIONS`（超大枚举膨胀）。
  - 新增 `suggestAiIntakeGovernancePatches` 与 `applyAiIntakeGovernanceAutofix`，零破坏生成并不可变应用 `PATCH_FIELD` 修复补丁（严格保留全部已发布 `fieldKey`），并在 `schemaValidate` 中返回 `autofixSuggestions`。
- **认知智填引擎精确度与安全红线加固（`@agentprismform/intent-fill`）**：
  - **重名消歧与超大枚举裁剪（`slicer.ts`）**：重名标签自动拼接 `[groupTitle]` 前缀消歧；静态枚举超过 30 项时按用户输入语义关联动态裁剪至 24 项以内；解锁自带静态选项的 `cascader` 级联抽取；将风控/空标签 `slider` 纳入 `forbidden`。
  - **Wave 0 自纠防护与 `mention_only` 隔离（`cognitive/derivations.ts` / `cognitive/session.ts`）**：自纠语句跳过初值抢填（邮箱取末尾更新项）、禁止单值跨双槽位广播、修正亲属前缀边界；全面透传 `dictionaryBundle` 至切片与原文佐证门禁；严格将弱原话暂存隔离至待选层而不混入 `VERIFIED_FACT`。
  - **分句级抗编造红线与思考预算适配（`cognitive/session.ts` / `adapters.ts`）**：拦截明确要求编造/虚报/占位符的分句同时保留同句其余合法事实；`OpenAICompatibleAdapterOptions` 新增 `reasoningEffort`（在 192 例跨行业评测集上实现 **92.8%** 召回率、**100%** 结构化 JSON 合法率、**0** 红线违规与 **~1.9s** p50 延迟）。

## v2.4.0 (2026-12-04)

### 新增（Wave 0→Wave 1 渐进流式更新 · 四级置信度分级 UI · BYO 大模型直连）
- **端侧传输层与无头控制器全面接通渐进流式更新（`@agentprismform/intent-fill/ui`）**：
  - `createLocalCognitiveTransport` 完整实现 `ingestStream(args, onFrame)`，实时透传 `wave0`（规则抢填）→ `llm_field`（逐字段流式点亮）→ `wave1`（推演收尾）→ `wave2`（外部实体反查）全链路帧；
  - `createIntakeController` 快照新增 `progressStage` / `lastStreamFieldKey` / `waveTimings`；`MountCognitiveIntakeOptions` 新增 `onProgressFrame`；
  - `createOpenAICompatibleIntentAdapter` 升级支持真实 SSE 逐字段流式抽取与 `confidenceTiering`（`{ patch, inferred, quotes }`）分级输出，并导出至浏览器包 `ui.browser.js`。
- **全视图四级置信度分级可视化**：
  - 在聚焦卡片、言笺活文档、全量清单与对话填表 4 大视图统一呈现 **已核验（绿）**、**强/中关联推演（靛紫·附人话理由与一键确认）**、**低置信弱建议（虚线可选胶囊·不预选不卡提交）**、**跨源冲突（琥珀二选一）** 与 **主权红线（人工专属）**。
- **Playground 接入 BYO Model 引擎与真实自由口语分级体验**：
  - 默认演示语句升级为自然散乱口语，零后端一键即可同屏体验四级置信度与条件联动；支持浏览器直连 OpenAI 兼容 API / 本地 Ollama / `prism-inference`，密钥仅留存在本地 `sessionStorage`。

## v2.3.0 (2026-12-04)

### 新增与移动端体验升级（输入框吸底 · 聚焦零缩放 · 5 种交互范式全可体验）
- **移动端输入栏严格吸底（`输入框吸底`）**：
  - 将 SDK 内嵌多模态底栏（`.apf-emb-action-bar`）、对话填表底栏（`.chat-dock`）与无头快捷底栏（`.hl-dock`）在移动端严格固定吸底（`position: fixed; bottom: var(--vv-kb, 0px)`），适配安全区并跟随 iOS `visualViewport` 软键盘平滑上浮；桌面端 390px 画布底栏同样自动沉底对齐；
- **移动端输入框聚焦零缩放（`零 scale 变化`）**：
  - 在 SDK 样式层与 Playground 层统一强制移动端输入控件计算字号 `>= 16px` 且禁用聚焦缩放变换，彻底杜绝 iOS Safari 点击输入框时的页面放大/抖动；并将移动端顶栏原生 `<select>` 替换为底部抽屉场景卡片选择器；
- **5 种交互范式全端可选、即时体验**：
  - 移动端（顶部吸顶横滑条）与桌面端同步提供 5 种实时可体验范式：**聚焦卡片（Focus Flow）**、**言笺活文档（Living Prose）**、**全量清单（Classic Form，已在 SDK 无壳模式完整补齐）**、**对话填表（Chat Intake，含快捷选项胶囊与主权红线卡片）**、**无头自绘（Headless HUD）**；
  - `MountedCognitiveIntake` 新增 `setView()` / `getView()` / `editField()` / `onViewChange`，跨范式切换自动保留已填状态不丢失。

## v2.2.0 (2026-12-04)

### 新增与体验重塑（Playground 2.0：手机端零套壳原生体验 × Web 端深空暗黑三幕舞台）
- **统一旗舰入口 Playground 2.0（`docs/playground/index.html` 升级为根路径默认首屏）**：
  - **手机端专属架构（`<= 820px`）**：彻底剥离桌面左侧栏与假手机黑框，全屏直出真实表单体验 + 顶栏 1 行极简引导试填条 + 底部手势抽屉（Bottom Sheet）收纳 6 套皮肤/无头切换、JSON Schema 编辑与实时 JSON 输出；
  - **Web 桌面端深空暗黑三幕舞台**：第 1 幕「认知智填」（极简标题 + 一句话触发器 + 6 枚皮肤圆点 + 无刘海精致画布 + 可折叠输出抽屉）、第 2 幕「换肤与无头」（3 层定制梯度 + 实时同步 5 行代码）、第 3 幕「JSON Schema 与多端折射」（在线实时编译 + 内嵌 Vue/React/小程序多端展台 `render.html`）；
  - 保留原 `intake.html` 无损参数重定向，确保历史外链零 404。
- **Dark Obsidian 全态暗黑令牌与英文 FocusDeck 本地化（`@agentprismform/intent-fill/ui`）**：
  - 补齐暗黑模式下空白输入框、选项胶囊、章节标签、聚焦卡、内嵌底栏与抽屉的高对比度令牌；自动本地化英文 Schema 下的章节标题与内联「Save」按钮。

## v2.1.0 (2026-12-04)

### 新增（原生兼容标准 JSON Schema / Zod v4 + 移动端 6 套皮肤智填与零后端在线沙盒）
- **标准 JSON Schema 适配器（`fromJsonSchema` / `isJsonSchema` / `ensureFormSchema`，内置于 `@agentprismform/core` 与 `@agentprismform/intent-fill`）**：
  - 确定性将 Draft-07 / 2019-09 / 2020-12 标准 JSON Schema、OpenAPI 或 Zod v4 `z.toJSONSchema()` 转换为原生 `FormSchema`，完整支持 `$defs/$ref` 解析、可空联合类型、`oneOf`/`enum` 单选与下拉、整数步进器、多选 `checkboxGroup`、可重复对象子表 `list`、嵌套分组、`x-prism-type` 显式指定及 `if/then` 条件显隐联动。
  - `mountCognitiveIntake`、`createLocalCognitiveTransport` 与 `createIntakeController` 均已无缝兼容标准 JSON Schema 与原生 `FormSchema`。
- **三层可定制 UI 与移动端人机工程升级（`@agentprismform/intent-fill/ui`）**：
  - 新增 6 套作用域皮肤（`warm-paper` / `tdesign` / `bank-navy` / `fin-minimal` / `clean-outline` / `dark-obsidian`），兼容 `ThemeConfigJson`，修复暗黑模式高对比令牌与英文言笺自动本地化，支持声明式交互开关、局部控件插槽（`renderFieldControl`）、100% 无头控制器 `createIntakeController()` 与零 Node 浏览器 IIFE 产物（`dist/ui.browser.js`）。
- **GitHub Pages 零后端交互式沙盒（`docs/playground/intake.html`）**：
  - 访客免安装即可在浏览器中一键体验 1ms 自然语言填表、6 套皮肤与手机 390px/桌面切换、100% 无头自绘模式，并可在线编辑任意标准 JSON Schema 实时编译挂载。

## v2.0.0 (2026-11-30)

### 新增（双轨对话与多模态拍照智填引擎 + 实时 Agent 收数闭环）
- **全新第 10 个包 — `@agentprismform/intent-fill`（模型无关实时智填运行时）**：
  - **共享确定性内核**：围绕真实 `FormCore` 无侵入扩展 Revision-Ticket 并发防覆写锁、同句两趟 BFS 条件显隐解锁、确定性 `FillPlanner`（自动识别短表/分岔表/长表、裁剪字段统计与快捷芯片）、版本化 `DictionaryMatcher`（原话暂存、多候选消歧与过期令牌拦截）以及 **主权红线护栏**（协议勾选、手写签名、附件上传与验证码严禁由模型自动代填）。
  - **1ms 确定性快通道**：单值选项、开关、中文/阿拉伯数字及纯手机号/邮箱约 1ms 零模型瞬时直出，复杂多子句自然交给本地/端侧小模型。
  - **本地/端侧小模型与多模态拍照识别适配器**：内置 `createOllamaIntentAdapter`、`createOpenAICompatibleIntentAdapter`、`createHttpIntentAdapter` 以及 1 函数端侧原生桥接 `createOnDeviceBridgeAdapter`（`invoke` + `invokeVision`，面向 iOS MLX Swift / Android MNN / WebGPU），支持 `buildSliceJsonSchema` 受约束解码与 `extractFromImage` 名片/聊天截图一键识图成卡。
  - **100% 零 Node 依赖的 `@agentprismform/intent-fill/browser` 子入口**：同时提供 Node（`.`）与浏览器/手机 WebView/React Native（`./browser`）的 ESM/CJS 双格式与 `.d.ts` 类型声明，并通过零 `node:*` 静态门禁。
- **`@agentprismform/agent-plugin` 升级至 25 个 MCP 工具（新增 5 个实时 Agent 收数工具）**：
  - 新增 `form_intake_start`、`form_intake_turn`（支持 0ms Agent 结构化 `patch`/`mentions`、口语原话 `text` 与名片/截图 `imagePath`/`imageBase64` 三路输入）、`form_intake_confirm`、`form_intake_status`（默认 PII 脱敏与 `handoffRecommended` 接棒信号）与 `form_intake_finalize`（fail-closed 终局封箱输出 `SubmissionEnvelope`）。
  - 与 C 端实时成卡签收界面共享同一持久化会话，打通 **Agent 对话收齐 → 人类核对签名** 的无缝接棒体验。

## v1.4.0 (2026-11-30)

### 新增（Agent-First 闭环交付）
- **`form_scaffold_host` / `scaffold-host` 默认 `platform: "auto"` 自动环境探测与交付决策**：
  - Agent 调用 `scaffold-host`（CLI 或 MCP）时**无需手填 `--platform`**，自动向上扫描工作区（`package.json` / `project.config.json` / `app.json`）并自主选择交付载体：
    - Vue 3 / Nuxt 工程 → 自动生成 `<CompName>.vue` + 单包 `@agentprismform/render-vue`；
    - React 18 / Next.js 工程 → 自动生成 `<CompName>.tsx` + 单包 `@agentprismform/render-web`；
    - 微信小程序工程 → 自动生成原生 `index.wxml/js/json` + 单包 `@agentprismform/render-miniapp`（三端渲染器现已全部实现单包自动拉取底层依赖）；
    - 无前端工程目录（运营 / 产品 / 后端 / 空目录）→ 自动降级为 `standalone`，直接产出零依赖可静态托管的 `index.html`。
- **独立 HTML 可选 `submitUrl` 提交出口（默认仍 100% 离线零外发）**：
  - `preview-html`、`release-export` 与 `scaffold-host`（CLI `--submit-url` 与 MCP `submitUrl`）支持显式传入 `http/https` 提交接收地址，且不污染原始 `FormSchema`；留空时 100% 离线演示，配置后定稿提交自动附带 `Idempotency-Key` POST 标准 JSON 信封，直接对接 Webhook 或为后续托管收集与数据分析留好标准出口。
- **Agent-First 第一性原理与 npm 组织页降噪**：
  - 新增中英双语 [Agent-First 设计铁律](./docs/AGENT_FIRST_PRINCIPLES.zh-CN.md)，升级开源 `SKILL.md` 补充从接口/SQL/文档反推表单与自动交付决策流，并在 npm 包描述与 README 中清晰区分 **唯一主入口（`@agentprismform/agent-plugin`）**、**Agent 自动选用的三端运行时** 与 **内部内核底座**。

## v1.3.1 (2026-11-30)

### 修复与抛光（全链路真机自测回归修复）
- **三端条件显隐联动与提交数据结构彻底统一**：
  - **React 18（`@agentprismform/render-web`）**：修复 `FormItem`、`FormGroup` 与 `computeWebFormProgress` 中 `item.visible: false` 阻断运行时联动 `field.visible = true` 的问题；
  - **Vue 3（`@agentprismform/render-ui`）**：将 `select` / 多选 / `radioGroup` / `checkboxGroup` 默认输出统一为纯字符串 `code`（与 React 18、`logic: "value === '...'"` 联动表达式及数据契约完全一致；如需旧版对象形态可显式声明 `valueType: 'object'`）。
- **双端 `<PrismForm>` 补齐必填 `agreement` 协议勾选拦截**：Vue 3 与 React 18 提交前均校验未勾选的必填协议框，且智能防重复前缀（避免「请先阅读并同意我已阅读并同意…」）。
- **外部 AI Agent 零踩坑改造**：开源版 `SKILL.md` 彻底剥离内部 V1 失效命令与死链，内嵌 `schema-patch` / `relations` / `schema-selftest` 精确 JSON 契约示例，补强 MCP 工具描述，并为 `applyFormSchemaPatch` 加上友好容错与可读报错。
- **界面与双语细节抛光**：React 18 运行态自动隐藏空分组、标题副标题改为竖排、统一中英文报错角标（`1 issue` / `4 issues`）、英文态自动翻译默认 `字段不能为空` 且避免中英混拼占位符；离线 `final.html` Toast 移至底部不再遮挡进度条，并加大移动端底部留白。

## v1.3.0 (2026-11-30)

### 开发者接入体验（DX）全面抛光
- **单包 5 行代码开箱门面组件 `<PrismForm>`（Vue 3 & React 18）**：
  - 每端只需安装 **1 个包**（`npm install @agentprismform/render-vue` 或 `npm install @agentprismform/render-web`），内部内核依赖自动拉取；
  - `<PrismForm>` 内置托管 `FormCore` 生命周期、单字段失焦校验、BFS 联动、顶部进度条、分步向导、校验失败自动滚屏聚焦，并暴露 `validate() / getValues() / setValue() / reset() / getCore()` 方法；
  - Vue 3 只需 **1 行样式引入**（`import '@agentprismform/render-vue/style.css'`，自动级联加载 `render-ui/style.css`）。
- **React 18 全控件中英双语（`zh-CN` / `en-US`）与 Vue 3 齐平**：新增 `FormWebLocaleContext` / `useWebLocale` / `useWebMessages`，完整覆盖全部 24 控件、弹出选择器、进度条、分步按钮、审阅脱敏态与算法校验提示（Mod-11 / Luhn / 手机号 / 区间 / 附件校验）。
- **零依赖 `createFetchHostHandlers` 标准适配工厂**：由 `render` / `render-vue` / `render-web` 统一导出，3 行配置即可接管 `smsUrl` / `uploadUrl` / `searchUrl` / `addressUrl` / `selectOptionsUrl` 与动态鉴权头。
- **全无头内核包补齐 ESM + CJS 双格式**：`@agentprismform/core`、`@agentprismform/render-task`、`@agentprismform/render` 全面输出 `dist/index.mjs` + `dist/index.js` + 条件 `exports`。
- **一条命令 `npx @agentprismform/agent-plugin install`**：免全局安装即可一键配置宿主 Skill 与 MCP；检测到临时 `_npx` 缓存路径时自动持久化拷贝至 `~/.agentprismform/agent-plugin`，避免缓存清理导致链接失效。

## v1.2.0 (2026-11-30)

### 新增与修复（宿主工程最后一公里闭环）
- **全渲染包预编译 `dist/` 产物**：`@agentprismform/render-ui`、`@agentprismform/render-vue`、`@agentprismform/render-web` 全部内置预编译 ESM（`dist/index.mjs`）、CJS（`dist/index.cjs`）、`.d.ts` 类型声明、独立样式（`./style.css`）、标准 `exports` 与 npm 元数据（`repository`、`homepage`、`bugs`）。
- **第 20 个 MCP 工具 — `form_scaffold_host` / `scaffold-host` CLI**：在 AI Agent 里改完表单后，一键将可挂载的 Vue 3 / React 18 / 微信小程序 / Headless 页面组件 + `form.bundle.json` + `types.d.ts` + `INTEGRATION.md` 脚手架落入目标业务工程。
- **零断链相对引用门禁**：补齐 `render-ui` 缺失的 `resolve-control.ts` 与品牌中立 `sampleData.ts`，剥离内部旧壳契约文件，并将 `auditRelativeImports` 纳入 `auditOssRelease` 自动门禁。
- **npm 自动发包流水线与零 404 安装指引**：新增 `.github/workflows/publish-npm.yml`（支持 npm `--provenance` 溯源签名），并在全部文档补充无需等待 npm 发包、克隆仓库即可本地直接安装的命令。

## v1.1.0 (2026-11-30)

### 新增能力
- **全链路中英双语切换（`zh-CN` / `en-US`）**：零依赖 i18n 字典（`MODERN_LOCALE_KEY`）完整覆盖 Modern UI 24 控件、算法校验、软键盘、Retina 签名板、预览壳、CLI/MCP `--locale`、5 套双语跨行业模板、在线双语展台（含根路径自动跳转）、中英双语实机截图与全套对称双语文档。
- **自定义渲染器与自有组件库接入接缝（BYO-UI）**：
  - **Vue 3（`@agentprismform/render-ui`）**：在 `ModernFormItem` 中打通 `customControls` 局部覆写与新控件注册（支持 `<FormRender :custom-controls>` 与 `MODERN_CUSTOM_CONTROLS_KEY`，按 `item.key → item.type → item.render → item.props.customControl` 匹配），无损保留单字段失焦校验与 BFS 联动。
  - **React 18（`@agentprismform/render-web`）**：在 `<FormRender>` 新增 `customControls` 映射表与 `renderControl` 钩子，补齐 `data-has-error="1"` / `data-custom-control="1"` 定位标记。
  - **无头自绘样板**：新增 [`examples/custom-renderer-headless/`](./examples/custom-renderer-headless/README.zh-CN.md)，演示约 65 行代码基于 `@agentprismform/core` + `@agentprismform/render` 对接任意 UI 库。

## v1.0.0 (2026-11-30)

### 核心亮点
- **框架无关表单内核（`@agentprismform/core`）**：响应式 `FormCore`、BFS 联动图、免 `eval` 安全表达式引擎与校验运行时。
- **真正三端齐平（24 控件）**：Vue 3 Modern H5、React 18 Web/WebView 与微信小程序原生 WXML/WXSS，内置 GB 11643-1999 身份证 Mod-11 校验、银行卡 Luhn 校验、PC/移动端自适应软键盘、Retina 签名板、审阅脱敏态、`dateRange`「长期」快捷项与可重复 `list` 子表。
- **与 Agent 共生插件（`@agentprismform/agent-plugin`）**：零依赖 CLI + 19 工具 stdio MCP Server（同时兼容 LSP `Content-Length` 与 NDJSON）、一键接入 Antigravity / DeepSeek-Harness / Claude Code / Cursor、SSE 1 秒热刷新、双轨定稿 `release-export` 与离线单文件 HTML 导出。
- **数据契约与本地数据中心（P1–P3）**：确定性派生 JSON Schema (Draft 2020-12)、TypeScript DTO、中英文字段字典（`snake_case` / `camelCase`）、契约对齐校验、声明式 `OutputMapping`、幂等本地 JSONL 收件箱、分类汇总、UTF-8 BOM 中文脱敏 CSV、HMAC-SHA256 签名 `WebhookSink` 与 `SubmissionSinkAdapter` 扩展接口。
- **5 套去耦合跨行业起步模板（`@agentprismform/templates`）**：活动报名、SaaS 商家入驻、NPS 调研、HR 招聘应聘与门诊预约。
