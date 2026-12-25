# Design Partner Playbook（设计伙伴落地手册）

> 适用对象：采用 `AgentPrismForm`（MIT 开源内核，L0 Core）作为表单运行时与可信 AI 填表引擎、并通过独立 **L2 Domain Adapter（领域适配层）** 承载行业规则与强合规流程的企业 / 强合规设计伙伴（Enterprise / Regulated Design Partner）。
>
> **隐私与开源卫生基线（Zero-PII & OSS Hygiene Baseline）**：本文档 100% 品牌中立，不含任何私有域名、内部包前缀、机构名称或真实个人信息（PII，Personal Identifiable Information）；所有示例字段与数值均为合成占位数据。

---

## 架构分层总览（L0 Core vs L2 Domain Adapter）

```mermaid
flowchart LR
  subgraph L0["L0 开源核心（MIT · @agentprismform/*）"]
    Core["@agentprismform/core<br/>FormCore / FormSchema / safe-v1"]
    Intent["@agentprismform/intent-fill<br/>CognitiveIntakeSession / Grounding Guards"]
    Render["AgentPrismForm-Renderers<br/>Vue / Web / MiniApp 渲染与零 PII 埋点"]
    Gov["Schema Governance<br/>validate / autofix / auditAiIntakeReadiness / telemetryAdvisor"]
  end
  subgraph L2["L2 领域适配层（Design Partner 私有隔离）"]
    Norm["Legacy Dialect Normalizer<br/>历史方言无损适配（幂等、零键漂移）"]
    Plugin["IntakeDomainPlugin SPI<br/>RemoteOptionsProvider / EntityResolver / Sovereign Receipts"]
    PrivateEval["Private Regression Suite<br/>私有表单回归与合规门禁"]
  end
  Partner["设计伙伴业务表单（3~5 张代表表试点）"] --> Norm --> Core
  Plugin --> Intent
  Render -- "Zero-PII FormTelemetrySummary" --> Gov
  Gov -- "Atomic FormSchemaPatchOp" --> Partner
```

---

## E1：试点准入 Go / No-Go 清单（Onboarding Go/No-Go Checklist）

在将真实业务表单切换至 `FormCore` 与认知填表（Cognitive Intake）之前，设计伙伴应选取 **3~5 张最具代表性的业务表单**（建议覆盖：含多段条件联动、远程下拉字典、协议勾选 / 主权签字红线、以及历史逻辑表达式）执行两项纯本地、只读、零网络请求的确定性体检。

### 1.1 FormCore 运行时兼容性体检（`scripts/check-formcore-compat.mjs`）

在工作区根目录构建产物就绪后执行：

```bash
npm run build
node scripts/check-formcore-compat.mjs <path/to/pilot-forms-dir>
# 机器可读 JSON 报告（适合归档到试点评审单）：
node scripts/check-formcore-compat.mjs <path/to/pilot-forms-dir> --json
```

脚本逐表执行以下确定性核验（只读，不修改源文件、不输出用户数据）：

| 核验项 | 底层机制 | 阻断条件（No-Go） |
|---|---|---|
| 格式识别与转换 | 自动识别 `FormSchema v2.0` 或经 `oldConfigToSchema()` 转换的历史配置 | 无法解析或跳过非表单 JSON |
| 键稳定性与幂等性 | L2 适配层连续归一化两次，核验 `keyDrift` 与 `idempotent` | `keyDrift === true` 或 `idempotent === false` |
| 正则与表达式扫描 | 逐条 `new RegExp()` 编译校验；用 `evalSafeV1()` 统计 `safe-v1` 与 `legacy` 联动占比 | `invalidRegexes.length > 0` |
| `FormCore.init({})` 启动 | 内存态 `StorageAdapter` + 空 `fetchAPI` stub 实测初始化耗时 `initMs` | `bootOk === false` |
| 静态治理诊断 | 调用 `validateFormSchemaGovernance()` 检查悬空联动目标、自环、重复键与未声明 API | 存在 `severity === 'error'` 项需评估清理 |

脚本为每张表输出三态准入结论（`readiness`）：

- **`READY_DIRECT`（直接接入）**：零历史方言、零阻塞项，可直接接入 L0 `@agentprismform/core`。
- **`READY_WITH_L2_ADAPTER`（配 L2 适配层接入）**：存在历史表达式方言、外跳任务映射或空标题必填项；接入时必须在 `FormCore` 初始化前挂载 L2 无损归一化层，并在内存态传入上下文（严禁落盘）。
- **`BLOCKED_FIX_REQUIRED`（阻断，脚本退出码 `1`）**：存在启动失败、键漂移、非幂等或非法正则，**必须先修复源配置或适配器后重跑**，不得带病上线。

### 1.2 AI 意图填表治理就绪度体检（`auditAiIntakeReadiness`）

针对启用 AI 智填（Intent-Fill）的试点表单，使用 `packages/form-authoring/src/schema-governance` 导出的零 LLM 确定性评分器进行上线前检查：

- **`auditAiIntakeReadiness(schema, options?)`**（返回 `AiIntakeReadinessReport`）：
  - 输出 0–100 确定性得分（`score`）与分级（`grade`: `A >= 90`、`B >= 75`、`C >= 60`、`D < 60`）。
  - 明细分解 `gapBreakdown`：`duplicateLabels`（重名标签）、`emptyOrPlaceholderLabels`（空/占位标题）、`remoteDictNoStaticOptions`（远程字典缺失静态枚举）、`semanticTypeMismatches`（语义与控件类型错配）、`oversizedStaticOptions`（超大枚举）、`hiddenMirrorLabelCollisions`（隐藏镜像字段重名冲突）、`unconstrainedNumericInputs`（无约束数字输入）。
  - 区分可自动修补项（`autoFixableCount`）与需宿主绑定的远程字典槽位（`hostBindingRequiredCount`、`requiredDictionarySlots`）。
- **`suggestAiIntakeGovernancePatches(schema, options?)`** 与 **`applyAiIntakeGovernanceAutofix(schema, options?)`**：
  - 不可变生成并应用原子补丁（`FormSchemaPatchOp`），支持传入 `publishedKeys`（已发布提交键白名单）与 `dictionaryBindings`（远程字典静态绑定），确保修补过程**零提交键破坏**。

### 1.3 试点放行门禁表（Go / No-Go Sign-Off）

| 门禁编号 | 检查项 | Go 标准 |
|---|---|---|
| **G1** | 代表表数量 | 覆盖 `>= 3` 张真实代表业务表单 |
| **G2** | `check-formcore-compat.mjs` | 0 张 `BLOCKED_FIX_REQUIRED`；`keyDrift === false` 且 `idempotent === true` |
| **G3** | `auditAiIntakeReadiness()` | `valid === true`、`errorCount === 0`；推荐达成 `grade >= B`（`score >= 75`），所有 `requiredDictionarySlots` 已绑定宿主 `RemoteOptionsProvider` |
| **G4** | 协议与隐藏必填语义 | 含 `agreement` 字段的表单提交终局统一调用 `collectFormData()` / `collectFormDataAsync()`；含 `visible: false && collectWhenHidden: true` 字段确保内核 `>= 2.9.1` |
| **G5** | 主权红线（Sovereign Redline） | 协议签署、电子签名、敏感授权与高敏 PII 确认链路完成端到端人工确认验证（0 自动越权写入） |

---

## E2：零 PII 转化埋点与完件率基线闭环（Zero-PII Telemetry & Completion-Rate Baseline）

为量化优化前后的完件率变化并杜绝隐私风险，渲染端仅采集**字段键级（field-key level）**交互聚合事件，由 `telemetryAdvisor` 自动产出按收益排序的诊断与合法原子补丁。

### 2.1 零 PII 事件契约（Zero-PII Event Contract）

跨端统一遵循 `packages/form-render-ui/src/contracts/telemetry.ts`（Web / Vue）与 `packages/form-render-ui/src/miniapp/telemetry.js`（WeChat MiniApp）定义的最小白名单契约：

- **事件类型（`FormTelemetryEventType`）**：
  - `field_focus`、`field_blur`、`field_change`、`field_error`、`step_change`、`submit_blocked`、`submit_passed`
- **允许采集的字段白名单（`FormTelemetryEvent` / `ALLOWED_EVENT_KEYS`）**：
  - `type`、`timestamp`、`fieldKey`、`fieldType`、`durationMs`、`errorMessage`（仅限 Schema 静态校验模板文案，禁止拼入用户输入内容）、`stepIndex`、`stepCount`、`blockedKeys`
- **绝对禁止采集项（Hard Zero-PII Invariant）**：
  - 严禁采集字段值（`value`）、用户原话（`rawText` / `utterance`）、姓名、手机号、证件号、银行卡号、地址、邮箱或任何可回溯个人的载荷。
  - 小程序侧 `sanitizeTelemetryEvent()` 在入队前强制白名单裁剪，任何非白名单属性均会被丢弃。

### 2.2 采集器与聚合摘要（Collectors & Summary）

- **Web / Vue 端**：调用 `createFormTelemetryCollector()`（导出自 `packages/form-render-ui/src/contracts/telemetry.ts`），将 `collector.record` 透传给渲染器 `onTelemetry` 回调，周期性读取 `collector.getSummary(): FormTelemetrySummary`。
- **WeChat MiniApp 端**：调用 `createTelemetryCollector()`（导出自 `packages/form-render-ui/src/miniapp/telemetry.js`），内置 `sanitizeTelemetryEvent()` 白名单清洗，输出含 `byField`、`topErrorFields`、`slowFields`、`submitBlockedCount`、`submitPassedCount` 的聚合摘要。

核心聚合结构（对应 `FormTelemetrySummaryLike` 与 `TelemetryFieldStatsLike`）：

```ts
interface TelemetryFieldStatsLike {
  fieldKey: string
  focusCount: number
  totalDwellMs: number
  errorCount: number
  lastError?: string // 仅静态规则提示文案，严禁含用户输入值
}

interface FormTelemetrySummaryLike {
  totalEvents: number
  submitBlockedCount: number
  submitPassedCount: number
  stepChanges?: number
  topErrorFields?: TelemetryFieldStatsLike[]
  byField: Record<string, TelemetryFieldStatsLike>
}
```

### 2.3 先建基线、再诊断回灌（Baseline -> Advisor -> Patch -> Re-measure）

1. **建立变更前基线（Pre-Change Baseline）**：在保持原 Schema 不变的固定样本窗口内聚合 `FormTelemetrySummaryLike`，记录：
   - 表单提交通过率（Completion Rate）= `submitPassedCount / (submitPassedCount + submitBlockedCount)`
   - 高频报错字段（`topErrorFields`）与高停留分组耗时（`totalDwellMs`）
2. **调用完件率顾问（`diagnoseFormConversion`）**：
   - 导入自 `packages/form-authoring/src/schema-governance/telemetryAdvisor.ts`（或总出口 `schema-governance/index.ts`）。
   - `diagnoseFormConversion(schema, baselineSummary)` 返回按 `impactScore` 降序排列的 `ConversionDiagnosis[]`，涵盖四类确定性诊断码：
     - **`HIGH_ERROR_APPLY_PRESET_HELP`**（`errorCount >= 2`）：结合 `BUILTIN_FIELD_SEMANTIC_PRESETS` 产出 `PATCH_FIELD` 补丁，补齐 `placeholder`、`help` 与标准 `props.keyboardType`。
     - **`SLOW_CREDENTIAL_GROUP_UPGRADE_OCR`**（姓名 + 证件分组累计停留 `>= 20s` 且未启用折叠拍证名片）：给出升级 `presentation: { type: "credential-ocr-card", ... }` 的结构化建议（`patches: []`，不输出非法 `UPDATE_GROUP` 补丁）。
     - **`SHORT_DECISION_MORPHOLOGY`**（联动 `recommendControlMorphology(schema)`）：识别步进器/长下拉/缺数字键盘等低效控件，产出合法 `PATCH_FIELD` 原子补丁（如核心期数 `stepper -> radioGroup`、金额补 `keyboardType: "digit"`）。
     - **`LONG_SINGLE_PAGE_STEP_SPLIT`**（`totalFields >= 20`、`groups >= 3` 且 `submitBlockedCount >= 2`）：建议容器开启分步向导（`step`）或折叠分组模式（`patches: []`）。
3. **带发布键护栏执行原子修补**：
   - 收集 `diagnoses.flatMap((d) => d.patches)`，执行 `applyFormSchemaPatch(schema, patches, { publishedKeys })`，并用 `validateFormSchemaGovernance(patched.schema, { publishedKeys })` 核验 `valid === true` 且无 `PUBLISHED_KEY_REMOVED` 错误。
4. **变更后复测对比（Post-Change Re-measure）**：
   - 在等价流量窗口重新采集 `afterSummary`，对比提交通过率提升幅度、目标字段 `errorCount` / `totalDwellMs` 降幅，以及再次执行 `diagnoseFormConversion(afterSchema, afterSummary)` 后残余诊断条数是否清零或收敛。

---

## E3：周例行问题分诊与上收纪律（Weekly Issue Triage: L0 Upstream vs L2 Isolation）

设计伙伴在试点中暴露的每一个真实缺陷或体验问题，均按每周例行节奏完成 **“脱敏归档 -> 分层判定 -> 回归固化 -> 净度核验”** 四步闭环。

### 3.1 分层判定矩阵（L0 Upstream vs L2 Domain Adapter）

| 问题特征 | 归属层级 | 典型示例 | 必配验证资产 |
|---|---|---|---|
| 通用引擎语义、表达式沙箱、校验/联动缺陷 | **L0 Core**（`@agentprismform/core`） | 隐藏字段异步校验一致性、`safe-v1` 边界修复 | 核心单元测试 + 冻结回归门禁 |
| 通用防误填、低置信度降级、主权红线漏洞 | **L0 Intent-Fill**（`@agentprismform/intent-fill`） | 抗编造/词法落地增强、`hypothesis` 降级门槛 | 单元回归 + `benchmarks/oss-eval-v1/` 合成公开用例 |
| 通用 Schema 治理规则、完件率顾问、控件推荐 | **L0 Governance**（`schema-governance`） | 新增静态诊断码、原子补丁护栏、`telemetryAdvisor` 规则 | `schema-governance/__tests__/` 确定性单测 |
| 跨端渲染交互、无障碍/对比度、增量更新、埋点契约 | **L0 Renderers**（`AgentPrismForm-Renderers`） | 小程序增量 `setData`、暗黑模式对比度、通用控件兼容 | 渲染端单测 + 无头跨端 E2E |
| 行业特定历史表达式方言、专有外跳任务路由 | **L2 Domain Adapter**（私有隔离） | 专有上下文适配、机构专属任务标识与回执映射 | L2 私有适配器单测（禁止流入 L0） |
| 机构私有词典、内部远程检索接口、私有业务语料 | **L2 Domain Adapter**（私有隔离） | `RemoteOptionsProvider` / `EntityResolver` 私有实现、私有评测集 | 私有回归集（严禁进入 OSS 产物） |

### 3.2 L0 上收强制纪律（Mandatory Upstream Rules）

1. **零特判原则（No Case-Specific Hacks）**：严禁在 L0 内核中以具体表单 ID、机构名、专有字段名或特定文案做硬编码特判；若需求无法抽象为通用语义或配置契约，必须留在 L2 适配器通过 `IntakeDomainPlugin` SPI 注入。
2. **100% 开源合成回归用例（Synthetic OSS Regression Required）**：
   - 凡从设计伙伴反馈上收至 L0 的通用缺陷修复，**必须**同步提交一条完全脱敏的合成开源回归用例（单元测试和/或 `benchmarks/oss-eval-v1/` 中的合成公开案例）。
   - 合成用例严禁复制真实用户数据，邮箱统一使用 RFC 2606 保留域名（`@example.com` / `@example.org` / `@example.net` / `@example.test`），电话与证件号仅使用合成占位号段。
3. **合并前全量卫生与发布门禁（Pre-Merge Hygiene & Release Gates）**：
   - 版本双作用域对齐：`npm run verify:versions`（PASS）
   - Tier 1 全量矩阵：`npm run verify:tier1`（11/11 `typecheck=pass` 且 `test=pass`）
   - 公开基准离线回归：`node benchmarks/oss-eval-v1/run-oss-eval.mjs`（0 违规、0 红线）
   - 开源发布净度审计：`scripts/build-oss-release.cjs` 内置 `auditOssRelease`（`AgentPrismForm` 与 `AgentPrismForm-Renderers` 均 **0 violations**），确保 L2 私有词条与内部配置零泄漏。
