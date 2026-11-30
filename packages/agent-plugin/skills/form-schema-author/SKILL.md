---
name: form-schema-author
description: 在 Antigravity / Claude Code / Cursor / Codex / Windsurf 等 Agent 宿主中，根据自然语言新建、编辑、自测、实时预览并导出通用表单（FormSchema + ThemeConfigJson），支持离线单文件 HTML、本机热更新 Web/WebView 与微信小程序多端预览；不填写真实个人数据、不保存提交数据。
when_to_use: 用户要做一张表、修改存量表单配置、切换皮肤或布局、看侧边栏实时预览、跑自测断言或导出 FormSchema 配置时使用。
metadata:
  version: "2.0.0"
  product: agent-form-plugin
---

# 表单创作

把用户需求变成可以实际试填的表单。由当前智能体理解需求、追问并生成编辑请求，本地工具只负责构建和编译。界面与对话中使用“字段、分组、选项、填写规则”等用户语言。产品面是 **Agent 表单插件工具**（可迁移包），不是 HTML 画布编辑。

## 本地接点

优先检查当前技能目录是否包含 `scripts/form-agent.cjs`（可迁移工具入口）。存在时，使用 `node <技能绝对路径>/scripts/form-agent.cjs` 执行后文命令，无需源码仓库或第三方运行依赖。先执行 `describe`（接口说明：读 `loop` / `gate` / `hostHandlers`）与 `capabilities`（能力清单，含宿主注入边界），再执行 `catalog`（目录查询）。结果包装在 `result`（工具结果）中；`ok: false`（调用失败）及非零退出码表示未完成。

如果没有该入口，则使用源码开发模式：定位用户实际的 `form-schema`（表单模式）仓库；工具位于 `packages/form-authoring/scripts/form-skill.cjs`（原本地技能命令行）。下文 `REPO`（仓库地址）应替换成实际绝对路径；使用前运行一次：

```sh
npm --prefix REPO/packages/form-authoring run build
yarn --cwd REPO build
node REPO/packages/form-authoring/scripts/form-skill.cjs capabilities
node REPO/packages/form-authoring/scripts/form-skill.cjs catalog
```

目录由现有注册表派生。按业务语义选择其中的精确版本引用；检查可用状态、校验和数据源依赖，不编造目录成员，不把其他场景的业务字段强行套给用户。简单文本、数字、单选等可使用目录中的基础控件（L0 Primitive）；有业务角色时用 L1 Business Field；整块业务用 L2 Pattern。能力分层见仓库 `docs/specs/agent-form-capability-loop.md`。

生成请求前读取 [编辑请求格式](references/tool-contract.md)。所有生成与修改均通过该工具，不能手工拼接最终 FormSchema（表单模式）或改写作者会话文件。主路径是理解、生成、自测与交付，不是 HTML 画布编辑。

## 创作行为

- 确认用户明确要求的字段和规则。可自行组织合理分组；不得自动添加身份证、婚姻、收入等未要求字段。
- 用户未给单选选项、关键业务规则或数据源时，只问影响可用性的缺失信息。允许先完成已明确的部分，并清楚指出未完成项；不能用虚构选项冒充业务配置。
- 批量提出一次连贯修改，给出简短可读摘要。字段提交数据键可以提出英文建议，并让用户知道可修改；不替用户猜测已有系统的接口字段契约。
- 支持范围以当前目录和工具验证为准。日期、多选、级联和远程搜索未经验证不能宣称可用；遇到缺口说明具体缺少什么。

每张表单使用独立的本地会话文件。创建前选择新的目录；`init`（初始化）不会覆盖已有文件。连续修改前执行 `inspect`（查看）获取当前版本及字段实例标识。

`propose`（提出修改）只创建提案，`apply`（采纳）才改变草稿。采纳或丢弃时必须传入本次已查看的 `--proposal`（提案标识），防止操作另一份后来生成的提案。用户已明确要求创建或修改时，可采纳该范围内的普通编辑并展示结果；用户只是探索方案时，保留提案待选择。删除已有字段时展示影响并获得明确删除意图后，才能传入 `--confirm-delete yes`（确认删除）。

若当前有未采纳提案，先查看其操作；在当前草稿基线上重新生成包含应保留修改的完整提案，避免丢失上轮尚未采纳的内容。请求版本过期时重新查看草稿，不盲目重试旧操作。

## 理解、自测与交付

采纳后先 `explain --session SESSION`（理解报告），用人话核对字段、必填、选项与联动；也可用 `explain --schema FORM_JSON` 解释已导出配置。

再写场景文件跑 `selftest --session SESSION --input SCENARIO`（无头自测）。断言可见性、校验错误、提交键与联动轨迹。自测未通过不得声称需求完成；把失败中的 `failures`（失败明细）用于调试后重提提案。

运行 `export`（导出），明确导出已采纳表单还是提案。使用新文件名，工具不会覆盖已有配置。

可迁移入口：执行 `serve --data-dir <预览登记目录绝对路径> --port 0`（前台启动独立预览），取得 `result.origin`（本机地址），由宿主保持进程运行。生成并采纳后执行 `preview --session <会话文件绝对路径> --data-dir <相同预览登记目录>`（连接固定预览），将返回的 `result.previewPath`（固定预览路径）与本机地址拼接并打开。默认数据目录独立于安装包；不要向安装目录写草稿。关闭时只终止宿主自己启动的进程。

源码开发模式：执行 `node <工具绝对路径> preview --session <会话文件绝对路径>`（连接固定预览），取得 `previewPath`（固定预览路径）。启动 `npm --prefix <仓库绝对路径>/packages/form-studio run dev -- --host 127.0.0.1`，将启动日志中的实际地址与固定预览路径拼接，直接打开。两种模式均不需要另启后端，也不需要用户选择配置文件；不能混用两者的预览登记目录。

同一作者会话的后续采纳会自动同步到该预览链接；刷新可恢复已采纳配置，试填值仍只在当前页面内存。不要为每轮修改新建会话或重复导入文件。页面会显示最近修改，并提供“撤回上一轮修改”；撤回不包括首次建表。命令行撤回时先查看，再使用返回的精确 `revision`（会话修订标识）执行 `undo`（撤回）。正式导出仍使用新文件名。

若用户明确需要离线配置文件试填，可继续使用不带预览标识的 `/skill-preview.html`（文件试填页），选择导出的文件；成功手动导入后该页面退出实时同步。

至少检查字段数量、必填、选项和用户要求的联动。仅用合成测试值；试填值不应进入会话、导出或对话。交付时提供预览地址、配置文件以及仍未支持的需求。明确本次是宿主智能体执行技能，不能声称独立模型服务已经通过评测。

## V2 通用 FormSchema 直出与多端实时预览链路（推荐主路径）

除上述 V1 会话命令外，本插件 V2 支持直接围绕单一真相 `FormSchema` 与跨端主题 `ThemeConfigJson` 完成**一次创作、多端预览（Web / App WebView / 离线单文件 HTML / 微信小程序）**，也支持直接打开并增量改造存量 `FormSchema` JSON 配置：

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
1. **需求澄清优先（Clarify-First）**：当用户的表单描述偏概括（例如“帮我做一个入驻表 / 报名表 / 工单表”）时，**先发起 1 轮极简结构化澄清（2～4 个可点选问题）**，确认关键决策点：
   - **数据契约与字段键规范（Contract-First 前置）**：是否已有现成的后端接口 JSON / 字段字典表需要严格对齐？若无，偏好 `snake_case`（默认）还是 `camelCase`？数据提交后是走本地收件箱/导出 CSV，还是需要 `OutputMapping` / `WebhookSink` 回传企业系统？
   - **算法校验与风控**：是否需要强算法校验（如中国大陆 11 位手机号+验证码防刷、18 位身份证 Mod-11 校验位、银行卡 Luhn 算法）；
   - **联动与复杂结构**：是否包含条件联动（如开启开票才填税号）、多条自增列表（如多个联系人/多段履历）或证件有效期「长期」；
   - **目标端侧、语言与视觉风格**：目标端侧（H5 / App WebView / 微信小程序 / 离线 HTML）、表单语言（默认跟随用户对话语言：中文传 `--locale zh-CN`，英文传 `--locale en-US` 并生成地道英文文案与校验提示）及偏好的展示风格（平铺 / 折叠 / 分步）。
   - *若用户已一次性给出完整字段清单、后端字典或规则，则直接跳过澄清进入生成，不啰嗦反问。*
   - **需求文档直入（PRD-to-Form / 多表联动拆解）**：当用户直接提供需求文档（PRD / Markdown / 接口文档），且文档内包含同一业务流程下的多张表单（例如授信信息收集表 + 借款申请表 + 还款申请表，或入职登记 + 报销申请）时，**直接通读文档拆出完整表单清单、字段 `key`、算法校验与条件联动**，仅就文档缺失或冲突点做 1 轮确认，然后逐表执行确定性生成、无头自测与契约对齐。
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
5. **主题与多端实时热预览（Live Reload）**：
   - `theme-set --out theme.json --skin fin-minimal|clean-outline|bank-card --brand-color "#C81E32" --form-mode flat|collapsible|step`；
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
9. **MCP 宿主一键接入**：能力包同级内置 `bin/form-agent-mcp.cjs`（标准 stdio MCP Server）与 `bin/install-host.cjs`（支持 `--host antigravity|deepseek-harness|claude|cursor|all` 一键安装 Skill 并生成 MCP 配置）。
