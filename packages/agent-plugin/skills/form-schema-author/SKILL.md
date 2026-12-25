---
name: form-schema-author
description: 在 Antigravity / Claude Code / Cursor / Hermes 等 Agent 宿主中，根据自然语言新建、编辑、自测、内置 Web/移动端实时预览（SEP-1865 MCP App）并导出受控表单（FormSchema + ThemeConfigJson），支持纯 Schema 给外部自研 FormRender 或带皮肤 Bundle 交付；零 Emoji、创作模式不保存提交数据，显式启用本地 form_intake_* 收数会话时采用 0600 本机私有存储、24h TTL 自动过期与终局 PII 脱敏。
when_to_use: 用户要做一张表、修改存量表单配置、在 Web 与移动端之间切换皮肤/容器/布局预览、跑自测断言或导出纯 FormSchema / Bundle 配置时使用。
metadata:
  version: "2.10.0"
  product: agentprismform
---

# 表单创作

把用户需求变成可以实际试填的表单。由当前智能体理解需求、追问并生成编辑请求，本地工具只负责构建和编译。界面与对话中使用“字段、分组、选项、填写规则”等用户语言。产品面是 **Agent 表单插件工具**（可迁移包），不是 HTML 画布编辑。

## 本地接点

优先调用已接入的 MCP 工具（`form_schema_init` / `form_schema_patch` / `form_schema_selftest` / `form_theme_set` / `form_preview_app` / `form_preview_register` / `form_scaffold_host` / `form_intake_start` / `form_intake_enrich` / `form_intake_handoff` 等共 28 个工具），或通过当前技能目录内的 `node <技能绝对路径>/scripts/form-agent.cjs <命令>` 执行，零外部运行依赖。

## V2 通用 FormSchema 直出与多端实时预览链路（推荐主路径）

本插件直接围绕单一真相 `FormSchema` 与跨端主题 `ThemeConfigJson` 支持直接围绕单一真相 `FormSchema` 与跨端主题 `ThemeConfigJson` 完成**一次创作、多端预览（Web / App WebView / 离线单文件 HTML / 微信小程序）**，也支持直接打开并增量改造存量 `FormSchema` JSON 配置：

### 可用基座控件与内置算法校验（Vue Modern / React Web 齐平）
- **输入与风控控件**：`input`（支持 `prefix` / `suffix` / `unit` 单位槽）、`textarea`、`number`（支持小数位 `decimalPlaces`、`min`/`max`/`allowNegative`）、`phone`（自动补齐中国大陆 11 位正则与 `3-4-4` 展示分段，可选 `allowInternational`）、`idcard`（内置 `X` 九宫格键盘 + **GB 11643-1999 Mod-11 真实校验位与真实日历日期校验**）、`bankCard`（`4-4-4-4` 分段 + **Luhn Mod-10 算法校验**）、`verifyCode`（自动前置校验绑定手机号 `mobileKey` 合法性）。
- **通用高频交互控件（优先选用，体验优于纯下拉）**：
  - `radioGroup`（2～6 项平铺单选胶囊，免弹抽屉）
  - `checkboxGroup`（平铺多选胶囊，支持 `minSelect` / `maxSelect`）
  - `switch`（布尔/自定义值开关，支持 `activeText` / `inactiveText`）
  - `stepper`（数量/人数步进器，支持 `min` / `max` / `step` / `unit`）
  - `rate`（星级评分，支持 `max`）
  - `fileUpload`（PDF/Word/Excel 等通用文档附件上传，支持 `maxCount` / `maxSizeMB` / `accept` 客户端拦截）
- **复合与业务控件**：`select`（单/多选抽屉 + 搜索过滤）、`cascader`、`address` / `address5` / `addressPinyin`（含地图选点）、`search`（远程联想 + `extraResKeys` 回写）、`date` / `dateRange`（支持 `year`/`month`/`day`、`minDate`/`maxDate` 与 **`allowLongTerm: true`「长期」快捷按钮**）、`imageUpload`（`maxSizeMB`/`accept` 拦截 + 点击缩略图全屏 Lightbox 大图预览）、`slider`、`agreement`、`list`（可重复子表，子项支持 `input`/`phone`/`number`/`select`/`date`/`switch`/`radioGroup`）、`signature`（Retina 手写签名板）、`task`（外跳任务）。

### 核心原则：与 Agent 共生（Zero-Canvas · 先澄清再生成）
不要试图替代宿主另建拖拉拽画布，而是与当前 AI 宿主共生协作：
1. **按需极简澄清（只问业务缺口，不早问外观）**：
   - 仅当用户的表单描述**缺少决定性业务信息**（例如只说“做一张报名表”，没有任何字段或业务规则）时，发起 **1 轮极简业务澄清（2～3 个可点选问题）**，聚焦核心字段、算法校验与条件联动；
   - **不要在首版表单出来前追问外观风格**：只要业务意图明确，直接用默认 `clean-outline` + `flat`（按语境推断 `mobile` 或 `desktop`）1 轮生成并打开干净的成品预览，让用户看着真实表单再调整；
   - **需求文档直入（PRD-to-Form / 多表联动拆解）**：当用户直接提供需求文档（PRD / Markdown / 接口文档）且包含多张表单时，直接通读拆出表单清单、字段 `key`、算法校验与联动，仅就冲突点做 1 轮确认后逐表生成与自测。
2. **确定性原子创作**：所有生成与追改均走 `schema-init` / `schema-patch` / `schema-diff`，由本地工具自动补齐语义正则、键盘与长度上限，绝不手写脆弱 JSX。
3. **无头内核自测门禁**：未跑通 `schema-selftest`（真实 `FormCore` 校验与联动断言）前，不得宣称完成。
4. **双态交付（调试预览态 Draft → 定稿成品态 Final）**：
   - **第一阶段（调试预览态，默认 `mode: "preview"`）**：前期未明确视觉/键盘/视口偏好时，先交付带样式/布局/键盘/手机-PC 切换栏的实时热预览（`serve` + `preview-register`）或离线 HTML（`preview-html`），让用户直观挑选并可在页面内一键「保存样式」或「定稿预览」；
   - **第二阶段（定稿成品态，`mode: "final"` + 双轨交付）**：样式与交互沉淀定型后，通过 `theme-set`（固化 `skin` / `brandColor` / `formMode` / `keyboardPolicy` / `viewportMode` / `submitText`）+ **`release-export`（MCP: `form_release_export`）** 一次性交付**双轨最终产物**：
     - **移动端 / 小程序 / App SDK 分支**：纯净 `form.schema.json` + 锁定 `theme.config.json` + 单请求合一包 `form.bundle.json` + `data-contract.json` + `types.d.ts` + 防篡改 `manifest.json`；
     - **独立网页交付分支**：零调试栏、自带干净提交回执的 `final.html`（也可单独通过 `preview-html --mode final` 导出或打开 `?id=...&final=1`）。

### 标准 V2 执行步骤
1. **查看片段与语义预设**：`snippets`（查看标准业务片段与内置手机号/身份证/银行卡/邮箱/信用代码格式预设）。
2. **新建或加载存量草稿**：
   - 新建：`schema-init --out form.json --title "标题" [--snippets basic-identity]`
   - 导入/覆写存量配置：`schema-set --schema form.json --input raw.json`（默认自动补齐手机号 11 位正则、身份证 18 位格式、键盘类型与长度上限，不覆盖已有自定义规则）。
3. **原子编辑与体检**：`schema-patch --schema form.json --input patch.json`（支持 `ADD_GROUP` / `ADD_FIELD` / `PATCH_FIELD` / `REMOVE_FIELD` / `MOVE_FIELD` / `INSERT_SNIPPET`）、`schema-validate --schema form.json [--published-keys k1,k2]`、`schema-diff --before old.json --after new.json`。
4. **无头内核自测门禁**：`schema-selftest --schema form.json --input scenario.json`（用真实 `FormCore` 断言必填拦截、正则格式、显隐联动与 `collectFormData()`，未通过不得交付）。
5. **主题与多端实时热预览（MCP App 内嵌预览 + Live Reload）**：
   - `theme-set` / `form_theme_set`：组合受控 UI-Render 白名单（严禁自由发挥样式或使用 Emoji）：`skin`（`warm-paper|bank-navy|tdesign|clean-outline|fin-minimal|dark-obsidian`）、`viewportMode`（`mobile|desktop`，Web 支持 `desktopColumns: 1|2`）、`container`（`inline|sheet|center|full|embedded`）、`formMode`（`flat|collapsible|step|single`）、`labelAlign`（`top|left`）、`fillMode`（`manual|cognitive`）、`density`（`compact|comfortable`）；
   - **宿主内原生嵌入式预览（Antigravity 等支持 MCP Apps 的宿主首选）**：直接调用 `form_preview_app({ schemaPath, themePath })`（或在 `form_theme_set` / `form_preview_register` 返回中自动挂载 `ui://form-agent/preview.html`），可在对话内/侧边栏切换 Web/移动端、6 套皮肤、单双列与布局，并一键下载纯 `FormSchema` JSON（供外部自研 `FormRender`）或 `Bundle` JSON（供内置 `UI-Render`）；
   - **本机实时热更新预览（推荐迭代改表时使用）**：`serve --data-dir <dir> --port 0` + `preview-register --schema form.json --theme theme.json --data-dir <dir>`，打开返回的 `previewPath`（`/modern-preview.html?id=...`，支持 `?embed=1` 无外框模式）。页面通过 SSE 自动监听 `form.json` 与 `theme.json`，后续每次执行 `schema-patch` 或 `theme-set` 后 **1 秒内自动热更新并保留当前皮肤与已填值**，无需手动刷新；
   - **离线单文件 HTML（1 秒生成，无需启服务，可直接发人或双击打开）**：`preview-html --schema form.json --theme theme.json --out preview.html`；
   - **微信小程序预览同步（可选）**：`preview-miniapp --schema form.json --theme theme.json --miniapp-project <dir>`。
6. **数据契约派生、接口对齐与输出映射（对接企业后端与数据处理中心）**：
   - 建表/改表后执行 `schema-contract --schema form.json [--key-style snake_case|camelCase]`（MCP: `form_schema_contract`），自动产出标准 **JSON Schema (Draft 2020-12)、TypeScript Interface、中英文字段字典（含枚举码表与 PII 敏感分级）及样例 JSON**，连同表单一起交付；
   - 若用户提供了后端接口文档 / JSON 示例 / 字段清单，建表时严格对齐目标 `key`，并执行 `contract-verify --schema form.json --target api-contract.json`（MCP: `form_contract_verify`）确保无遗漏必填字段；
   - 若企业接口需要嵌套路径、拆 `dateRange`/地址或单位换算，使用 `payload-map --schema form.json --data raw.json --mapping map.json`（MCP: `form_payload_map`）输出映射后 Payload 与带中文可读/脱敏视图的 `SubmissionEnvelope`。
7. **本地数据处理中心与 Webhook 回传（P3 Data Hub & Sink）**：
   - 试填或合成测试数据可通过 `hub-ingest --schema form.json --data raw.json`（MCP: `form_hub_ingest`）或实时预览页中手动点击「存入本地 Data Hub 收件箱」幂等写入本机 JSONL 收件箱（默认仅用于脱敏/合成数据验证，不静默收集真实个人隐私）；
   - 通过 `hub-query --form-key <key> --schema form.json [--channel web] [--where '{"ticket_tier":"vip"}']`（MCP: `form_hub_query`）直接对收件箱记录做筛选、按渠道/日期/枚举选项/数值字段做分类汇总；
   - 通过 `hub-export-csv --form-key <key> --schema form.json --out report.csv`（MCP: `form_hub_export_csv`）一键导出 UTF-8 BOM 中文表头 CSV（默认 PII 脱敏并防公式注入，Excel 直接打开不乱码）；
   - 通过 `hub-webhook --schema form.json --data raw.json --url https://... [--secret ...] [--payload-mode mapped] [--dry-run true]`（MCP: `form_hub_webhook`）按 `Idempotency-Key` + `X-PrismForm-Signature`（HMAC-SHA256）回传企业接口（默认 `dryRun=true`，仅在用户明确授权目标 URL 时执行真实投递）。
8. **双轨最终交付与一键落入宿主工程（最后一公里）**：
   - **直接注入到用户的 Vue 3 / React 18 / 微信小程序 / Headless 工程（推荐）**：当用户要把做好的表单集成进当前业务项目时，直接调用 `scaffold-host --schema form.json --theme theme.json --platform vue3|react18|miniapp|headless --out-dir ./src/forms/<name>`（MCP: `form_scaffold_host`），一次生成 `form.bundle.json`、`types.d.ts`、已接好 `FormCore` / 单字段失焦校验 / `hostHandlers` / `customControls` 的可运行页面组件与 `INTEGRATION.md` 安装命令；
   - **双轨归档包导出**：`release-export --schema form.json --theme theme.json [--mapping map.json] --out-dir dist/release`（MCP: `form_release_export`），一次输出 `form.schema.json`、`theme.config.json`、`form.bundle.json`、`data-contract.json`、`types.d.ts`、`final.html` 与 `manifest.json`；
   - **轻量导出**：`schema-export --schema form.json --out dist/form.schema.json --theme theme.json --theme-out dist/theme.config.json`。
9. **多宿主一键接入**：能力包同级内置 `bin/form-agent-mcp.cjs`（标准 stdio MCP Server + SEP-1865 MCP App）与 `bin/install-host.cjs`（支持 `--host antigravity|claude|deepseek-harness|Agent Host|hermes|cursor|all` 一键接入；Antigravity 自动生成标准 Plugin 目录，其余宿主自动安装 Skill 与标准 stdio MCP 配置）。

## English Quick Reference (Global MCP Clients)

- **28 Zero-Dependency MCP Tools** work in Antigravity, Claude Code, Claude Desktop, Cursor, VS Code, and Hermes.
- **Inline JSON Support (No Temp Files Needed)**: `form_schema_set`, `form_schema_patch`, `form_schema_validate`, `form_schema_diff`, `form_schema_selftest`, `form_schema_contract`, `form_contract_verify`, `form_payload_map`, `form_hub_ingest`, `form_hub_webhook`, `form_intake_start`, and `form_preview_app` accept inline JSON objects (`schema`, `ops`, `scenario`, `data`, `target`) as well as file paths.
- **Deterministic Gate**: Always run `form_schema_validate` and `form_schema_selftest` (`validateAll: true`, `expect.visible`, `expect.errMsg`, `expect.relationApplied`) before delivery.
- **Privacy & Security**: Authoring tools never persist submission data. Explicit `form_intake_*` sessions use owner-only (`0700`/`0600`) local storage, 24h TTL auto-purge, and post-finalization PII masking. `form_hub_webhook` enforces SSRF protection and defaults to `dryRun: true`.


## Agent-First 端到端交付决策流（不预设用户职业）

本插件是面向 Agent 的完整闭环能力入口。不要把“选框架 / 选包 / 配构建”的负担推给人类：
1. **多源需求输入**：用户可以直接口述需求，也可以直接给出 **PRD、后端 OpenAPI / JSON 示例、SQL DDL 或 TypeScript Interface**；请自动抽取字段 `key`、类型、必填、枚举码表与联动逻辑写入 `FormSchema`，并优先用 `form_contract_verify` 核对后端字段键名一致。
2. **确定性自测门禁**：每次修改后执行 `form_schema_validate` 与 `form_schema_selftest`，确认联动显隐、必填校验与输出载荷全部通过后再交付。
3. **自动决策交付载体（`form_scaffold_host` 默认 `platform: "auto"`）**：
   - 直接调用 `form_scaffold_host`（或 CLI `scaffold-host --schema ... --out-dir ...`，**无需手填 `--platform`**），工具会自动向上扫描工作区：
     - 检测到 Vue 3 / Nuxt 工程 → 自动生成 `<CompName>.vue` + `@agentprismform/render-vue` 单包接入；
     - 检测到 React 18 / Next.js 工程 → 自动生成 `<CompName>.tsx` + `@agentprismform/render-web` 单包接入；
     - 检测到微信小程序工程 → 自动生成原生 `index.wxml/js/json` + `@agentprismform/render-miniapp` 单包接入；
     - 无前端框架仓库（运营/产品/后端/空目录）→ 自动降级为 `standalone`，直接产出零依赖可部署的 `index.html`（如用户提供了接收接口或 Webhook，传入 `submitUrl` 即可直接 POST JSON 上线收数据）。

## 实时对话/多模态收数闭环（7 个 `form_intake_*` MCP 工具）

当 Agent 需要在实时对话中替用户收齐符合 `FormSchema` 的强约束数据时，使用确定性 Intake 会话（与 C 端可视化签收卡片共享同一会话存储）：
1. `form_intake_start`：载入 `FormSchema`，返回当前可见字段切片、分岔规划与首句自然追问；
2. `form_intake_turn`：支持三种零摩擦输入——① Agent 理解对话后直接传 `patch`/`mentions`（0ms 经 `FormCore` 校验、BFS 联动与 0 密钥离线推导）；② 传 `text` 走 1ms 快通道或本地 SLM 抽槽；③ 传名片/截图 `imagePath`/`imageBase64` 走本地多模态视觉抽槽；自动拦截 `agreement`/`signature` 等主权红线字段，并附带经 PII 脱敏的 `cognitive.enrichmentRequests`；
3. `form_intake_enrich`：双向外部知识补全通道——宿主 Agent 可将高德/百度地图、企查查、Tavily 等外部 MCP 查得结果回填为待确认建议，或设 `autoLookup: true` 触发离线推导与实体补全；
4. `form_intake_handoff`：最小权限多人协作移交（`create | get | submit | revoke`），物理剥离协议/签名与主会话隐私，仅暴露指定字段白名单给协作者补填；
5. `form_intake_confirm`：经用户确认后落位高危 PII/覆写/外部补全建议项或加载版本化字典；
6. `form_intake_status`：只读查看脱敏汇总、剩余缺口、检索建议与 `handoffRecommended`；
7. `form_intake_finalize`：执行 `FormCore` 终局门禁校验（fail-closed），通过后封箱产出标准 `SubmissionEnvelope`。

## 精确 JSON 契约速查（避免首次调用踩坑）

### 1. `schema-patch` / `form_schema_patch` 的 `ops` 结构
```json
{
  "ops": [
    { "type": "SET_FORM_META", "patch": { "title": "报名表", "storageKey": "apf_demo" } },
    { "type": "ADD_GROUP", "group": { "key": "group_info", "title": "基本信息", "items": [] } },
    {
      "type": "ADD_FIELD",
      "groupKey": "group_info",
      "item": {
        "key": "team_mode",
        "type": "radioGroup",
        "label": "参赛方式",
        "required": true,
        "defaultValue": "solo",
        "initOptions": [
          { "code": "solo", "name": "个人参赛" },
          { "code": "team", "name": "组队参赛" }
        ],
        "relations": [
          { "target": "team_size", "effect": "visible", "type": "local", "logic": "value === 'team'" }
        ]
      }
    },
    {
      "type": "ADD_FIELD",
      "groupKey": "group_info",
      "item": { "key": "team_size", "type": "stepper", "label": "团队人数", "required": true, "visible": false, "defaultValue": 2, "props": { "min": 2, "max": 5 } }
    }
  ]
}
```
- 联动表达式 `logic` 中当前触发字段的值变量名固定为 `value`（`select` / `radioGroup` 默认存字符串 `code`，如 `value === 'team'`）。
- `schema-init` 会初始化空白默认分组 `group_basic`；可直接向 `group_basic` 添加字段，或在新增自定义分组时放心忽略（Vue 3 / React 18 运行态均自动隐藏空分组）。

### 2. `schema-selftest` / `form_schema_selftest` 的场景结构
```json
{
  "name": "表单无头门禁自测",
  "steps": [
    { "name": "初始隐藏", "validateAll": true, "expect": { "visible": { "team_size": false } } },
    { "name": "切换组队显示人数", "set": { "team_mode": "team" }, "expect": { "visible": { "team_size": true } } }
  ]
}
```
